/**
 * 1982 HAVACILAR DERNEĞİ - SİTEYE ÖZEL YÖNETİM SİSTEMİ (CMS)
 * -------------------------------------------------------------
 * Sürüm: 4.0 - Tam Entegre Site Yönetim Sistemi
 * 
 * Bu Apps Script kodu; 1982havacilar.org.tr sitesinin gerçek yapısına uygun
 * olarak 6 ana kategoriyi yönetir:
 *  1. Duyurular & Haberler
 *  2. Faaliyetlerimiz (Kategori, Galeri, Video)
 *  3. Aramızdan Ayrılanlar (Şehitlerimiz ve Vefat Eden Devrelerimiz)
 *  4. Yönetim & Denetim Kurulu
 *  5. Resmi Belgeler & Tüzük (PDF Yönetimi)
 *  6. Bağış, İletişim & Kurumsal Künye (IBAN, Adres, Telefon, DERBİS)
 */

// ==========================================
// GÜVENLİK VE AYARLAR
// ==========================================
var ADMIN_PASSWORD = "1982Havacilar!";
var SPREADSHEET_NAME = "1982 Havacılar Web Sitesi İçerik Yönetimi";
var DRIVE_FOLDER_NAME = "1982 Havacılar Web Belgeleri";

// ==========================================
// DO GET - API & PANEL SUNUCUSU
// ==========================================
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : '';
  
  if (action === 'getAllPublicData') {
    return getPublicDataResponse();
  }

  // Varsayılan: Siteye özel yönetim paneli HTML arayüzünü sun
  return HtmlService.createHtmlOutput(renderAdminPanelHtml())
    .setTitle("Yönetim Paneli · 1982 Havacılar Derneği")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// ==========================================
// E-TABLO VE BAŞLANGIÇ VERİLERİ (SEED)
// ==========================================
function getSpreadsheet() {
  var files = DriveApp.getFilesByName(SPREADSHEET_NAME);
  if (files.hasNext()) {
    return SpreadsheetApp.open(files.next());
  }
  var ss = SpreadsheetApp.create(SPREADSHEET_NAME);
  initAllSheets(ss);
  return ss;
}

function initAllSheets(ss) {
  // 1. DUYURULAR
  var shNews = ss.getSheetByName("Duyurular") || ss.insertSheet("Duyurular");
  if (shNews.getLastRow() === 0) {
    shNews.appendRow(["ID", "Başlık", "Kategori", "Tarih", "Kapak Görseli", "İçerik", "Ana Sayfada Göster", "Sıra", "Durum", "Güncellenme"]);
    shNews.appendRow([
      "duyuru_1",
      "Olağan Genel Kurul Toplantısı İlanı",
      "Genel Kurul",
      "2025-01-15",
      "",
      "<p>Derneğimizin Olağan Genel Kurul Toplantısı tüzüğümüz uyarınca dernek merkezimizde gerçekleştirilecektir. Tüm üyelerimizin katılımını önemle rica ederiz.</p>",
      "Evet",
      10,
      "Yayınlandı",
      new Date()
    ]);
  }

  // 2. FAALİYETLER
  var shActs = ss.getSheetByName("Faaliyetler") || ss.insertSheet("Faaliyetler");
  if (shActs.getLastRow() === 0) {
    shActs.appendRow(["ID", "Başlık", "Kategori", "Tarih", "Özet", "İçerik", "Fotoğraflar", "Video", "Sıra", "Durum", "Güncellenme"]);
    shActs.appendRow([
      "faaliyet_1",
      "TEV İş Birliği & Üniversite Eğitim Bursları",
      "Eğitime Destek",
      "2024-2025",
      "Türk Eğitim Vakfı (TEV) aracılığıyla havacı ve şehit/gazi çocukları başta olmak üzere üniversite öğrencilerine burs imkanı sağlıyoruz.",
      "<p>Eğitim, geleceğe yapılan en onurlu yatırımdır. Derneğimiz her akademik yılda burs kontenjanını artırarak geleceğin havacılarına ve gençlerine güç katmaya devam etmektedir.</p>",
      "",
      "",
      10,
      "Yayınlandı",
      new Date()
    ]);
    shActs.appendRow([
      "faaliyet_2",
      "C-130 Kazası Şehitlerimizi Anma ve Lokma Hayrı",
      "Şehitlerimizi Anma / Lokma",
      "2024",
      "Aziz şehitlerimizin ruhu için düzenlenen lokma hayrı ve geleneksel anma merasimi.",
      "<p>Vatan savunmasında canlarını feda eden kahraman silah arkadaşlarımızı rahmet, minnet ve dualarla anıyoruz. Ruhları şad olsun.</p>",
      "",
      "",
      20,
      "Yayınlandı",
      new Date()
    ]);
    shActs.appendRow([
      "faaliyet_3",
      "Medikal ve Sosyal Yardımlar",
      "Medikal & Ayni Yardım",
      "2024",
      "İhtiyaç sahibi mensuplarımıza tekerlekli sandalye, akülü araç ve sağlık destekleri ulaştırıldı.",
      "<p>Dayanışma ruhumuzla devrelerimizin ve ailelerinin iyi günde de zor günde de daima yanındayız.</p>",
      "",
      "",
      30,
      "Yayınlandı",
      new Date()
    ]);
    shActs.appendRow([
      "faaliyet_4",
      "Devre Buluşmaları ve Geleneksel Günler",
      "Devre Buluşmaları",
      "2024",
      "Sınıf arkadaşlarımızın ve ailelerinin bir araya geldiği geleneksel buluşma ve anma etkinlikleri.",
      "<p>Gaziemir'den havalanan dostluk meşalesini her yıl yeni buluşmalarla canlı tutuyoruz.</p>",
      "",
      "",
      40,
      "Yayınlandı",
      new Date()
    ]);
  }

  // 3. VEFAT EDENLER
  var shDep = ss.getSheetByName("Vefat_Edenler") || ss.insertSheet("Vefat_Edenler");
  if (shDep.getLastRow() === 0) {
    shDep.appendRow(["ID", "No", "Rütbe / Sınıf", "Adı", "Soyadı", "Sicil No", "Ayrılış Tarihi", "Vefat Tarihi", "Defin Yeri", "Şehit", "Not", "Sıra", "Güncellenme"]);
    
    // Şehidimiz Hüseyin Kutlu ve örnek başlangıç kayıtları
    var seedDeparted = [
      ["dep_58", 58, "Hv.Slh.Müht.Asb.Bçvş.", "Hüseyin", "KUTLU", "1982-L-16", "22.09.1999", "22.09.1999", "Eskişehir", "Evet", "ŞEHİT", 58],
      ["dep_77", 77, "Hv.İkm.Asb.Kd.Bçvş.", "Eren Ergin", "ÖZDEMİR", "1982-84", "16.02.2004", "01.02.2026", "Polatlı ANKARA", "Hayır", "-", 77],
      ["dep_78", 78, "Hv.Ulş.Asb.Kd.Bçvş.", "Hakan", "GÖKDEMİR", "1982-40", "01.09.2017", "09.08.2026", "Cimşit Mezarlığı ANKARA", "Hayır", "-", 78],
      ["dep_79", 79, "Hv.Mu.Asb.Kd.Bçvş.", "Metin", "FİDAN", "1982-37", "20.02.2006", "15.02.2025", "Salihli Asri Mezarlığı MANİSA", "Hayır", "-", 79],
      ["dep_80", 80, "Hv.Rd.Asb.Kd.Bçvş.", "Cazım", "HARPUTLU", "1982-42", "07.04.2015", "13.09.2025", "İzmir", "Hayır", "-", 80],
      ["dep_83", 83, "Hv.Rd.Asb.Kd.Bçvş.", "Erdoğan", "YÜCE", "1982-17", "05.02.2004", "03.05.2026", "Seferihisar", "Hayır", "-", 83]
    ];
    seedDeparted.forEach(function(row) {
      shDep.appendRow([row[0], row[1], row[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9], row[10], row[11], new Date()]);
    });
  }

  // 4. YÖNETİM KURULU
  var shMgmt = ss.getSheetByName("Yonetim_Kurulu") || ss.insertSheet("Yonetim_Kurulu");
  if (shMgmt.getLastRow() === 0) {
    shMgmt.appendRow(["ID", "Kurul Türü", "Görevi", "Adı Soyadı", "Sıra", "Güncellenme"]);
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
  if (shDocs.getLastRow() === 0) {
    shDocs.appendRow(["ID", "Başlık", "Kategori", "Dosya URL", "Açıklama", "Sıra", "Güncellenme"]);
    shDocs.appendRow([
      "doc_1",
      "Sivil Toplumla İlişkiler Onaylı Güncel Tüzük",
      "tuzuk",
      "/belgeler/G%C3%BCncel%20T%C3%BCz%C3%BCk%20Dosyas%C4%B1.pdf",
      "İlgili makam tarafından onaylanmış resmi tüzük metni.",
      10,
      new Date()
    ]);
    shDocs.appendRow([
      "doc_2",
      "Resmi Üyelik Kayıt Formu",
      "uyelik",
      "/belgeler/82'L%C4%B0%20HAVACILAR%20DERNEK%20KAYIT.docx.pdf",
      "Islak imzalı teslim edilmesi gereken resmi üyelik başvuru formu.",
      20,
      new Date()
    ]);
  }

  // 6. GENEL BİLGİLER & İLETİŞİM
  var shGen = ss.getSheetByName("Genel_Bilgiler") || ss.insertSheet("Genel_Bilgiler");
  if (shGen.getLastRow() === 0) {
    shGen.appendRow(["Anahtar", "Değer", "Açıklama"]);
    var genDefaults = [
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
      ["mersis_no", "0001272558300001", "Mersis No"],
      ["stat_years", "43+", "Kardeşlik Yılı"],
      ["stat_members", "500+", "Mezun ve Aile"]
    ];
    genDefaults.forEach(function(row) {
      shGen.appendRow(row);
    });
  }

  // Varsayılan boş 'Sheet1' varsa kaldır
  var defaultSheet = ss.getSheetByName("Sheet1");
  if (defaultSheet && ss.getSheets().length > 1) {
    try { ss.deleteSheet(defaultSheet); } catch(e) {}
  }
}

// ==========================================
// CANLI SİTE İÇİN TOPLU PUBLIC VERİ API'SI
// ==========================================
function getPublicDataResponse() {
  try {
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

    // 1. Duyurular
    var shNews = ss.getSheetByName("Duyurular");
    if (shNews && shNews.getLastRow() > 1) {
      var dNews = shNews.getDataRange().getValues();
      for (var i = 1; i < dNews.length; i++) {
        var r = dNews[i];
        if (r[8] === "Yayınlandı") {
          result.news.push({
            id: r[0],
            title: r[1],
            category: r[2],
            date: formatDisplayDate(r[3]),
            rawDate: r[3],
            coverImage: r[4],
            content: r[5],
            showOnHome: (r[6] === "Evet"),
            order: parseInt(r[7], 10) || (i * 10)
          });
        }
      }
      result.news.sort(function(a, b) { return a.order - b.order; });
    }

    // 2. Faaliyetler
    var shActs = ss.getSheetByName("Faaliyetler");
    if (shActs && shActs.getLastRow() > 1) {
      var dActs = shActs.getDataRange().getValues();
      for (var j = 1; j < dActs.length; j++) {
        var rj = dActs[j];
        if (rj[9] === "Yayınlandı") {
          var photos = String(rj[6] || "").split(/[\n,]+/).map(function(u){ return u.trim(); }).filter(Boolean);
          result.activities.push({
            id: rj[0],
            title: rj[1],
            category: rj[2],
            date: formatDisplayDate(rj[3]),
            summary: rj[4],
            content: rj[5],
            photos: photos,
            video: rj[7],
            order: parseInt(rj[8], 10) || (j * 10)
          });
        }
      }
      result.activities.sort(function(a, b) { return a.order - b.order; });
    }

    // 3. Vefat Edenler
    var shDep = ss.getSheetByName("Vefat_Edenler");
    if (shDep && shDep.getLastRow() > 1) {
      var dDep = shDep.getDataRange().getValues();
      for (var k = 1; k < dDep.length; k++) {
        var rk = dDep[k];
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
          sehit: (rk[9] === "Evet"),
          note: rk[10] || "-",
          order: parseInt(rk[11], 10) || k
        });
      }
      result.departed.sort(function(a, b) { return a.order - b.order; });
    }

    // 4. Yönetim Kurulu
    var shMgmt = ss.getSheetByName("Yonetim_Kurulu");
    if (shMgmt && shMgmt.getLastRow() > 1) {
      var dMgmt = shMgmt.getDataRange().getValues();
      for (var m = 1; m < dMgmt.length; m++) {
        var rm = dMgmt[m];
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

    // 5. Belgeler
    var shDocs = ss.getSheetByName("Belgeler");
    if (shDocs && shDocs.getLastRow() > 1) {
      var dDocs = shDocs.getDataRange().getValues();
      for (var n = 1; n < dDocs.length; n++) {
        var rn = dDocs[n];
        result.documents.push({
          id: rn[0],
          title: rn[1],
          category: rn[2],
          fileUrl: rn[3],
          description: rn[4],
          order: parseInt(rn[5], 10) || n
        });
      }
    }

    // 6. Genel Bilgiler
    var shGen = ss.getSheetByName("Genel_Bilgiler");
    if (shGen && shGen.getLastRow() > 1) {
      var dGen = shGen.getDataRange().getValues();
      for (var p = 1; p < dGen.length; p++) {
        var rp = dGen[p];
        if (rp[0]) {
          result.settings[String(rp[0]).trim()] = String(rp[1] || "").trim();
        }
      }
    }

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ==========================================
// RPC YÖNETİM METOTLARI (ADMIN PANEL İÇİN)
// ==========================================
function verifyAdminPassword(pass) {
  if (pass === ADMIN_PASSWORD) {
    return JSON.stringify({ status: "success", message: "Giriş başarılı." });
  }
  return JSON.stringify({ status: "error", message: "Geçersiz şifre!" });
}

function getAdminFullData(adminKey) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  var ss = getSpreadsheet();
  var data = {
    news: getSheetRows(ss, "Duyurular"),
    activities: getSheetRows(ss, "Faaliyetler"),
    departed: getSheetRows(ss, "Vefat_Edenler"),
    management: getSheetRows(ss, "Yonetim_Kurulu"),
    documents: getSheetRows(ss, "Belgeler"),
    settings: getSheetRows(ss, "Genel_Bilgiler")
  };

  return JSON.stringify({ status: "success", data: data });
}

function getSheetRows(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var vals = sheet.getDataRange().getValues();
  var headers = vals[0];
  var rows = [];

  for (var i = 1; i < vals.length; i++) {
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

function saveAdminRecord(table, record, adminKey) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(table);
  if (!sheet) return JSON.stringify({ status: "error", message: "Tablo bulunamadı: " + table });

  var id = record.ID || record.id;
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var targetRow = -1;

  if (id) {
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(id)) {
        targetRow = i + 1;
        break;
      }
    }
  }

  var newRow = [];
  headers.forEach(function(h) {
    var val = record[h] !== undefined ? record[h] : (record[h.toLowerCase()] !== undefined ? record[h.toLowerCase()] : "");
    if (h === "Güncellenme") val = new Date();
    newRow.push(val);
  });

  if (targetRow !== -1) {
    sheet.getRange(targetRow, 1, 1, newRow.length).setValues([newRow]);
    return JSON.stringify({ status: "success", message: "Kayıt güncellendi.", id: id });
  } else {
    var newId = (record.prefix || "rec") + "_" + new Date().getTime();
    newRow[0] = newId;
    sheet.appendRow(newRow);
    return JSON.stringify({ status: "success", message: "Yeni kayıt oluşturuldu.", id: newId });
  }
}

function deleteAdminRecord(table, id, adminKey) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(table);
  if (!sheet) return JSON.stringify({ status: "error", message: "Tablo bulunamadı: " + table });

  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return JSON.stringify({ status: "success", message: "Kayıt silindi." });
    }
  }
  return JSON.stringify({ status: "error", message: "Kayıt bulunamadı." });
}

