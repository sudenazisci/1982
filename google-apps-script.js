/**
 * 1982 HAVACILAR DERNEĞİ - SİTEYE ÖZEL YÖNETİM SİSTEMİ (CMS)
 * -------------------------------------------------------------
 * Sürüm: 5.0
 *  - Şifre artık kodda değil: Proje Ayarları > Komut dosyası özellikleri > ADMIN_PASSWORD
 *    (ilk girişte şifrelenip saklanır, sonra panelden değiştirilebilir)
 *  - Oturum anahtarı (token) ile giriş, hatalı deneme sınırı
 *  - Sayfalar artık hiçbir sürümde silinip baştan yazılmaz (Vefat_Edenler dahil)
 *  - Faaliyetler: sitedeki 6 bölümün mevcut fotoğraf/yazıları da panelden yönetilir
 *  - v5.1: Kayıtlar panelde oklarla sıralanır; silinen kayıtlar "Silinenler" sayfasından geri alınabilir
 *  - v5.2: Sitedeki yazı ve fotoğraflar "Sayfa Yazıları" sekmesinden düzenlenir (Sayfa_Yazilari sayfası)
 *  - v5.3: Üyelik, Tüzük ve Aramızdan Ayrılanlar sayfaları da eklendi
 *  - v5.4: Gelen Kutusu: bilgi@ adresine gelen e-postalar panelde okunur ve yanıtlanır (Gmail)
 *  - v5.6: Gelen Kutusu yeni e-postaları panel açıkken kendiliğinden fark eder (menüde sayı, sekme başlığında sayı, "Yeni" etiketi)
 *  - v5.7: Hatıra Albümü: panelden fotoğraf + yıl, başlık, gönderen, açıklama (Album sayfası); site ?action=getAlbum ile okur
 *  - v5.5: Faaliyete ve duyuruya video bağlantısı eklenebilir (YouTube, Vimeo, Google Drive, Facebook); faaliyette başlık/fotoğraf zorunlu değil
 *
 * Panelin ekranı "Panel.html" dosyasındadır (Apps Script'te ayrı bir HTML dosyası).
 */

var SPREADSHEET_NAME = "1982 Havacılar Web Sitesi İçerik Yönetimi";
var DRIVE_FOLDER_NAME = "1982 Havacılar Web Belgeleri";
var SCHEMA_VERSION = "v5.7.2";
var SITE_URL = "https://1982havacilar.org.tr";
var SESSION_SECONDS = 6 * 60 * 60;       // 6 saat
var PUBLIC_CACHE_SECONDS = 120;          // site verisi 2 dk önbellekte tutulur
var MAX_LOGIN_FAILS = 8;                 // 15 dakikada en fazla hatalı deneme

var ACTIVITY_CATEGORIES = [
  "Eğitime Destek",
  "Afet ve Yangın Dayanışması",
  "Nakdi ve Ayni Yardımlar",
  "Acı Tatlı Günlerde Yanınızdayız",
  "Mutlu Günlerde Birlikteyiz",
  "Grup Kampları ve Buluşmalar"
];

var EDITABLE_TABLES = {
  "Duyurular": true,
  "Faaliyetler": true,
  "Vefat_Edenler": true,
  "Yonetim_Kurulu": true,
  "Belgeler": true,
  "Album": true
};

var ALBUM_SHEET = "Album";
var ALBUM_HEADERS = ["ID", "Fotoğraf", "Yıl", "Başlık", "Gönderen", "Açıklama", "Oran", "Sıra", "Durum", "Güncellenme"];
var ALBUM_DRIVE_SUBFOLDER = "Hatıra Albümü";
var ALBUM_MAX_BATCH = 40;

// =====================================================================
// GİRİŞ NOKTALARI
// =====================================================================

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : '';

  if (action === 'getAllPublicData') {
    return getPublicDataResponse(e);
  }
  if (action === 'getAlbum') {
    return getAlbumResponse_();
  }

  return HtmlService.createHtmlOutputFromFile("Panel")
    .setTitle("Yönetim Paneli · 1982 Havacılar Derneği")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// =====================================================================
// ŞİFRE VE OTURUM
// =====================================================================

function hashPassword_(pass, salt) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + "|" + pass, Utilities.Charset.UTF_8);
  return bytes.map(function(b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function checkPassword_(pass) {
  var props = PropertiesService.getScriptProperties();
  var hash = props.getProperty("ADMIN_PASSWORD_HASH");
  var salt = props.getProperty("ADMIN_PASSWORD_SALT");
  if (hash && salt) {
    return hashPassword_(pass, salt) === hash;
  }
  // İlk kurulum: şifre "Komut dosyası özellikleri"ne ADMIN_PASSWORD olarak yazılır.
  var plain = props.getProperty("ADMIN_PASSWORD");
  if (plain && pass === plain) {
    setPassword_(pass);                    // şifreli hale getir
    props.deleteProperty("ADMIN_PASSWORD"); // açık halini sil
    return true;
  }
  return false;
}

function setPassword_(pass) {
  var props = PropertiesService.getScriptProperties();
  var salt = Utilities.getUuid();
  props.setProperty("ADMIN_PASSWORD_SALT", salt);
  props.setProperty("ADMIN_PASSWORD_HASH", hashPassword_(pass, salt));
}

function isPasswordConfigured_() {
  var props = PropertiesService.getScriptProperties();
  return !!(props.getProperty("ADMIN_PASSWORD_HASH") || props.getProperty("ADMIN_PASSWORD"));
}

function adminLogin(pass) {
  var cache = CacheService.getScriptCache();
  var fails = parseInt(cache.get("login_fails") || "0", 10);
  if (fails >= MAX_LOGIN_FAILS) {
    return JSON.stringify({ status: "error", message: "Çok fazla hatalı deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin." });
  }
  if (!isPasswordConfigured_()) {
    return JSON.stringify({ status: "error", message: "Yönetici şifresi henüz ayarlanmamış. Apps Script > Proje Ayarları > Komut dosyası özellikleri bölümüne ADMIN_PASSWORD ekleyin." });
  }
  if (!pass || !checkPassword_(String(pass))) {
    cache.put("login_fails", String(fails + 1), 15 * 60);
    return JSON.stringify({ status: "error", message: "Geçersiz şifre!" });
  }
  var token = Utilities.getUuid() + Utilities.getUuid();
  cache.put("sess_" + token, "1", SESSION_SECONDS);
  return JSON.stringify({ status: "success", token: token, message: "Giriş başarılı." });
}

function adminLogout(token) {
  if (token) CacheService.getScriptCache().remove("sess_" + token);
  return JSON.stringify({ status: "success" });
}

function isValidSession_(token) {
  if (!token) return false;
  var cache = CacheService.getScriptCache();
  if (cache.get("sess_" + token)) {
    cache.put("sess_" + token, "1", SESSION_SECONDS); // kullanıldıkça süre uzar
    return true;
  }
  return false;
}

function authError_() {
  return JSON.stringify({ status: "auth", message: "Oturum süreniz doldu. Lütfen tekrar giriş yapın." });
}

function changeAdminPassword(token, oldPass, newPass) {
  if (!isValidSession_(token)) return authError_();
  if (!checkPassword_(String(oldPass || ""))) {
    return JSON.stringify({ status: "error", message: "Mevcut şifre hatalı." });
  }
  newPass = String(newPass || "");
  if (newPass.length < 8) {
    return JSON.stringify({ status: "error", message: "Yeni şifre en az 8 karakter olmalı." });
  }
  setPassword_(newPass);
  return JSON.stringify({ status: "success", message: "Şifre değiştirildi." });
}

// =====================================================================
// E-TABLO
// =====================================================================

function getSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var cachedId = props.getProperty("SPREADSHEET_ID");
  var ss = null;

  if (cachedId) {
    try {
      ss = SpreadsheetApp.openById(cachedId);
    } catch (e) {
      ss = null;
    }
  }

  if (!ss) {
    var files = DriveApp.getFilesByName(SPREADSHEET_NAME);
    if (files.hasNext()) {
      ss = SpreadsheetApp.open(files.next());
    } else {
      ss = SpreadsheetApp.create(SPREADSHEET_NAME);
    }
    props.setProperty("SPREADSHEET_ID", ss.getId());
  }

  if (props.getProperty("INIT_SCHEMA_VERSION") !== SCHEMA_VERSION) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(20000)) {
      try {
        if (props.getProperty("INIT_SCHEMA_VERSION") !== SCHEMA_VERSION) {
          initAllSheets(ss);
          props.setProperty("INIT_SCHEMA_VERSION", SCHEMA_VERSION);
        }
      } finally {
        lock.releaseLock();
      }
    }
  }

  return ss;
}

/** Eksik sütun başlıklarını sona ekler (mevcut veriye dokunmaz). */
function ensureColumns_(sheet, names) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) { return String(h).trim(); });
  names.forEach(function(n) {
    if (headers.indexOf(n) === -1) {
      lastCol = headers.length + 1;
      sheet.getRange(1, lastCol).setValue(n);
      headers.push(n);
    }
  });
}

/**
 * Sayfaları ve başlıkları hazırlar. ÖNEMLİ: Hiçbir sayfa silinmez ya da temizlenmez.
 * Örnek kayıtlar yalnızca sayfa boşsa eklenir.
 */