function saveAdminSettings(settingsObj, adminKey) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName("Genel_Bilgiler");
  if (!sheet) return JSON.stringify({ status: "error", message: "Genel_Bilgiler tablosu bulunamadı" });

  var data = sheet.getDataRange().getValues();
  var existingKeys = {};
  for (var i = 1; i < data.length; i++) {
    var k = String(data[i][0]).trim();
    if (k) existingKeys[k] = i + 1;
  }

  for (var prop in settingsObj) {
    if (settingsObj.hasOwnProperty(prop)) {
      var val = settingsObj[prop];
      if (existingKeys[prop]) {
        sheet.getRange(existingKeys[prop], 2).setValue(val);
      } else {
        sheet.appendRow([prop, val, ""]);
      }
    }
  }

  return JSON.stringify({ status: "success", message: "Genel ayarlar kaydedildi." });
}

function uploadAdminFiles(files, adminKey) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  var uploadedUrls = [];
  var folder;
  var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (folders.hasNext()) {
    folder = folders.next();
  } else {
    folder = DriveApp.createFolder(DRIVE_FOLDER_NAME);
  }
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  files.forEach(function(fObj) {
    try {
      var name = fObj.name || ("dosya_" + new Date().getTime());
      var type = fObj.type || "application/octet-stream";
      var dataBase64 = fObj.data.split(",")[1];
      var blob = Utilities.newBlob(Utilities.base64Decode(dataBase64), type, name);
      var file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

      if (type.indexOf("image") !== -1) {
        uploadedUrls.push("https://lh3.googleusercontent.com/d/" + file.getId());
      } else {
        uploadedUrls.push(file.getUrl());
      }
    } catch (err) {
      Logger.log("Upload error: " + err);
    }
  });

  return JSON.stringify({ status: "success", urls: uploadedUrls });
}

function formatDisplayDate(val) {
  if (!val) return "";
  if (val instanceof Date) {
    try {
      return Utilities.formatDate(val, "GMT+3", "dd.MM.yyyy");
    } catch(e) {
      return val.toString();
    }
  }
  return String(val).trim();
}

// ==========================================
// SITE-ÖZEL ADMIN PANELİ HTML VE CSS
// ==========================================
function renderAdminPanelHtml() {
  var html = '<!DOCTYPE html>' +
'<html lang="tr">' +
'<head>' +
'  <meta charset="UTF-8">' +
'  <meta name="viewport" content="width=device-width, initial-scale=1.0">' +
'  <title>Yönetim Paneli · 1982 Havacılar Derneği</title>' +
'  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">' +
'  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">' +
'  <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">' +
'  <style>' +
'    :root {' +
'      --navy: #0d1b2a; --navy-light: #1b2d42; --navy-dark: #070d14;' +
'      --gold: #c9a84c; --gold-dark: #a88430; --gold-light: #fdfaf0;' +
'      --bg: #f8fafc; --card: #ffffff; --text: #0f172a; --muted: #64748b; --border: #e2e8f0;' +
'      --radius: 12px; --sidebar-w: 280px;' +
'    }' +
'    * { box-sizing: border-box; margin: 0; padding: 0; font-family: "Manrope", sans-serif; }' +
'    body { background-color: var(--bg); color: var(--text); min-height: 100vh; display: flex; }' +
'    .login-overlay { position: fixed; inset: 0; background: linear-gradient(135deg, #070d14 0%, #0d1b2a 100%); display: flex; align-items: center; justify-content: center; z-index: 99999; padding: 1.5rem; }' +
'    .login-box { background: white; border-radius: 20px; padding: 2.5rem; max-width: 440px; width: 100%; box-shadow: 0 20px 50px rgba(0,0,0,0.4); text-align: center; border-top: 6px solid var(--gold); }' +
'    .login-crest { width: 72px; height: 72px; background: var(--navy); color: var(--gold); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 2rem; margin: 0 auto 1.2rem; border: 3px solid var(--gold); }' +
'    .login-title { font-size: 1.4rem; font-weight: 800; color: var(--navy); }' +
'    .login-sub { font-size: 0.85rem; color: var(--muted); margin: 0.4rem 0 1.5rem; line-height: 1.4; }' +
'    .login-admin-tag { background: #f1f5f9; padding: 0.6rem; border-radius: 8px; font-size: 0.82rem; margin-bottom: 1.2rem; color: #334155; display: flex; align-items: center; justify-content: center; gap: 0.5rem; }' +
'    .login-input { width: 100%; padding: 0.9rem 1.1rem; border: 2px solid var(--border); border-radius: 10px; font-size: 1rem; margin-bottom: 1rem; }' +
'    .login-input:focus { outline: none; border-color: var(--navy); }' +
'    .login-btn { width: 100%; padding: 0.9rem; background: var(--navy); color: white; border: none; border-radius: 10px; font-weight: 700; font-size: 1rem; cursor: pointer; }' +
'    .login-btn:hover { background: var(--navy-light); }' +
'    .login-err { color: #dc2626; font-size: 0.85rem; margin-top: 0.8rem; display: none; font-weight: 600; }' +
'    .app-layout { display: flex; width: 100%; min-height: 100vh; }' +
'    .sidebar { width: var(--sidebar-w); background: var(--navy); color: white; display: flex; flex-direction: column; flex-shrink: 0; border-right: 3px solid var(--gold); position: sticky; top: 0; height: 100vh; overflow-y: auto; }' +
'    .brand { padding: 1.8rem 1.4rem; border-bottom: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 0.9rem; }' +
'    .brand-logo { width: 44px; height: 44px; border-radius: 50%; background: var(--gold); color: var(--navy); display: flex; align-items: center; justify-content: center; font-size: 1.3rem; font-weight: 800; }' +
'    .brand-text h1 { font-size: 1rem; font-weight: 800; color: white; line-height: 1.2; }' +
'    .brand-text span { font-size: 0.72rem; color: var(--gold); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }' +
'    .nav-tabs { list-style: none; padding: 1.2rem 0.8rem; flex: 1; display: flex; flex-direction: column; gap: 0.35rem; }' +
'    .nav-item { display: flex; align-items: center; gap: 0.9rem; padding: 0.85rem 1rem; border-radius: 8px; color: #cbd5e1; text-decoration: none; font-size: 0.9rem; font-weight: 600; cursor: pointer; }' +
'    .nav-item i { width: 20px; font-size: 1.05rem; text-align: center; }' +
'    .nav-item:hover { background: rgba(255,255,255,0.08); color: white; }' +
'    .nav-item.active { background: var(--gold); color: var(--navy); font-weight: 800; }' +
'    .nav-item.active i { color: var(--navy); }' +
'    .sidebar-footer { padding: 1.2rem; border-top: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center; }' +
'    .site-link { color: var(--gold); text-decoration: none; font-size: 0.82rem; font-weight: 700; display: flex; align-items: center; gap: 0.4rem; }' +
'    .logout-btn { background: rgba(255,255,255,0.1); border: none; color: white; padding: 0.4rem 0.8rem; border-radius: 6px; cursor: pointer; font-size: 0.78rem; }' +
'    .content-area { flex: 1; padding: 2.2rem; overflow-y: auto; max-width: 1200px; margin: 0 auto; }' +
'    .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; flex-wrap: wrap; gap: 1rem; }' +
'    .panel-title h2 { font-size: 1.6rem; font-weight: 800; color: var(--navy); display: flex; align-items: center; gap: 0.7rem; }' +
'    .panel-title p { font-size: 0.88rem; color: var(--muted); margin-top: 0.2rem; }' +
'    .btn-create { background: var(--navy); color: white; padding: 0.75rem 1.4rem; border-radius: 8px; font-weight: 700; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem; }' +
'    .btn-create:hover { background: var(--navy-light); }' +
'    .search-filter-bar { display: flex; gap: 1rem; margin-bottom: 1.5rem; align-items: center; flex-wrap: wrap; }' +
'    .search-box { flex: 1; min-width: 260px; position: relative; }' +
'    .search-box i { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: var(--muted); }' +
'    .search-box input { width: 100%; padding: 0.75rem 1rem 0.75rem 2.5rem; border: 1.5px solid var(--border); border-radius: 8px; font-size: 0.9rem; }' +
'    .search-box input:focus { outline: none; border-color: var(--navy); }' +
'    .data-table-card { background: white; border-radius: var(--radius); border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.03); overflow: hidden; }' +
'    .cms-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }' +
'    .cms-table th { background: #f8fafc; padding: 1rem 1.2rem; font-weight: 700; color: var(--navy); border-bottom: 2px solid var(--border); }' +
'    .cms-table td { padding: 1rem 1.2rem; border-bottom: 1px solid var(--border); color: #334155; vertical-align: middle; }' +
'    .cms-table tr:hover { background: #fdfdfd; }' +
'    .badge { font-size: 0.72rem; font-weight: 700; padding: 3px 8px; border-radius: 6px; display: inline-block; }' +
'    .badge-pub { background: #dcfce7; color: #166534; }' +
'    .badge-draft { background: #fef3c7; color: #92400e; }' +
'    .badge-sehit { background: #fee2e2; color: #991b1b; font-weight: 800; border: 1px solid #fecaca; }' +
'    .action-btns { display: flex; gap: 0.4rem; justify-content: flex-end; }' +
'    .btn-act { padding: 0.45rem 0.8rem; border-radius: 6px; border: 1px solid var(--border); background: white; cursor: pointer; font-size: 0.8rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.3rem; }' +
'    .btn-act:hover { background: #f1f5f9; }' +
'    .btn-act.danger { color: #dc2626; border-color: #fecaca; }' +
'    .btn-act.danger:hover { background: #fee2e2; }' +
'    .modal-overlay { position: fixed; inset: 0; background: rgba(13,27,42,0.7); display: none; align-items: center; justify-content: center; z-index: 10000; padding: 1.5rem; overflow-y: auto; }' +
'    .modal-card { background: white; border-radius: 16px; width: 100%; max-width: 820px; max-height: 90vh; overflow-y: auto; padding: 2.2rem; box-shadow: 0 20px 60px rgba(0,0,0,0.3); position: relative; }' +
'    .modal-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid var(--border); padding-bottom: 1rem; margin-bottom: 1.5rem; }' +
'    .modal-header h3 { font-size: 1.3rem; font-weight: 800; color: var(--navy); display: flex; align-items: center; gap: 0.6rem; }' +
'    .modal-close { background: none; border: none; font-size: 1.4rem; color: var(--muted); cursor: pointer; }' +
'    .form-group { margin-bottom: 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; }' +
'    .form-group label { font-size: 0.85rem; font-weight: 700; color: #1e293b; }' +
'    .form-control { padding: 0.75rem 0.9rem; border: 1.5px solid var(--border); border-radius: 8px; font-size: 0.92rem; }' +
'    .form-control:focus { outline: none; border-color: var(--navy); }' +
'    .form-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }' +
'    .form-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; }' +
'    .modal-footer { display: flex; justify-content: flex-end; gap: 0.8rem; margin-top: 2rem; border-top: 1px solid var(--border); padding-top: 1.2rem; }' +
'    .btn-cancel { background: #f1f5f9; border: 1px solid var(--border); color: #334155; padding: 0.75rem 1.4rem; border-radius: 8px; font-weight: 700; cursor: pointer; }' +
'    .btn-save { background: var(--navy); color: white; border: none; padding: 0.75rem 1.8rem; border-radius: 8px; font-weight: 700; cursor: pointer; }' +
'    .btn-save:hover { background: var(--navy-light); }' +
'    .toast-box { position: fixed; bottom: 25px; right: 25px; background: var(--navy); color: white; padding: 1rem 1.5rem; border-radius: 8px; box-shadow: 0 6px 20px rgba(0,0,0,0.25); border-left: 5px solid var(--gold); display: none; z-index: 999999; font-size: 0.9rem; font-weight: 600; }' +
'  </style>' +
'</head>' +
'<body>' +
'  <!-- 1. GİRİŞ MODALİ -->' +
'  <div class="login-overlay" id="loginScreen">' +
'    <div class="login-box">' +
'      <div class="login-crest"><i class="fas fa-plane-departure"></i></div>' +
'      <h2 class="login-title">Yönetim Paneli</h2>' +
'      <p class="login-sub">1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği</p>' +
'      <div class="login-admin-tag">' +
'        <i class="fas fa-shield-halved" style="color: #16a34a;"></i>' +
'        Yetkili Girişi: <strong>itsaygin@gmail.com</strong>' +
'      </div>' +
'      <input type="password" id="inputPass" class="login-input" placeholder="Yönetici Şifresini Giriniz..." onkeydown="if(event.key===\'Enter\') doLogin()">' +
'      <button type="button" class="login-btn" id="btnLogin" onclick="doLogin()">' +
'        <i class="fas fa-lock-open"></i> Güvenli Giriş Yap' +
'      </button>' +
'      <div class="login-err" id="loginErrText">Hatalı şifre! Lütfen tekrar deneyiniz.</div>' +
'    </div>' +
'  </div>' +
'  <!-- 2. ANA PANEL DÜZENİ -->' +
'  <div class="app-layout" id="mainApp" style="display: none;">' +
'    <!-- YAN MENÜ -->' +
'    <aside class="sidebar">' +
'      <div class="brand">' +
'        <div class="brand-logo">82</div>' +
'        <div class="brand-text">' +
'          <h1>1982 HAVACILAR</h1>' +
'          <span>Yönetim Sistemi</span>' +
'        </div>' +
'      </div>' +
'      <ul class="nav-tabs">' +
'        <li class="nav-item active" onclick="switchTab(\'news\')">' +
'          <i class="fas fa-bullhorn"></i><span>Duyurular & Haberler</span>' +
'        </li>' +
'        <li class="nav-item" onclick="switchTab(\'activities\')">' +
'          <i class="fas fa-award"></i><span>Faaliyetlerimiz</span>' +
'        </li>' +
'        <li class="nav-item" onclick="switchTab(\'departed\')">' +
'          <i class="fas fa-star-and-crescent"></i><span>Aramızdan Ayrılanlar</span>' +
'        </li>' +
'        <li class="nav-item" onclick="switchTab(\'management\')">' +
'          <i class="fas fa-users-gear"></i><span>Yönetim & Denetim</span>' +
'        </li>' +
'        <li class="nav-item" onclick="switchTab(\'documents\')">' +
'          <i class="fas fa-file-pdf"></i><span>Resmi Belgeler & Tüzük</span>' +
'        </li>' +
'        <li class="nav-item" onclick="switchTab(\'settings\')">' +
'          <i class="fas fa-building-columns"></i><span>Bağış & İletişim</span>' +
'        </li>' +
'      </ul>' +
'      <div class="sidebar-footer">' +
'        <a href="https://1982havacilar.org.tr/" target="_blank" class="site-link">' +
'          <i class="fas fa-external-link-alt"></i> Canlı Siteyi Aç' +
'        </a>' +
'        <button class="logout-btn" onclick="doLogout()"><i class="fas fa-right-from-bracket"></i> Çıkış</button>' +
'      </div>' +
'    </aside>' +
'    <!-- İÇERİK BÖLÜMÜ -->' +
'    <main class="content-area">' +
'      <!-- TAB 1: DUYURULAR -->' +
'      <section id="tab-news" class="tab-pane">' +
'        <div class="panel-head">' +
'          <div class="panel-title">' +
'            <h2><i class="fas fa-bullhorn" style="color: var(--gold);"></i> Duyurular ve Haberler</h2>' +
'            <p>Canlı web sitenizde yayınlanacak resmi duyuru, toplantı ve haberleri buradan yönetebilirsiniz.</p>' +
'          </div>' +
'          <button class="btn-create" onclick="openNewsModal()"><i class="fas fa-plus"></i> Yeni Duyuru Ekle</button>' +
'        </div>' +
'        <div class="search-filter-bar">' +
'          <div class="search-box">' +
'            <i class="fas fa-search"></i>' +
'            <input type="text" id="searchNews" placeholder="Duyuru başlığı veya içerikte ara..." oninput="filterNews()">' +
'          </div>' +
'        </div>' +
'        <div class="data-table-card">' +
'          <table class="cms-table">' +
'            <thead>' +
'              <tr><th>Başlık</th><th>Kategori</th><th>Tarih</th><th>Ana Sayfa</th><th>Durum</th><th style="text-align: right;">İşlemler</th></tr>' +
'            </thead>' +
'            <tbody id="newsTableBody"><tr><td colspan="6" style="text-align:center;">Yükleniyor...</td></tr></tbody>' +
'          </table>' +
'        </div>' +
'      </section>' +
'      <!-- TAB 2: FAALİYETLER -->' +
'      <section id="tab-activities" class="tab-pane" style="display: none;">' +
'        <div class="panel-head">' +
'          <div class="panel-title">' +
'            <h2><i class="fas fa-award" style="color: var(--gold);"></i> Faaliyetlerimiz</h2>' +
'            <p>TEV bursları, afet destekleri, lokma hayrı, devre buluşmaları ve diğer sosyal faaliyetlerinizi yönetin.</p>' +
'          </div>' +
'          <button class="btn-create" onclick="openActivityModal()"><i class="fas fa-plus"></i> Yeni Faaliyet Ekle</button>' +
'        </div>' +
'        <div class="search-filter-bar">' +
'          <div class="search-box">' +
'            <i class="fas fa-search"></i>' +
'            <input type="text" id="searchActs" placeholder="Faaliyet ara..." oninput="filterActivities()">' +
'          </div>' +
'        </div>' +
'        <div class="data-table-card">' +
'          <table class="cms-table">' +
'            <thead>' +
'              <tr><th>Faaliyet Adı</th><th>Kategori</th><th>Tarih</th><th>Fotoğraflar</th><th>Durum</th><th style="text-align: right;">İşlemler</th></tr>' +
'            </thead>' +
'            <tbody id="actsTableBody"><tr><td colspan="6" style="text-align:center;">Yükleniyor...</td></tr></tbody>' +
'          </table>' +
'        </div>' +
'      </section>' +
'      <!-- TAB 3: ARAMIZDAN AYRILANLAR -->' +
'      <section id="tab-departed" class="tab-pane" style="display: none;">' +
'        <div class="panel-head">' +
'          <div class="panel-title">' +
'            <h2><i class="fas fa-star-and-crescent" style="color: var(--gold);"></i> Aramızdan Ayrılanlar (84 Kayıt + Şehitlerimiz)</h2>' +
'            <p>Aramızdan ayrılan devrelerimizin ve şehitlerimizin sicil, vefat tarihi ve kabir yeri kayıtlarını yönetin.</p>' +
'          </div>' +
'          <button class="btn-create" onclick="openDepartedModal()"><i class="fas fa-user-plus"></i> Yeni Vefat Kaydı Ekle</button>' +
'        </div>' +
'        <div class="search-filter-bar">' +
'          <div class="search-box">' +
'            <i class="fas fa-search"></i>' +
'            <input type="text" id="searchDep" placeholder="İsim, soyisim veya sicil no ile ara..." oninput="filterDeparted()">' +
'          </div>' +
'        </div>' +
'        <div class="data-table-card">' +
'          <table class="cms-table">' +
'            <thead>' +
'              <tr><th>No</th><th>Sınıf / Rütbe</th><th>Adı Soyadı</th><th>Sicil No</th><th>Vefat Tarihi</th><th>Defin Yeri</th><th>Durum</th><th style="text-align: right;">İşlemler</th></tr>' +
'            </thead>' +
'            <tbody id="depTableBody"><tr><td colspan="8" style="text-align:center;">Yükleniyor...</td></tr></tbody>' +
'          </table>' +
'        </div>' +
'      </section>' +
'      <!-- TAB 4: YÖNETİM & DENETİM -->' +
'      <section id="tab-management" class="tab-pane" style="display: none;">' +
'        <div class="panel-head">' +
'          <div class="panel-title">' +
'            <h2><i class="fas fa-users-gear" style="color: var(--gold);"></i> Yönetim & Denetim Kurulu</h2>' +
'            <p>Kurucu üyeler, Yönetim Kurulu ve Denetim Kurulu üyelerinin görev ve isimlerini güncelleyin.</p>' +
'          </div>' +
'          <button class="btn-create" onclick="openManagementModal()"><i class="fas fa-plus"></i> Yeni Üye Ekle</button>' +
'        </div>' +
'        <div class="data-table-card">' +
'          <table class="cms-table">' +
'            <thead>' +
'              <tr><th>Kurul</th><th>Görevi</th><th>Adı Soyadı</th><th>Sıra</th><th style="text-align: right;">İşlemler</th></tr>' +
'            </thead>' +
'            <tbody id="mgmtTableBody"><tr><td colspan="5" style="text-align:center;">Yükleniyor...</td></tr></tbody>' +
'          </table>' +
'        </div>' +
'      </section>' +
'      <!-- TAB 5: BELGELER & TÜZÜK -->' +
'      <section id="tab-documents" class="tab-pane" style="display: none;">' +
'        <div class="panel-head">' +
'          <div class="panel-title">' +
'            <h2><i class="fas fa-file-pdf" style="color: var(--gold);"></i> Resmi Belgeler & Tüzük</h2>' +
'            <p>Sitede yer alan Güncel Tüzük PDF\'i ve Resmi Üyelik Kayıt Formu PDF\'lerini güncelleyin.</p>' +
'          </div>' +
'          <button class="btn-create" onclick="openDocModal()"><i class="fas fa-upload"></i> Yeni Belge Ekle</button>' +
'        </div>' +
'        <div class="data-table-card">' +
'          <table class="cms-table">' +
'            <thead>' +
'              <tr><th>Belge Başlığı</th><th>Sayfa</th><th>Dosya Bağlantısı</th><th>Açıklama</th><th style="text-align: right;">İşlemler</th></tr>' +
'            </thead>' +
'            <tbody id="docsTableBody"><tr><td colspan="5" style="text-align:center;">Yükleniyor...</td></tr></tbody>' +
'          </table>' +
'        </div>' +
'      </section>' +
'      <!-- TAB 6: BAĞIŞ & İLETİŞİM BİLGİLERİ -->' +
'      <section id="tab-settings" class="tab-pane" style="display: none;">' +
'        <div class="panel-head">' +
'          <div class="panel-title">' +
'            <h2><i class="fas fa-building-columns" style="color: var(--gold);"></i> Bağış, İletişim ve Künye Bilgileri</h2>' +
'            <p>Sitede yer alan banka IBAN bilgileri, telefon, adres, e-posta ve resmi DERBİS künye kayıtlarını güncelleyin.</p>' +
'          </div>' +
'          <button class="btn-create" onclick="saveSettingsForm()"><i class="fas fa-save"></i> Değişiklikleri Kaydet</button>' +
'        </div>' +
'        <div class="data-table-card" style="padding: 2rem;">' +
'          <form id="settingsForm">' +
'            <h3 style="color:var(--navy); font-size:1.1rem; margin-bottom:1rem; border-bottom:2px solid var(--border); padding-bottom:0.5rem;">' +
'              <i class="fas fa-hand-holding-dollar" style="color:var(--gold);"></i> Banka ve Bağış Bilgileri' +
'            </h3>' +
'            <div class="form-grid-2">' +
'              <div class="form-group"><label>Banka Adı</label><input type="text" id="set_bank_name" class="form-control" placeholder="Türkiye İş Bankası"></div>' +
'              <div class="form-group"><label>IBAN Numarası</label><input type="text" id="set_iban" class="form-control" placeholder="TR97 0006 4000..."></div>' +
'            </div>' +
'            <div class="form-grid-2">' +
'              <div class="form-group"><label>Hesap Sahibi (Alıcı Adı)</label><input type="text" id="set_iban_receiver" class="form-control" placeholder="1982 Mezunu Havacılar Derneği"></div>' +
'              <div class="form-group"><label>Bağış Açıklama Notu</label><input type="text" id="set_iban_note" class="form-control" placeholder="bağış"></div>' +
'            </div>' +
'            <h3 style="color:var(--navy); font-size:1.1rem; margin: 2rem 0 1rem; border-bottom:2px solid var(--border); padding-bottom:0.5rem;">' +
'              <i class="fas fa-address-book" style="color:var(--gold);"></i> İletişim Bilgileri' +
'            </h3>' +
'            <div class="form-grid-2">' +
'              <div class="form-group"><label>Dernek Telefonu</label><input type="text" id="set_phone" class="form-control" placeholder="0-505-825 10 21"></div>' +
'              <div class="form-group"><label>Resmi E-Posta</label><input type="text" id="set_email" class="form-control" placeholder="bilgi@1982havacilar.org.tr"></div>' +
'            </div>' +
'            <div class="form-group"><label>Dernek Merkezi Adresi</label><textarea id="set_address" class="form-control" rows="2" placeholder="Atıfbey Mah. Lozan Cad..."></textarea></div>' +
'            <h3 style="color:var(--navy); font-size:1.1rem; margin: 2rem 0 1rem; border-bottom:2px solid var(--border); padding-bottom:0.5rem;">' +
'              <i class="fas fa-id-card" style="color:var(--gold);"></i> Kurumsal Künye (Resmi Numaralar)' +
'            </h3>' +
'            <div class="form-grid-2">' +
'              <div class="form-group"><label>DERBİS Kütük No</label><input type="text" id="set_derbis_no" class="form-control" placeholder="35-087-085"></div>' +
'              <div class="form-group"><label>Tescil No</label><input type="text" id="set_tescil_no" class="form-control" placeholder="38-087-085"></div>' +
'            </div>' +
'            <div class="form-grid-2">' +
'              <div class="form-group"><label>Vergi Numarası</label><input type="text" id="set_vergi_no" class="form-control" placeholder="0012725583"></div>' +
'              <div class="form-group"><label>Mersis Numarası</label><input type="text" id="set_mersis_no" class="form-control" placeholder="0001272558300001"></div>' +
'            </div>' +
'            <h3 style="color:var(--navy); font-size:1.1rem; margin: 2rem 0 1rem; border-bottom:2px solid var(--border); padding-bottom:0.5rem;">' +
'              <i class="fas fa-chart-simple" style="color:var(--gold);"></i> Ana Sayfa Sayaçları' +
'            </h3>' +
'            <div class="form-grid-2">' +
'              <div class="form-group"><label>Kardeşlik Yılı Sayacı (Örn: 43+)</label><input type="text" id="set_stat_years" class="form-control" placeholder="43+"></div>' +
'              <div class="form-group"><label>Mezun ve Aile Sayacı (Örn: 500+)</label><input type="text" id="set_stat_members" class="form-control" placeholder="500+"></div>' +
'            </div>' +
'          </form>' +
'        </div>' +
'      </section>' +
'    </main>' +
'  </div>' +
'  <!-- MODAL: DUYURU -->' +
'  <div class="modal-overlay" id="modalNews">' +
'    <div class="modal-card">' +
'      <div class="modal-header"><h3 id="newsModalTitle"><i class="fas fa-bullhorn"></i> Duyuru Düzenle</h3><button class="modal-close" onclick="closeModal(\'modalNews\')">&times;</button></div>' +
'      <input type="hidden" id="newsId">' +
'      <div class="form-group"><label>Duyuru Başlığı *</label><input type="text" id="newsTitle" class="form-control" placeholder="Duyuru başlığını yazınız..."></div>' +
'      <div class="form-grid-3">' +
'        <div class="form-group"><label>Kategori / Rozet</label><input type="text" id="newsCategory" class="form-control" placeholder="Genel Kurul, Taziye, Önemli..."></div>' +
'        <div class="form-group"><label>Duyuru Tarihi</label><input type="date" id="newsDate" class="form-control"></div>' +
'        <div class="form-group"><label>Ana Sayfada Göster</label><select id="newsShowHome" class="form-control"><option value="Evet">Evet</option><option value="Hayır">Hayır</option></select></div>' +
'      </div>' +
'      <div class="form-group"><label>Duyuru Metni / İçeriği</label><div id="newsQuill" style="height: 180px; background: white;"></div></div>' +
'      <div class="form-grid-2">' +
'        <div class="form-group"><label>Kapak Görseli URL</label><input type="text" id="newsCover" class="form-control" placeholder="https://..."></div>' +
'        <div class="form-group"><label>Yayın Durumu</label><select id="newsStatus" class="form-control"><option value="Yayınlandı">Yayınlandı</option><option value="Taslak">Taslak</option></select></div>' +
'      </div>' +
'      <div class="modal-footer"><button type="button" class="btn-cancel" onclick="closeModal(\'modalNews\')">İptal</button><button type="button" class="btn-save" onclick="saveNewsRecord()"><i class="fas fa-check"></i> Kaydet</button></div>' +
'    </div>' +
'  </div>' +
'  <!-- MODAL: FAALİYET -->' +
'  <div class="modal-overlay" id="modalActivity">' +
'    <div class="modal-card">' +
'      <div class="modal-header"><h3 id="actModalTitle"><i class="fas fa-award"></i> Faaliyet Düzenle</h3><button class="modal-close" onclick="closeModal(\'modalActivity\')">&times;</button></div>' +
'      <input type="hidden" id="actId">' +
'      <div class="form-group"><label>Faaliyet Başlığı *</label><input type="text" id="actTitle" class="form-control" placeholder="Örn: 2025 Yılı TEV Eğitim Bursları..."></div>' +
'      <div class="form-grid-3">' +
'        <div class="form-group"><label>Faaliyet Kategorisi</label><select id="actCategory" class="form-control"><option value="Eğitime Destek">Eğitime Destek (TEV Bursu)</option><option value="Afet Dayanışması">Afet Dayanışması</option><option value="Medikal & Ayni Yardım">Medikal & Ayni Yardım</option><option value="Şehitlerimizi Anma / Lokma">Şehitlerimizi Anma / Lokma</option><option value="Devre Buluşmaları">Devre Buluşmaları</option><option value="Genel Faaliyet">Genel Faaliyet</option></select></div>' +
'        <div class="form-group"><label>Faaliyet Tarihi / Yılı</label><input type="text" id="actDate" class="form-control" placeholder="Örn: 2024-2025 veya 25.10.2024"></div>' +
'        <div class="form-group"><label>Yayın Durumu</label><select id="actStatus" class="form-control"><option value="Yayınlandı">Yayınlandı</option><option value="Taslak">Taslak</option></select></div>' +
'      </div>' +
'      <div class="form-group"><label>Kısa Özet (Kartta Çıkacak Yazı)</label><textarea id="actSummary" class="form-control" rows="2" placeholder="Faaliyetin kısa tanıtımı..."></textarea></div>' +
'      <div class="form-group"><label>Detaylı Açıklama</label><div id="actQuill" style="height: 180px; background: white;"></div></div>' +
'      <div class="form-group"><label>Fotoğraf Galerisi URL\'leri (Her satıra bir link)</label><textarea id="actPhotos" class="form-control" rows="3" placeholder="https://..."></textarea></div>' +
'      <div class="form-group"><label>YouTube Video Bağlantısı</label><input type="text" id="actVideo" class="form-control" placeholder="https://www.youtube.com/watch?v=..."></div>' +
'      <div class="modal-footer"><button type="button" class="btn-cancel" onclick="closeModal(\'modalActivity\')">İptal</button><button type="button" class="btn-save" onclick="saveActivityRecord()"><i class="fas fa-check"></i> Kaydet</button></div>' +
'    </div>' +
'  </div>' +
'  <!-- MODAL: VEFAT KAYDI -->' +
'  <div class="modal-overlay" id="modalDeparted">' +
'    <div class="modal-card">' +
'      <div class="modal-header"><h3 id="depModalTitle"><i class="fas fa-star-and-crescent"></i> Vefat Kaydı Düzenle</h3><button class="modal-close" onclick="closeModal(\'modalDeparted\')">&times;</button></div>' +
'      <input type="hidden" id="depId">' +
'      <div class="form-grid-3">' +
'        <div class="form-group"><label>Sıra No</label><input type="number" id="depNo" class="form-control"></div>' +
'        <div class="form-group"><label>Sınıf / Rütbe *</label><input type="text" id="depRank" class="form-control" placeholder="Örn: Hv.P.Asb.Kd.Bçvş."></div>' +
'        <div class="form-group"><label>Sicil Numarası *</label><input type="text" id="depSicil" class="form-control" placeholder="Örn: 1982-L-48"></div>' +
'      </div>' +
'      <div class="form-grid-2">' +
'        <div class="form-group"><label>Adı *</label><input type="text" id="depName" class="form-control" placeholder="Adı..."></div>' +
'        <div class="form-group"><label>Soyadı *</label><input type="text" id="depSurname" class="form-control" placeholder="Soyadı..."></div>' +
'      </div>' +
'      <div class="form-grid-3">' +
'        <div class="form-group"><label>Ayrılış Tarihi</label><input type="text" id="depLeft" class="form-control" placeholder="GG.AA.YYYY"></div>' +
'        <div class="form-group"><label>Vefat Tarihi *</label><input type="text" id="depDied" class="form-control" placeholder="GG.AA.YYYY"></div>' +
'        <div class="form-group"><label>Şehit Mi?</label><select id="depSehit" class="form-control"><option value="Hayır">Hayır</option><option value="Evet">Evet (Şehit)</option></select></div>' +
'      </div>' +
'      <div class="form-group"><label>Defin Yeri / Mezarlık</label><input type="text" id="depBurial" class="form-control" placeholder="Örn: Asri Mezarlık Eskişehir"></div>' +
'      <div class="form-group"><label>Özel Not / Anma</label><input type="text" id="depNote" class="form-control" placeholder="Varsa özel not..."></div>' +
'      <div class="modal-footer"><button type="button" class="btn-cancel" onclick="closeModal(\'modalDeparted\')">İptal</button><button type="button" class="btn-save" onclick="saveDepartedRecord()"><i class="fas fa-check"></i> Kaydet</button></div>' +
'    </div>' +
'  </div>' +
'  <!-- MODAL: YÖNETİM KURULU -->' +
'  <div class="modal-overlay" id="modalManagement">' +
'    <div class="modal-card">' +
'      <div class="modal-header"><h3 id="mgmtModalTitle"><i class="fas fa-user-tie"></i> Kurul Üyesi Düzenle</h3><button class="modal-close" onclick="closeModal(\'modalManagement\')">&times;</button></div>' +
'      <input type="hidden" id="mgmtId">' +
'      <div class="form-grid-2">' +
'        <div class="form-group"><label>Kurul Türü</label><select id="mgmtBoardType" class="form-control"><option value="Yönetim Kurulu">Yönetim Kurulu (Asil)</option><option value="Denetim Kurulu">Denetim Kurulu</option><option value="Kurucu Üyeler">Kurucu Üyeler</option></select></div>' +
'        <div class="form-group"><label>Görevi</label><input type="text" id="mgmtRole" class="form-control" placeholder="Başkan, Sayman..."></div>' +
'      </div>' +
'      <div class="form-grid-2">' +
'        <div class="form-group"><label>Adı Soyadı *</label><input type="text" id="mgmtName" class="form-control" placeholder="Ad Soyad..."></div>' +
'        <div class="form-group"><label>Gösterim Sırası</label><input type="number" id="mgmtOrder" class="form-control" value="10"></div>' +
'      </div>' +
'      <div class="modal-footer"><button type="button" class="btn-cancel" onclick="closeModal(\'modalManagement\')">İptal</button><button type="button" class="btn-save" onclick="saveManagementRecord()"><i class="fas fa-check"></i> Kaydet</button></div>' +
'    </div>' +
'  </div>' +
'  <!-- MODAL: BELGELER -->' +
'  <div class="modal-overlay" id="modalDocument">' +
'    <div class="modal-card">' +
'      <div class="modal-header"><h3 id="docModalTitle"><i class="fas fa-file-pdf"></i> Belge Düzenle</h3><button class="modal-close" onclick="closeModal(\'modalDocument\')">&times;</button></div>' +
'      <input type="hidden" id="docId">' +
'      <div class="form-group"><label>Belge Başlığı *</label><input type="text" id="docTitle" class="form-control" placeholder="Örn: Güncel Tüzük Dosyası"></div>' +
'      <div class="form-grid-2">' +
'        <div class="form-group"><label>Görüntüleneceği Sayfa</label><select id="docCategory" class="form-control"><option value="tuzuk">Tüzük Sayfası (bylaws.html)</option><option value="uyelik">Üyelik Sayfası (membership.html)</option><option value="diger">Diğer Resmi Belgeler</option></select></div>' +
'        <div class="form-group"><label>Dosya Bağlantısı</label><input type="text" id="docUrl" class="form-control" placeholder="/belgeler/...pdf veya https://..."></div>' +
'      </div>' +
'      <div class="form-group"><label>Belge Açıklaması</label><textarea id="docDescription" class="form-control" rows="2" placeholder="Belge hakkında açıklama..."></textarea></div>' +
'      <div class="modal-footer"><button type="button" class="btn-cancel" onclick="closeModal(\'modalDocument\')">İptal</button><button type="button" class="btn-save" onclick="saveDocumentRecord()"><i class="fas fa-check"></i> Kaydet</button></div>' +
'    </div>' +
'  </div>' +
'  <div class="toast-box" id="toast"></div>' +
'  <script src="https://cdn.quilljs.com/1.3.6/quill.min.js"></script>' +
'  <script>' +
'    var currentAdminKey = sessionStorage.getItem("havacilar_adm_session") || "";' +
'    var fullData = { news: [], activities: [], departed: [], management: [], documents: [], settings: [] };' +
'    var newsQuillEditor = null;' +
'    var actQuillEditor = null;' +
'    function checkSession() {' +
'      if (currentAdminKey) {' +
'        document.getElementById("loginScreen").style.display = "none";' +
'        document.getElementById("mainApp").style.display = "flex";' +
'        initQuill();' +
'        loadAllAdminData();' +
'      } else {' +
'        document.getElementById("loginScreen").style.display = "flex";' +
'        document.getElementById("mainApp").style.display = "none";' +
'      }' +
'    }' +
'    function doLogin() {' +
'      var pass = document.getElementById("inputPass").value.trim();' +
'      var errEl = document.getElementById("loginErrText");' +
'      var btn = document.getElementById("btnLogin");' +
'      if (!pass) { errEl.textContent = "Lütfen şifrenizi giriniz."; errEl.style.display = "block"; return; }' +
'      errEl.style.display = "none";' +
'      btn.disabled = true;' +
'      btn.innerHTML = \'<i class="fas fa-spinner fa-spin"></i> Giriş Yapılıyor...\';' +
'      google.script.run' +
'        .withSuccessHandler(function(resStr) {' +
'          btn.disabled = false;' +
'          btn.innerHTML = \'<i class="fas fa-lock-open"></i> Güvenli Giriş Yap\';' +
'          var res = JSON.parse(resStr);' +
'          if (res.status === "success") {' +
'            currentAdminKey = pass;' +
'            sessionStorage.setItem("havacilar_adm_session", pass);' +
'            checkSession();' +
'          } else {' +
'            errEl.textContent = res.message || "Hatalı şifre!";' +
'            errEl.style.display = "block";' +
'          }' +
'        })' +
'        .withFailureHandler(function(err) {' +
'          btn.disabled = false;' +
'          btn.innerHTML = \'<i class="fas fa-lock-open"></i> Güvenli Giriş Yap\';' +
'          errEl.textContent = "Bağlantı hatası: " + err.toString();' +
'          errEl.style.display = "block";' +
'        })' +
'        .verifyAdminPassword(pass);' +
'    }' +
'    function doLogout() {' +
'      sessionStorage.removeItem("havacilar_adm_session");' +
'      currentAdminKey = "";' +
'      checkSession();' +
'    }' +
'    function initQuill() {' +
'      if (!newsQuillEditor) { newsQuillEditor = new Quill("#newsQuill", { theme: "snow", placeholder: "Duyuru metnini yazınız..." }); }' +
'      if (!actQuillEditor) { actQuillEditor = new Quill("#actQuill", { theme: "snow", placeholder: "Faaliyet detaylarını yazınız..." }); }' +
'    }' +
'    function switchTab(tabId) {' +
'      document.querySelectorAll(".tab-pane").forEach(function(p) { p.style.display = "none"; });' +
'      document.querySelectorAll(".nav-item").forEach(function(i) { i.classList.remove("active"); });' +
'      var targetPane = document.getElementById("tab-" + tabId);' +
'      if (targetPane) targetPane.style.display = "block";' +
'      var navItems = document.querySelectorAll(".nav-item");' +
'      var map = { "news": 0, "activities": 1, "departed": 2, "management": 3, "documents": 4, "settings": 5 };' +
'      if (map[tabId] !== undefined && navItems[map[tabId]]) navItems[map[tabId]].classList.add("active");' +
'    }' +
'    function loadAllAdminData() {' +
'      showToast("Veriler güncelleniyor...", "info");' +
'      google.script.run' +
'        .withSuccessHandler(function(resStr) {' +
'          var res = JSON.parse(resStr);' +
'          if (res.status === "success") {' +
'            fullData = res.data;' +
'            renderAllTables();' +
'            populateSettingsForm();' +
'            showToast("Veriler hazır! ✓", "success");' +
'          } else {' +
'            showToast("Hata: " + res.message, "error");' +
'          }' +
'        })' +
'        .withFailureHandler(function(err) {' +
'          showToast("Bağlantı hatası: " + err.toString(), "error");' +
'        })' +
'        .getAdminFullData(currentAdminKey);' +
'    }' +
'    function renderAllTables() {' +
'      renderNewsTable(fullData.news);' +
'      renderActsTable(fullData.activities);' +
'      renderDepTable(fullData.departed);' +
'      renderMgmtTable(fullData.management);' +
'      renderDocsTable(fullData.documents);' +
'    }' +
'    function renderNewsTable(items) {' +
'      var tbody = document.getElementById("newsTableBody");' +
'      if (!items || !items.length) {' +
'        tbody.innerHTML = \'<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--muted);">Kayıt bulunamadı.</td></tr>\';' +
'        return;' +
'      }' +
'      tbody.innerHTML = items.map(function(item, idx) {' +
'        var isPub = (item["Durum"] === "Yayınlandı");' +
'        var badge = isPub ? \'<span class="badge badge-pub">Yayında</span>\' : \'<span class="badge badge-draft">Taslak</span>\';' +
'        var homeBadge = (item["Ana Sayfada Göster"] === "Evet") ? \'<span style="color:#16a34a; font-weight:700;"><i class="fas fa-check"></i> Evet</span>\' : \'<span style="color:var(--muted);">Hayır</span>\';' +
'        return \'<tr>\' +' +
'          \'<td><strong>\' + escapeHtml(item["Başlık"]) + \'</strong></td>\' +' +
'          \'<td>\' + escapeHtml(item["Kategori"] || "-") + \'</td>\' +' +
'          \'<td>\' + (item["Tarih_display"] || item["Tarih"] || "-") + \'</td>\' +' +
'          \'<td>\' + homeBadge + \'</td>\' +' +
'          \'<td>\' + badge + \'</td>\' +' +
'          \'<td style="text-align: right;">\' +' +
'            \'<div class="action-btns">\' +' +
'              \'<button class="btn-act" onclick="editNews(\' + idx + \')"><i class="fas fa-edit"></i> Düzenle</button>\' +' +
'              \'<button class="btn-act danger" onclick="deleteRecordItem(\\\'Duyurular\\\', \\\'\' + item["ID"] + \'\\\')"><i class="fas fa-trash"></i></button>\' +' +
'            \'</div>\' +' +
'          \'</td>\' +' +
'        \'</tr>\';' +
'      }).join("");' +
'    }' +
'    function renderActsTable(items) {' +
'      var tbody = document.getElementById("actsTableBody");' +
'      if (!items || !items.length) {' +
'        tbody.innerHTML = \'<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--muted);">Kayıt bulunamadı.</td></tr>\';' +
'        return;' +
'      }' +
'      tbody.innerHTML = items.map(function(item, idx) {' +
'        var isPub = (item["Durum"] === "Yayınlandı");' +
'        var badge = isPub ? \'<span class="badge badge-pub">Yayında</span>\' : \'<span class="badge badge-draft">Taslak</span>\';' +
'        var photoCount = String(item["Fotoğraflar"] || "").split(/[\\n,]+/).filter(Boolean).length;' +
'        return \'<tr>\' +' +
'          \'<td><strong>\' + escapeHtml(item["Başlık"]) + \'</strong></td>\' +' +
'          \'<td><span class="badge" style="background:#f1f5f9; color:var(--navy);">\' + escapeHtml(item["Kategori"] || "-") + \'</span></td>\' +' +
'          \'<td>\' + escapeHtml(item["Tarih"] || "-") + \'</td>\' +' +
'          \'<td>\' + (photoCount > 0 ? photoCount + " Fotoğraf" : "-") + \'</td>\' +' +
'          \'<td>\' + badge + \'</td>\' +' +
'          \'<td style="text-align: right;">\' +' +
'            \'<div class="action-btns">\' +' +
'              \'<button class="btn-act" onclick="editActivity(\' + idx + \')"><i class="fas fa-edit"></i> Düzenle</button>\' +' +
'              \'<button class="btn-act danger" onclick="deleteRecordItem(\\\'Faaliyetler\\\', \\\'\' + item["ID"] + \'\\\')"><i class="fas fa-trash"></i></button>\' +' +
'            \'</div>\' +' +
'          \'</td>\' +' +
'        \'</tr>\';' +
'      }).join("");' +
'    }' +
'    function renderDepTable(items) {' +
'      var tbody = document.getElementById("depTableBody");' +
'      if (!items || !items.length) {' +
'        tbody.innerHTML = \'<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--muted);">Kayıt bulunamadı.</td></tr>\';' +
'        return;' +
'      }' +
'      tbody.innerHTML = items.map(function(item, idx) {' +
'        var isSehit = (item["Şehit"] === "Evet");' +
'        var statusBadge = isSehit ? \'<span class="badge badge-sehit"><i class="fas fa-star-and-crescent"></i> ŞEHİT</span>\' : \'<span style="color:var(--muted); font-size:0.8rem;">Vefat</span>\';' +
'        return \'<tr>\' +' +
'          \'<td><strong>\' + (item["No"] || (idx + 1)) + \'</strong></td>\' +' +
'          \'<td>\' + escapeHtml(item["Rütbe / Sınıf"] || "-") + \'</td>\' +' +
'          \'<td><strong>\' + escapeHtml(item["Adı"]) + " " + escapeHtml(item["Soyadı"]) + \'</strong></td>\' +' +
'          \'<td><code>\' + escapeHtml(item["Sicil No"] || "-") + \'</code></td>\' +' +
'          \'<td>\' + escapeHtml(item["Vefat Tarihi"] || "-") + \'</td>\' +' +
'          \'<td>\' + escapeHtml(item["Defin Yeri"] || "-") + \'</td>\' +' +
'          \'<td>\' + statusBadge + \'</td>\' +' +
'          \'<td style="text-align: right;">\' +' +
'            \'<div class="action-btns">\' +' +
'              \'<button class="btn-act" onclick="editDeparted(\' + idx + \')"><i class="fas fa-edit"></i> Düzenle</button>\' +' +
'              \'<button class="btn-act danger" onclick="deleteRecordItem(\\\'Vefat_Edenler\\\', \\\'\' + item["ID"] + \'\\\')"><i class="fas fa-trash"></i></button>\' +' +
'            \'</div>\' +' +
'          \'</td>\' +' +
'        \'</tr>\';' +
'      }).join("");' +
'    }' +
'    function renderMgmtTable(items) {' +
'      var tbody = document.getElementById("mgmtTableBody");' +
'      if (!items || !items.length) {' +
'        tbody.innerHTML = \'<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--muted);">Kayıt bulunamadı.</td></tr>\';' +
'        return;' +
'      }' +
'      tbody.innerHTML = items.map(function(item, idx) {' +
'        return \'<tr>\' +' +
'          \'<td><span class="badge" style="background:#e0f2fe; color:#0369a1;">\' + escapeHtml(item["Kurul Türü"] || "-") + \'</span></td>\' +' +
'          \'<td><strong>\' + escapeHtml(item["Görevi"] || "-") + \'</strong></td>\' +' +
'          \'<td>\' + escapeHtml(item["Adı Soyadı"] || "-") + \'</td>\' +' +
'          \'<td>\' + (item["Sıra"] || "-") + \'</td>\' +' +
'          \'<td style="text-align: right;">\' +' +
'            \'<div class="action-btns">\' +' +
'              \'<button class="btn-act" onclick="editManagement(\' + idx + \')"><i class="fas fa-edit"></i> Düzenle</button>\' +' +
'              \'<button class="btn-act danger" onclick="deleteRecordItem(\\\'Yonetim_Kurulu\\\', \\\'\' + item["ID"] + \'\\\')"><i class="fas fa-trash"></i></button>\' +' +
'            \'</div>\' +' +
'          \'</td>\' +' +
'        \'</tr>\';' +
'      }).join("");' +
'    }' +
'    function renderDocsTable(items) {' +
'      var tbody = document.getElementById("docsTableBody");' +
'      if (!items || !items.length) {' +
'        tbody.innerHTML = \'<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--muted);">Kayıt bulunamadı.</td></tr>\';' +
'        return;' +
'      }' +
'      tbody.innerHTML = items.map(function(item, idx) {' +
'        var link = item["Dosya URL"] ? \'<a href="\' + item["Dosya URL"] + \'" target="_blank" style="color:var(--navy); font-weight:700;"><i class="fas fa-file-pdf"></i> Dosyayı Aç</a>\' : "-";' +
'        return \'<tr>\' +' +
'          \'<td><strong>\' + escapeHtml(item["Başlık"] || "-") + \'</strong></td>\' +' +
'          \'<td><span class="badge" style="background:#fef3c7; color:#92400e;">\' + escapeHtml(item["Kategori"] || "-") + \'</span></td>\' +' +
'          \'<td>\' + link + \'</td>\' +' +
'          \'<td>\' + escapeHtml(item["Açıklama"] || "-") + \'</td>\' +' +
'          \'<td style="text-align: right;">\' +' +
'            \'<div class="action-btns">\' +' +
'              \'<button class="btn-act" onclick="editDocument(\' + idx + \')"><i class="fas fa-edit"></i> Düzenle</button>\' +' +
'              \'<button class="btn-act danger" onclick="deleteRecordItem(\\\'Belgeler\\\', \\\'\' + item["ID"] + \'\\\')"><i class="fas fa-trash"></i></button>\' +' +
'            \'</div>\' +' +
'          \'</td>\' +' +
'        \'</tr>\';' +
'      }).join("");' +
'    }' +
'    function populateSettingsForm() {' +
'      var s = fullData.settings || [];' +
'      var dict = {};' +
'      s.forEach(function(row) { dict[row["Anahtar"]] = row["Değer"]; });' +
'      var fields = ["bank_name", "iban", "iban_receiver", "iban_note", "phone", "email", "address", "derbis_no", "tescil_no", "vergi_no", "mersis_no", "stat_years", "stat_members"];' +
'      fields.forEach(function(f) {' +
'        var el = document.getElementById("set_" + f);' +
'        if (el) el.value = dict[f] || "";' +
'      });' +
'    }' +
'    function saveSettingsForm() {' +
'      var payload = {' +
'        bank_name: document.getElementById("set_bank_name").value.trim(),' +
'        iban: document.getElementById("set_iban").value.trim(),' +
'        iban_receiver: document.getElementById("set_iban_receiver").value.trim(),' +
'        iban_note: document.getElementById("set_iban_note").value.trim(),' +
'        phone: document.getElementById("set_phone").value.trim(),' +
'        email: document.getElementById("set_email").value.trim(),' +
'        address: document.getElementById("set_address").value.trim(),' +
'        derbis_no: document.getElementById("set_derbis_no").value.trim(),' +
'        tescil_no: document.getElementById("set_tescil_no").value.trim(),' +
'        vergi_no: document.getElementById("set_vergi_no").value.trim(),' +
'        mersis_no: document.getElementById("set_mersis_no").value.trim(),' +
'        stat_years: document.getElementById("set_stat_years").value.trim(),' +
'        stat_members: document.getElementById("set_stat_members").value.trim()' +
'      };' +
'      showToast("Ayarlar kaydediliyor...", "info");' +
'      google.script.run' +
'        .withSuccessHandler(function(resStr) {' +
'          var res = JSON.parse(resStr);' +
'          if (res.status === "success") {' +
'            showToast("Genel ayarlar başarıyla kaydedildi! ✓", "success");' +
'            loadAllAdminData();' +
'          } else {' +
'            showToast("Hata: " + res.message, "error");' +
'          }' +
'        })' +
'        .withFailureHandler(function(err) {' +
'          showToast("Kayıt hatası: " + err.toString(), "error");' +
'        })' +
'        .saveAdminSettings(payload, currentAdminKey);' +
'    }' +
'    function closeModal(id) {' +
'      document.getElementById(id).style.display = "none";' +
'    }' +
'    function openNewsModal() {' +
'      document.getElementById("newsId").value = "";' +
'      document.getElementById("newsModalTitle").innerHTML = \'<i class="fas fa-plus-circle"></i> Yeni Duyuru Ekle\';' +
'      document.getElementById("newsTitle").value = "";' +
'      document.getElementById("newsCategory").value = "Genel Duyuru";' +
'      document.getElementById("newsDate").valueAsDate = new Date();' +
'      document.getElementById("newsShowHome").value = "Evet";' +
'      document.getElementById("newsCover").value = "";' +
'      document.getElementById("newsStatus").value = "Yayınlandı";' +
'      if (newsQuillEditor) newsQuillEditor.root.innerHTML = "";' +
'      document.getElementById("modalNews").style.display = "flex";' +
'    }' +
'    function editNews(idx) {' +
'      var item = fullData.news[idx];' +
'      if (!item) return;' +
'      document.getElementById("newsId").value = item["ID"];' +
'      document.getElementById("newsModalTitle").innerHTML = \'<i class="fas fa-edit"></i> Duyuruyu Düzenle\';' +
'      document.getElementById("newsTitle").value = item["Başlık"] || "";' +
'      document.getElementById("newsCategory").value = item["Kategori"] || "";' +
'      document.getElementById("newsDate").value = item["Tarih"] || "";' +
'      document.getElementById("newsShowHome").value = item["Ana Sayfada Göster"] || "Evet";' +
'      document.getElementById("newsCover").value = item["Kapak Görseli"] || "";' +
'      document.getElementById("newsStatus").value = item["Durum"] || "Yayınlandı";' +
'      if (newsQuillEditor) newsQuillEditor.root.innerHTML = item["İçerik"] || "";' +
'      document.getElementById("modalNews").style.display = "flex";' +
'    }' +
'    function saveNewsRecord() {' +
'      var title = document.getElementById("newsTitle").value.trim();' +
'      if (!title) { showToast("Lütfen duyuru başlığını giriniz.", "error"); return; }' +
'      var payload = {' +
'        prefix: "duyuru",' +
'        ID: document.getElementById("newsId").value,' +
'        "Başlık": title,' +
'        "Kategori": document.getElementById("newsCategory").value.trim(),' +
'        "Tarih": document.getElementById("newsDate").value,' +
'        "Kapak Görseli": document.getElementById("newsCover").value.trim(),' +
'        "İçerik": newsQuillEditor ? newsQuillEditor.root.innerHTML : "",' +
'        "Ana Sayfada Göster": document.getElementById("newsShowHome").value,' +
'        "Sıra": 10,' +
'        "Durum": document.getElementById("newsStatus").value' +
'      };' +
'      sendSaveRequest("Duyurular", payload, "modalNews");' +
'    }' +
'    function openActivityModal() {' +
'      document.getElementById("actId").value = "";' +
'      document.getElementById("actModalTitle").innerHTML = \'<i class="fas fa-plus-circle"></i> Yeni Faaliyet Ekle\';' +
'      document.getElementById("actTitle").value = "";' +
'      document.getElementById("actCategory").value = "Eğitime Destek";' +
'      document.getElementById("actDate").value = new Date().getFullYear().toString();' +
'      document.getElementById("actSummary").value = "";' +
'      document.getElementById("actPhotos").value = "";' +
'      document.getElementById("actVideo").value = "";' +
'      document.getElementById("actStatus").value = "Yayınlandı";' +
'      if (actQuillEditor) actQuillEditor.root.innerHTML = "";' +
'      document.getElementById("modalActivity").style.display = "flex";' +
'    }' +
'    function editActivity(idx) {' +
'      var item = fullData.activities[idx];' +
'      if (!item) return;' +
'      document.getElementById("actId").value = item["ID"];' +
'      document.getElementById("actModalTitle").innerHTML = \'<i class="fas fa-edit"></i> Faaliyeti Düzenle\';' +
'      document.getElementById("actTitle").value = item["Başlık"] || "";' +
'      document.getElementById("actCategory").value = item["Kategori"] || "Eğitime Destek";' +
'      document.getElementById("actDate").value = item["Tarih"] || "";' +
'      document.getElementById("actSummary").value = item["Özet"] || "";' +
'      document.getElementById("actPhotos").value = item["Fotoğraflar"] || "";' +
'      document.getElementById("actVideo").value = item["Video"] || "";' +
'      document.getElementById("actStatus").value = item["Durum"] || "Yayınlandı";' +
'      if (actQuillEditor) actQuillEditor.root.innerHTML = item["İçerik"] || "";' +
'      document.getElementById("modalActivity").style.display = "flex";' +
'    }' +
'    function saveActivityRecord() {' +
'      var title = document.getElementById("actTitle").value.trim();' +
'      if (!title) { showToast("Lütfen faaliyet başlığını giriniz.", "error"); return; }' +
'      var payload = {' +
'        prefix: "faaliyet",' +
'        ID: document.getElementById("actId").value,' +
'        "Başlık": title,' +
'        "Kategori": document.getElementById("actCategory").value,' +
'        "Tarih": document.getElementById("actDate").value.trim(),' +
'        "Özet": document.getElementById("actSummary").value.trim(),' +
'        "İçerik": actQuillEditor ? actQuillEditor.root.innerHTML : "",' +
'        "Fotoğraflar": document.getElementById("actPhotos").value.trim(),' +
'        "Video": document.getElementById("actVideo").value.trim(),' +
'        "Sıra": 10,' +
'        "Durum": document.getElementById("actStatus").value' +
'      };' +
'      sendSaveRequest("Faaliyetler", payload, "modalActivity");' +
'    }' +
'    function openDepartedModal() {' +
'      document.getElementById("depId").value = "";' +
'      document.getElementById("depModalTitle").innerHTML = \'<i class="fas fa-user-plus"></i> Yeni Vefat Kaydı Ekle\';' +
'      document.getElementById("depNo").value = (fullData.departed.length + 1);' +
'      document.getElementById("depRank").value = "";' +
'      document.getElementById("depSicil").value = "";' +
'      document.getElementById("depName").value = "";' +
'      document.getElementById("depSurname").value = "";' +
'      document.getElementById("depLeft").value = "";' +
'      document.getElementById("depDied").value = "";' +
'      document.getElementById("depSehit").value = "Hayır";' +
'      document.getElementById("depBurial").value = "";' +
'      document.getElementById("depNote").value = "-";' +
'      document.getElementById("modalDeparted").style.display = "flex";' +
'    }' +
'    function editDeparted(idx) {' +
'      var item = fullData.departed[idx];' +
'      if (!item) return;' +
'      document.getElementById("depId").value = item["ID"];' +
'      document.getElementById("depModalTitle").innerHTML = \'<i class="fas fa-edit"></i> Vefat Kaydını Düzenle\';' +
'      document.getElementById("depNo").value = item["No"] || (idx + 1);' +
'      document.getElementById("depRank").value = item["Rütbe / Sınıf"] || "";' +
'      document.getElementById("depSicil").value = item["Sicil No"] || "";' +
'      document.getElementById("depName").value = item["Adı"] || "";' +
'      document.getElementById("depSurname").value = item["Soyadı"] || "";' +
'      document.getElementById("depLeft").value = item["Ayrılış Tarihi"] || "";' +
'      document.getElementById("depDied").value = item["Vefat Tarihi"] || "";' +
'      document.getElementById("depSehit").value = (item["Şehit"] === "Evet") ? "Evet" : "Hayır";' +
'      document.getElementById("depBurial").value = item["Defin Yeri"] || "";' +
'      document.getElementById("depNote").value = item["Not"] || "-";' +
'      document.getElementById("modalDeparted").style.display = "flex";' +
'    }' +
'    function saveDepartedRecord() {' +
'      var name = document.getElementById("depName").value.trim();' +
'      var surname = document.getElementById("depSurname").value.trim();' +
'      if (!name || !surname) { showToast("Lütfen Ad ve Soyad giriniz.", "error"); return; }' +
'      var payload = {' +
'        prefix: "dep",' +
'        ID: document.getElementById("depId").value,' +
'        "No": parseInt(document.getElementById("depNo").value, 10) || 1,' +
'        "Rütbe / Sınıf": document.getElementById("depRank").value.trim(),' +
'        "Adı": name,' +
'        "Soyadı": surname,' +
'        "Sicil No": document.getElementById("depSicil").value.trim(),' +
'        "Ayrılış Tarihi": document.getElementById("depLeft").value.trim(),' +
'        "Vefat Tarihi": document.getElementById("depDied").value.trim(),' +
'        "Defin Yeri": document.getElementById("depBurial").value.trim(),' +
'        "Şehit": document.getElementById("depSehit").value,' +
'        "Not": document.getElementById("depNote").value.trim(),' +
'        "Sıra": parseInt(document.getElementById("depNo").value, 10) || 1' +
'      };' +
'      sendSaveRequest("Vefat_Edenler", payload, "modalDeparted");' +
'    }' +
'    function openManagementModal() {' +
'      document.getElementById("mgmtId").value = "";' +
'      document.getElementById("mgmtModalTitle").innerHTML = \'<i class="fas fa-plus-circle"></i> Yeni Kurul Üyesi Ekle\';' +
'      document.getElementById("mgmtBoardType").value = "Yönetim Kurulu";' +
'      document.getElementById("mgmtRole").value = "Üye";' +
'      document.getElementById("mgmtName").value = "";' +
'      document.getElementById("mgmtOrder").value = 10;' +
'      document.getElementById("modalManagement").style.display = "flex";' +
'    }' +
'    function editManagement(idx) {' +
'      var item = fullData.management[idx];' +
'      if (!item) return;' +
'      document.getElementById("mgmtId").value = item["ID"];' +
'      document.getElementById("mgmtModalTitle").innerHTML = \'<i class="fas fa-edit"></i> Kurul Üyesini Düzenle\';' +
'      document.getElementById("mgmtBoardType").value = item["Kurul Türü"] || "Yönetim Kurulu";' +
'      document.getElementById("mgmtRole").value = item["Görevi"] || "";' +
'      document.getElementById("mgmtName").value = item["Adı Soyadı"] || "";' +
'      document.getElementById("mgmtOrder").value = item["Sıra"] || 10;' +
'      document.getElementById("modalManagement").style.display = "flex";' +
'    }' +
'    function saveManagementRecord() {' +
'      var name = document.getElementById("mgmtName").value.trim();' +
'      if (!name) { showToast("Lütfen üyenin adını ve soyadını giriniz.", "error"); return; }' +
'      var payload = {' +
'        prefix: "mgmt",' +
'        ID: document.getElementById("mgmtId").value,' +
'        "Kurul Türü": document.getElementById("mgmtBoardType").value,' +
'        "Görevi": document.getElementById("mgmtRole").value.trim(),' +
'        "Adı Soyadı": name,' +
'        "Sıra": parseInt(document.getElementById("mgmtOrder").value, 10) || 10' +
'      };' +
'      sendSaveRequest("Yonetim_Kurulu", payload, "modalManagement");' +
'    }' +
'    function openDocModal() {' +
'      document.getElementById("docId").value = "";' +
'      document.getElementById("docModalTitle").innerHTML = \'<i class="fas fa-plus-circle"></i> Yeni Belge Ekle\';' +
'      document.getElementById("docTitle").value = "";' +
'      document.getElementById("docCategory").value = "tuzuk";' +
'      document.getElementById("docUrl").value = "";' +
'      document.getElementById("docDescription").value = "";' +
'      document.getElementById("modalDocument").style.display = "flex";' +
'    }' +
'    function editDocument(idx) {' +
'      var item = fullData.documents[idx];' +
'      if (!item) return;' +
'      document.getElementById("docId").value = item["ID"];' +
'      document.getElementById("docModalTitle").innerHTML = \'<i class="fas fa-edit"></i> Belgeyi Düzenle\';' +
'      document.getElementById("docTitle").value = item["Başlık"] || "";' +
'      document.getElementById("docCategory").value = item["Kategori"] || "tuzuk";' +
'      document.getElementById("docUrl").value = item["Dosya URL"] || "";' +
'      document.getElementById("docDescription").value = item["Açıklama"] || "";' +
'      document.getElementById("modalDocument").style.display = "flex";' +
'    }' +
'    function saveDocumentRecord() {' +
'      var title = document.getElementById("docTitle").value.trim();' +
'      if (!title) { showToast("Lütfen belge başlığını giriniz.", "error"); return; }' +
'      var payload = {' +
'        prefix: "doc",' +
'        ID: document.getElementById("docId").value,' +
'        "Başlık": title,' +
'        "Kategori": document.getElementById("docCategory").value,' +
'        "Dosya URL": document.getElementById("docUrl").value.trim(),' +
'        "Açıklama": document.getElementById("docDescription").value.trim(),' +
'        "Sıra": 10' +
'      };' +
'      sendSaveRequest("Belgeler", payload, "modalDocument");' +
'    }' +
'    function sendSaveRequest(table, payload, modalId) {' +
'      showToast("Kaydediliyor...", "info");' +
'      google.script.run' +
'        .withSuccessHandler(function(resStr) {' +
'          var res = JSON.parse(resStr);' +
'          if (res.status === "success") {' +
'            showToast("Başarıyla kaydedildi! ✓", "success");' +
'            closeModal(modalId);' +
'            loadAllAdminData();' +
'          } else {' +
'            showToast("Hata: " + res.message, "error");' +
'          }' +
'        })' +
'        .withFailureHandler(function(err) {' +
'          showToast("Kayıt hatası: " + err.toString(), "error");' +
'        })' +
'        .saveAdminRecord(table, payload, currentAdminKey);' +
'    }' +
'    function deleteRecordItem(table, id) {' +
'      if (!confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;' +
'      showToast("Kayıt siliniyor...", "info");' +
'      google.script.run' +
'        .withSuccessHandler(function(resStr) {' +
'          var res = JSON.parse(resStr);' +
'          if (res.status === "success") {' +
'            showToast("Kayıt silindi. ✓", "success");' +
'            loadAllAdminData();' +
'          } else {' +
'            showToast("Hata: " + res.message, "error");' +
'          }' +
'        })' +
'        .withFailureHandler(function(err) {' +
'          showToast("Silme hatası: " + err.toString(), "error");' +
'        })' +
'        .deleteAdminRecord(table, id, currentAdminKey);' +
'    }' +
'    function filterNews() {' +
'      var q = document.getElementById("searchNews").value.toLowerCase();' +
'      var filtered = fullData.news.filter(function(item) {' +
'        return (item["Başlık"] || "").toLowerCase().includes(q) || (item["Kategori"] || "").toLowerCase().includes(q);' +
'      });' +
'      renderNewsTable(filtered);' +
'    }' +
'    function filterActivities() {' +
'      var q = document.getElementById("searchActs").value.toLowerCase();' +
'      var filtered = fullData.activities.filter(function(item) {' +
'        return (item["Başlık"] || "").toLowerCase().includes(q) || (item["Kategori"] || "").toLowerCase().includes(q);' +
'      });' +
'      renderActsTable(filtered);' +
'    }' +
'    function filterDeparted() {' +
'      var q = document.getElementById("searchDep").value.toLowerCase();' +
'      var filtered = fullData.departed.filter(function(item) {' +
'        var full = ((item["Adı"] || "") + " " + (item["Soyadı"] || "") + " " + (item["Sicil No"] || "")).toLowerCase();' +
'        return full.includes(q);' +
'      });' +
'      renderDepTable(filtered);' +
'    }' +
'    function showToast(msg, type) {' +
'      var t = document.getElementById("toast");' +
'      t.textContent = msg;' +
'      t.style.display = "block";' +
'      t.style.borderLeftColor = (type === "success" ? "#22c55e" : (type === "error" ? "#ef4444" : "#c9a84c"));' +
'      setTimeout(function() { t.style.display = "none"; }, 4000);' +
'    }' +
'    function escapeHtml(str) {' +
'      if (!str) return "";' +
'      return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");' +
'    }' +
'    window.onload = function() {' +
'      checkSession();' +
'    };' +
'  </script>' +
'</body>' +
'</html>';
  return html;
}