function initAllSheets(ss) {
  // 1. DUYURULAR
  var shNews = ss.getSheetByName("Duyurular") || ss.insertSheet("Duyurular");
  if (shNews.getLastRow() === 0) {
    shNews.appendRow(["ID", "Başlık", "Kategori", "Tarih", "Kapak Görseli", "Görseller", "İçerik", "Ana Sayfada Göster", "Sıra", "Durum", "Güncellenme", "Video"]);
    shNews.appendRow([
      "duyuru_1", "Olağan Genel Kurul Toplantısı İlanı", "Genel Kurul", "2025-01-15", "", "[]",
      "<p>Derneğimizin Olağan Genel Kurul Toplantısı tüzüğümüz uyarınca dernek merkezimizde gerçekleştirilecektir. Tüm üyelerimizin katılımını önemle rica ederiz.</p>",
      "Evet", 10, "Yayınlandı", new Date()
    ]);
  } else {
    var newsHeaders = shNews.getRange(1, 1, 1, shNews.getLastColumn()).getValues()[0].map(String);
    if (newsHeaders.indexOf("Görseller") === -1) {
      var coverCol = newsHeaders.indexOf("Kapak Görseli") + 1;
      var afterCol = coverCol || shNews.getLastColumn();
      shNews.insertColumnAfter(afterCol);
      shNews.getRange(1, afterCol + 1).setValue("Görseller");
    }
  }
  ensureColumns_(shNews, ["Video"]);

  // 2. FAALİYETLER
  var shActs = ss.getSheetByName("Faaliyetler") || ss.insertSheet("Faaliyetler");
  if (shActs.getLastRow() === 0) {
    shActs.appendRow(["ID", "Başlık", "Kategori", "Tarih", "Özet", "İçerik", "Fotoğraflar", "Video", "Sıra", "Durum", "Güncellenme", "Alt Not"]);
  }
  ensureColumns_(shActs, ["Alt Not"]);
  seedStaticActivities_(shActs);
  normalizeActivityOrderOnce_(shActs);

  // 2b. FAALİYET BÖLÜM BAŞLIKLARI (sitedeki 01-06 başlık ve açıklamaları)
  var shCats = ss.getSheetByName("Faaliyet_Kategorileri") || ss.insertSheet("Faaliyet_Kategorileri");
  if (shCats.getLastRow() === 0) {
    shCats.appendRow(["Anahtar", "No", "Başlık", "Açıklama", "Güncellenme"]);
    getStaticSeed_().cats.forEach(function(c) {
      shCats.appendRow([c[0], "'" + c[1], c[2], c[3], new Date()]);
    });
  }

  // 2c. SAYFA YAZILARI (yalnızca panelden değiştirilen yazılar burada tutulur)
  getPageTextSheet_(ss);

  // 3. VEFAT EDENLER — yalnızca sayfa boşsa ilk liste yazılır, sonra ASLA silinmez.
  var shDep = ss.getSheetByName("Vefat_Edenler") || ss.insertSheet("Vefat_Edenler");
  if (shDep.getLastRow() <= 1) {
    if (shDep.getLastRow() === 0) {
      shDep.appendRow(["ID", "No", "Rütbe / Sınıf", "Adı", "Soyadı", "Sicil No", "Ayrılış Tarihi", "Vefat Tarihi", "Defin Yeri", "Şehit", "Not", "Sıra", "Güncellenme"]);
    }
    var depList = [["DEP_1",1,"Hv.Ulş.Asb.Kd.Bçvş","Akif","BAYRAK","1982-L-57","03.03.2005","04.04.2026","-","Hayır","-",1],["DEP_2",2,"Hv.Ulş.Asb.Kd.Bçvş.","İdris","UÇAR","1982-L-79","18.02.2008","12.03.2026","-","Hayır","-",2],["DEP_3",3,"Hv.Sih.Müht.Asb.Kd.Bçvş","Mehmet","BOZ","1982-L-44","16.03.2005","24.01.2026","Karaburun Saip Mezarlığı KARABURUN-İZMİR","Hayır","-",3],["DEP_4",4,"Hv.İkm.Asb.Kd.Bçvş.","Mehmet Ziya","ŞEN","1982-L-16","20.02.2006","28.04.2025","-","Hayır","-",4],["DEP_5",5,"Hv.İsth.Asb.Kd.Bçvş.","Uğur","GÜLHAN","1982-L-11","22.03.2004","03.10.2024","-","Hayır","-",5],["DEP_6",6,"Hv.İkm.Asb.Kd.Bçvş.","Özan","ÖNGEN","1982-L-15","22.02.2006","16.02.2024","Kuşçular Mezarlığı Ada3 URLA-İZMİR","Hayır","-",6],["DEP_7",7,"Hv.P.Asb.Kd.Bçvş.","Erdal","AYDIN","1982-L-3","02.04.2004","24.07.2023","UŞAK","Hayır","-",7],["DEP_8",8,"Hv.Mu.Asb.Kd.Bçvş.","Ali","SAVAŞ","1982-L-106","17.04.2006","15.04.2023","Zeytinli Köy Mezarlığı Edremit BALIKESİR","Hayır","-",8],["DEP_9",9,"Hv.ls.Asb.Kd.Bçvş","Ünsal","BOZDAĞ","1982-L-60","05.03.2003","05.03.2023","-","Hayır","-",9],["DEP_10",10,"Hv.P.Asb.Kd.Bçvş.","Ali Rıza","YALÇIN","1982-L-1","16.02.2004","05.09.2022","-","Hayır","-",10],["DEP_11",11,"Hv.Ulş.Kd.Bçvş.","Ahmet","KÜÇÜKSÜMBÜL","1982-L-59","01.09.2018","17.03.2022","-","Hayır","-",11],["DEP_12",12,"Hv.P.Asb.Kd.Bçvş.","Mehmet Ali","ÇAKAL","1982-L-48","03.02.2006","25.01.2022","-","Hayır","-",12],["DEP_13",13,"Hv.İs.Asb.Kd.Çvş.","Vahit","ALTUĞ","1982-L-110","16.02.1988","04.09.2021","-","Hayır","-",13],["DEP_14",14,"Hv.İkm.Asb.Kd.Bçvş.","Cengiz","DEMİR","1982-L-34","16.02.2004","02.08.2021","-","Hayır","-",14],["DEP_15",15,"Hv.Mu.Asb.Kd.Bçvş.","Seydi Ahmet","ÇÖYGÜN","1982-L-128","27.01.2003","13.07.2021","-","Hayır","-",15],["DEP_16",16,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Necdet","KORKUT","1982-L-8","16.02.2004","24.05.2021","Asri Mezarlık TURGUTLU-MANİSA","Hayır","-",16],["DEP_17",17,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Adnan","SEYRAN","1982-L-33","16.04.2008","04.11.2020","-","Hayır","-",17],["DEP_18",18,"Hv.Mu.Asb.Kd.Bçvş.","Zafer","GÜNGÖREN","1982-L-122","23.05.2007","27.10.2020","-","Hayır","-",18],["DEP_19",19,"Hv.Mu.Asb.Kd.Bçvş.","Halil","YALÇIN","1982-L-84","01.02.2005","06.09.2020","-","Hayır","-",19],["DEP_20",20,"Hv.is.Asb.Kd.Bçvş.","ibrahim","ARICILAR","1982-L-25","04.02.2003","04.09.2020","-","Hayır","-",20],["DEP_21",21,"Hv.Svn.Asb.Kd.Bçvş.","Fahret","ORAK","1982-L-27","17.02.2004","31.08.2020","-","Hayır","-",21],["DEP_22",22,"l Hv.Lv.Asb.Kd.Bçvş.","Faruk","ERİŞ","1982-L-46","18.05.2001","20.07.2020","-","Hayır","-",22],["DEP_23",23,"Hv.Ulş.Asb.Kd.Bçvş.","Halit","INCE","1982-L-46","19.03.2002","07.06.2020","-","Hayır","-",23],["DEP_24",24,"Hv.lkm.Asb.Kd.Bçvş.","Resul Yavuz","KARADAĞ","1982-L-82","16.03.2007","31.03.2020","-","Hayır","-",24],["DEP_25",25,"Hv.Per.Asb.Kd.Bçvş.","irfan","AKDENİZ","1982-L-47","24.04.2007","04.07.2019","-","Hayır","-",25],["DEP_26",26,"Hv.İs.Asb.Kd.Bçvş.","Aletdin","ÜZÜMCÜ","1982-L-94","18.04.2007","14.12.2018","-","Hayır","-",26],["DEP_27",27,"Hv.Per.Asb.Kd.Bçvş.","Tufan","ARIRT","1982-L-64","16.09.2002","09.09.2018","-","Hayır","-",27],["DEP_28",28,"Hv.Lv.Asb.Kd.Bçvş.","Rifat","KARABULUT","1982-L-3","28.04.2011","09.08.2018","-","Hayır","-",28],["DEP_29",29,"Hv.Per.Asb.Kd.Bçvş.","Nurettin","AŞICI","1982-L-71","15.10.2008","20.04.2017","-","Hayır","-",29],["DEP_30",30,"Hv.Mu.Asb.Kd.Bçvş.","Aziz","BAT","1982-L-179","28.01.2003","11.02.2017","-","Hayır","-",30],["DEP_31",31,"Hv.Per.Asb.Kd.Bçvş.","Yaşar","KABAKCIOĞLU","1982-L-35","06.03.2003","24.12.2016","-","Hayır","-",31],["DEP_32",32,"Hv.P.Asb.Kd.Bçvş.","Tekin","YAKUT","1982-L-62","09.02.2006","17.07.2016","-","Hayır","-",32],["DEP_33",33,"Hv.Ulş.Asb.Kd.Bçvş.","Mehmet","KESKİN","1982-L-27","30.01.2003","13.01.2016","Bozdağ Mezarlığı ÖDEMİŞ-İZMİR","Hayır","-",33],["DEP_34",34,"Hv.P.Asb.Çvş.","Oktay","YÜCEKAN","1982-L-50","17.06.1983","07.12.2015","-","Hayır","-",34],["DEP_35",35,"Hv.Ulş.Asb.Kd.Bçvş.","Ahmet","HATİPOĞLU","1982-L-39","15.02.2007","04.05.2015","-","Hayır","-",35],["DEP_36",36,"Hv.Mu.Asb.Kd.Bçvş.","Hasan Hüseyin","KARASULU","1982-L-12","17.04.2006","07.02.2015","-","Hayır","-",36],["DEP_37",37,"Hv.Svn.Asb.Bçvş.","Sitkı Ata","ÜSTÜN","1982-L-21","31.08.1998","17.07.2014","-","Hayır","-",37],["DEP_38",38,"Hv.Ulş.Asb.Kd.Bçvş.","Aygün","SELÇUK","1982-L-8","23.03.2004","12.11.2013","-","Hayır","-",38],["DEP_39",39,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Hüseyin GÜROL","ALKILIÇGİL","1982-L-152","31.05.2007","16.07.2013","-","Hayır","-",39],["DEP_40",40,"Hv.Mu.Asb.Kd.Bçvş.","Ismail","TEKEL","1982-L-165","28.01.2005","21.01.2013","-","Hayır","-",40],["DEP_41",41,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","İlhan","KANBOLAT","1982-L-136","16.02.2004","26.10.2012","-","Hayır","-",41],["DEP_42",42,"Hv.Ulş.Asb.Kd.Bçvş.","Yaşar","DURGUT","1982-L-65","02.04.2003","09.02.2012","-","Hayır","-",42],["DEP_43",43,"Hv.ls.Asb.Kd.Bçvş.","Rafet","TOPALOĞLU","1982-L-112","20.02.2008","27.12.2011","-","Hayır","-",43],["DEP_44",44,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Sinan","ALKIŞ","1982-L-27","16.02.2007","21.06.2011","-","Hayır","-",44],["DEP_45",45,"Hv.Rd.Asb.Kd.Bçvş.","Ahmet","YEŞİLOVA","1982-L-20","31.01.2003","25.07.2010","-","Hayır","-",45],["DEP_46",46,"Hv.Ulş.Asb.Kd.Bçvş.","Enver","KiGO","1982-L-14","07.02.2006","20.09.2009","-","Hayır","-",46],["DEP_47",47,"Hv.Mly.Asb.Kd.Bçvş.","Harun","BELİKIRIK","1982-L-15","16.04.2004","15.06.2008","-","Hayır","-",47],["DEP_48",48,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Temel","UĞURLU","1982-L-84","08.11.2007","08.11.2007","-","Hayır","-",48],["DEP_49",49,"Hv.lkm.Asb.Kd.Bçvş.","Ahmet","YILMAZ","1982-L-70","16.11.2006","20.10.2006","-","Hayır","-",49],["DEP_50",50,"Hv.Lv.Asb.Kd.Bçvş","Mehmet Cemal","DURAN","1982-L-9","19.08.2002","18.10.2006","-","Hayır","-",50],["DEP_51",51,"Hv.P.Asb.Kd.Bçvş.","Abdulkerim","SEDEFOĞLU","1982-L-23","17.02.2003","30.01.2006","-","Hayır","-",51],["DEP_52",52,"Hv.Per.Asb.Kd.Çvş.","Ramazan","AKALIN","1982-L-58","16.06.1994","03.10.2005","-","Hayır","-",52],["DEP_53",53,"Hv.Svn.Asb.Kd.Bçvş.","Hüseyin","RAHAT","1982-L-23","25.05.2002","25.05.2002","-","Hayır","-",53],["DEP_54",54,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Özer","BİLİCI","1982-L-94","03.12.2001","03.12.2001","-","Hayır","-",54],["DEP_55",55,"Hv.P.Asb.Kd.Bçvş.","Berat","ARIKAN","1982-L-39","12.08.2001","12.08.2001","-","Hayır","-",55],["DEP_56",56,"Hv.Sih.Müht.Asb.Kd.Bçvş.","Ali","KARYAĞDI","1982-L-65","14.05.2001","04.05.2001","-","Hayır","-",56],["DEP_57",57,"Hv.Ulş.Asb.Kd.Çvş.","Hayati","ÇAVDAR","1982-L-6","16.08.1988","08.05.2000","-","Hayır","-",57],["DEP_58",58,"Hv.SIh.Müht.Asb.Bçvş.","Hüseyin","KUTLU","1982-L-16","22.09.1999","22.09.1999","Eskişehir","Evet","ŞEHİT",58],["DEP_59",59,"Hv.Is.Asb.Bçvş.","Ahmet","KULBAKAN","1982-L-27","07.05.1998","06.05.1998","-","Hayır","-",59],["DEP_60",60,"Hv.ls.Asb.Bçvş.","Feyzullah","GÜNAY","1982-L-6","12.09.1997","08.09.1997","-","Hayır","-",60],["DEP_61",61,"Hv.lkm.Asb.Bçvş.","Atila","BAŞ","1982-L-46","25.04.1997","23.04.1997","-","Hayır","-",61],["DEP_62",62,"Hv.Is.Asb.Bçvş.","Kadir","ÇAM","1982-L-32","04.08.1995","27.03.1997","-","Hayır","-",62],["DEP_63",63,"Hv.Mu.Asb.Bçvş","Osman","BEKLER","1982-L-103","19.12.1995","19.12.1995","-","Hayır","-",63],["DEP_64",64,"Hv. Uçk.Bkm.Asb.Bçvş.","Rahmi","BİNAY","1982-L-78","15.11.1995","15.11.1995","-","Hayır","-",64],["DEP_65",65,"Hv.Uçk.Bkm.Asb.Üçvş.","Yalçın","BENEK","1982-L-114","16.05.1990","06.12.1994","-","Hayır","-",65],["DEP_66",66,"Hv.ls.Asb.Bçvş.","Levent","ÜZMEZ","1982-L-42","21.10.1994","21.10.1994","-","Hayır","-",66],["DEP_67",67,"Hv Per.Asb Üçvş","Remzi","SÖNMEZ","1982-L-25","09.03.1989","09.03.1989","-","Hayır","-",67],["DEP_68",68,"Hv Ulş Asb Uçvş","Köksal","OĞUL","1982-L-71","25.11.1988","25.11.1988","-","Hayır","-",68],["DEP_69",69,"HvUçk.Bkm.Asb.Kd.Çvş","Tufan","OĜUZ","1982-L-9","04.07.1988","04.07.1988","-","Hayır","-",69],["DEP_70",70,"Hv Sih.Muht.Asb. Kd.Çvş.","Hakkı","ERSONMEZ","1982-L-11","13.07.1986","13.07.1986","-","Hayır","-",70],["DEP_71",71,"Hv. Ikm.Asb Çvş.","Ramazan Doğan","DOST","1982-L-48","19.03.1986","19.03.1986","-","Hayır","-",71],["DEP_72",72,"Hv.SIh. Müht.Asb.Kd.Çvş","Celal","AKBAŞ","1982-L-7","28.10.1985","28.10.1985","-","Hayır","-",72],["DEP_73",73,"Hv.Per.Asb.ÇvŞ.","Osman","DÜZENLİ","1982-L-39","06.08.1984","05.08.1984","-","Hayır","-",73],["DEP_74",74,"Hv.Is.Asb.Çvş.","Ergin","TUNCER","1982-L-58","19.05.1983","19.05.1983","-","Hayır","-",74],["DEP_75",75,"Dz.Elk.Asb.Kd.Bçvş.","Çetin","KOÇ","1982/22216","-","14.09.2023","Torbalı Yeni Mezarlığı Ada 9 TORBALI-İZMİR","Hayır","-",75],["DEP_76",76,"Hv.P.Astsb.Kd.Bçvş.","Mahmut","TURAN","1982-34","19.02.2017","26.07.2023","Kuşçular Mezarlığı Ada2 URLA-İZMİR","Hayır","-",76],["DEP_77",77,"Hv.İkm.Asb.Kd.Bçvş.","Eren Ergin","ÖZDEMİR","1982-84","16.02.2004","01.02.2026","Polatlı ANKARA","Hayır","-",77],["DEP_78",78,"Hv.Ulş.Asb.Kd.Bçvş.","Hakan","GÖKDEMİR","1982-40","01.09.2017","09.08.2026","Cimşit Mezarlığı  ANKARA","Hayır","-",78],["DEP_79",79,"Hv.Mu.Asb.Kd.Bçvş.","Metin","FİDAN","1982-37","20.02.2006","15.02.2025","Salihli Asri Mezarlığı MANİSA","Hayır","-",79],["DEP_80",80,"Hv.Rd.Asb.Kd.Bçvş.","Cazım","HARPUTLU","1982-42","07.04.2015","13.09.2025","-","Hayır","-",80],["DEP_81",81,"Hv.İsth.Asb.Üçvş.","Mehmet","ÇANKAYA","1982-15","04.06.1992","04.06.1992","fethiye","Hayır","-",81],["DEP_82",82,"Hv.Uçk.Bkm.Tğm.","Ahmet","TURAN","1993-A-14","18.10.1993","18.10.1993","-","Hayır","-",82],["DEP_83",83,"Hv.Rd.Asb.Kd.Bçvş.","Erdoğan","YÜCE","1982-17","05.02.2004","03.05.2026","Seferihisar","Hayır","-",83],["DEP_84",84,"Hv.Per.Üçvş.","Bilgehan","KARAKAYA","1982-34","14.10.1989","14.10.1989","Kayaköy-Fethiye","Hayır","-",84],["DEP_85",85,"Hv.Ulş.Asb.Kd.Bçvş.","Aydoğan","SARIOĞLU","1982-L-50","07.02.2006","-","Yanıkköy Mezarlığı Menemen-İZMİR","Hayır","-",85],["DEP_86",86,"Hv.Ulş.Asb.Kd.Bçvş.","Mustafa","AKYOLLU","1982-L-81","31.03.2017","07.06.2024","Süleymanlı Mezarlığı Menemen-İZMİR","Hayır","-",86],["DEP_87",87,"Hv.İkm.Asb.Kd.Bçvş.","Ömer Naci","BARIŞ","1982-56","-","26.11.2026","Sarnıç Mezarlığı Gaziemir-İZMİR","Hayır","-",87]];
    var depRows = depList.map(function(row) {
      return [row[0], row[1], row[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9], row[10], row[11], new Date()];
    });
    if (depRows.length) {
      shDep.getRange(2, 1, depRows.length, 13).setValues(depRows);
    }
  }

  // 4. YÖNETİM & DENETİM KURULU
  var shMgmt = ss.getSheetByName("Yonetim_Kurulu") || ss.insertSheet("Yonetim_Kurulu");
  if (shMgmt.getLastRow() <= 1) {
    if (shMgmt.getLastRow() === 0) {
      shMgmt.appendRow(["ID", "Kurul Türü", "Görevi", "Adı Soyadı", "Sıra", "Güncellenme"]);
    }
    var mgmtSeed = [
      ["Kurucu Üyeler", "Kurucu Üye", "İsa Tuğrul SAYGIN", 1],
      ["Kurucu Üyeler", "Kurucu Üye", "Abdullah APAK", 2],
      ["Kurucu Üyeler", "Kurucu Üye", "Murat SİVRİ", 3],
      ["Kurucu Üyeler", "Kurucu Üye", "Bilge GÜNDOĞAN", 4],
      ["Kurucu Üyeler", "Kurucu Üye", "Turgay GÜVEN", 5],
      ["Kurucu Üyeler", "Kurucu Üye", "Cavit DURNA", 6],
      ["Kurucu Üyeler", "Kurucu Üye", "Mustafa BARAN", 7],
      ["Yönetim Kurulu", "Başkan", "İsa Tuğrul SAYGIN", 10],
      ["Yönetim Kurulu", "Başkan Yardımcısı", "Abdullah APAK", 11],
      ["Yönetim Kurulu", "Sayman", "Murat SİVRİ", 12],
      ["Yönetim Kurulu", "Yazman", "Bilge GÜNDOĞAN", 13],
      ["Yönetim Kurulu", "Üye", "Turgay GÜVEN", 14],
      ["Denetim Kurulu", "Denetçi", "Şahin ÇATAR", 20],
      ["Denetim Kurulu", "Denetçi", "Can ŞAHAN", 21],
      ["Denetim Kurulu", "Denetçi", "Hüseyin ENGİNDENİZ", 22]
    ];
    mgmtSeed.forEach(function(m, idx) {
      shMgmt.appendRow(["mgmt_" + (idx + 1), m[0], m[1], m[2], m[3], new Date()]);
    });
  }

  // 5. RESMİ BELGELER
  var shDocs = ss.getSheetByName("Belgeler") || ss.insertSheet("Belgeler");
  if (shDocs.getLastRow() <= 1) {
    if (shDocs.getLastRow() === 0) {
      shDocs.appendRow(["ID", "Başlık", "Kategori", "Dosya URL", "Açıklama", "Sıra", "Güncellenme"]);
    }
    shDocs.appendRow(["doc_1", "Sivil Toplumla İlişkiler Onaylı Güncel Tüzük", "tuzuk",
      "/belgeler/G%C3%BCncel%20T%C3%BCz%C3%BCk%20Dosyas%C4%B1.pdf",
      "İlgili makam tarafından onaylanmış resmi tüzük metni.", 10, new Date()]);
    shDocs.appendRow(["doc_2", "Resmi Üyelik Kayıt Formu", "uyelik",
      "/belgeler/82'L%C4%B0%20HAVACILAR%20DERNEK%20KAYIT.docx.pdf",
      "Islak imzalı teslim edilmesi gereken resmi üyelik başvuru formu.", 20, new Date()]);
  }

  // 6. GENEL BİLGİLER & İLETİŞİM
  var shGen = ss.getSheetByName("Genel_Bilgiler") || ss.insertSheet("Genel_Bilgiler");
  if (shGen.getLastRow() <= 1) {
    if (shGen.getLastRow() === 0) {
      shGen.appendRow(["Anahtar", "Değer", "Açıklama"]);
    }
    [
      ["iban", "TR97 0006 4000 0013 4560 4835 26", "Dernek Banka IBAN"],
      ["bank_name", "Türkiye İş Bankası", "Banka Adı"],
      ["iban_receiver", "1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği", "Hesap Sahibi"],
      ["iban_note", "bağış", "Bağış Açıklaması"],
      ["phone", "0-505-825 10 21", "Dernek Telefon"],
      ["email", "bilgi@1982havacilar.org.tr", "Dernek E-Posta"],
      ["address", "Atıfbey Mah. Lozan Cad. Dış Kapı No:11 B Gaziemir / İzmir", "Dernek Merkezi Adresi"],
      ["derbis_no", "35-087-085", "DERBİS Kütük No"],
      ["tescil_no", "38-087-085", "Tescil No"],
      ["vergi_no", "0012725583", "Vergi No"],
      ["mersis_no", "0001272558300001", "Mersis No"]
    ].forEach(function(row) { shGen.appendRow(row); });
  }

  // 6b. HATIRA ALBÜMÜ
  var shAlbum = ss.getSheetByName(ALBUM_SHEET) || ss.insertSheet(ALBUM_SHEET);
  if (shAlbum.getLastRow() === 0) {
    shAlbum.appendRow(ALBUM_HEADERS);
    shAlbum.getRange("C:C").setNumberFormat("@"); // Yıl yazı olarak kalsın (1980-82 gibi)
    shAlbum.setFrozenRows(1);
  }
  ensureColumns_(shAlbum, ALBUM_HEADERS);
  seedAlbum_(shAlbum);

  // 7. SİLİNENLER (geri alma için)
  var shTrash = ss.getSheetByName("Silinenler") || ss.insertSheet("Silinenler");
  if (shTrash.getLastRow() === 0) {
    shTrash.appendRow(["ID", "Silinme Zamanı", "Tablo", "Kayıt ID", "Başlık", "Veri"]);
  }

  var defaultSheet = ss.getSheetByName("Sheet1") || ss.getSheetByName("Sayfa1");
  if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length > 1) {
    try { ss.deleteSheet(defaultSheet); } catch (e) {}
  }
}

/**
 * Sitedeki 6 faaliyet bölümünde HTML içine sabit yazılmış fotoğraf ve yazıları
 * bir kez "sabit_..." kimlikli kayıtlar olarak Faaliyetler sayfasına aktarır.
 * Böylece panelden düzenlenebilir / silinebilir hale gelirler.
 */
function seedStaticActivities_(sheet) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty("STATIC_ACTS_SEEDED") === "1") return;

  var data = sheet.getDataRange().getValues();
  var headers = data[0].map(function(h) { return String(h).trim(); });
  var hasStatic = data.slice(1).some(function(r) { return String(r[0]).indexOf("sabit_") === 0; });

  if (!hasStatic) {
    var rows = getStaticSeed_().recs.map(function(r) {
      // r: [id, başlık, kategori, özet, büyük-fotoğraf-açıklaması, foto, alt not, sıra]
      var rec = {
        "ID": r[0], "Başlık": r[1], "Kategori": r[2], "Tarih": "", "Özet": r[3],
        "İçerik": r[4], "Fotoğraflar": r[5], "Video": "", "Sıra": r[7],
        "Durum": "Yayınlandı", "Güncellenme": new Date(), "Alt Not": r[6]
      };
      return headers.map(function(h) { return rec[h] !== undefined ? rec[h] : ""; });
    });
    if (rows.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
    }
  }
  props.setProperty("STATIC_ACTS_SEEDED", "1");
}

/** index.html içindeki sabit faaliyet içeriğinin birebir kopyası (ilk aktarım için). */
function getStaticSeed_() {
  var cats = [["egitim", "01", "Eğitime Destek", "Dezavantajlı gruplara, özellikle kız öğrencilerin eğitimine destek olmak amacıyla 2020 yılında başlattığımız proje, TEV (Türk Eğitim Vakfı) işbirliğiyle sürdürülmektedir. İmece usulü topladığımız birikimlerle başladığımız bu yolculukta beşinci yıla ulaşmış bulunmaktayız."], ["afet", "02", "Afet ve Yangın Dayanışması", "6 Şubat 2023 depreminde grubumuz anında organize olarak bölgede çalışan yardım kuruluşlarına maddi destek sağladı. İzmir Büyük Orman yangını sonrası iyileştirme çalışmalarına fidan bağışıyla katkıda bulunduk."], ["yardim", "03", "Nakdi ve Ayni Yardımlar", "Yardıma ihtiyaç duyan kişilere nakdi ve ayni yardımlarda bulunmak derneğimizin temel dayanışma faaliyetleri arasındadır."], ["dayanisma", "04", "Acı Tatlı Günlerde Yanınızdayız", "Üyelerimizin hastane ve cenaze işlemlerinde yanlarında olarak acılarını paylaşmaya çalışıyoruz. Aramızdan ayrılan arkadaşlarımız ve aziz şehitlerimiz için lokma hayrı yapıyoruz."], ["mutlu", "05", "Mutlu Günlerde Birlikteyiz", "Düğün, nişan ve doğum gibi mutlu günlerde üyelerimizin yanında yer alıyor; katılım sağlıyor ya da çiçek gönderiyoruz."], ["kamplar", "06", "Grup Kampları ve Buluşmalar", "Grup kamplarımızı düzenleyerek aramızdaki kardeşlik bağlarını her zaman daha güçlü tutmaya çalışıyoruz. 42. yıl buluşmamız gibi anlamlı etkinliklerle bir araya gelmek bizi güçlü kılıyor."]];
  var recs = [["sabit_egitim_1", "TEV İşbirliği", "Eğitime Destek", "Dezavantajlı kız öğrencilere eğitim bursu desteği", "Türk Eğitim Vakfı (TEV) – Eğitim Bursları Ortağımız", "https://1982havacilar.org.tr/assets/TEV_logo_1240-pyBlhKwQ.jpg", "", 101], ["sabit_yardim_1", "Tekerlekli Sandalye Yardımı", "Nakdi ve Ayni Yardımlar", "Yardıma ihtiyaç duyan kişilere medikal ve ayni destek", "İhtiyaç sahibine tekerlekli sandalye yardımı", "https://1982havacilar.org.tr/assets/tekerlekli-sandalye-D7p82OE6.png", "", 301], ["sabit_dayanisma_1", "20 Şehidimiz", "Acı Tatlı Günlerde Yanınızdayız", "11 Kasım 2025'te şehit olan 20 vatan evladı havacımız. Aziz Ruhları Şad Olsun.", "11 Kasım 2025'te Azerbaycan'dan kalkan ve Gürcistan hava sahasında düşen C-130 nakliye uçağımızda şehit olan 20 vatan evladı havacılarımız. Aziz Ruhları Şad Olsun.", "https://1982havacilar.org.tr/assets/c130-sehitlerimiz-_8RDk8S1.jpg", "", 401], ["sabit_dayanisma_2", "Anma Pankartı", "Acı Tatlı Günlerde Yanınızdayız", "11 Kasım 2025'te düşen C-130 uçağımızda şehit olan 20 havacımız için 19 Kasım 2025'de Gaziemir'de anma ve lokma hayrı pankartımız.", "11 Kasım 2025'te düşen C-130 uçağımızda şehit olan 20 havacımız için 19 Kasım 2025'de Gaziemir'de gerçekleştirdiğimiz anma ve lokma hayrı pankartımız.", "https://1982havacilar.org.tr/assets/c130-anma-afis-DsenL2NK.jpg", "", 402], ["sabit_dayanisma_3", "Lokma Dağıtımı", "Acı Tatlı Günlerde Yanınızdayız", "11 Kasım 2025'te şehit olan 20 vatan evladı havacımız için 19 Kasım 2025'de Gaziemir'de lokma hayrı dağıtımı.", "11 Kasım 2025'te şehit olan 20 vatan evladı havacımız için 19 Kasım 2025'de Gaziemir'de gerçekleştirdiğimiz lokma hayrı dağıtımı.", "https://1982havacilar.org.tr/assets/c130-lokma-dagitim-B_TUBfdP.jpg", "", 403], ["sabit_dayanisma_4", "Gaziemir Anma Alanı", "Acı Tatlı Günlerde Yanınızdayız", "", "Gaziemir Lokma Hayrı ve Anma Alanı", "https://1982havacilar.org.tr/assets/c130-lokma-araci-BwP3_zmh.jpg", "", 404], ["sabit_dayanisma_5", "Anma Töreni", "Acı Tatlı Günlerde Yanınızdayız", "", "Anma Töreni – Dernek Mensuplarımız", "https://1982havacilar.org.tr/assets/anma1-DYTO2U4A.jpg", "", 405], ["sabit_dayanisma_6", "Anma Töreni", "Acı Tatlı Günlerde Yanınızdayız", "", "Anma Töreni – Dernek Mensuplarımız", "https://1982havacilar.org.tr/assets/anma2-n5Y2Jc-1.jpg", "", 406], ["sabit_mutlu_1", "Düğün Töreni", "Mutlu Günlerde Birlikteyiz", "Devremiz Suat ÇETİNKOL’un Oğlu Mert ÇETİNKOL’un 29 Mayıs 2026 tarihinde Narlıdere Dz.K.K. Sosyal Tesislerinde yapılan düğününe katıldık. Mert ve Şengül ÇETİNKOL çiftine ömür boyu mutluluklar dileriz.", "Devremiz Suat ÇETİNKOL’un Oğlu Mert ÇETİNKOL’un 29 Mayıs 2026 tarihinde Narlıdere Dz.K.K. Sosyal Tesislerinde yapılan düğününe katıldık. Mert ve Şengül ÇETİNKOL çiftine ömür boyu mutluluklar dileriz. Not: Mert ÇETİNKOL dernek üyemizdir.", "https://1982havacilar.org.tr/assets/05-Bm7vyeDc.jpg", "Not: Mert ÇETİNKOL dernek üyemizdir.", 501], ["sabit_mutlu_2", "Düğün Töreni", "Mutlu Günlerde Birlikteyiz", "", "Mert & Şengül ÇETİNKOL Düğün Töreni", "https://1982havacilar.org.tr/assets/051-DhVj8Ga-.jpg", "", 502], ["sabit_mutlu_3", "Düğün Töreni", "Mutlu Günlerde Birlikteyiz", "", "Mert & Şengül ÇETİNKOL Düğün Töreni", "https://1982havacilar.org.tr/assets/052-BadNFkYI.jpg", "", 503], ["sabit_mutlu_4", "Düğün Töreni", "Mutlu Günlerde Birlikteyiz", "", "Mert & Şengül ÇETİNKOL Düğün Töreni", "https://1982havacilar.org.tr/assets/053-Be3Gzvxr.jpg", "", 504], ["sabit_mutlu_5", "Düğün Töreni", "Mutlu Günlerde Birlikteyiz", "", "Mert & Şengül ÇETİNKOL Düğün Töreni", "https://1982havacilar.org.tr/assets/054-XFwKdEl6.jpg", "", 505], ["sabit_mutlu_6", "Düğün Töreni", "Mutlu Günlerde Birlikteyiz", "", "Mert & Şengül ÇETİNKOL Düğün Töreni", "https://1982havacilar.org.tr/assets/055-BEzw5kCz.jpg", "", 506], ["sabit_kamplar_1", "42. Yıl Buluşması", "Grup Kampları ve Buluşmalar", "Grup üyelerimizin Gaziemir anıları ve yıllık buluşması", "42. Yıl Buluşmamız", "https://1982havacilar.org.tr/assets/bulusma1-SWEnLWxD.jpg", "", 601], ["sabit_kamplar_2", "Buluşma Anı", "Grup Kampları ve Buluşmalar", "Yıllar süren kardeşlik ve dayanışma bağı", "Buluşma Anı", "https://1982havacilar.org.tr/assets/bulusma2-BSSU39AF.jpg", "", 602]];
  return { cats: cats, recs: recs };
}

// =====================================================================
// YARDIMCILAR
// =====================================================================

function normalizeActivityCategory(category) {
  var value = String(category || "").trim();
  var map = {
    "Afet Dayanışması": "Afet ve Yangın Dayanışması",
    "Medikal & Ayni Yardım": "Nakdi ve Ayni Yardımlar",
    "Şehitlerimizi Anma / Lokma": "Acı Tatlı Günlerde Yanınızdayız",
    "Devre Buluşmaları": "Grup Kampları ve Buluşmalar",
    "Genel Faaliyet": "Mutlu Günlerde Birlikteyiz",
    "01 · Eğitime Destek": "Eğitime Destek",
    "02 · Afet ve Yangın Dayanışması": "Afet ve Yangın Dayanışması",
    "03 · Nakdi ve Ayni Yardımlar": "Nakdi ve Ayni Yardımlar",
    "04 · Acı Tatlı Günlerde Yanınızdayız": "Acı Tatlı Günlerde Yanınızdayız",
    "05 · Mutlu Günlerde Birlikteyiz": "Mutlu Günlerde Birlikteyiz",
    "06 · Grup Kampları ve Buluşmalar": "Grup Kampları ve Buluşmalar"
  };
  return map[value] || value;
}

function parseImageList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(function(u) { return String(u || "").trim(); }).filter(Boolean);
  var str = String(val).trim();
  if (!str) return [];
  if (str.charAt(0) === "[") {
    try {
      var parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map(function(u) { return String(u || "").trim(); }).filter(Boolean);
    } catch (e) {}
  }
  return str.split(/[\n,]+/).map(function(u) { return u.trim(); }).filter(Boolean);
}

function normTr(val) {
  return String(val || "")
    .trim()
    .toLowerCase()
    .replace(/\u0307/g, "")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c");
}

function isDraftStatus_(val) {
  var s = normTr(val);
  return (s === "taslak" || s === "draft" || s === "pasif" || s === "gizli" || s === "hayir");
}

function formatDisplayDate(val) {
  if (!val) return "";
  if (val instanceof Date) {
    try {
      return Utilities.formatDate(val, "GMT+3", "dd.MM.yyyy");
    } catch (e) {
      return val.toString();
    }
  }
  return String(val).trim();
}

function htmlToPlain_(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function clearPublicCache_() {
  try { CacheService.getScriptCache().removeAll(["public_v1", "public_v2", "public_album"]); } catch (e) {}
}

function headerIndex_(headers, names, fallback) {
  var normed = headers.map(normTr);
  for (var n = 0; n < names.length; n++) {
    var ix = normed.indexOf(normTr(names[n]));
    if (ix !== -1) return ix;
  }
  return fallback;
}

// =====================================================================
// SAYFA YAZILARI: sitedeki düzenlenebilir yazı ve fotoğraflar
// (ana sayfa + Üyelik, Tüzük ve Aramızdan Ayrılanlar sayfaları; menü ve alt bilgi tüm sayfalarda ortak)
// [anahtar, bölüm kimliği, bölüm adı, alan adı, tür (text/img), sitedeki asıl yazı, asıl fotoğraf yolu]
// Bu liste sitenin HTML dosyalarındaki data-edit / data-edit-img işaretlerinden üretildi.
// =====================================================================
var PAGE_FIELDS = [
  ["navbar-g1", "navbar", "Üst Menü (tüm sayfalar)", "Menüdeki logo", "img", "", "/assets/logo-dernek-ihmBJWet.jpg"],
  ["navbar-t2", "navbar", "Üst Menü (tüm sayfalar)", "Logo yanındaki yazı (üst)", "text", "1982 Mezunu", ""],
  ["navbar-t3", "navbar", "Üst Menü (tüm sayfalar)", "Logo yanındaki yazı (alt)", "text", "Havacılar Derneği", ""],
  ["navbar-t4", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "Ana Sayfa", ""],
  ["navbar-t5", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "Kurumsal Kimlik", ""],
  ["navbar-t6", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "Biz Kimiz", ""],
  ["navbar-t7", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "Faaliyetlerimiz", ""],
  ["navbar-t8", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "Aramızdan Ayrılanlar", ""],
  ["navbar-t9", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "Üyelik", ""],
  ["navbar-t10", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "Dernek Tüzüğü", ""],
  ["navbar-t11", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "İletişim", ""],
  ["navbar-t12", "navbar", "Üst Menü (tüm sayfalar)", "Menü yazısı", "text", "Albüm", ""],
  ["hero-g1", "hero", "Ana Sayfa · Giriş (Kapak)", "Kapak fotoğrafı (arka plan)", "img", "", "/assets/hero-painting-CFrfykSn.jpg"],
  ["hero-g2", "hero", "Ana Sayfa · Giriş (Kapak)", "Kapaktaki logo", "img", "", "/assets/logo-dernek-ihmBJWet.jpg"],
  ["hero-t3", "hero", "Ana Sayfa · Giriş (Kapak)", "Küçük üst başlık", "text", "Kuruluş 23.12.2024 · Tescil No: 38-087-085", ""],
  ["hero-t4", "hero", "Ana Sayfa · Giriş (Kapak)", "Büyük başlık (1. satır)", "text", "1982 Mezunu Havacılar", ""],
  ["hero-t5", "hero", "Ana Sayfa · Giriş (Kapak)", "Büyük başlık (2. satır)", "text", "Sosyal Yardımlaşma ve Dayanışma Derneği", ""],
  ["hero-t6", "hero", "Ana Sayfa · Giriş (Kapak)", "Paragraf", "text", "1980'li yıllarda Gaziemir'de yolları kesişen, ülkenin dört bir yanında dostluğunu sürdüren ve yaşadığı topluma değer katmaya çalışan bir grubuz.", ""],
  ["hero-t7", "hero", "Ana Sayfa · Giriş (Kapak)", "Düğme yazısı", "text", "Biz Kimiz", ""],
  ["hero-t8", "hero", "Ana Sayfa · Giriş (Kapak)", "Düğme yazısı", "text", "Üyelik Başvurusu", ""],
  ["hero-t9", "hero", "Ana Sayfa · Giriş (Kapak)", "Aşağı ok yazısı", "text", "Aşağı Kaydır", ""],
  ["institutional-identity-t1", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Bölüm başlığı", "text", "Kurumsal Kimlik Bilgileri", ""],
  ["institutional-identity-t2", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Başlık altındaki yazı", "text", "T.C. İçişleri Bakanlığı Sivil Toplumla İlişkiler Genel Müdürlüğü Tescilli Resmi STK", ""],
  ["institutional-identity-t3", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Belge düğmesi", "text", "Dernek Kayıt Belgesi", ""],
  ["institutional-identity-t4", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Belge düğmesi", "text", "Güncel Tüzük", ""],
  ["institutional-identity-t5", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Bilgi başlığı", "text", "Tescil No", ""],
  ["institutional-identity-t6", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Tescil No (bilgi)", "text", "38-087-085", ""],
  ["institutional-identity-t7", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Bilgi başlığı", "text", "DERBİS Kütük No", ""],
  ["institutional-identity-t8", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "DERBİS Kütük No (bilgi)", "text", "35-087-085", ""],
  ["institutional-identity-t9", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Bilgi başlığı", "text", "Vergi / Charity ID", ""],
  ["institutional-identity-t10", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Vergi / Charity ID (bilgi)", "text", "0012725583", ""],
  ["institutional-identity-t11", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Bilgi başlığı", "text", "Kuruluş Tarihi", ""],
  ["institutional-identity-t12", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Kuruluş Tarihi (bilgi)", "text", "23 Aralık 2024", ""],
  ["institutional-identity-t13", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Kutu başlığı", "text", "Merkez Adresi", ""],
  ["institutional-identity-t14", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Adres", "text", "Atıfbey Mah. Lozan Cad. Dış Kapı No:11 B, Gaziemir / İzmir", ""],
  ["institutional-identity-t15", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Alan adı satırı", "text", "**Resmi Alan Adı:** 1982havacilar.org.tr", ""],
  ["institutional-identity-t16", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Kutu başlığı", "text", "Misyonumuz", ""],
  ["institutional-identity-t17", "institutional-identity", "Ana Sayfa · Kurumsal Kimlik", "Misyon yazısı", "text", "Atatürk ilke ve devrimleri ışığında, mezunlarımız arasında sosyal ve kültürel yardımlaşmayı güçlendirmek, eğitime ve topluma değer katmaktır.", ""],
  ["about-t1", "about", "Ana Sayfa · Biz Kimiz", "Küçük üst başlık", "text", "Biz kimiz", ""],
  ["about-t2", "about", "Ana Sayfa · Biz Kimiz", "Bölüm başlığı", "text", "Gaziemir'de başlayan dostluk, bugün bir dernek çatısı altında", ""],
  ["about-t3", "about", "Ana Sayfa · Biz Kimiz", "Paragraf", "text", "1980'li yıllarda Gaziemir'de yolları kesişen, eğitimleri sonrasında ülkenin çeşitli noktalarında dostluklarını devam ettiren ve aynı amaç için uzun yıllar çalıştıktan sonra emeklilik döneminde bir araya gelen bir grubuz. Aramızdaki iletişimi kaybetmemeye çalışırken, yaşadığımız topluma değer katmaya çalışıyoruz.", ""],
  ["about-t4", "about", "Ana Sayfa · Biz Kimiz", "Bilgi başlığı", "text", "Dernek adı", ""],
  ["about-t5", "about", "Ana Sayfa · Biz Kimiz", "Dernek adı (bilgi)", "text", "1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği", ""],
  ["about-t6", "about", "Ana Sayfa · Biz Kimiz", "Bilgi başlığı", "text", "Kuruluş", ""],
  ["about-t7", "about", "Ana Sayfa · Biz Kimiz", "Kuruluş (bilgi)", "text", "23.12.2024 · Tescil No: 38-087-085", ""],
  ["about-t8", "about", "Ana Sayfa · Biz Kimiz", "Bilgi başlığı", "text", "Merkez", ""],
  ["about-t9", "about", "Ana Sayfa · Biz Kimiz", "Merkez (bilgi)", "text", "Atıf Bey Mh. Lozan Cd. No: 11, Gaziemir / İzmir", ""],
  ["about-t10", "about", "Ana Sayfa · Biz Kimiz", "Bilgi başlığı", "text", "Temsilcilikler", ""],
  ["about-t11", "about", "Ana Sayfa · Biz Kimiz", "Temsilcilikler (bilgi)", "text", "Şube açılmayacaktır. Başta Ankara, İstanbul, Eskişehir ve Antalya olmak üzere ihtiyaç duyuldukça temsilcilik açılabilecektir.", ""],
  ["about-g12", "about", "Ana Sayfa · Biz Kimiz", "Büyük fotoğraf", "img", "", "/assets/grup-eski-DnIVq0DX.png"],
  ["about-t13", "about", "Ana Sayfa · Biz Kimiz", "Fotoğraf altı yazısı", "text", "Gaziemir yılları", ""],
  ["about-g14", "about", "Ana Sayfa · Biz Kimiz", "Küçük fotoğraf", "img", "", "/assets/iki-kisi-BhL5wv4j.jpg"],
  ["about-t15", "about", "Ana Sayfa · Biz Kimiz", "Fotoğraf altı yazısı", "text", "Eski dostluklar", ""],
  ["about-t16", "about", "Ana Sayfa · Biz Kimiz", "Başlık", "text", "Derneğimize Üye Olun", ""],
  ["about-t17", "about", "Ana Sayfa · Biz Kimiz", "Paragraf", "text", "Derneğimize katılarak mezunlarımız arasındaki dayanışmanın ve birlikteliğin bir parçası olabilirsiniz. Üyeliğe kabul için iki mevcut üyenin önerisi gereklidir.", ""],
  ["about-t18", "about", "Ana Sayfa · Biz Kimiz", "Düğme yazısı", "text", "Üyelik Başvurusu", ""],
  ["about-t19", "about", "Ana Sayfa · Biz Kimiz", "Başlık", "text", "Dernek Tüzüğümüz", ""],
  ["about-t20", "about", "Ana Sayfa · Biz Kimiz", "Paragraf", "text", "Sivil Toplumla İlişkiler Müdürlüğü onaylı güncel tüzüğümüze ulaşabilirsiniz.", ""],
  ["about-t21", "about", "Ana Sayfa · Biz Kimiz", "Düğme yazısı", "text", "Tüzüğü Görüntüle", ""],
  ["about-t22", "about", "Ana Sayfa · Biz Kimiz", "Düğme yazısı", "text", "İndir", ""],
  ["about-t23", "about", "Ana Sayfa · Biz Kimiz", "Albüm bağlantısı: başlık", "text", "Hatıra Albümü", ""],
  ["about-t24", "about", "Ana Sayfa · Biz Kimiz", "Albüm bağlantısı: yazı", "text", "Albüme göz atın, anılarınızı yâd etmek için tıklayın", ""],
  ["purpose-t1", "purpose", "Ana Sayfa · Amacımız", "Bölüm başlığı", "text", "Amacımız", ""],
  ["purpose-t2", "purpose", "Ana Sayfa · Amacımız", "Başlık altındaki yazı", "text", "Derneğimiz neden kuruldu?", ""],
  ["purpose-t3", "purpose", "Ana Sayfa · Amacımız", "Alıntı (büyük yazı)", "text", "Atatürk ilke ve inkılaplarına, laik ve demokratik Cumhuriyet değerlerine daima ve her koşulda sahip çıkan; bilimselliği, çağdaşlığı ve hukukun üstünlüğünü esas alan bir Sivil Toplum Kuruluşu olarak.", ""],
  ["purpose-t4", "purpose", "Ana Sayfa · Amacımız", "Başlık", "text", "Üyeler arası bağ", ""],
  ["purpose-t5", "purpose", "Ana Sayfa · Amacımız", "Paragraf", "text", "Üyelerimiz arasındaki irtibatı sağlamak, sevgi ve saygı bağlarını güçlendirmek.", ""],
  ["purpose-t6", "purpose", "Ana Sayfa · Amacımız", "Başlık", "text", "Yardımlaşma ve dayanışma", ""],
  ["purpose-t7", "purpose", "Ana Sayfa · Amacımız", "Paragraf", "text", "Sosyal, kültürel, eğitim ve sağlık başta olmak üzere ihtiyaç duyulan alanlarda yardımlaşma, dayanışma ve işbirliği imkânlarını artırmak.", ""],
  ["purpose-t8", "purpose", "Ana Sayfa · Amacımız", "Başlık", "text", "Sivil toplum faaliyetleri", ""],
  ["purpose-t9", "purpose", "Ana Sayfa · Amacımız", "Paragraf", "text", "Sivil toplum faaliyetlerinin etkinleştirilmesini ve geliştirilmesini sağlamak; bu konuda çalışan kişi ve kuruluşlara destek vermek.", ""],
  ["activities-t1", "activities", "Ana Sayfa · Faaliyetlerimiz (bölüm başlığı)", "Küçük üst başlık", "text", "Neler yapıyoruz", ""],
  ["activities-t2", "activities", "Ana Sayfa · Faaliyetlerimiz (bölüm başlığı)", "Bölüm başlığı", "text", "Faaliyetlerimiz", ""],
  ["activities-t3", "activities", "Ana Sayfa · Faaliyetlerimiz (bölüm başlığı)", "Başlık altındaki yazı", "text", "Topluma katkı, üyelerimize destek.", ""],
  ["management-t1", "management", "Ana Sayfa · Yönetim & Denetim (başlıklar)", "Bölüm başlığı", "text", "Yönetim & Denetim", ""],
  ["management-t2", "management", "Ana Sayfa · Yönetim & Denetim (başlıklar)", "Başlık altındaki yazı", "text", "Kurucularımız, Yönetim Kurulumuz ve Denetim Kurulumuz", ""],
  ["management-t3", "management", "Ana Sayfa · Yönetim & Denetim (başlıklar)", "Başlık", "text", "Kurucu Üyeler", ""],
  ["management-t4", "management", "Ana Sayfa · Yönetim & Denetim (başlıklar)", "Başlık", "text", "Yönetim Kurulu", ""],
  ["management-t5", "management", "Ana Sayfa · Yönetim & Denetim (başlıklar)", "Başlık", "text", "Denetim Kurulu", ""],
  ["history-t1", "history", "Ana Sayfa · Tarihçemiz", "Bölüm başlığı", "text", "Tarihçemiz", ""],
  ["history-t2", "history", "Ana Sayfa · Tarihçemiz", "Başlık altındaki yazı", "text", "Yıllar içinde büyüyen bir dostluk", ""],
  ["history-g3", "history", "Ana Sayfa · Tarihçemiz", "Tarihçe fotoğrafı", "img", "", "/assets/ali-savas-nWY9rQdo.png"],
  ["history-t4", "history", "Ana Sayfa · Tarihçemiz", "Paragraf", "text", "Emeklilik yaşamlarına ilk adımlarını attıkları 2005 yılından itibaren yıllık toplantılar ile bir araya gelen grubumuz, ilerleyen yıllarda toplantı sıklıklarını artırmıştır.", ""],
  ["history-t5", "history", "Ana Sayfa · Tarihçemiz", "Paragraf", "text", "2015'lerden sonra grubun emekli sayısındaki artış, artık bir sivil toplum kuruluşu gibi düşünerek hareket etmenin yararlı olacağı kanısına varmasına yol açmıştır.", ""],
  ["history-t6", "history", "Ana Sayfa · Tarihçemiz", "Paragraf", "text", "Bu yolculukta merhum **Ali SAVAŞ** devremizin öncülüğünü saygıyla anıyoruz.", ""],
  ["donation-t1", "donation", "Ana Sayfa · Bağış", "Küçük üst başlık", "text", "Bağış ve destek", ""],
  ["donation-t2", "donation", "Ana Sayfa · Bağış", "Bölüm başlığı", "text", "Çalışmalarımıza destek olun", ""],
  ["donation-t3", "donation", "Ana Sayfa · Bağış", "Paragraf", "text", "Faaliyetlerimize destek olmak için bağışlarınızı bekliyoruz. Çalışmalarımıza destek olmak istediğiniz her an bağışlarınızı aşağıdaki hesabımıza, açıklama kısmına **bağış** yazarak yollayabilirsiniz.", ""],
  ["donation-t4", "donation", "Ana Sayfa · Bağış", "Banka şubesi", "text", "Gıda Çarşısı Şubesi / İzmir", ""],
  ["donation-t5", "donation", "Ana Sayfa · Bağış", "Bilgi başlığı", "text", "Hesap adı", ""],
  ["donation-t6", "donation", "Ana Sayfa · Bağış", "Hesap adı (bilgi)", "text", "1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği", ""],
  ["donation-t7", "donation", "Ana Sayfa · Bağış", "Bilgi başlığı", "text", "IBAN", ""],
  ["donation-t8", "donation", "Ana Sayfa · Bağış", "Bilgi başlığı", "text", "Açıklama", ""],
  ["donation-t9", "donation", "Ana Sayfa · Bağış", "Açıklama (bilgi)", "text", "Lütfen havale açıklamasına **\"bağış\"** yazınız.", ""],
  ["contact-t1", "contact", "Ana Sayfa · İletişim", "Küçük üst başlık", "text", "İletişim", ""],
  ["contact-t2", "contact", "Ana Sayfa · İletişim", "Bölüm başlığı", "text", "Bize ulaşın", ""],
  ["contact-t3", "contact", "Ana Sayfa · İletişim", "Paragraf", "text", "Üyelik ve derneğimiz hakkında bilgi almak için bizimle iletişime geçebilirsiniz.", ""],
  ["contact-t4", "contact", "Ana Sayfa · İletişim", "Telefon kutusu başlığı", "text", "Telefonla ulaşın", ""],
  ["contact-t5", "contact", "Ana Sayfa · İletişim", "Düğme yazısı", "text", "Hemen arayın", ""],
  ["contact-t6", "contact", "Ana Sayfa · İletişim", "E-posta kutusu başlığı", "text", "E-posta ile ulaşın", ""],
  ["contact-t7", "contact", "Ana Sayfa · İletişim", "Bilgi başlığı", "text", "Telefon", ""],
  ["contact-t8", "contact", "Ana Sayfa · İletişim", "Bilgi başlığı", "text", "E-posta", ""],
  ["contact-t9", "contact", "Ana Sayfa · İletişim", "Bilgi başlığı", "text", "Adres", ""],
  ["contact-t10", "contact", "Ana Sayfa · İletişim", "Adres (bilgi)", "text", "Atıfbey Mah. Lozan Cad. Dış Kapı No:11 B\nGaziemir / İzmir / Türkiye", ""],
  ["contact-t11", "contact", "Ana Sayfa · İletişim", "Bilgi başlığı", "text", "Tescil No", ""],
  ["contact-t12", "contact", "Ana Sayfa · İletişim", "Tescil No (bilgi)", "text", "38-087-085", ""],
  ["contact-t13", "contact", "Ana Sayfa · İletişim", "Bilgi başlığı", "text", "DERBİS Kütük No", ""],
  ["contact-t14", "contact", "Ana Sayfa · İletişim", "DERBİS Kütük No (bilgi)", "text", "35-087-085", ""],
  ["contact-t15", "contact", "Ana Sayfa · İletişim", "Bilgi başlığı", "text", "Vergi Numarası", ""],
  ["contact-t16", "contact", "Ana Sayfa · İletişim", "Vergi Numarası (bilgi)", "text", "0012725583", ""],
  ["contact-t17", "contact", "Ana Sayfa · İletişim", "Bilgi başlığı", "text", "Mersis No", ""],
  ["contact-t18", "contact", "Ana Sayfa · İletişim", "Mersis No (bilgi)", "text", "0001272558300001", ""],
  ["contact-t19", "contact", "Ana Sayfa · İletişim", "Bilgi başlığı", "text", "Kuruluş tarihi", ""],
  ["contact-t20", "contact", "Ana Sayfa · İletişim", "Kuruluş tarihi (bilgi)", "text", "23 Aralık 2024", ""],
  ["footer-g1", "footer", "Alt Bilgi (tüm sayfalar)", "Alt bilgideki logo", "img", "", "/assets/logo-dernek-ihmBJWet.jpg"],
  ["footer-t2", "footer", "Alt Bilgi (tüm sayfalar)", "Dernek adı", "text", "1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği", ""],
  ["footer-t3", "footer", "Alt Bilgi (tüm sayfalar)", "Dernek adı altındaki yazı", "text", "Tescil No: 38-087-085 · Kuruluş: 23.12.2024", ""],
  ["footer-t4", "footer", "Alt Bilgi (tüm sayfalar)", "Paragraf", "text", "Havacılık ruhu, kardeşlik bağı ve toplumsal sorumlulukla kurulan derneğimize hoş geldiniz.", ""],
  ["footer-t5", "footer", "Alt Bilgi (tüm sayfalar)", "Paragraf", "text", "Vatan · Kardeşlik · Laiklik · Cumhuriyet · Havacılık · Eğitim", ""],
  ["footer-t6", "footer", "Alt Bilgi (tüm sayfalar)", "Künye başlığı", "text", "Kurumsal Künye", ""],
  ["footer-t7", "footer", "Alt Bilgi (tüm sayfalar)", "Bilgi başlığı", "text", "DERBİS Kütük No", ""],
  ["footer-t8", "footer", "Alt Bilgi (tüm sayfalar)", "DERBİS Kütük No (bilgi)", "text", "35-087-085", ""],
  ["footer-t9", "footer", "Alt Bilgi (tüm sayfalar)", "Bilgi başlığı", "text", "Tescil No", ""],
  ["footer-t10", "footer", "Alt Bilgi (tüm sayfalar)", "Tescil No (bilgi)", "text", "38-087-085", ""],
  ["footer-t11", "footer", "Alt Bilgi (tüm sayfalar)", "Bilgi başlığı", "text", "Vergi No", ""],
  ["footer-t12", "footer", "Alt Bilgi (tüm sayfalar)", "Vergi No (bilgi)", "text", "0012725583", ""],
  ["footer-t13", "footer", "Alt Bilgi (tüm sayfalar)", "Bilgi başlığı", "text", "Mersis No", ""],
  ["footer-t14", "footer", "Alt Bilgi (tüm sayfalar)", "Mersis No (bilgi)", "text", "0001272558300001", ""],
  ["footer-t15", "footer", "Alt Bilgi (tüm sayfalar)", "Paragraf", "text", "**1982havacilar.org.tr** alan adı, 1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği tüzel kişiliğine ait resmi ve birincil web sitesidir.", ""],
  ["footer-t16", "footer", "Alt Bilgi (tüm sayfalar)", "Başlık", "text", "Hızlı Erişim", ""],
  ["footer-t17", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "Ana Sayfa", ""],
  ["footer-t18", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "Kurumsal Kimlik", ""],
  ["footer-t19", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "Biz Kimiz", ""],
  ["footer-t20", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "Faaliyetlerimiz", ""],
  ["footer-t21", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "Aramızdan Ayrılanlar", ""],
  ["footer-t22", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "Üyelik", ""],
  ["footer-t23", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "Dernek Tüzüğü", ""],
  ["footer-t24", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "İletişim", ""],
  ["footer-t25", "footer", "Alt Bilgi (tüm sayfalar)", "Başlık", "text", "İletişim", ""],
  ["footer-t26", "footer", "Alt Bilgi (tüm sayfalar)", "Adres", "text", "Atıfbey Mah. Lozan Cad. Dış Kapı No:11 B\nGaziemir / İzmir", ""],
  ["footer-t27", "footer", "Alt Bilgi (tüm sayfalar)", "IBAN satırı", "text", "IBAN: TR97 0006 4000 0013 4560 4835 26", ""],
  ["footer-t28", "footer", "Alt Bilgi (tüm sayfalar)", "IBAN altındaki küçük yazı", "text", "Açıklama: \"bağış\"", ""],
  ["footer-g29", "footer", "Alt Bilgi (tüm sayfalar)", "Atatürk fotoğrafı", "img", "", "/assets/ataturk-971KkGIE.jpg"],
  ["footer-t30", "footer", "Alt Bilgi (tüm sayfalar)", "Fotoğraf altı yazısı", "text", "Mustafa Kemal Atatürk", ""],
  ["footer-t31", "footer", "Alt Bilgi (tüm sayfalar)", "Fotoğraf altı küçük yazı", "text", "1881 – 1938", ""],
  ["footer-t32", "footer", "Alt Bilgi (tüm sayfalar)", "En alttaki telif yazısı", "text", "© 2024-2025 1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği. Tüm hakları saklıdır.", ""],
  ["footer-t33", "footer", "Alt Bilgi (tüm sayfalar)", "En alttaki yazı", "text", "Vatan Sağolsun", ""],
  ["footer-t34", "footer", "Alt Bilgi (tüm sayfalar)", "Menü yazısı", "text", "Albüm", ""],
  ["uyelik-t1", "uyelik", "Üyelik Sayfası", "Küçük üst başlık", "text", "Katılım", ""],
  ["uyelik-t2", "uyelik", "Üyelik Sayfası", "Sayfa başlığı", "text", "Derneğimize Üyelik", ""],
  ["uyelik-t3", "uyelik", "Üyelik Sayfası", "Sayfa başlığı altındaki yazı", "text", "1982 Mezunu Havacılar Derneği üyelik koşulları ve resmi başvuru süreci hakkında bilgi alabilirsiniz.", ""],
  ["uyelik-t4", "uyelik", "Üyelik Sayfası", "Başlık", "text", "Üyelik Koşulları", ""],
  ["uyelik-t5", "uyelik", "Üyelik Sayfası", "Başlık altındaki yazı", "text", "Başvuru öncesinde aşağıdaki bilgileri dikkatle okuyunuz.", ""],
  ["uyelik-t6", "uyelik", "Üyelik Sayfası", "Koşul 1", "text", "Üyelik başvuruları dernek tüzüğü ve ilgili mevzuat kapsamında değerlendirilir.", ""],
  ["uyelik-t7", "uyelik", "Üyelik Sayfası", "Koşul 2", "text", "Üyeliğe kabul edilmesinde yarar görülen kişilerin başvuruları değerlendirmeye alınır.", ""],
  ["uyelik-t8", "uyelik", "Üyelik Sayfası", "Koşul 3", "text", "**Üyeliğe kabul için mevcut iki dernek üyesinin önerisi gereklidir.**", ""],
  ["uyelik-t9", "uyelik", "Üyelik Sayfası", "Koşul 4", "text", "Resmi üyelik başvurusu için **ıslak imzalı** üyelik kayıt formunun teslim edilmesi zorunludur.", ""],
  ["uyelik-t10", "uyelik", "Üyelik Sayfası", "Başlık", "text", "Resmi Üyelik Kayıt Formu", ""],
  ["uyelik-t11", "uyelik", "Üyelik Sayfası", "Paragraf", "text", "Derneğimize üyelik başvurunuzu tamamlamak için resmi kayıt formunu indirerek eksiksiz doldurmanız ve ıslak imzanızla derneğimize teslim etmeniz gerekmektedir.", ""],
  ["uyelik-t12", "uyelik", "Üyelik Sayfası", "Önemli notu kutusu", "text", "**Önemli:** Online bilgilendirme veya e-posta yoluyla iletişim kurulması resmi üyelik işlemini tamamlamaz. Resmi başvuru için imzalı kayıt formunun derneğe teslim edilmesi zorunludur.", ""],
  ["uyelik-t13", "uyelik", "Üyelik Sayfası", "Düğme yazısı", "text", "Resmi Üyelik Kayıt Formunu İndir", ""],
  ["uyelik-t14", "uyelik", "Üyelik Sayfası", "Alt başlık", "text", "Üyelik Hakkında İletişim", ""],
  ["uyelik-t15", "uyelik", "Üyelik Sayfası", "Paragraf", "text", "Üyelik süreci ve başvuru koşulları hakkında sorularınız için bizimle e-posta yoluyla iletişime geçebilirsiniz.", ""],
  ["tuzuk-t1", "tuzuk", "Tüzük Sayfası", "Küçük üst başlık", "text", "Resmi Belgeler", ""],
  ["tuzuk-t2", "tuzuk", "Tüzük Sayfası", "Sayfa başlığı", "text", "Dernek Tüzüğü", ""],
  ["tuzuk-t3", "tuzuk", "Tüzük Sayfası", "Sayfa başlığı altındaki yazı", "text", "1982 Mezunu Havacılar Derneği'nin Sivil Toplumla İlişkiler Müdürlüğü onaylı güncel tüzüğüne buradan ulaşabilirsiniz.", ""],
  ["tuzuk-t4", "tuzuk", "Tüzük Sayfası", "Başlık", "text", "Sivil Toplumla İlişkiler Müdürlüğü Onaylı Güncel Tüzük", ""],
  ["tuzuk-t5", "tuzuk", "Tüzük Sayfası", "Paragraf", "text", "Aşağıda görüntüleyebileceğiniz tüzük, ilgili makam tarafından onaylanmış güncel sürümdür. Tüzüğü bilgisayarınıza indirmek veya yeni sekmede açmak için aşağıdaki butonları kullanabilirsiniz.", ""],
  ["tuzuk-t6", "tuzuk", "Tüzük Sayfası", "Düğme yazısı", "text", "Tüzüğü İndir", ""],
  ["tuzuk-t7", "tuzuk", "Tüzük Sayfası", "Düğme yazısı", "text", "Yeni Sekmede Aç", ""],
  ["tuzuk-t8", "tuzuk", "Tüzük Sayfası", "Alt not (e-posta adresinden önceki kısım)", "text", "Tüzük içeriğine ilişkin soru ve görüşleriniz için lütfen", ""],
  ["tuzuk-t9", "tuzuk", "Tüzük Sayfası", "Alt not (e-posta adresinden sonraki kısım)", "text", "adresi ile iletişime geçiniz.", ""],
  ["vefat-t1", "vefat", "Aramızdan Ayrılanlar Sayfası", "Küçük üst başlık", "text", "Saygı ve Rahmetle", ""],
  ["vefat-t2", "vefat", "Aramızdan Ayrılanlar Sayfası", "Sayfa başlığı", "text", "Aramızdan Ayrılanlar", ""],
  ["vefat-t3", "vefat", "Aramızdan Ayrılanlar Sayfası", "Sayfa başlığı altındaki yazı", "text", "Derneğimizin değerli mensuplarını saygı, rahmet ve minnetle anıyoruz. Aramızdan ayrılan mezunlarımızın hatıralarını yaşatmak amacıyla hazırlanan bu bölümde kendilerine ait bilgiler yer almaktadır.", ""],
  ["vefat-t4", "vefat", "Aramızdan Ayrılanlar Sayfası", "Şehit anma: küçük üst başlık", "text", "AZİZ ŞEHİDİMİZİN ANISINA", ""],
  ["vefat-t5", "vefat", "Aramızdan Ayrılanlar Sayfası", "Şehit anma: ad soyad", "text", "Hüseyin KUTLU", ""],
  ["vefat-t6", "vefat", "Aramızdan Ayrılanlar Sayfası", "Şehit anma: rütbe", "text", "Hv.Slh.Müht.Asb.Bçvş.", ""],
  ["vefat-t7", "vefat", "Aramızdan Ayrılanlar Sayfası", "Bilgi başlığı", "text", "Sicil Numarası", ""],
  ["vefat-t8", "vefat", "Aramızdan Ayrılanlar Sayfası", "Sicil Numarası (bilgi)", "text", "1982-L-16", ""],
  ["vefat-t9", "vefat", "Aramızdan Ayrılanlar Sayfası", "Bilgi başlığı", "text", "Şehadet Tarihi", ""],
  ["vefat-t10", "vefat", "Aramızdan Ayrılanlar Sayfası", "Şehadet Tarihi (bilgi)", "text", "22 Eylül 1999", ""],
  ["vefat-t11", "vefat", "Aramızdan Ayrılanlar Sayfası", "Bilgi başlığı", "text", "Görev Yeri", ""],
  ["vefat-t12", "vefat", "Aramızdan Ayrılanlar Sayfası", "Görev Yeri (bilgi)", "text", "Kosova (KFOR Barış Gücü)", ""],
  ["vefat-t13", "vefat", "Aramızdan Ayrılanlar Sayfası", "Bilgi başlığı", "text", "Ebedi İstirahatgâh", ""],
  ["vefat-t14", "vefat", "Aramızdan Ayrılanlar Sayfası", "Ebedi İstirahatgâh (bilgi)", "text", "Eskişehir", ""],
  ["vefat-t15", "vefat", "Aramızdan Ayrılanlar Sayfası", "Şehit anma: anma yazısı", "text", "1999 yılında Kosova’da görev esnasında şehadet mertebesine erişen 1982 devremiz **Hv.Slh.Müht.Asb.Bçvş. Hüseyin KUTLU**’yu sonsuz saygı, rahmet ve minnetle anıyoruz. Aziz vatanımız ve görev uğruna verdiği fedakârlık hafızamızda daima yaşayacaktır.", ""],
  ["vefat-t16", "vefat", "Aramızdan Ayrılanlar Sayfası", "Düğme yazısı", "text", "Kosova Şehitleri Anma Haberi (Anadolu Ajansı)", ""],
  ["vefat-t17", "vefat", "Aramızdan Ayrılanlar Sayfası", "Düğme yazısı", "text", "NATO KFOR Resmi Anma Haberi (JFC Naples)", ""],
  ["vefat-t18", "vefat", "Aramızdan Ayrılanlar Sayfası", "Liste etiketi", "text", "VEFAT EDENLER", ""],
  ["vefat-t19", "vefat", "Aramızdan Ayrılanlar Sayfası", "Başlık", "text", "Vefat Eden Mensuplarımız", ""],
  ["vefat-t20", "vefat", "Aramızdan Ayrılanlar Sayfası", "Başlık altındaki yazı", "text", "Aramızdan ayrılan 1982 mezunu havacı mensuplarımızı saygı ve rahmetle anıyoruz.", ""],
  ["vefat-t21", "vefat", "Aramızdan Ayrılanlar Sayfası", "Tablo sütun başlığı", "text", "Adı", ""],
  ["vefat-t22", "vefat", "Aramızdan Ayrılanlar Sayfası", "Tablo sütun başlığı", "text", "Soyadı", ""],
  ["vefat-t23", "vefat", "Aramızdan Ayrılanlar Sayfası", "Tablo sütun başlığı", "text", "Sicil No", ""],
  ["vefat-t24", "vefat", "Aramızdan Ayrılanlar Sayfası", "Tablo sütun başlığı", "text", "Ayrıldığı Tarih", ""],
  ["vefat-t25", "vefat", "Aramızdan Ayrılanlar Sayfası", "Tablo sütun başlığı", "text", "Vefat Tarihi", ""],
  ["vefat-t26", "vefat", "Aramızdan Ayrılanlar Sayfası", "Tablo sütun başlığı", "text", "Defin Yeri", ""],
  ["vefat-t27", "vefat", "Aramızdan Ayrılanlar Sayfası", "Tablo sütun başlığı", "text", "Not", ""],
  ["vefat-t28", "vefat", "Aramızdan Ayrılanlar Sayfası", "Aramada sonuç yoksa çıkan yazı", "text", "Aramanızla eşleşen kayıt bulunamadı.", ""],
  ["vefat-t29", "vefat", "Aramızdan Ayrılanlar Sayfası", "Alt başlık", "text", "Vefat Bildirimi", ""],
  ["vefat-t30", "vefat", "Aramızdan Ayrılanlar Sayfası", "Vefat bildirimi yazısı", "text", "Listede yer almayan vefat bilgileri, eksik veya güncellenmesi gereken kayıtlar için derneğimizle iletişime geçebilirsiniz. Bildirimlerinizi aşağıdaki e-posta adresine iletebilirsiniz.", ""],
  ["album-t1", "album", "Hatıra Albümü Sayfası", "Küçük üst başlık", "text", "Hatıra Albümü", ""],
  ["album-t2", "album", "Hatıra Albümü Sayfası", "Sayfa başlığı", "text", "Gaziemir'den bugüne ortak hafızamız", ""],
  ["album-t3", "album", "Hatıra Albümü Sayfası", "Başlığın yanındaki yazı", "text", "Arkadaşlarımızın sandıklarından, albümlerinden çıkan fotoğraflar. Her karede bir isim, bir yıl, bir hikâye.", ""],
  ["album-t4", "album", "Hatıra Albümü Sayfası", "Alttaki kutu: başlık", "text", "Sizin de eski bir fotoğrafınız var mı?", ""],
  ["album-t5", "album", "Hatıra Albümü Sayfası", "Alttaki kutu: yazı", "text", "Fotoğrafı bilgi@1982havacilar.org.tr adresine e-postayla gönderin; yılını ve karedeki arkadaşların isimlerini de yazarsanız albüme ekleyelim.", ""],
  ["album-t6", "album", "Hatıra Albümü Sayfası", "Alttaki kutu: düğme yazısı", "text", "Fotoğraf Gönder", ""],
  ["album-t7", "album", "Hatıra Albümü Sayfası", "Albüm boşken çıkan yazı", "text", "Albüme henüz fotoğraf eklenmedi. İlk fotoğrafı siz gönderin!", ""],
  ["album-t8", "album", "Hatıra Albümü Sayfası", "Daha fazla düğmesi", "text", "Daha fazla fotoğraf göster", ""]
];

var PAGE_TEXT_SHEET = "Sayfa_Yazilari";

function getPageTextSheet_(ss) {
  var sh = ss.getSheetByName(PAGE_TEXT_SHEET);
  if (!sh) {
    sh = ss.insertSheet(PAGE_TEXT_SHEET);
    sh.appendRow(["Anahtar", "Bölüm", "Alan", "Metin", "Güncellenme"]);
    sh.getRange("A:D").setNumberFormat("@");
    sh.setFrozenRows(1);
  }
  return sh;
}

function getPageFieldMap_() {
  var map = {};
  PAGE_FIELDS.forEach(function(f) { map[f[0]] = f; });
  return map;
}

/** Panelden değiştirilmiş yazılar: { anahtar: yazı } */
function getPageTextsMap_(ss) {
  var sh = ss.getSheetByName(PAGE_TEXT_SHEET);
  var out = {};
  if (!sh || sh.getLastRow() <= 1) return out;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues();
  vals.forEach(function(r) {
    var key = String(r[0] || "").trim();
    var val = String(r[3] == null ? "" : r[3]).trim();
    if (key && val) out[key] = val;
  });
  return out;
}

/**
 * Sayfa yazılarını kaydeder. changes = { anahtar: yeni yazı }.
 * Boş bırakılan ya da sitedeki asıl haline döndürülen alan e-tablodan silinir (site asıl halini gösterir).
 */
function savePageTexts(changes, token) {
  if (!isValidSession_(token)) return authError_();
  if (!changes || typeof changes !== "object") return JSON.stringify({ status: "error", message: "Kaydedilecek değişiklik yok." });

  return withLock_(function() {
    var ss = getSpreadsheet();
    var sh = getPageTextSheet_(ss);
    var fields = getPageFieldMap_();
    var data = sh.getDataRange().getValues();
    var rowOf = {};
    for (var i = 1; i < data.length; i++) {
      var k = String(data[i][0] || "").trim();
      if (k) rowOf[k] = i + 1;
    }

    // Önce kontrol: hatalı bir alan varsa hiçbir şey yazılmaz
    var clean = {};
    var problems = [];
    Object.keys(changes).forEach(function(key) {
      var f = fields[key];
      if (!f) return;
      var val = String(changes[key] == null ? "" : changes[key]).replace(/\r\n?/g, "\n").trim();
      if (val.length > 5000) problems.push("\"" + f[3] + "\" çok uzun (en fazla 5000 karakter).");
      else if (f[4] === "img" && val && !/^https:\/\//i.test(val)) problems.push("Fotoğraf adresi https:// ile başlamalı.");
      else clean[key] = val;
    });
    if (problems.length) return JSON.stringify({ status: "error", message: problems.join(" ") });

    var toDelete = [];
    Object.keys(clean).forEach(function(key) {
      var f = fields[key];
      var val = clean[key];
      var isDefault = !val || (f[4] !== "img" && val === f[5]);
      if (isDefault) {
        if (rowOf[key]) toDelete.push(rowOf[key]);
        return;
      }
      var row = rowOf[key];
      if (!row) { row = sh.getLastRow() + 1; rowOf[key] = row; }
      var rng = sh.getRange(row, 1, 1, 4);
      rng.setNumberFormat("@");
      rng.setValues([[key, f[2], f[3], val]]);
      sh.getRange(row, 5).setValue(new Date());
    });

    toDelete.sort(function(a, b) { return b - a; }).forEach(function(r) { sh.deleteRow(r); });

    SpreadsheetApp.flush();
    clearPublicCache_();
    return JSON.stringify({
      status: "success",
      message: "Kaydedildi. Sitede birkaç dakika içinde görünür.",
      pageTexts: getPageTextsMap_(ss)
    });
  });
}

// =====================================================================
// SİTEYE GİDEN (HERKESE AÇIK) VERİ
// =====================================================================

/**
 * Site bu adresi ?action=getAllPublicData ile çağırır.
 * &v=2 gönderen yeni site sürümü, sabit faaliyetleri ve bölüm başlıklarını da alır.
 * Eski site sürümü (v parametresi yok) eskisi gibi çalışır, hiçbir şey değişmez.
 */
function getPublicDataResponse(e) {
  var v2 = !!(e && e.parameter && parseInt(e.parameter.v, 10) >= 2);
  var cacheKey = v2 ? "public_v2" : "public_v1";
  var cache = CacheService.getScriptCache();
  try {
    var cached = cache.get(cacheKey);
    if (cached) {
      return ContentService.createTextOutput(cached).setMimeType(ContentService.MimeType.JSON);
    }
  } catch (ce) {}

  try {
    var result = buildPublicData_(v2);
    var json = JSON.stringify(result);
    try {
      if (json.length < 95000) cache.put(cacheKey, json, PUBLIC_CACHE_SECONDS);
    } catch (ce2) {}
    return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return jsonOutput_({ status: "error", message: err.toString() });
  }
}

function buildPublicData_(v2) {
  var ss = getSpreadsheet();
  var result = {
    status: "success",
    timestamp: new Date().toISOString(),
    news: [],
    activities: [],
    departed: [],
    management: [],
    documents: [],
    settings: {}
  };

  // 0. SAYFA YAZILARI (yalnızca panelden değiştirilenler)
  try { result.pageTexts = getPageTextsMap_(ss); } catch (pe) { result.pageTexts = {}; }

  // 1. DUYURULAR
  var shNews = ss.getSheetByName("Duyurular");
  if (shNews && shNews.getLastRow() > 1) {
    var dNews = shNews.getDataRange().getValues();
    var nh = dNews[0];
    var nId = headerIndex_(nh, ["ID"], 0);
    var nTitle = headerIndex_(nh, ["Başlık", "Duyuru Başlığı"], 1);
    var nCat = headerIndex_(nh, ["Kategori"], 2);
    var nDate = headerIndex_(nh, ["Tarih"], 3);
    var nCover = headerIndex_(nh, ["Kapak Görseli"], 4);
    var nGallery = headerIndex_(nh, ["Görseller"], 5);
    var nContent = headerIndex_(nh, ["İçerik", "Duyuru Metni"], 6);
    var nHome = headerIndex_(nh, ["Ana Sayfada Göster"], 7);
    var nOrder = headerIndex_(nh, ["Sıra"], 8);
    var nStatus = headerIndex_(nh, ["Durum", "Yayın Durumu", "Status"], 9);
    var nVideo = headerIndex_(nh, ["Video", "Video Bağlantısı"], -1);

    for (var i = 1; i < dNews.length; i++) {
      var r = dNews[i];
      var newsVideo = nVideo >= 0 ? String(r[nVideo] || "").trim() : "";
      if (!String(r[nTitle] || "").trim() && !newsVideo) continue;
      if (isDraftStatus_(r[nStatus])) continue;
      var rawHome = normTr(r[nHome]);
      result.news.push({
        id: r[nId],
        title: r[nTitle],
        category: r[nCat],
        date: formatDisplayDate(r[nDate]),
        rawDate: r[nDate],
        coverImage: r[nCover],
        images: parseImageList(r[nGallery]),
        content: r[nContent],
        video: newsVideo,
        showOnHome: (rawHome !== "hayir" && rawHome !== "no" && rawHome !== "false"),
        order: parseInt(r[nOrder], 10) || (i * 10)
      });
    }
    result.news.sort(function(a, b) { return a.order - b.order; });
  }

  // 2. FAALİYETLER
  var shActs = ss.getSheetByName("Faaliyetler");
  if (shActs && shActs.getLastRow() > 1) {
    var dActs = shActs.getDataRange().getValues();
    var ah = dActs[0];
    var cId = headerIndex_(ah, ["ID"], 0);
    var cTitle = headerIndex_(ah, ["Başlık", "Faaliyet Başlığı", "Faaliyet Adı"], 1);
    var cCategory = headerIndex_(ah, ["Kategori", "Faaliyet Kategorisi"], 2);
    var cDate = headerIndex_(ah, ["Tarih", "Faaliyet Tarihi"], 3);
    var cSummary = headerIndex_(ah, ["Özet", "Açıklama", "Kısa Açıklama"], 4);
    var cContent = headerIndex_(ah, ["İçerik", "Detaylı Açıklama", "Detay"], 5);
    var cPhotos = headerIndex_(ah, ["Fotoğraflar", "Fotoğraf", "Görseller", "Fotoğraf URL'leri"], 6);
    var cVideo = headerIndex_(ah, ["Video", "Video Bağlantısı", "YouTube"], 7);
    var cOrder = headerIndex_(ah, ["Sıra", "Sıra No", "Order"], 8);
    var cStatus = headerIndex_(ah, ["Durum", "Yayın Durumu", "Status"], 9);
    var cNote = headerIndex_(ah, ["Alt Not"], -1);

    var staticList = [];
    for (var j = 1; j < dActs.length; j++) {
      var ra = dActs[j];
      var actId = String(ra[cId] || "").trim();
      var isStatic = actId.indexOf("sabit_") === 0;
      if (isStatic) {
        if (!v2) continue; // eski site sürümü sabit kayıtları görmez (çift görünmesin)
        staticList.push({
          id: actId,
          title: String(ra[cTitle] || ""),
          category: normalizeActivityCategory(ra[cCategory]),
          caption: String(ra[cSummary] || ""),
          lightbox: htmlToPlain_(ra[cContent]),
          note: cNote >= 0 ? String(ra[cNote] || "") : "",
          photos: parseImageList(ra[cPhotos]),
          video: ra[cVideo],
          hidden: isDraftStatus_(ra[cStatus]),
          order: parseInt(ra[cOrder], 10) || (j * 10)
        });
        continue;
      }
      if (!String(ra[cTitle] || "").trim() && !String(ra[cVideo] || "").trim() && !String(ra[cPhotos] || "").trim()) continue;
      if (isDraftStatus_(ra[cStatus])) continue;
      result.activities.push({
        id: ra[cId],
        title: ra[cTitle],
        category: normalizeActivityCategory(ra[cCategory]),
        date: formatDisplayDate(ra[cDate]),
        summary: ra[cSummary],
        content: ra[cContent],
        photos: parseImageList(ra[cPhotos]),
        video: ra[cVideo],
        order: parseInt(ra[cOrder], 10) || (j * 10)
      });
    }
    result.activities.sort(function(a, b) { return a.order - b.order; });
    if (v2) {
      result.staticActivities = staticList;
      result.staticActivitiesManaged = PropertiesService.getScriptProperties().getProperty("STATIC_ACTS_SEEDED") === "1";
    }
  }

  // 2b. FAALİYET BÖLÜM BAŞLIKLARI
  if (v2) {
    result.activityCategories = [];
    var shCats = ss.getSheetByName("Faaliyet_Kategorileri");
    if (shCats && shCats.getLastRow() > 1) {
      shCats.getDataRange().getValues().slice(1).forEach(function(rc) {
        if (!rc[0]) return;
        result.activityCategories.push({ key: String(rc[0]).trim(), no: String(rc[1] || ""), title: String(rc[2] || ""), description: String(rc[3] || "") });
      });
    }
  }

  // 3. VEFAT EDENLER
  var shDep = ss.getSheetByName("Vefat_Edenler");
  if (shDep && shDep.getLastRow() > 1) {
    var dDep = shDep.getDataRange().getValues();
    for (var k = 1; k < dDep.length; k++) {
      var rk = dDep[k];
      if (!String(rk[3] || "").trim() && !String(rk[4] || "").trim()) continue;
      result.departed.push({
        id: rk[0],
        no: parseInt(rk[1], 10) || k,
        rank: rk[2],
        name: rk[3],
        surname: rk[4],
        sicil: rk[5],
        left: formatDisplayDate(rk[6]),
        died: formatDisplayDate(rk[7]),
        burial: rk[8] || "-",
        sehit: (normTr(rk[9]) === "evet"),
        note: rk[10] || "-",
        order: parseInt(rk[11], 10) || k
      });
    }
    result.departed.sort(function(a, b) { return a.order - b.order; });
  }

  // 4. YÖNETİM KURULU
  var shMgmt = ss.getSheetByName("Yonetim_Kurulu");
  if (shMgmt && shMgmt.getLastRow() > 1) {
    var dMgmt = shMgmt.getDataRange().getValues();
    for (var m = 1; m < dMgmt.length; m++) {
      var rm = dMgmt[m];
      if (!String(rm[3] || "").trim()) continue;
      result.management.push({
        id: rm[0],
        boardType: rm[1],
        role: rm[2],
        name: rm[3],
        order: parseInt(rm[4], 10) || m
      });
    }
    result.management.sort(function(a, b) { return a.order - b.order; });
  }

  // 5. BELGELER
  var shDocs = ss.getSheetByName("Belgeler");
  if (shDocs && shDocs.getLastRow() > 1) {
    var dDocs = shDocs.getDataRange().getValues();
    for (var n = 1; n < dDocs.length; n++) {
      var rn = dDocs[n];
      if (!String(rn[1] || "").trim()) continue;
      result.documents.push({
        id: rn[0],
        title: rn[1],
        category: rn[2],
        fileUrl: rn[3],
        description: rn[4],
        order: parseInt(rn[5], 10) || n
      });
    }
    result.documents.sort(function(a, b) { return a.order - b.order; });
  }

  // 6. GENEL BİLGİLER
  var shGen = ss.getSheetByName("Genel_Bilgiler");
  if (shGen && shGen.getLastRow() > 1) {
    var dGen = shGen.getDataRange().getValues();
    for (var p = 1; p < dGen.length; p++) {
      var rp = dGen[p];
      var key = String(rp[0] || "").trim();
      if (key) {
        result.settings[key] = String(rp[1] || "").trim();
      }
    }
  }

  return result;
}

// =====================================================================
// PANEL VERİ İŞLEMLERİ
// =====================================================================

function getAdminFullData(token) {
  if (!isValidSession_(token)) return authError_();

  var ss = getSpreadsheet();
  var data = {
    news: getSheetRows(ss, "Duyurular"),
    activities: getSheetRows(ss, "Faaliyetler"),
    activityCategories: getSheetRows(ss, "Faaliyet_Kategorileri"),
    departed: getSheetRows(ss, "Vefat_Edenler"),
    management: getSheetRows(ss, "Yonetim_Kurulu"),
    documents: getSheetRows(ss, "Belgeler"),
    settings: getSheetRows(ss, "Genel_Bilgiler"),
    album: (ensureAlbumSheet_(ss), getSheetRows(ss, ALBUM_SHEET)),
    trash: getSheetRows(ss, "Silinenler"),
    pageTexts: getPageTextsMap_(ss),
    pageFields: PAGE_FIELDS
  };

  return JSON.stringify({
    status: "success",
    data: data,
    siteUrl: SITE_URL,
    spreadsheetUrl: ss.getUrl()
  });
}

function getSheetRows(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var vals = sheet.getDataRange().getValues();
  var headers = vals[0];
  var rows = [];
  var hasIdCol = String(headers[0] || "").trim() === "ID";

  for (var i = 1; i < vals.length; i++) {
    var hasContent = vals[i].some(function(c) { return String(c || "").trim() !== ""; });
    if (!hasContent) continue;
    if (hasIdCol && !vals[i][0]) {
      var autoId = sheetName.toLowerCase().slice(0, 4) + "_" + new Date().getTime() + "_" + Utilities.getUuid().slice(0, 6);
      vals[i][0] = autoId;
      try { sheet.getRange(i + 1, 1).setValue(autoId); } catch (e) {}
    }

    var rowObj = {};
    for (var h = 0; h < headers.length; h++) {
      var key = String(headers[h] || "col_" + h).trim();
      var cellVal = vals[i][h];
      if (cellVal instanceof Date) {
        rowObj[key] = Utilities.formatDate(cellVal, "GMT+3", "yyyy-MM-dd");
        rowObj[key + "_display"] = Utilities.formatDate(cellVal, "GMT+3", "dd.MM.yyyy");
      } else {
        rowObj[key] = cellVal;
      }
    }
    rowObj._rowIndex = i + 1;
    rows.push(rowObj);
  }
  return rows;
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return JSON.stringify({ status: "error", message: "Sistem şu an başka bir kaydı işliyor. Lütfen birkaç saniye sonra tekrar deneyin." });
  }
  try {
    return fn();
  } catch (err) {
    return JSON.stringify({ status: "error", message: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function saveAdminRecord(table, record, token) {
  if (!isValidSession_(token)) return authError_();
  if (!EDITABLE_TABLES[table]) return JSON.stringify({ status: "error", message: "Bu tablo düzenlenemez: " + table });

  return withLock_(function() {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(table);
    if (!sheet) return JSON.stringify({ status: "error", message: "Tablo bulunamadı: " + table });

    var id = String(record.ID || record.id || "").trim();
    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var targetRow = -1;

    if (id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0] || "").trim() === id) {
          targetRow = i + 1;
          break;
        }
      }
    }

    var existing = targetRow !== -1 ? data[targetRow - 1] : null;
    var newRow = headers.map(function(h, col) {
      var cleanH = String(h || "").trim();
      if (cleanH === "Güncellenme") return new Date();
      if (record[cleanH] !== undefined && record[cleanH] !== null) return record[cleanH];
      // Panelde olmayan sütunlar (elle eklenmiş olanlar) korunur
      return existing ? existing[col] : "";
    });

    var resultId;
    if (targetRow !== -1) {
      newRow[0] = id;
      sheet.getRange(targetRow, 1, 1, newRow.length).setValues([newRow]);
      resultId = id;
    } else {
      resultId = (String(record.prefix || "rec").replace(/[^a-z0-9]/gi, "") || "rec") + "_" + new Date().getTime() + "_" + Utilities.getUuid().slice(0, 6);
      newRow[0] = resultId;
      sheet.appendRow(newRow);
    }
    SpreadsheetApp.flush();
    clearPublicCache_();
    return JSON.stringify({
      status: "success",
      message: targetRow !== -1 ? "Kayıt güncellendi." : "Yeni kayıt oluşturuldu.",
      id: resultId,
      updatedRows: getSheetRows(ss, table)
    });
  });
}

function deleteAdminRecord(table, id, token, rowIndex) {
  if (!isValidSession_(token)) return authError_();
  if (!EDITABLE_TABLES[table]) return JSON.stringify({ status: "error", message: "Bu tablo düzenlenemez: " + table });

  return withLock_(function() {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(table);
    if (!sheet) return JSON.stringify({ status: "error", message: "Tablo bulunamadı: " + table });

    var data = sheet.getDataRange().getValues();
    var deletedCount = 0;
    var idStr = String(id || "").trim();

    if (idStr) {
      for (var i = data.length - 1; i >= 1; i--) {
        if (String(data[i][0] || "").trim() === idStr) {
          moveRowToTrash_(ss, table, data[0], data[i]);
          sheet.deleteRow(i + 1);
          deletedCount++;
        }
      }
    } else if (rowIndex) {
      // Kimliği olmayan eski bir satır: yalnızca satır gerçekten kimliksizse sil
      var rIdx = parseInt(rowIndex, 10);
      if (rIdx >= 2 && rIdx <= sheet.getLastRow() && !String(sheet.getRange(rIdx, 1).getValue() || "").trim()) {
        moveRowToTrash_(ss, table, data[0], data[rIdx - 1]);
        sheet.deleteRow(rIdx);
        deletedCount = 1;
      }
    }

    if (!deletedCount) return JSON.stringify({ status: "error", message: "Kayıt bulunamadı. Sayfayı yenileyip tekrar deneyin." });

    SpreadsheetApp.flush();
    clearPublicCache_();
    return JSON.stringify({
      status: "success",
      message: deletedCount + " kayıt silindi.",
      updatedRows: getSheetRows(ss, table),
      trash: getSheetRows(ss, "Silinenler")
    });
  });
}

function saveAdminSettings(settingsObj, token) {
  if (!isValidSession_(token)) return authError_();

  return withLock_(function() {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName("Genel_Bilgiler");
    if (!sheet) return JSON.stringify({ status: "error", message: "Genel_Bilgiler tablosu bulunamadı" });

    var data = sheet.getDataRange().getValues();
    var existingKeys = {};
    for (var i = 1; i < data.length; i++) {
      var k = String(data[i][0]).trim();
      if (k) existingKeys[k] = i + 1;
    }

    Object.keys(settingsObj || {}).forEach(function(prop) {
      var val = String(settingsObj[prop] == null ? "" : settingsObj[prop]);
      if (existingKeys[prop]) {
        sheet.getRange(existingKeys[prop], 2).setValue(val);
      } else {
        sheet.appendRow([prop, val, ""]);
      }
    });

    SpreadsheetApp.flush();
    clearPublicCache_();
    return JSON.stringify({
      status: "success",
      message: "Genel ayarlar kaydedildi.",
      updatedRows: getSheetRows(ss, "Genel_Bilgiler")
    });
  });
}

// =====================================================================
// SIRALAMA (panelde ▲▼ okları)
// =====================================================================

/** Hangi tabloda kayıtların hangi gruba göre sıralandığı. */
function orderGroupOf_(table, rowObj) {
  if (table === "Faaliyetler") return normalizeActivityCategory(rowObj["Kategori"]);
  if (table === "Yonetim_Kurulu") return String(rowObj["Kurul Türü"] || "");
  if (table === "Belgeler") return String(rowObj["Kategori"] || "");
  return "";
}

/**
 * Bir kaydı kendi grubu içinde bir yukarı (-1) ya da aşağı (+1) taşır.
 * Gruptaki tüm kayıtların Sıra değeri 10, 20, 30... olarak yeniden yazılır.
 */
function moveRecord(table, id, direction, token) {
  if (!isValidSession_(token)) return authError_();
  if (["Duyurular", "Faaliyetler", "Yonetim_Kurulu", "Belgeler", "Album"].indexOf(table) === -1) {
    return JSON.stringify({ status: "error", message: "Bu tabloda sıralama yapılamaz." });
  }
  return withLock_(function() {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(table);
    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });
    var orderCol = headers.indexOf("Sıra");
    if (orderCol === -1) return JSON.stringify({ status: "error", message: "Sıra sütunu bulunamadı." });

    var rows = [];
    for (var i = 1; i < data.length; i++) {
      var obj = {};
      headers.forEach(function(h, c) { obj[h] = data[i][c]; });
      rows.push({ row: i + 1, id: String(data[i][0] || "").trim(), group: orderGroupOf_(table, obj), order: parseFloat(data[i][orderCol]) });
    }
    var target = rows.filter(function(r) { return r.id === String(id).trim(); })[0];
    if (!target) return JSON.stringify({ status: "error", message: "Kayıt bulunamadı. Sayfayı yenileyin." });

    var group = rows.filter(function(r) { return r.group === target.group && r.id; });
    group.sort(function(a, b) {
      var ao = isNaN(a.order) ? 1e9 : a.order, bo = isNaN(b.order) ? 1e9 : b.order;
      return ao !== bo ? ao - bo : a.row - b.row;
    });
    var idx = group.indexOf(target);
    var swapWith = idx + (direction < 0 ? -1 : 1);
    if (swapWith < 0 || swapWith >= group.length) {
      return JSON.stringify({ status: "success", message: "Kayıt zaten en " + (direction < 0 ? "üstte." : "altta."), updatedRows: getSheetRows(ss, table) });
    }
    var tmp = group[idx]; group[idx] = group[swapWith]; group[swapWith] = tmp;
    group.forEach(function(r, n) {
      var wanted = (n + 1) * 10;
      if (r.order !== wanted) sheet.getRange(r.row, orderCol + 1).setValue(wanted);
    });
    SpreadsheetApp.flush();
    clearPublicCache_();
    return JSON.stringify({ status: "success", message: "Sıra güncellendi.", updatedRows: getSheetRows(ss, table) });
  });
}

/**
 * Bir kez çalışır: her faaliyet bölümünde önce sitedeki mevcut fotoğraflar (sitedeki sırasıyla),
 * sonra panelden eklenenler gelecek şekilde Sıra'yı 10, 20, 30... yapar.
 * Bu, sitenin bugünkü görünüşündeki sırayla birebir aynıdır.
 */
function normalizeActivityOrderOnce_(sheet) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty("ACT_ORDER_NORMALIZED") === "1") return;
  var data = sheet.getDataRange().getValues();
  var headers = data[0].map(function(h) { return String(h).trim(); });
  var orderCol = headers.indexOf("Sıra");
  var catCol = headers.indexOf("Kategori");
  if (orderCol === -1 || catCol === -1) return;
  var groups = {};
  for (var i = 1; i < data.length; i++) {
    var id = String(data[i][0] || "").trim();
    if (!id) continue;
    var g = normalizeActivityCategory(data[i][catCol]);
    (groups[g] = groups[g] || []).push({ row: i + 1, isStatic: id.indexOf("sabit_") === 0, order: parseFloat(data[i][orderCol]) });
  }
  Object.keys(groups).forEach(function(g) {
    var list = groups[g];
    list.sort(function(a, b) {
      if (a.isStatic !== b.isStatic) return a.isStatic ? -1 : 1;
      var ao = isNaN(a.order) ? 1e9 : a.order, bo = isNaN(b.order) ? 1e9 : b.order;
      return ao !== bo ? ao - bo : a.row - b.row;
    });
    list.forEach(function(r, n) {
      if (r.order !== (n + 1) * 10) sheet.getRange(r.row, orderCol + 1).setValue((n + 1) * 10);
    });
  });
  props.setProperty("ACT_ORDER_NORMALIZED", "1");
}

// =====================================================================
// SİLİNENLER (geri alma)
// =====================================================================

function moveRowToTrash_(ss, table, headerRow, valueRow) {
  try {
    var trash = ss.getSheetByName("Silinenler");
    if (!trash) return;
    var obj = {};
    headerRow.forEach(function(h, c) {
      var v = valueRow[c];
      obj[String(h).trim()] = (v instanceof Date) ? { __date: v.getTime() } : v;
    });
    var title = obj["Başlık"] || obj["Adı Soyadı"] || ((obj["Adı"] || "") + " " + (obj["Soyadı"] || "")).trim() || obj["Ad Soyad"] || "";
    trash.appendRow(["del_" + new Date().getTime() + "_" + Utilities.getUuid().slice(0, 6), new Date(), table, String(valueRow[0] || ""), String(title), JSON.stringify(obj)]);
    // En fazla 300 silinmiş kayıt tutulur (en eskiler atılır)
    var extra = trash.getLastRow() - 1 - 300;
    if (extra > 0) trash.deleteRows(2, extra);
  } catch (e) {}
}

/** Silinen bir kaydı eski tablosuna geri koyar. */
function restoreDeletedRecord(trashId, token) {
  if (!isValidSession_(token)) return authError_();
  return withLock_(function() {
    var ss = getSpreadsheet();
    var trash = ss.getSheetByName("Silinenler");
    var tData = trash.getDataRange().getValues();
    for (var i = 1; i < tData.length; i++) {
      if (String(tData[i][0]) !== String(trashId)) continue;
      var table = String(tData[i][2]);
      var sheet = ss.getSheetByName(table);
      if (!sheet || !EDITABLE_TABLES[table]) return JSON.stringify({ status: "error", message: "Kaydın tablosu bulunamadı: " + table });
      var obj = JSON.parse(String(tData[i][5] || "{}"));
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function(h) { return String(h).trim(); });
      var recId = String(obj[headers[0]] || "").trim();
      if (recId) {
        var ids = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().map(function(r) { return String(r[0]).trim(); }) : [];
        if (ids.indexOf(recId) !== -1) return JSON.stringify({ status: "error", message: "Bu kayıt zaten yerinde duruyor." });
      }
      var row = headers.map(function(h) {
        var v = obj[h];
        if (v && typeof v === "object" && v.__date) return new Date(v.__date);
        if (h === "Güncellenme") return new Date();
        return (v === undefined || v === null) ? "" : v;
      });
      sheet.appendRow(row);
      trash.deleteRow(i + 1);
      SpreadsheetApp.flush();
      clearPublicCache_();
      return JSON.stringify({ status: "success", message: "Kayıt geri alındı.", table: table, updatedRows: getSheetRows(ss, table), trash: getSheetRows(ss, "Silinenler") });
    }
    return JSON.stringify({ status: "error", message: "Silinen kayıt bulunamadı." });
  });
}

/** Faaliyet bölümlerinin (01-06) başlık ve açıklamasını günceller. */
function saveActivityCategory(key, title, description, token) {
  if (!isValidSession_(token)) return authError_();
  return withLock_(function() {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName("Faaliyet_Kategorileri");
    if (!sheet) return JSON.stringify({ status: "error", message: "Faaliyet_Kategorileri sayfası bulunamadı" });
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(key).trim()) {
        sheet.getRange(i + 1, 3, 1, 3).setValues([[String(title || ""), String(description || ""), new Date()]]);
        SpreadsheetApp.flush();
        clearPublicCache_();
        return JSON.stringify({ status: "success", message: "Bölüm güncellendi.", updatedRows: getSheetRows(ss, "Faaliyet_Kategorileri") });
      }
    }
    return JSON.stringify({ status: "error", message: "Bölüm bulunamadı: " + key });
  });
}

// =====================================================================
// DOSYA YÜKLEME (Google Drive)
// =====================================================================

function getDriveUploadFolder() {
  var props = PropertiesService.getScriptProperties();
  var cachedFolderId = props.getProperty("DRIVE_FOLDER_ID");
  var folder = null;

  if (cachedFolderId) {
    try {
      folder = DriveApp.getFolderById(cachedFolderId);
      if (folder.isTrashed()) folder = null;
    } catch (e) {
      folder = null;
    }
  }

  if (!folder) {
    var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = DriveApp.createFolder(DRIVE_FOLDER_NAME);
      folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    props.setProperty("DRIVE_FOLDER_ID", folder.getId());
  }

  return folder;
}

function uploadAdminFiles(files, token, target) {
  if (!isValidSession_(token)) return authError_();
  if (!files || !files.length) {
    return JSON.stringify({ status: "error", message: "Yüklenecek dosya seçilmedi." });
  }

  var allowed = /^(image\/(jpeg|png|gif|webp)|application\/pdf)$/;
  var uploadedUrls = [];
  var errors = [];
  var folder = (target === "album") ? getAlbumUploadFolder_() : getDriveUploadFolder();

  files.forEach(function(fObj) {
    try {
      var name = String(fObj.name || ("dosya_" + new Date().getTime())).replace(/[\\\/:*?"<>|]/g, "_");
      var type = String(fObj.type || "");
      if (!allowed.test(type)) { errors.push(name + ": desteklenmeyen dosya türü"); return; }
      var dataBase64 = String(fObj.data || "").split(",")[1];
      if (!dataBase64) { errors.push(name + ": dosya okunamadı"); return; }
      var blob = Utilities.newBlob(Utilities.base64Decode(dataBase64), type, name);
      var file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      if (type.indexOf("image") === 0) {
        uploadedUrls.push("https://lh3.googleusercontent.com/d/" + file.getId());
      } else {
        uploadedUrls.push("https://drive.google.com/file/d/" + file.getId() + "/view");
      }
    } catch (err) {
      errors.push((fObj && fObj.name) + ": " + err);
    }
  });

  if (!uploadedUrls.length) {
    return JSON.stringify({ status: "error", message: "Dosyalar Drive'a yüklenemedi. " + errors.join("; ") });
  }
  return JSON.stringify({ status: "success", urls: uploadedUrls, warnings: errors });
}

// =====================================================================
// HATIRA ALBÜMÜ
// =====================================================================
// Fotoğraflar Drive'da "1982 Havacılar Web Belgeleri / Hatıra Albümü" klasörüne yüklenir,
// bilgileri E-Tablo'daki "Album" sayfasında tutulur. Site ?action=getAlbum ile okur.

/**
 * Sitede hazır gelen albüm fotoğraflarını (public/album-foto) bir kez "sabit_album_N" kayıtları
 * olarak Album sayfasına yazar; böylece panelden düzenlenip silinebilirler. Bir daha eklenmez.
 */
// Hazır albüm fotoğrafları, gruplar hâlinde. Her grup E-Tablo'ya yalnızca BİR KEZ yazılır
// (panelden silinen bir fotoğraf geri gelmez). Yeni grup eklemek için listeye yeni bir grup ekleyin.
var ALBUM_SEED_BATCHES = [
  { prop: "ALBUM_SEEDED", first: 1, rows: [
    ["01.jpg", "", "Gaziemir'de devre arkadaşları", "", 0.69],
    ["02.jpg", "", "Uçak üstüne and içtiler", "Temel askerlik eğitimini tamamlayan astsubay adaylarının yemin töreni.", 0.786],
    ["03.jpg", "", "Bizler nam-ı değer temelcileriz", "", 0.68],
    ["04.jpg", "", "Bunlar da operatörlerimiz", "", 0.685],
    ["05.jpg", "", "Modern Tulumbacılar", "", 0.684],
    ["06.jpg", "", "Afedersiniz buzdolapçı mısınız?", "", 0.757],
    ["07.jpg", "", "Hava İstihkam Okul Komutanlığı", "", 0.664],
    ["08.jpg", "", "Sınıfta eğitim", "", 0.664],
    ["09.jpg", "", "Derste", "", 0.664]
  ] },
  { prop: "ALBUM_SEEDED_2", first: 10, rows: [
    ["10.jpg", "", "", "", 0.75],
    ["11.jpg", "", "", "", 0.75],
    ["12.jpg", "", "", "", 0.75],
    ["13.jpg", "", "", "", 0.75],
    ["14.jpg", "", "", "", 0.75],
    ["15.jpg", "", "", "", 0.75],
    ["16.jpg", "", "", "", 0.75],
    ["17.jpg", "", "", "", 0.75],
    ["18.jpg", "", "", "", 0.75],
    ["19.jpg", "", "", "", 0.75]
  ] }
];

function albumSeedVersion_() {
  var props = PropertiesService.getScriptProperties();
  var v = 0;
  for (var b = 0; b < ALBUM_SEED_BATCHES.length; b++) {
    if (props.getProperty(ALBUM_SEED_BATCHES[b].prop) === "1") v = b + 1; else break;
  }
  return v;
}

/**
 * Sitede hazır gelen albüm fotoğraflarını (public/album-foto) "sabit_album_N" kayıtları olarak
 * Album sayfasına yazar; böylece panelden düzenlenip silinebilirler.
 */
function seedAlbum_(sheet) {
  var props = PropertiesService.getScriptProperties();
  ALBUM_SEED_BATCHES.forEach(function(batch) {
    if (props.getProperty(batch.prop) === "1") return;
    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });
    var existing = {};
    data.slice(1).forEach(function(r) { existing[String(r[0]).trim()] = true; });
    var maxOrder = 0, oc = headers.indexOf("Sıra");
    for (var i = 1; i < data.length && oc !== -1; i++) { var o = parseFloat(data[i][oc]); if (!isNaN(o) && o > maxOrder) maxOrder = o; }
    maxOrder = Math.floor(maxOrder / 10) * 10;
    var now = new Date();
    var rows = [];
    batch.rows.forEach(function(r, n) {
      var id = "sabit_album_" + (batch.first + n);
      if (existing[id]) return;
      var rec = {
        "ID": id, "Fotoğraf": SITE_URL + "/album-foto/" + r[0], "Yıl": r[1], "Başlık": r[2],
        "Gönderen": "", "Açıklama": r[3], "Oran": r[4], "Sıra": maxOrder + (rows.length + 1) * 10, "Durum": "Yayınlandı", "Güncellenme": now
      };
      rows.push(headers.map(function(h) { return rec[h] !== undefined ? rec[h] : ""; }));
    });
    if (rows.length) {
      var start = sheet.getLastRow() + 1;
      var yc = headers.indexOf("Yıl");
      if (yc !== -1) sheet.getRange(start, yc + 1, rows.length, 1).setNumberFormat("@");
      sheet.getRange(start, 1, rows.length, headers.length).setValues(rows);
    }
    props.setProperty(batch.prop, "1");
  });
}

/**
 * Album sayfasını hazırlar ve hazır fotoğrafları bir kez ekler. initAllSheets'e bağlı değildir:
 * site, panel ya da ekleme işlemi hangisi önce çalışırsa çalışsın albüm hazır olur.
 */
function ensureAlbumSheet_(ss) {
  var sheet = ss.getSheetByName(ALBUM_SHEET);
  var props = PropertiesService.getScriptProperties();
  if (sheet && sheet.getLastRow() > 0 && albumSeedVersion_() === ALBUM_SEED_BATCHES.length) return sheet;
  var lock = LockService.getScriptLock();
  var locked = false;
  try { locked = lock.tryLock(25000); } catch (e) {}
  try {
    sheet = ss.getSheetByName(ALBUM_SHEET) || ss.insertSheet(ALBUM_SHEET);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(ALBUM_HEADERS);
      sheet.getRange("C:C").setNumberFormat("@");
      sheet.setFrozenRows(1);
    }
    ensureColumns_(sheet, ALBUM_HEADERS);
    if (locked) seedAlbum_(sheet);
    SpreadsheetApp.flush();
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (e2) {} }
  }
  return sheet;
}

function getAlbumUploadFolder_() {
  var props = PropertiesService.getScriptProperties();
  var cachedId = props.getProperty("ALBUM_FOLDER_ID");
  if (cachedId) {
    try {
      var f = DriveApp.getFolderById(cachedId);
      if (!f.isTrashed()) return f;
    } catch (e) {}
  }
  var parent = getDriveUploadFolder();
  var it = parent.getFoldersByName(ALBUM_DRIVE_SUBFOLDER);
  var folder = it.hasNext() ? it.next() : parent.createFolder(ALBUM_DRIVE_SUBFOLDER);
  try { folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e2) {}
  props.setProperty("ALBUM_FOLDER_ID", folder.getId());
  return folder;
}

function albumText_(val, max) {
  return String(val == null ? "" : val).replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").trim().slice(0, max);
}

/** Albüm kaydını denetler ve temizler. Hata varsa { error } döner. */
function cleanAlbumRecord_(rec) {
  rec = rec || {};
  var photo = albumText_(rec["Fotoğraf"], 500);
  if (!/^https:\/\//i.test(photo)) return { error: "Fotoğraf eksik ya da adresi geçersiz." };
  var ratio = parseFloat(rec["Oran"]);
  return {
    "Fotoğraf": photo,
    "Yıl": albumText_(rec["Yıl"], 20),
    "Başlık": albumText_(rec["Başlık"], 140),
    "Gönderen": albumText_(rec["Gönderen"], 80),
    "Açıklama": albumText_(rec["Açıklama"], 1200),
    "Oran": (ratio > 0.2 && ratio < 5) ? Math.round(ratio * 1000) / 1000 : "",
    "Durum": isDraftStatus_(rec["Durum"]) ? "Taslak" : "Yayınlandı"
  };
}

/**
 * Bir ya da birden çok albüm fotoğrafı ekler (toplu yükleme). records: [{Fotoğraf, Yıl, Başlık, ...}]
 * Yeni fotoğraflar listenin en sonuna eklenir; panelde ▲▼ ile yerleri değiştirilebilir.
 */
function addAlbumPhotos(records, token) {
  if (!isValidSession_(token)) return authError_();
  if (!records || !records.length) return JSON.stringify({ status: "error", message: "Eklenecek fotoğraf yok." });
  if (records.length > ALBUM_MAX_BATCH) return JSON.stringify({ status: "error", message: "Bir seferde en fazla " + ALBUM_MAX_BATCH + " fotoğraf eklenebilir." });

  var cleaned = [];
  for (var i = 0; i < records.length; i++) {
    var c = cleanAlbumRecord_(records[i]);
    if (c.error) return JSON.stringify({ status: "error", message: (i + 1) + ". fotoğraf: " + c.error });
    cleaned.push(c);
  }

  ensureAlbumSheet_(getSpreadsheet());
  return withLock_(function() {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(ALBUM_SHEET);
    if (!sheet) return JSON.stringify({ status: "error", message: "Album sayfası bulunamadı. Sayfayı yenileyip tekrar deneyin." });
    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });
    var orderCol = headers.indexOf("Sıra");
    var maxOrder = 0;
    if (orderCol !== -1) {
      for (var r = 1; r < data.length; r++) {
        var o = parseFloat(data[r][orderCol]);
        if (!isNaN(o) && o > maxOrder) maxOrder = o;
      }
    }
    maxOrder = Math.floor(maxOrder / 10) * 10;
    var now = new Date();
    var rows = cleaned.map(function(c, n) {
      c["ID"] = "alb_" + now.getTime() + "_" + n + "_" + Utilities.getUuid().slice(0, 6);
      c["Sıra"] = maxOrder + (n + 1) * 10;
      c["Güncellenme"] = now;
      return headers.map(function(h) { return c[h] !== undefined ? c[h] : ""; });
    });
    var start = sheet.getLastRow() + 1;
    var yearCol = headers.indexOf("Yıl");
    if (yearCol !== -1) sheet.getRange(start, yearCol + 1, rows.length, 1).setNumberFormat("@");
    sheet.getRange(start, 1, rows.length, headers.length).setValues(rows);
    SpreadsheetApp.flush();
    clearPublicCache_();
    return JSON.stringify({
      status: "success",
      message: rows.length + " fotoğraf albüme eklendi.",
      updatedRows: getSheetRows(ss, ALBUM_SHEET)
    });
  });
}

/** Tek albüm kaydını günceller (fotoğraf, yıl, başlık, gönderen, açıklama, durum). */
function saveAlbumPhoto(record, token) {
  if (!isValidSession_(token)) return authError_();
  var id = String((record && record.ID) || "").trim();
  if (!id) return addAlbumPhotos([record], token);
  var c = cleanAlbumRecord_(record);
  if (c.error) return JSON.stringify({ status: "error", message: c.error });
  c.ID = id;
  if (record["Sıra"] !== undefined && record["Sıra"] !== "") c["Sıra"] = record["Sıra"];
  if (record["Oran"] === undefined || record["Oran"] === "") delete c["Oran"]; // eski oran korunur
  return saveAdminRecord(ALBUM_SHEET, c, token);
}

function buildAlbumData_() {
  var ss = getSpreadsheet();
  var sheet = ensureAlbumSheet_(ss);
  var seedVersion = albumSeedVersion_();
  var out = { status: "success", timestamp: new Date().toISOString(), managed: seedVersion > 0, seedVersion: seedVersion, items: [] };
  if (!sheet || sheet.getLastRow() <= 1) return out;
  var data = sheet.getDataRange().getValues();
  var h = data[0];
  var cId = headerIndex_(h, ["ID"], 0);
  var cPhoto = headerIndex_(h, ["Fotoğraf", "Görsel"], 1);
  var cYear = headerIndex_(h, ["Yıl", "Tarih"], 2);
  var cTitle = headerIndex_(h, ["Başlık"], 3);
  var cSender = headerIndex_(h, ["Gönderen"], 4);
  var cDesc = headerIndex_(h, ["Açıklama"], 5);
  var cRatio = headerIndex_(h, ["Oran"], -1);
  var cOrder = headerIndex_(h, ["Sıra"], -1);
  var cStatus = headerIndex_(h, ["Durum"], -1);
  for (var i = 1; i < data.length; i++) {
    var r = data[i];
    var photo = String(r[cPhoto] || "").trim();
    if (!/^https:\/\//i.test(photo)) continue;
    if (cStatus >= 0 && isDraftStatus_(r[cStatus])) continue;
    var year = r[cYear];
    if (year instanceof Date) year = Utilities.formatDate(year, "GMT+3", "yyyy");
    out.items.push({
      id: String(r[cId] || ""),
      photo: photo,
      year: String(year == null ? "" : year).trim(),
      title: String(r[cTitle] || "").trim(),
      sender: String(r[cSender] || "").trim(),
      description: String(r[cDesc] || "").trim(),
      ratio: cRatio >= 0 ? (parseFloat(r[cRatio]) || null) : null,
      order: cOrder >= 0 ? (parseFloat(r[cOrder]) || (i * 10)) : i * 10
    });
  }
  out.items.sort(function(a, b) { return a.order - b.order; });
  out.items.forEach(function(it) { delete it.order; });
  return out;
}

function getAlbumResponse_() {
  var cache = CacheService.getScriptCache();
  try {
    var cached = cache.get("public_album");
    if (cached) return ContentService.createTextOutput(cached).setMimeType(ContentService.MimeType.JSON);
  } catch (ce) {}
  try {
    var data = buildAlbumData_();
    var json = JSON.stringify(data);
    try { if (data.managed && json.length < 95000) cache.put("public_album", json, PUBLIC_CACHE_SECONDS); } catch (ce2) {}
    return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return jsonOutput_({ status: "error", message: err.toString() });
  }
}

// =====================================================================
// GELEN KUTUSU — bilgi@ adresine gelen e-postalar (Gmail, ücretsiz, sunucusuz)
// =====================================================================
// Çalışma şekli: Bu Apps Script, sahibi olan Google hesabının Gmail kutusunu okur.
// bilgi@1982havacilar.org.tr (Google Workspace) hesabında "Yönlendirme" açılarak
// gelen e-postaların bir kopyası bu hesaba gönderilir. Panel, bu kutuda bilgi@
// adresine gelmiş yazışmaları listeler. bilgi@ hesabının kendisi bu projenin
// sahibiyse yönlendirmeye gerek yoktur; o zaman tüm gelen kutusu listelenir.

var DEFAULT_INBOX_ADDRESS = "bilgi@1982havacilar.org.tr";

var inboxAddressMemo_ = null;
function getInboxAddress_() {
  if (inboxAddressMemo_) return inboxAddressMemo_;
  inboxAddressMemo_ = DEFAULT_INBOX_ADDRESS;
  try {
    var sheet = getSpreadsheet().getSheetByName("Genel_Bilgiler");
    if (sheet && sheet.getLastRow() > 1) {
      var vals = sheet.getDataRange().getValues();
      for (var i = 1; i < vals.length; i++) {
        if (String(vals[i][0] || "").trim() === "email" && String(vals[i][1] || "").indexOf("@") > 0) {
          inboxAddressMemo_ = String(vals[i][1]).trim().toLowerCase();
          break;
        }
      }
    }
  } catch (e) {}
  return inboxAddressMemo_;
}

var ownerEmailMemo_ = null;
function getOwnerEmail_() {
  if (ownerEmailMemo_ === null) {
    try { ownerEmailMemo_ = String(Session.getEffectiveUser().getEmail() || "").toLowerCase(); } catch (e) { ownerEmailMemo_ = ""; }
  }
  return ownerEmailMemo_;
}

function getInboxQuery_() {
  var address = getInboxAddress_();
  var base = (getOwnerEmail_() === address)
    ? "-in:sent -in:drafts"
    : "(to:" + address + " OR cc:" + address + " OR deliveredto:" + address + ")";
  return base + " -in:spam -in:trash";
}

function gmailLink_(threadId) {
  var owner = getOwnerEmail_();
  return "https://mail.google.com/mail/" + (owner ? "?authuser=" + encodeURIComponent(owner) : "u/0/") + "#all/" + threadId;
}

function getSendAsAlias_() {
  try {
    var wanted = getInboxAddress_();
    if (getOwnerEmail_() === wanted) return wanted;
    var aliases = GmailApp.getAliases().map(function(a) { return String(a).toLowerCase(); });
    return aliases.indexOf(wanted) !== -1 ? wanted : "";
  } catch (e) {
    return "";
  }
}

function inboxError_(err) {
  var msg = String(err && err.message ? err.message : err);
  if (/permission|izin|authoriz|yetki/i.test(msg)) {
    msg = "Apps Script'e henüz Gmail izni verilmemiş. Apps Script düzenleyicisinde \"gelenKutusunuBagla\" işlevini bir kez çalıştırıp izin verin, sonra yeni sürüm olarak dağıtın.";
  }
  return JSON.stringify({ status: "error", message: msg, ownerEmail: getOwnerEmail_(), inboxAddress: getInboxAddress_() });
}

function getInboxThreads(token, start, onlyUnread) {
  if (!isValidSession_(token)) return authError_();
  try {
    var query = getInboxQuery_();
    var begin = Math.max(0, parseInt(start, 10) || 0);
    var threads = GmailApp.search(query + (onlyUnread ? " is:unread" : ""), begin, 25);
    var list = threads.map(function(t) {
      var msgs = t.getMessages();
      var first = msgs[0];
      var last = msgs[msgs.length - 1];
      return {
        id: t.getId(),
        subject: t.getFirstMessageSubject() || "(Konu yok)",
        from: first.getFrom(),
        date: Utilities.formatDate(t.getLastMessageDate(), "GMT+3", "dd.MM.yyyy HH:mm"),
        count: t.getMessageCount(),
        unread: t.isUnread(),
        snippet: String(last.getPlainBody() || "").replace(/\s+/g, " ").trim().slice(0, 180),
        link: gmailLink_(t.getId())
      };
    });
    return JSON.stringify({
      status: "success",
      threads: list,
      start: begin,
      hasMore: threads.length === 25,
      unreadTotal: GmailApp.search(query + " is:unread", 0, 100).length,
      ownerEmail: getOwnerEmail_(),
      inboxAddress: getInboxAddress_(),
      canSendAsInbox: getSendAsAlias_() !== ""
    });
  } catch (err) {
    return inboxError_(err);
  }
}

/** Panel açıkken her dakika çağrılır: yalnızca okunmamış e-posta sayısı (hafif sorgu). */
function getInboxUnreadCount(token) {
  if (!isValidSession_(token)) return authError_();
  try {
    var threads = GmailApp.search(getInboxQuery_() + " is:unread", 0, 100);
    var newest = threads.length ? threads[0] : null;
    return JSON.stringify({
      status: "success",
      unreadTotal: threads.length,
      newestId: newest ? newest.getId() : "",
      newestSubject: newest ? (newest.getFirstMessageSubject() || "(Konu yok)") : ""
    });
  } catch (err) {
    return inboxError_(err);
  }
}

function getInboxThread(token, threadId) {
  if (!isValidSession_(token)) return authError_();
  try {
    var thread = GmailApp.getThreadById(threadId);
    if (!thread) return JSON.stringify({ status: "error", message: "E-posta bulunamadı." });
    var messages = thread.getMessages().map(function(m) {
      return {
        from: m.getFrom(),
        to: m.getTo(),
        cc: m.getCc(),
        date: Utilities.formatDate(m.getDate(), "GMT+3", "dd.MM.yyyy HH:mm"),
        subject: m.getSubject(),
        body: String(m.getPlainBody() || "").slice(0, 20000),
        attachments: m.getAttachments({ includeInlineImages: false }).map(function(a) { return a.getName(); })
      };
    });
    if (thread.isUnread()) thread.markRead();
    return JSON.stringify({
      status: "success",
      id: thread.getId(),
      subject: thread.getFirstMessageSubject(),
      messages: messages,
      link: gmailLink_(thread.getId()),
      canSendAsInbox: getSendAsAlias_() !== "",
      inboxAddress: getInboxAddress_()
    });
  } catch (err) {
    return inboxError_(err);
  }
}

function replyInboxThread(token, threadId, body) {
  if (!isValidSession_(token)) return authError_();
  body = String(body || "").trim();
  if (!body) return JSON.stringify({ status: "error", message: "Yanıt metni boş olamaz." });
  try {
    var thread = GmailApp.getThreadById(threadId);
    if (!thread) return JSON.stringify({ status: "error", message: "E-posta bulunamadı." });
    var msgs = thread.getMessages();
    // Dernekten giden değil, en son gelen mesaja yanıt ver
    var owner = getOwnerEmail_();
    var target = msgs[msgs.length - 1];
    for (var i = msgs.length - 1; i >= 0; i--) {
      if (String(msgs[i].getFrom()).toLowerCase().indexOf(owner) === -1 &&
          String(msgs[i].getFrom()).toLowerCase().indexOf(getInboxAddress_()) === -1) { target = msgs[i]; break; }
    }
    var opts = { name: "1982 Havacılar Derneği" };
    var alias = getSendAsAlias_();
    if (alias && alias !== owner) opts.from = alias;
    if (!alias) opts.replyTo = getInboxAddress_();
    target.reply(body, opts);
    return JSON.stringify({ status: "success", message: alias ? ("Yanıt " + alias + " adresinden gönderildi.") : "Yanıt gönderildi." });
  } catch (err) {
    return inboxError_(err);
  }
}

function setInboxThreadState(token, threadId, state) {
  if (!isValidSession_(token)) return authError_();
  try {
    var thread = GmailApp.getThreadById(threadId);
    if (!thread) return JSON.stringify({ status: "error", message: "E-posta bulunamadı." });
    if (state === "read") thread.markRead();
    else if (state === "unread") thread.markUnread();
    else if (state === "archive") thread.moveToArchive();
    else return JSON.stringify({ status: "error", message: "Geçersiz işlem." });
    return JSON.stringify({ status: "success" });
  } catch (err) {
    return inboxError_(err);
  }
}

/**
 * GELEN KUTUSU KURULUMU: Apps Script düzenleyicisinde bu işlevi bir kez seçip "Çalıştır"a basın.
 * Google, Gmail'i okuma izni ister; izin verin. Sonra "Yürütme günlüğü"nde hangi hesabın
 * okunduğunu ve kaç e-posta bulunduğunu görürsünüz.
 */
function gelenKutusunuBagla() {
  var owner = getOwnerEmail_();
  var address = getInboxAddress_();
  var count = GmailApp.search(getInboxQuery_(), 0, 50).length;
  Logger.log("Panel bu Gmail hesabını okuyor: " + owner);
  Logger.log("Listelenecek adres: " + address);
  Logger.log("Bulunan yazışma (ilk 50 içinde): " + count);
  if (owner !== address && count === 0) {
    Logger.log("Henüz e-posta yok. " + address + " hesabında Gmail > Ayarlar > Yönlendirme ve POP/IMAP bölümünden " + owner + " adresine yönlendirme açın.");
  }
}

// =====================================================================
// ELLE ÇALIŞTIRILABİLİR YARDIMCI İŞLEVLER (Apps Script düzenleyicisinden)
// =====================================================================

/** Kurulumdan sonra bir kez çalıştırın: izinleri ister ve sayfaları hazırlar. */
function kurulumuTamamla() {
  var ss = getSpreadsheet();
  initAllSheets(ss); // veri silmez; yalnızca eksikleri ekler
  PropertiesService.getScriptProperties().setProperty("INIT_SCHEMA_VERSION", SCHEMA_VERSION);
  clearPublicCache_();
  Logger.log("Hazır. E-Tablo: " + ss.getUrl());
  Logger.log("Şifre ayarlı mı: " + (isPasswordConfigured_() ? "Evet" : "HAYIR — Proje Ayarları > Komut dosyası özellikleri > ADMIN_PASSWORD ekleyin"));
}

/** Şifreyi unutursanız: bu işlevi çalıştırın, ardından ADMIN_PASSWORD özelliğini yeniden ekleyin. */
function sifreyiSifirla() {
  var props = PropertiesService.getScriptProperties();
  props.deleteProperty("ADMIN_PASSWORD_HASH");
  props.deleteProperty("ADMIN_PASSWORD_SALT");
  CacheService.getScriptCache().remove("login_fails");
  Logger.log("Şifre sıfırlandı. Şimdi Proje Ayarları > Komut dosyası özellikleri'ne ADMIN_PASSWORD ekleyin.");
}
