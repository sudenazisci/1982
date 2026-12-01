/**
 * 1982 HAVACILAR DERNEĞİ - SİTEYE ÖZEL YÖNETİM SİSTEMİ (CMS)
 * -------------------------------------------------------------
 * Sürüm: 4.3 - Hızlı Önbellekli E-Tablo Erişimi + Çift Kayıt Kilidi + Görsel Optimizasyonu
 */

var ADMIN_PASSWORD = "1982Havacilar!";
var SPREADSHEET_NAME = "1982 Havacılar Web Sitesi İçerik Yönetimi";
var DRIVE_FOLDER_NAME = "1982 Havacılar Web Belgeleri";
var SCHEMA_VERSION = "v4.4";

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : '';
  
  if (action === 'getAllPublicData') {
    return getPublicDataResponse();
  }

  return HtmlService.createHtmlOutput(renderAdminPanelHtml())
    .setTitle("Yönetim Paneli · 1982 Havacılar Derneği")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var cachedId = props.getProperty("SPREADSHEET_ID");
  var ss = null;

  if (cachedId) {
    try {
      ss = SpreadsheetApp.openById(cachedId);
    } catch (e) {
      ss = null;
      props.deleteProperty("SPREADSHEET_ID");
      props.deleteProperty("INIT_SCHEMA_VERSION");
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
    initAllSheets(ss);
    props.setProperty("INIT_SCHEMA_VERSION", SCHEMA_VERSION);
  }

  return ss;
}

function initAllSheets(ss) {
  // 1. DUYURULAR
  var existingNewsSheet = ss.getSheetByName("Duyurular");
  var shNews = existingNewsSheet || ss.insertSheet("Duyurular");
  var newsSheetWasCreated = !existingNewsSheet;
  if (shNews.getLastRow() === 0) {
    shNews.appendRow(["ID", "Başlık", "Kategori", "Tarih", "Kapak Görseli", "Görseller", "İçerik", "Ana Sayfada Göster", "Sıra", "Durum", "Güncellenme"]);
  } else {
    var newsHeaders = shNews.getRange(1, 1, 1, shNews.getLastColumn()).getValues()[0].map(String);
    if (newsHeaders.indexOf("Görseller") === -1) {
      var coverCol = newsHeaders.indexOf("Kapak Görseli") + 1;
      shNews.insertColumnAfter(coverCol || shNews.getLastColumn());
      shNews.getRange(1, (coverCol || shNews.getLastColumn()) + 1).setValue("Görseller");
    }
  }
  if (newsSheetWasCreated && shNews.getLastRow() === 1) {
    shNews.appendRow([
      "duyuru_1", "Olağan Genel Kurul Toplantısı İlanı", "Genel Kurul", "2025-01-15", "", "[]",
      "<p>Derneğimizin Olağan Genel Kurul Toplantısı tüzüğümüz uyarınca dernek merkezimizde gerçekleştirilecektir. Tüm üyelerimizin katılımını önemle rica ederiz.</p>",
      "Evet", 10, "Yayınlandı", new Date()
    ]);
  }

  // 2. FAALİYETLER
  var existingActsSheet = ss.getSheetByName("Faaliyetler");
  var shActs = existingActsSheet || ss.insertSheet("Faaliyetler");
  var activitiesSheetWasCreated = !existingActsSheet;
  if (shActs.getLastRow() === 0) {
    shActs.appendRow([
      "ID", "Başlık", "Kategori", "Tarih", "Özet", "İçerik", "Fotoğraflar", "Video", "Sıra", "Durum", "Güncellenme"
    ]);
  }
  if (activitiesSheetWasCreated && shActs.getLastRow() === 1) {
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
      "Acı Tatlı Günlerde Yanınızdayız",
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
      "Nakdi ve Ayni Yardımlar",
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
      "Grup Kampları ve Buluşmalar",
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

  // 3. VEFAT EDENLER (Mevcut Sitedeki 84 Kaydın Tamamı)
  var shDep = ss.getSheetByName("Vefat_Edenler") || ss.insertSheet("Vefat_Edenler");
  if (shDep.getLastRow() < 80) {
    shDep.clear();
    shDep.appendRow(["ID", "No", "Rütbe / Sınıf", "Adı", "Soyadı", "Sicil No", "Ayrılış Tarihi", "Vefat Tarihi", "Defin Yeri", "Şehit", "Not", "Sıra", "Güncellenme"]);
    var depList = [["DEP_1",1,"Hv.Ulş.Asb.Kd.Bçvş","Akif","BAYRAK","1982-L-57","03.03.2005","04.04.2026","-","Hayır","-",1],["DEP_2",2,"Hv.Ulş.Asb.Kd.Bçvş.","İdris","UÇAR","1982-L-79","18.02.2008","12.03.2026","-","Hayır","-",2],["DEP_3",3,"Hv.Sih.Müht.Asb.Kd.Bçvş","Mehmet","BOZ","1982-L-44","16.03.2005","24.01.2026","Karaburun Saip Mezarlığı KARABURUN-İZMİR","Hayır","-",3],["DEP_4",4,"Hv.İkm.Asb.Kd.Bçvş.","Mehmet Ziya","ŞEN","1982-L-16","20.02.2006","28.04.2025","-","Hayır","-",4],["DEP_5",5,"Hv.İsth.Asb.Kd.Bçvş.","Uğur","GÜLHAN","1982-L-11","22.03.2004","03.10.2024","-","Hayır","-",5],["DEP_6",6,"Hv.İkm.Asb.Kd.Bçvş.","Özan","ÖNGEN","1982-L-15","22.02.2006","16.02.2024","Kuşçular Mezarlığı Ada3 URLA-İZMİR","Hayır","-",6],["DEP_7",7,"Hv.P.Asb.Kd.Bçvş.","Erdal","AYDIN","1982-L-30","02.04.2004","24.07.2023","-","Hayır","-",7],["DEP_8",8,"Hv.Mu.Asb.Kd.Bçvş.","Ali","SAVAŞ","1982-L-106","17.04.2006","15.04.2023","Zeytinli Köy Mezarlığı Edremit BALIKESİR","Hayır","-",8],["DEP_9",9,"Hv.ls.Asb.Kd.Bçvş","Ünsal","BOZDAĞ","1982-L-60","05.03.2003","05.03.2023","-","Hayır","-",9],["DEP_10",10,"Hv.P.Asb.Kd.Bçvş.","Ali Rıza","YALÇIN","1982-L-1","06.02.2004","05.09.2022","-","Hayır","-",10],["DEP_11",11,"Hv.Ulş.Kd.Bçvş.","Ahmet","KÜÇÜKSÜMBÜL","1982-L-59","01.09.2018","17.03.2022","-","Hayır","-",11],["DEP_12",12,"Hv.P.Asb.Kd.Bçvş.","Mehmet Ali","ÇAKAL","1982-L-48","03.02.2006","25.01.2022","-","Hayır","-",12],["DEP_13",13,"Hv.İs.Asb.Kd.Çvş.","Vahit","ALTUĞ","1982-L-110","16.02.1988","04.09.2021","-","Hayır","-",13],["DEP_14",14,"Hv.İkm.Asb.Kd.Bçvş.","Cengiz","DEMİR","1982-L-34","16.02.2004","02.08.2021","-","Hayır","-",14],["DEP_15",15,"Hv.Mu.Asb.Kd.Bçvş.","Seydi Ahmet","ÇÖYGÜN","1982-L-128","27.01.2003","13.07.2021","-","Hayır","-",15],["DEP_16",16,"Hv.Uçk.Bkm.Asb.Kd.Bçvş.","Necdet","KORKUT","1982-L-8","16.02.2004","24.05.2021","Asri Mezarlık TURGUTLU-MANİSA","Hayır","-",16],["DEP_17",17,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Adnan","SEYRAN","1982-L-33","16.04.2008","04.11.2020","-","Hayır","-",17],["DEP_18",18,"Hv.Mu.Asb.Kd.Bçvş.","Zafer","GÜNGÖREN","1982-L-122","23.05.2007","27.10.2020","-","Hayır","-",18],["DEP_19",19,"Hv.Mu.Asb.Kd.Bçvş.","Halil","YALÇIN","1982-L-84","01.02.2005","06.09.2020","-","Hayır","-",19],["DEP_20",20,"Hv.is.Asb.Kd.Bçvş.","ibrahim","ARICILAR","1982-L-25","04.02.2003","04.09.2020","-","Hayır","-",20],["DEP_21",21,"Hv.Svn.Asb.Kd.Bçvş.","Fahret","ORAK","1982-L-27","17.02.2004","31.08.2020","-","Hayır","-",21],["DEP_22",22,"l Hv.Lv.Asb.Kd.Bçvş.","Faruk","ERİŞ","1982-L-46","18.05.2001","20.07.2020","-","Hayır","-",22],["DEP_23",23,"Hv.Ulş.Asb.Kd.Bçvş.","Halit","INCE","1982-L-46","19.03.2002","07.06.2020","-","Hayır","-",23],["DEP_24",24,"Hv.lkm.Asb.Kd.Bçvş.","Resul Yavuz","KARADAĞ","1982-L-82","16.03.2007","31.03.2020","-","Hayır","-",24],["DEP_25",25,"Hv.Per.Asb.Kd.Bçvş.","irfan","AKDENİZ","1982-L-47","24.04.2007","04.07.2019","-","Hayır","-",25],["DEP_26",26,"Hv.İs.Asb.Kd.Bçvş.","Aletdin","ÜZÜMCÜ","1982-L-94","18.04.2007","14.12.2018","-","Hayır","-",26],["DEP_27",27,"Hv.Per.Asb.Kd.Bçvş.","Tufan","ARIRT","1982-L-64","16.09.2002","09.09.2018","-","Hayır","-",27],["DEP_28",28,"Hv.Lv.Asb.Kd.Bçvş.","Rifat","KARABULUT","1982-L-3","28.04.2011","09.08.2018","-","Hayır","-",28],["DEP_29",29,"Hv.Per.Asb.Kd.Bçvş.","Nurettin","AŞICI","1982-L-71","15.10.2008","20.04.2017","-","Hayır","-",29],["DEP_30",30,"Hv.Mu.Asb.Kd.Bçvş.","Aziz","BAT","1982-L-179","28.01.2003","11.02.2017","-","Hayır","-",30],["DEP_31",31,"Hv.Per.Asb.Kd.Bçvş.","Yaşar","KABAKCIOĞLU","1982-L-35","06.03.2003","24.12.2016","-","Hayır","-",31],["DEP_32",32,"Hv.P.Asb.Kd.Bçvş.","Tekin","YAKUT","1982-L-62","09.02.2006","17.07.2016","-","Hayır","-",32],["DEP_33",33,"Hv.Ulş.Asb.Kd.Bçvş.","Mehmet","KESKİN","1982-L-27","30.01.2003","13.01.2016","Bozdağ Mezarlığı ÖDEMİŞ-İZMİR","Hayır","-",33],["DEP_34",34,"Hv.P.Asb.Çvş.","Oktay","YÜCEKAN","1982-L-50","17.06.1983","07.12.2015","-","Hayır","-",34],["DEP_35",35,"Hv.Ulş.Asb.Kd.Bçvş.","Ahmet","HATİPOĞLU","1982-L-39","15.02.2007","04.05.2015","-","Hayır","-",35],["DEP_36",36,"Hv.Mu.Asb.Kd.Bçvş.","Hasan Hüseyin","KARASULU","1982-L-12","17.04.2006","07.02.2015","-","Hayır","-",36],["DEP_37",37,"Hv.Svn.Asb.Bçvş.","Sitkı Ata","ÜSTÜN","1982-L-21","31.08.1998","17.07.2014","-","Hayır","-",37],["DEP_38",38,"Hv.Ulş.Asb.Kd.Bçvş.","Aygün","SELÇUK","1982-L-8","23.03.2004","12.11.2013","-","Hayır","-",38],["DEP_39",39,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Hüseyin GÜROLALKILIÇGİL","-","1982-L-152","31.05.2007","16.07.2013","-","Hayır","-",39],["DEP_40",40,"Hv.Mu.Asb.Kd.Bçvş.","Ismail","TEKEL","1982-L-165","28.01.2005","21.01.2013","-","Hayır","-",40],["DEP_41",41,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","İlhan","KANBOLAT","1982-L-136","16.02.2004","26.10.2012","-","Hayır","-",41],["DEP_42",42,"Hv.Ulş.Asb.Kd.Bçvş.","Yaşar","DURGUT","1982-L-65","02.04.2003","09.02.2012","-","Hayır","-",42],["DEP_43",43,"Hv.ls.Asb.Kd.Bçvş.","Rafet","TOPALOĞLU","1982-L-112","20.02.2008","27.12.2011","-","Hayır","-",43],["DEP_44",44,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Sinan","ALKIŞ","1982-L-27","16.02.2007","21.06.2011","-","Hayır","-",44],["DEP_45",45,"Hv.Rd.Asb.Kd.Bçvş.","Ahmet","YEŞİLOVA","1982-L-20","31.01.2003","25.07.2010","-","Hayır","-",45],["DEP_46",46,"Hv.Ulş.Asb.Kd.Bçvş.","Enver","KiGO","1982-L-14","07.02.2006","20.09.2009","-","Hayır","-",46],["DEP_47",47,"Hv.Mly.Asb.Kd.Bçvş.","Harun","BELİKIRIK","1982-L-15","16.04.2004","15.06.2008","-","Hayır","-",47],["DEP_48",48,"Hv.Uçk.Bkm.Asb.Kd.Bçvs","Temel","UĞURLU","1982-L-84","08.11.2007","08.11.2007","-","Hayır","-",48],["DEP_49",49,"Hv.lkm.Asb.Kd.Bçvş.","Ahmet","YILMAZ","1982-L-70","16.11.2006","20.10.2006","-","Hayır","-",49],["DEP_50",50,"Hv.Lv.Asb.Kd.Bçvş","Mehmet Cemal","DURAN","1982-L-9","19.08.2002","18.10.2006","-","Hayır","-",50],["DEP_51",51,"Hv.P.Asb.Kd.Bçvş.","Abdulkerim","SEDEFOĞLU","1982-L-23","17.02.2003","30.01.2006","-","Hayır","-",51],["DEP_52",52,"Hv.Per.Asb.Kd.Çvş.","Ramazan","AKALIN","1982-L-58","16.06.1994","03.10.2005","-","Hayır","-",52],["DEP_53",53,"Hv.Svn.Asb.Kd.Bçvş.","Hüseyin","RAHAT","1982-L-23","25.05.2002","25.05.2002","-","Hayır","-",53],["DEP_54",54,"Hv.Uçk.Bkm.Asb.Bçvs","Özer","BİLİCI","1982-L-9","03.12.2001","03.12.2001","-","Hayır","-",54],["DEP_55",55,"Hv.P.Asb.Kd.Bçvş.","Berat","ARIKAN","1982-L-39","12.08.2001","12.08.2001","-","Hayır","-",55],["DEP_56",56,"Hv.Sih.Müht.Asb.Kd.Bçvş.","Ali","KARYAĞDI","1982-L-65","14.05.2001","04.05.2001","-","Hayır","-",56],["DEP_57",57,"Hv.Ulş.Asb.Kd.Çvş.","Hayati","ÇAVDAR","1982-L-6","16.08.1988","08.05.2000","-","Hayır","-",57],["DEP_58",58,"Hv.Slh.Müht.Asb.Bçvş.","Hüseyin","KUTLU","1982-L-16","22.09.1999","22.09.1999","Eskişehir","Evet","ŞEHİT",58],["DEP_59",59,"Hv.Is.Asb.Bçvş.","Ahmet","KULBAKAN","1982-L-27","07.05.1998","06.05.1998","-","Hayır","-",59],["DEP_60",60,"Hv.ls.Asb.Bçvş.","Feyzullah","GÜNAY","1982-L-6","12.09.1997","08.09.1997","-","Hayır","-",60],["DEP_61",61,"Hv.lkm.Asb.Bçvş.","Atila","BAŞ","1982-L-46","25.04.1997","23.04.1997","-","Hayır","-",61],["DEP_62",62,"Hv.Is.Asb.Bçvş.","Kadir","ÇAM","1982-L-32","04.08.1995","27.03.1997","-","Hayır","-",62],["DEP_63",63,"Hv.Mu.Asb.Bçvş","Osman","BEKLER","1982-L-103","19.12.1995","19.12.1995","-","Hayır","-",63],["DEP_64",64,"Hv.Uçk.Bkm.Asb.Bçvş.","Rahmi","BİNAY","1982-L-78","15.11.1995","15.11.1995","-","Hayır","-",64],["DEP_65",65,"Hv.Uçk..Bkm.Asb.Üçvş.","Yalçın","BENEK","1982-L-114","16.05.1990","06.12.1994","-","Hayır","-",65],["DEP_66",66,"Hv.ls.Asb.Bçvş.","Levent","ÜZMEZ","1982-L-42","21.10.1994","21.10.1994","-","Hayır","-",66],["DEP_67",67,"Hv Per.Asb Üçvş","Remzi","SÖNMEZ","1982-L-25","09.03.1989","09.03.1989","-","Hayır","-",67],["DEP_68",68,"Hv Ulş Asb Uçvş","Köksal","OĞUL","1982-L-71","25.11.1988","25.11.1988","-","Hayır","-",68],["DEP_69",69,"HvUçk.Bkm.Asb.Kd.Çvş","Tufan","OĜUZ","1982-L-9","04.07.1988","04.07.1988","-","Hayır","-",69],["DEP_70",70,"Hv Sih.Muht.Asb. Kd.Çvş.","Hakkı","ERSONMEZ","1982-L-11","13.07.1986","13.07.1986","-","Hayır","-",70],["DEP_71",71,"Hv. Ikm.Asb Çvş.","Ramazan Doğan","DOST","1982-L-48","19.03.1986","19.03.1986","-","Hayır","-",71],["DEP_72",72,"Hv.SIh. Müht.Asb.Kd.Çvş","Celal","AKBAŞ","1982-L-7","28.10.1985","28.10.1985","-","Hayır","-",72],["DEP_73",73,"Hv.Per.Asb.ÇvŞ.","Osman","DÜZENLİ","1982-L-39","06.08.1984","05.08.1984","-","Hayır","-",73],["DEP_74",74,"Hv.Is.Asb.Çvş.","Ergin","TUNCER","1982-L-58","19.05.1983","19.05.1983","-","Hayır","-",74],["DEP_75",75,"Dz.Elk.Asb.Kd.Bçvş.","Çetin","KOÇ","1982/22216","-","14.09.2023","Torbalı Yeni Mezarlığı Ada 9 TORBALI-İZMİR","Hayır","-",75],["DEP_76",76,"Hv.P.Astsb.Kd.Bçvş.","Mahmut","TURAN","1982-34","19.02.2017","26.07.2023","Kuşçular Mezarlığı Ada2 URLA-İZMİR","Hayır","-",76],["DEP_77",77,"Hv.İkm.Asb.Kd.Bçvş.","Eren Ergin","ÖZDEMİR","1982-84","16.02.2004","01.02.2026","Polatlı ANKARA","Hayır","-",77],["DEP_78",78,"Hv.Ulş.Asb.Kd.Bçvş.","Hakan","GÖKDEMİR","1982-40","01.09.2017","09.08.2026","Cimşit Mezarlığı ANKARA","Hayır","-",78],["DEP_79",79,"Hv.Mu.Asb.Kd.Bçvş.","Metin","FİDAN","1982-37","20.02.2006","15.02.2025","Salihli Asri Mezarlığı MANİSA","Hayır","-",79],["DEP_80",80,"Hv.Rd.Asb.Kd.Bçvş.","Cazım","HARPUTLU","1982-42","07.04.2015","13.09.2025","-","Hayır","-",80],["DEP_81",81,"Hv.İsth.Asb.Üçvş.","Mehmet","ÇANKAYA","1982-15","04.06.1992","04.06.1992","Fethiye","Hayır","-",81],["DEP_82",82,"Hv.Uçk.Bkm.Tğm.","Ahmet","TURAN","1993-A-14","18.10.1993","18.10.1993","-","Hayır","-",82],["DEP_83",83,"Hv.Rd.Asb.Kd.Bçvş.","Erdoğan","YÜCE","1982-17","05.02.2004","03.05.2026","Seferihisar","Hayır","-",83],["DEP_84",84,"Hv.Per.Üçvş.","Bilgehan","KARAKAYA","1982-34","14.10.1989","14.10.1989","Kayaköy-Fethiye","Hayır","-",84]];
    depList.forEach(function(row) {
      shDep.appendRow([row[0], row[1], row[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9], row[10], row[11], new Date()]);
    });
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
  if (shGen.getLastRow() <= 1) {
    if (shGen.getLastRow() === 0) {
      shGen.appendRow(["Anahtar", "Değer", "Açıklama"]);
    }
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
      ["mersis_no", "0001272558300001", "Mersis No"]
    ];
    genDefaults.forEach(function(row) {
      shGen.appendRow(row);
    });
  }

  var defaultSheet = ss.getSheetByName("Sheet1");
  if (defaultSheet && ss.getSheets().length > 1) {
    try { ss.deleteSheet(defaultSheet); } catch(e) {}
  }
}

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
  if (Array.isArray(val)) return val.map(function(u){ return String(u || "").trim(); }).filter(Boolean);
  var str = String(val).trim();
  if (!str) return [];
  if (str.charAt(0) === "[") {
    try {
      var parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map(function(u){ return String(u || "").trim(); }).filter(Boolean);
    } catch(e) {}
  }
  return str.split(/[\n,]+/).map(function(u){ return u.trim(); }).filter(Boolean);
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

    // 1. DUYURULAR
    var shNews = ss.getSheetByName("Duyurular");
    if (shNews && shNews.getLastRow() > 1) {
      var dNews = shNews.getDataRange().getValues();
      var newsHeaders = dNews[0].map(normTr);
      function newsCol(names, fallback) {
        for (var n = 0; n < names.length; n++) {
          var ix = newsHeaders.indexOf(normTr(names[n]));
          if (ix !== -1) return ix;
        }
        return fallback;
      }
      var nId = newsCol(["ID", "id"], 0);
      var nTitle = newsCol(["Başlık", "Duyuru Başlığı"], 1);
      var nCat = newsCol(["Kategori"], 2);
      var nDate = newsCol(["Tarih"], 3);
      var nCover = newsCol(["Kapak Görseli"], 4);
      var nGallery = newsCol(["Görseller"], 5);
      var nContent = newsCol(["İçerik", "Duyuru Metni"], 6);
      var nHome = newsCol(["Ana Sayfada Göster"], 7);
      var nOrder = newsCol(["Sıra"], 8);
      var nStatus = newsCol(["Durum", "Yayın Durumu", "Status"], 9);

      for (var i = 1; i < dNews.length; i++) {
        var r = dNews[i];
        var titleVal = String(r[nTitle] || "").trim();
        if (!titleVal) continue;
        var rawStatus = normTr(r[nStatus]);
        var isDraft = (rawStatus === "taslak" || rawStatus === "draft" || rawStatus === "pasif" || rawStatus === "gizli" || rawStatus === "hayir");
        if (!isDraft) {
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
            showOnHome: (rawHome !== "hayir" && rawHome !== "no" && rawHome !== "false"),
            order: parseInt(r[nOrder], 10) || (i * 10)
          });
        }
      }
      result.news.sort(function(a, b) { return a.order - b.order; });
    }

    // 2. FAALİYETLER
    var shActs = ss.getSheetByName("Faaliyetler");
    if (shActs && shActs.getLastRow() > 1) {
      var dActs = shActs.getDataRange().getValues();
      var actHeaders = dActs[0].map(normTr);
      function actCol(names, fallback) {
        for (var n = 0; n < names.length; n++) {
          var ix = actHeaders.indexOf(normTr(names[n]));
          if (ix !== -1) return ix;
        }
        return fallback;
      }
      var cId = actCol(["ID", "id"], 0);
      var cTitle = actCol(["Başlık", "Faaliyet Başlığı", "Faaliyet Adı"], 1);
      var cCategory = actCol(["Kategori", "Faaliyet Kategorisi"], 2);
      var cDate = actCol(["Tarih", "Faaliyet Tarihi"], 3);
      var cSummary = actCol(["Özet", "Açıklama", "Kısa Açıklama"], 4);
      var cContent = actCol(["İçerik", "Detaylı Açıklama", "Detay"], 5);
      var cPhotos = actCol(["Fotoğraflar", "Fotoğraf", "Görseller", "Fotoğraf URL'leri"], 6);
      var cVideo = actCol(["Video", "Video Bağlantısı", "YouTube"], 7);
      var cOrder = actCol(["Sıra", "Sıra No", "Order"], 8);
      var cStatus = actCol(["Durum", "Yayın Durumu", "Status"], 9);

      for (var j = 1; j < dActs.length; j++) {
        var rowAct = dActs[j];
        var actTitleVal = String(rowAct[cTitle] || "").trim();
        if (!actTitleVal) continue;
        var actStatus = normTr(rowAct[cStatus]);
        var actIsDraft = (actStatus === "taslak" || actStatus === "draft" || actStatus === "pasif" || actStatus === "gizli" || actStatus === "hayir");
        if (!actIsDraft) {
          result.activities.push({
            id: rowAct[cId],
            title: rowAct[cTitle],
            category: normalizeActivityCategory(rowAct[cCategory]),
            date: formatDisplayDate(rowAct[cDate]),
            summary: rowAct[cSummary],
            content: rowAct[cContent],
            photos: parseImageList(rowAct[cPhotos]),
            video: rowAct[cVideo],
            order: parseInt(rowAct[cOrder], 10) || (j * 10)
          });
        }
      }
      result.activities.sort(function(a, b) { return a.order - b.order; });
    }

    // 3. VEFAT EDENLER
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

    // 4. YÖNETİM KURULU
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

    // 5. BELGELER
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

    // 6. GENEL BİLGİLER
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
    var hasContent = vals[i].some(function(c) { return String(c || "").trim() !== ""; });
    if (!hasContent) continue;
    if (!vals[i][0] && String(headers[0] || "").trim() === "ID") {
      var autoId = sheetName.toLowerCase().slice(0, 4) + "_" + new Date().getTime() + "_" + Utilities.getUuid().slice(0, 6);
      vals[i][0] = autoId;
      try { sheet.getRange(i + 1, 1).setValue(autoId); } catch(e) {}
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

function saveAdminRecord(table, record, adminKey) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  var lock = LockService.getScriptLock();
  lock.tryLock(8000);
  try {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(table);
    if (!sheet) return JSON.stringify({ status: "error", message: "Tablo bulunamadı: " + table });

    var id = record.ID || record.id;
    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var targetRow = -1;

    if (id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0] || "").trim() === String(id).trim()) {
          targetRow = i + 1;
          break;
        }
      }
    }

    var newRow = [];
    headers.forEach(function(h) {
      var cleanH = String(h || "").trim();
      var val = record[cleanH] !== undefined ? record[cleanH] : (record[cleanH.toLowerCase()] !== undefined ? record[cleanH.toLowerCase()] : "");
      if (cleanH === "Güncellenme") val = new Date();
      newRow.push(val);
    });

    if (targetRow !== -1) {
      sheet.getRange(targetRow, 1, 1, newRow.length).setValues([newRow]);
      SpreadsheetApp.flush();
      return JSON.stringify({
        status: "success",
        message: "Kayıt güncellendi.",
        id: id,
        updatedRows: getSheetRows(ss, table)
      });
    } else {
      var newId = (record.prefix || "rec") + "_" + new Date().getTime() + "_" + Utilities.getUuid().slice(0, 6);
      newRow[0] = newId;
      sheet.appendRow(newRow);
      SpreadsheetApp.flush();
      return JSON.stringify({
        status: "success",
        message: "Yeni kayıt oluşturuldu.",
        id: newId,
        updatedRows: getSheetRows(ss, table)
      });
    }
  } finally {
    try { lock.releaseLock(); } catch(e) {}
  }
}

function deleteAdminRecord(table, id, adminKey, rowIndex) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  var lock = LockService.getScriptLock();
  lock.tryLock(8000);
  try {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(table);
    if (!sheet) {
      return JSON.stringify({ status: "error", message: "Tablo bulunamadı: " + table });
    }

    var data = sheet.getDataRange().getValues();
    var deletedCount = 0;
    var idStr = String(id || "").trim();

    if (idStr) {
      for (var i = data.length - 1; i >= 1; i--) {
        if (String(data[i][0] || "").trim() === idStr) {
          sheet.deleteRow(i + 1);
          deletedCount++;
        }
      }
    }

    if (deletedCount === 0 && rowIndex) {
      var rIdx = parseInt(rowIndex, 10);
      if (rIdx >= 2 && rIdx <= sheet.getLastRow()) {
        sheet.deleteRow(rIdx);
        deletedCount = 1;
      }
    }

    if (deletedCount > 0) {
      SpreadsheetApp.flush();
      return JSON.stringify({
        status: "success",
        message: deletedCount + " kayıt silindi.",
        updatedRows: getSheetRows(ss, table)
      });
    }

    return JSON.stringify({ status: "error", message: "Kayıt bulunamadı." });
  } finally {
    try { lock.releaseLock(); } catch(e) {}
  }
}

function saveAdminSettings(settingsObj, adminKey) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  var lock = LockService.getScriptLock();
  lock.tryLock(8000);
  try {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName("Genel_Bilgiler");
    if (!sheet) return JSON.stringify({ status: "error", message: "Genel_Bilgiler tablosu bulunamadı" });

    var data = sheet.getDataRange().getValues();
    var existingKeys = {};
    for (var i = 1; i < data.length; i++) {
      var k = String(data[i][0]).trim();
      if (k) existingKeys[k] = i;
    }

    var rowsToAppend = [];
    for (var prop in settingsObj) {
      if (settingsObj.hasOwnProperty(prop)) {
        var val = settingsObj[prop];
        if (existingKeys[prop] !== undefined) {
          data[existingKeys[prop]][1] = val;
        } else {
          rowsToAppend.push([prop, val, ""]);
        }
      }
    }

    if (data.length > 1) {
      sheet.getRange(1, 1, data.length, data[0].length).setValues(data);
    }
    rowsToAppend.forEach(function(r) { sheet.appendRow(r); });

    SpreadsheetApp.flush();
    return JSON.stringify({
      status: "success",
      message: "Genel ayarlar kaydedildi.",
      updatedRows: getSheetRows(ss, "Genel_Bilgiler")
    });
  } finally {
    try { lock.releaseLock(); } catch(e) {}
  }
}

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

function uploadAdminFiles(files, adminKey) {
  if (adminKey !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }

  if (!files || !files.length) {
    return JSON.stringify({ status: "error", message: "Yüklenecek dosya seçilmedi." });
  }

  var uploadedUrls = [];
  var folder = getDriveUploadFolder();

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

  if (!uploadedUrls.length) {
    return JSON.stringify({ status: "error", message: "Fotoğraflar Drive'a yüklenemedi. Dosyaları kontrol edip tekrar deneyin." });
  }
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

function renderAdminPanelHtml() {
  return "<!DOCTYPE html>\n<html lang=\"tr\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>Yönetim Paneli · 1982 Havacılar Derneği</title>\n  <link href=\"https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap\" rel=\"stylesheet\">\n  <link rel=\"stylesheet\" href=\"https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css\">\n  <link href=\"https://cdn.quilljs.com/1.3.6/quill.snow.css\" rel=\"stylesheet\">\n  <style>\n    :root {\n      --navy: #0d1b2a; --navy-light: #1b2d42; --navy-dark: #070d14;\n      --gold: #c9a84c; --gold-dark: #a88430; --gold-light: #fdfaf0;\n      --bg: #f8fafc; --card: #ffffff; --text: #0f172a; --muted: #64748b; --border: #e2e8f0;\n      --radius: 12px; --sidebar-w: 280px;\n    }\n    * { box-sizing: border-box; margin: 0; padding: 0; font-family: \"Manrope\", sans-serif; }\n    body { background-color: var(--bg); color: var(--text); min-height: 100vh; display: flex; }\n    .login-overlay { position: fixed; inset: 0; background: linear-gradient(135deg, #070d14 0%, #0d1b2a 100%); display: flex; align-items: center; justify-content: center; z-index: 99999; padding: 1.5rem; }\n    .login-box { background: white; border-radius: 20px; padding: 2.5rem; max-width: 440px; width: 100%; box-shadow: 0 20px 50px rgba(0,0,0,0.4); text-align: center; border-top: 6px solid var(--gold); }\n    .login-crest { width: 72px; height: 72px; background: var(--navy); color: var(--gold); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 2rem; margin: 0 auto 1.2rem; border: 3px solid var(--gold); }\n    .login-title { font-size: 1.4rem; font-weight: 800; color: var(--navy); }\n    .login-sub { font-size: 0.85rem; color: var(--muted); margin: 0.4rem 0 1.5rem; line-height: 1.4; }\n    .login-admin-tag { background: #f1f5f9; padding: 0.6rem; border-radius: 8px; font-size: 0.82rem; margin-bottom: 1.2rem; color: #334155; display: flex; align-items: center; justify-content: center; gap: 0.5rem; }\n    .login-input { width: 100%; padding: 0.9rem 1.1rem; border: 2px solid var(--border); border-radius: 10px; font-size: 1rem; margin-bottom: 1rem; }\n    .login-input:focus { outline: none; border-color: var(--navy); }\n    .login-btn { width: 100%; padding: 0.9rem; background: var(--navy); color: white; border: none; border-radius: 10px; font-weight: 700; font-size: 1rem; cursor: pointer; }\n    .login-btn:hover { background: var(--navy-light); }\n    .login-err { color: #dc2626; font-size: 0.85rem; margin-top: 0.8rem; display: none; font-weight: 600; }\n    .app-layout { display: flex; width: 100%; min-height: 100vh; }\n    .sidebar { width: var(--sidebar-w); background: var(--navy); color: white; display: flex; flex-direction: column; flex-shrink: 0; border-right: 3px solid var(--gold); position: sticky; top: 0; height: 100vh; overflow-y: auto; }\n    .brand { padding: 1.8rem 1.4rem; border-bottom: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 0.9rem; }\n    .brand-logo { width: 44px; height: 44px; border-radius: 50%; background: var(--gold); color: var(--navy); display: flex; align-items: center; justify-content: center; font-size: 1.3rem; font-weight: 800; }\n    .brand-text h1 { font-size: 1rem; font-weight: 800; color: white; line-height: 1.2; }\n    .brand-text span { font-size: 0.72rem; color: var(--gold); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }\n    .nav-tabs { list-style: none; padding: 1.2rem 0.8rem; flex: 1; display: flex; flex-direction: column; gap: 0.35rem; }\n    .nav-item { display: flex; align-items: center; gap: 0.9rem; padding: 0.85rem 1rem; border-radius: 8px; color: #cbd5e1; text-decoration: none; font-size: 0.9rem; font-weight: 600; cursor: pointer; }\n    .nav-item i { width: 20px; font-size: 1.05rem; text-align: center; }\n    .nav-item:hover { background: rgba(255,255,255,0.08); color: white; }\n    .nav-item.active { background: var(--gold); color: var(--navy); font-weight: 800; }\n    .nav-item.active i { color: var(--navy); }\n    .sidebar-footer { padding: 1.2rem; border-top: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center; }\n    .site-link { color: var(--gold); text-decoration: none; font-size: 0.82rem; font-weight: 700; display: flex; align-items: center; gap: 0.4rem; }\n    .logout-btn { background: rgba(255,255,255,0.1); border: none; color: white; padding: 0.4rem 0.8rem; border-radius: 6px; cursor: pointer; font-size: 0.78rem; }\n    .content-area { flex: 1; padding: 2.2rem; overflow-y: auto; max-width: 1200px; margin: 0 auto; }\n    .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; flex-wrap: wrap; gap: 1rem; }\n    .panel-title h2 { font-size: 1.6rem; font-weight: 800; color: var(--navy); display: flex; align-items: center; gap: 0.7rem; }\n    .panel-title p { font-size: 0.88rem; color: var(--muted); margin-top: 0.2rem; }\n    .btn-create { background: var(--navy); color: white; padding: 0.75rem 1.4rem; border-radius: 8px; font-weight: 700; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem; }\n    .btn-create:hover:not(:disabled) { background: var(--navy-light); }\n    .btn-create:disabled { opacity: 0.65; cursor: not-allowed; }\n    .search-filter-bar { display: flex; gap: 1rem; margin-bottom: 1.5rem; align-items: center; flex-wrap: wrap; }\n    .search-box { flex: 1; min-width: 260px; position: relative; }\n    .search-box i { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: var(--muted); }\n    .search-box input { width: 100%; padding: 0.75rem 1rem 0.75rem 2.5rem; border: 1.5px solid var(--border); border-radius: 8px; font-size: 0.9rem; }\n    .search-box input:focus { outline: none; border-color: var(--navy); }\n    .data-table-card { background: white; border-radius: var(--radius); border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.03); overflow: hidden; }\n    .cms-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }\n    .cms-table th { background: #f8fafc; padding: 1rem 1.2rem; font-weight: 700; color: var(--navy); border-bottom: 2px solid var(--border); }\n    .cms-table td { padding: 1rem 1.2rem; border-bottom: 1px solid var(--border); color: #334155; vertical-align: middle; }\n    .cms-table tr:hover { background: #fdfdfd; }\n    .badge { font-size: 0.72rem; font-weight: 700; padding: 3px 8px; border-radius: 6px; display: inline-block; }\n    .badge-pub { background: #dcfce7; color: #166534; }\n    .badge-draft { background: #fef3c7; color: #92400e; }\n    .badge-sehit { background: #fee2e2; color: #991b1b; font-weight: 800; border: 1px solid #fecaca; }\n    .action-btns { display: flex; gap: 0.4rem; justify-content: flex-end; }\n    .btn-act { padding: 0.45rem 0.8rem; border-radius: 6px; border: 1px solid var(--border); background: white; cursor: pointer; font-size: 0.8rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.3rem; }\n    .btn-act:hover { background: #f1f5f9; }\n    .btn-act.danger { color: #dc2626; border-color: #fecaca; }\n    .btn-act.danger:hover { background: #fee2e2; }\n    .modal-overlay { position: fixed; inset: 0; background: rgba(13,27,42,0.7); display: none; align-items: center; justify-content: center; z-index: 10000; padding: 1.5rem; overflow-y: auto; }\n    .modal-card { background: white; border-radius: 16px; width: 100%; max-width: 820px; max-height: 90vh; overflow-y: auto; padding: 2.2rem; box-shadow: 0 20px 60px rgba(0,0,0,0.3); position: relative; }\n    .modal-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid var(--border); padding-bottom: 1rem; margin-bottom: 1.5rem; }\n    .modal-header h3 { font-size: 1.3rem; font-weight: 800; color: var(--navy); display: flex; align-items: center; gap: 0.6rem; }\n    .modal-close { background: none; border: none; font-size: 1.4rem; color: var(--muted); cursor: pointer; }\n    .form-group { margin-bottom: 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; }\n    .form-group label { font-size: 0.85rem; font-weight: 700; color: #1e293b; }\n    .form-control { padding: 0.75rem 0.9rem; border: 1.5px solid var(--border); border-radius: 8px; font-size: 0.92rem; }\n    .form-control:focus { outline: none; border-color: var(--navy); }\n    .form-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }\n    .form-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; }\n    .modal-footer { display: flex; justify-content: flex-end; gap: 0.8rem; margin-top: 2rem; border-top: 1px solid var(--border); padding-top: 1.2rem; }\n    .btn-cancel { background: #f1f5f9; border: 1px solid var(--border); color: #334155; padding: 0.75rem 1.4rem; border-radius: 8px; font-weight: 700; cursor: pointer; }\n    .btn-save { background: var(--navy); color: white; border: none; padding: 0.75rem 1.8rem; border-radius: 8px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; }\n    .btn-save:hover:not(:disabled) { background: var(--navy-light); }\n    .btn-save:disabled { opacity: 0.65; cursor: not-allowed; }\n    .btn-danger-solid { background: #dc2626; color: white; border: none; padding: 0.75rem 1.6rem; border-radius: 8px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; }\n    .btn-danger-solid:hover:not(:disabled) { background: #b91c1c; }\n    .btn-danger-solid:disabled { opacity: 0.65; cursor: not-allowed; }\n    .preview-thumb-wrap { position: relative; flex: 0 0 auto; width: 86px; height: 86px; }\n    .preview-thumb-wrap img { width: 100%; height: 100%; object-fit: cover; border-radius: 8px; display: block; }\n    .preview-thumb-remove { position: absolute; top: 3px; right: 3px; width: 20px; height: 20px; border-radius: 50%; background: rgba(220,38,38,0.92); color: white; border: none; font-size: 12px; font-weight: 800; line-height: 20px; text-align: center; cursor: pointer; }\n    .toast-box { position: fixed; bottom: 25px; right: 25px; background: var(--navy); color: white; padding: 1rem 1.5rem; border-radius: 8px; box-shadow: 0 6px 20px rgba(0,0,0,0.25); border-left: 5px solid var(--gold); display: none; z-index: 999999; font-size: 0.9rem; font-weight: 600; }\n  </style>\n</head>\n<body>\n  <div class=\"login-overlay\" id=\"loginScreen\">\n    <div class=\"login-box\">\n      <div class=\"login-crest\"><i class=\"fas fa-plane-departure\"></i></div>\n      <h2 class=\"login-title\">Yönetim Paneli</h2>\n      <p class=\"login-sub\">1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği</p>\n      <div class=\"login-admin-tag\">\n        <i class=\"fas fa-shield-halved\" style=\"color: #16a34a;\"></i>\n        Yetkili Girişi: <strong>itsaygin@gmail.com</strong>\n      </div>\n      <input type=\"password\" id=\"inputPass\" class=\"login-input\" placeholder=\"Yönetici Şifresini Giriniz...\" onkeydown=\"if(event.keyCode===13) doLogin()\">\n      <button type=\"button\" class=\"login-btn\" id=\"btnLogin\" onclick=\"doLogin()\">\n        <i class=\"fas fa-lock-open\"></i> Güvenli Giriş Yap\n      </button>\n      <div class=\"login-err\" id=\"loginErrText\">Hatalı şifre! Lütfen tekrar deneyiniz.</div>\n    </div>\n  </div>\n  <div class=\"app-layout\" id=\"mainApp\" style=\"display: none;\">\n    <aside class=\"sidebar\">\n      <div class=\"brand\">\n        <div class=\"brand-logo\">82</div>\n        <div class=\"brand-text\">\n          <h1>1982 HAVACILAR</h1>\n          <span>Yönetim Sistemi</span>\n        </div>\n      </div>\n      <ul class=\"nav-tabs\">\n        <li class=\"nav-item active\" onclick=\"switchTab('news')\">\n          <i class=\"fas fa-bullhorn\"></i><span>Duyurular & Haberler</span>\n        </li>\n        <li class=\"nav-item\" onclick=\"switchTab('activities')\">\n          <i class=\"fas fa-award\"></i><span>Faaliyetlerimiz</span>\n        </li>\n        <li class=\"nav-item\" onclick=\"switchTab('departed')\">\n          <i class=\"fas fa-star-and-crescent\"></i><span>Aramızdan Ayrılanlar</span>\n        </li>\n        <li class=\"nav-item\" onclick=\"switchTab('management')\">\n          <i class=\"fas fa-users-gear\"></i><span>Yönetim & Denetim</span>\n        </li>\n        <li class=\"nav-item\" onclick=\"switchTab('documents')\">\n          <i class=\"fas fa-file-pdf\"></i><span>Resmi Belgeler & Tüzük</span>\n        </li>\n        <li class=\"nav-item\" onclick=\"switchTab('settings')\">\n          <i class=\"fas fa-building-columns\"></i><span>Bağış & İletişim</span>\n        </li>\n      </ul>\n      <div class=\"sidebar-footer\">\n        <a href=\"https://1982havacilar.org.tr/\" target=\"_blank\" class=\"site-link\">\n          <i class=\"fas fa-external-link-alt\"></i> Canlı Siteyi Aç\n        </a>\n        <button class=\"logout-btn\" onclick=\"doLogout()\"><i class=\"fas fa-right-from-bracket\"></i> Çıkış</button>\n      </div>\n    </aside>\n    <main class=\"content-area\">\n      <section id=\"tab-news\" class=\"tab-pane\">\n        <div class=\"panel-head\">\n          <div class=\"panel-title\">\n            <h2><i class=\"fas fa-bullhorn\" style=\"color: var(--gold);\"></i> Duyurular ve Haberler</h2>\n            <p>Canlı web sitenizde yayınlanacak resmi duyuru, toplantı ve haberleri buradan yönetebilirsiniz.</p>\n          </div>\n          <button class=\"btn-create\" onclick=\"openNewsModal()\"><i class=\"fas fa-plus\"></i> Yeni Duyuru Ekle</button>\n        </div>\n        <div class=\"search-filter-bar\">\n          <div class=\"search-box\">\n            <i class=\"fas fa-search\"></i>\n            <input type=\"text\" id=\"searchNews\" placeholder=\"Duyuru başlığı veya içerikte ara...\" oninput=\"filterNews()\">\n          </div>\n        </div>\n        <div class=\"data-table-card\">\n          <table class=\"cms-table\">\n            <thead>\n              <tr><th>Başlık</th><th>Kategori</th><th>Tarih</th><th>Ana Sayfa</th><th>Durum</th><th style=\"text-align: right;\">İşlemler</th></tr>\n            </thead>\n            <tbody id=\"newsTableBody\"><tr><td colspan=\"6\" style=\"text-align:center;\">Yükleniyor...</td></tr></tbody>\n          </table>\n        </div>\n      </section>\n      <section id=\"tab-activities\" class=\"tab-pane\" style=\"display: none;\">\n        <div class=\"panel-head\">\n          <div class=\"panel-title\">\n            <h2><i class=\"fas fa-award\" style=\"color: var(--gold);\"></i> Faaliyetlerimiz</h2>\n            <p>Eklenen faaliyetler sitenizde seçtiğiniz kategorinin (01–06) içine doğrudan eklenir.</p>\n          </div>\n          <button class=\"btn-create\" onclick=\"openActivityModal()\"><i class=\"fas fa-plus\"></i> Yeni Faaliyet Ekle</button>\n        </div>\n        <div class=\"search-filter-bar\">\n          <div class=\"search-box\">\n            <i class=\"fas fa-search\"></i>\n            <input type=\"text\" id=\"searchActs\" placeholder=\"Faaliyet ara...\" oninput=\"filterActivities()\">\n          </div>\n        </div>\n        <div class=\"data-table-card\">\n          <table class=\"cms-table\">\n            <thead>\n              <tr><th>Faaliyet Adı</th><th>Kategori</th><th>Tarih</th><th>Fotoğraflar</th><th>Durum</th><th style=\"text-align: right;\">İşlemler</th></tr>\n            </thead>\n            <tbody id=\"actsTableBody\"><tr><td colspan=\"6\" style=\"text-align:center;\">Yükleniyor...</td></tr></tbody>\n          </table>\n        </div>\n      </section>\n      <section id=\"tab-departed\" class=\"tab-pane\" style=\"display: none;\">\n        <div class=\"panel-head\">\n          <div class=\"panel-title\">\n            <h2><i class=\"fas fa-star-and-crescent\" style=\"color: var(--gold);\"></i> Aramızdan Ayrılanlar (84 Kayıt + Şehitlerimiz)</h2>\n            <p>Aramızdan ayrılan devrelerimizin ve şehitlerimizin sicil, vefat tarihi ve kabir yeri kayıtlarını yönetin.</p>\n          </div>\n          <button class=\"btn-create\" onclick=\"openDepartedModal()\"><i class=\"fas fa-user-plus\"></i> Yeni Vefat Kaydı Ekle</button>\n        </div>\n        <div class=\"search-filter-bar\">\n          <div class=\"search-box\">\n            <i class=\"fas fa-search\"></i>\n            <input type=\"text\" id=\"searchDep\" placeholder=\"İsim, soyisim veya sicil no ile ara...\" oninput=\"filterDeparted()\">\n          </div>\n        </div>\n        <div class=\"data-table-card\">\n          <table class=\"cms-table\">\n            <thead>\n              <tr><th>No</th><th>Sınıf / Rütbe</th><th>Adı Soyadı</th><th>Sicil No</th><th>Vefat Tarihi</th><th>Defin Yeri</th><th>Durum</th><th style=\"text-align: right;\">İşlemler</th></tr>\n            </thead>\n            <tbody id=\"depTableBody\"><tr><td colspan=\"8\" style=\"text-align:center;\">Yükleniyor...</td></tr></tbody>\n          </table>\n        </div>\n      </section>\n      <section id=\"tab-management\" class=\"tab-pane\" style=\"display: none;\">\n        <div class=\"panel-head\">\n          <div class=\"panel-title\">\n            <h2><i class=\"fas fa-users-gear\" style=\"color: var(--gold);\"></i> Yönetim & Denetim Kurulu</h2>\n            <p>Kurucu üyeler, Yönetim Kurulu ve Denetim Kurulu üyelerinin görev ve isimlerini güncelleyin.</p>\n          </div>\n          <button class=\"btn-create\" onclick=\"openManagementModal()\"><i class=\"fas fa-plus\"></i> Yeni Üye Ekle</button>\n        </div>\n        <div class=\"data-table-card\">\n          <table class=\"cms-table\">\n            <thead>\n              <tr><th>Kurul</th><th>Görevi</th><th>Adı Soyadı</th><th>Sıra</th><th style=\"text-align: right;\">İşlemler</th></tr>\n            </thead>\n            <tbody id=\"mgmtTableBody\"><tr><td colspan=\"5\" style=\"text-align:center;\">Yükleniyor...</td></tr></tbody>\n          </table>\n        </div>\n      </section>\n      <section id=\"tab-documents\" class=\"tab-pane\" style=\"display: none;\">\n        <div class=\"panel-head\">\n          <div class=\"panel-title\">\n            <h2><i class=\"fas fa-file-pdf\" style=\"color: var(--gold);\"></i> Resmi Belgeler & Tüzük</h2>\n            <p>Sitede yer alan Güncel Tüzük PDF'i ve Resmi Üyelik Kayıt Formu PDF'lerini güncelleyin.</p>\n          </div>\n          <button class=\"btn-create\" onclick=\"openDocModal()\"><i class=\"fas fa-upload\"></i> Yeni Belge Ekle</button>\n        </div>\n        <div class=\"data-table-card\">\n          <table class=\"cms-table\">\n            <thead>\n              <tr><th>Belge Başlığı</th><th>Sayfa</th><th>Dosya Bağlantısı</th><th>Açıklama</th><th style=\"text-align: right;\">İşlemler</th></tr>\n            </thead>\n            <tbody id=\"docsTableBody\"><tr><td colspan=\"5\" style=\"text-align:center;\">Yükleniyor...</td></tr></tbody>\n          </table>\n        </div>\n      </section>\n      <section id=\"tab-settings\" class=\"tab-pane\" style=\"display: none;\">\n        <div class=\"panel-head\">\n          <div class=\"panel-title\">\n            <h2><i class=\"fas fa-building-columns\" style=\"color: var(--gold);\"></i> Bağış, İletişim ve Künye Bilgileri</h2>\n            <p>Sitede yer alan banka IBAN bilgileri, telefon, adres, e-posta ve resmi DERBİS künye kayıtlarını güncelleyin.</p>\n          </div>\n          <button class=\"btn-create\" id=\"btnSaveSettings\" onclick=\"saveSettingsForm()\"><i class=\"fas fa-save\"></i> Değişiklikleri Kaydet</button>\n        </div>\n        <div class=\"data-table-card\" style=\"padding: 2rem;\">\n          <form id=\"settingsForm\">\n            <h3 style=\"color:var(--navy); font-size:1.1rem; margin-bottom:1rem; border-bottom:2px solid var(--border); padding-bottom:0.5rem;\">\n              <i class=\"fas fa-hand-holding-dollar\" style=\"color:var(--gold);\"></i> Banka ve Bağış Bilgileri\n            </h3>\n            <div class=\"form-grid-2\">\n              <div class=\"form-group\"><label>Banka Adı</label><input type=\"text\" id=\"set_bank_name\" class=\"form-control\" placeholder=\"Türkiye İş Bankası\"></div>\n              <div class=\"form-group\"><label>IBAN Numarası</label><input type=\"text\" id=\"set_iban\" class=\"form-control\" placeholder=\"TR97 0006 4000...\"></div>\n            </div>\n            <div class=\"form-grid-2\">\n              <div class=\"form-group\"><label>Hesap Sahibi (Alıcı Adı)</label><input type=\"text\" id=\"set_iban_receiver\" class=\"form-control\" placeholder=\"1982 Mezunu Havacılar Derneği\"></div>\n              <div class=\"form-group\"><label>Bağış Açıklama Notu</label><input type=\"text\" id=\"set_iban_note\" class=\"form-control\" placeholder=\"bağış\"></div>\n            </div>\n            <h3 style=\"color:var(--navy); font-size:1.1rem; margin: 2rem 0 1rem; border-bottom:2px solid var(--border); padding-bottom:0.5rem;\">\n              <i class=\"fas fa-address-book\" style=\"color:var(--gold);\"></i> İletişim Bilgileri\n            </h3>\n            <div class=\"form-grid-2\">\n              <div class=\"form-group\"><label>Dernek Telefonu</label><input type=\"text\" id=\"set_phone\" class=\"form-control\" placeholder=\"0-505-825 10 21\"></div>\n              <div class=\"form-group\"><label>Resmi E-Posta</label><input type=\"text\" id=\"set_email\" class=\"form-control\" placeholder=\"bilgi@1982havacilar.org.tr\"></div>\n            </div>\n            <div class=\"form-group\"><label>Dernek Merkezi Adresi</label><textarea id=\"set_address\" class=\"form-control\" rows=\"2\" placeholder=\"Atıfbey Mah. Lozan Cad...\"></textarea></div>\n            <h3 style=\"color:var(--navy); font-size:1.1rem; margin: 2rem 0 1rem; border-bottom:2px solid var(--border); padding-bottom:0.5rem;\">\n              <i class=\"fas fa-id-card\" style=\"color:var(--gold);\"></i> Kurumsal Künye (Resmi Numaralar)\n            </h3>\n            <div class=\"form-grid-2\">\n              <div class=\"form-group\"><label>DERBİS Kütük No</label><input type=\"text\" id=\"set_derbis_no\" class=\"form-control\" placeholder=\"35-087-085\"></div>\n              <div class=\"form-group\"><label>Tescil No</label><input type=\"text\" id=\"set_tescil_no\" class=\"form-control\" placeholder=\"38-087-085\"></div>\n            </div>\n            <div class=\"form-grid-2\">\n              <div class=\"form-group\"><label>Vergi Numarası</label><input type=\"text\" id=\"set_vergi_no\" class=\"form-control\" placeholder=\"0012725583\"></div>\n              <div class=\"form-group\"><label>Mersis Numarası</label><input type=\"text\" id=\"set_mersis_no\" class=\"form-control\" placeholder=\"0001272558300001\"></div>\n            </div>\n          </form>\n        </div>\n      </section>\n    </main>\n  </div>\n\n  <!-- SİLME ONAY MODALI -->\n  <div class=\"modal-overlay\" id=\"modalConfirmDelete\" style=\"z-index: 20000;\">\n    <div class=\"modal-card\" style=\"max-width: 460px; padding: 1.8rem;\">\n      <div class=\"modal-header\" style=\"margin-bottom: 1rem;\">\n        <h3 style=\"color: #dc2626;\"><i class=\"fas fa-triangle-exclamation\"></i> Kaydı Sil</h3>\n        <button class=\"modal-close\" onclick=\"closeModal('modalConfirmDelete')\">&times;</button>\n      </div>\n      <p style=\"font-size: 0.95rem; color: #334155; line-height: 1.5; margin-bottom: 0.8rem;\">\n        <strong id=\"confirmDeleteLabel\" style=\"color: var(--navy);\"></strong> kaydını kalıcı olarak silmek istediğinize emin misiniz?\n      </p>\n      <p style=\"font-size: 0.82rem; color: var(--muted);\">Bu işlem hem yönetim panelinden hem de canlı web sitesinden bu içeriği kaldıracaktır.</p>\n      <div class=\"modal-footer\" style=\"margin-top: 1.5rem;\">\n        <button type=\"button\" class=\"btn-cancel\" onclick=\"closeModal('modalConfirmDelete')\">Vazgeç</button>\n        <button type=\"button\" class=\"btn-danger-solid\" id=\"btnConfirmDelete\" onclick=\"executeConfirmedDelete()\">\n          <i class=\"fas fa-trash\"></i> Evet, Sil\n        </button>\n      </div>\n    </div>\n  </div>\n\n  <div class=\"modal-overlay\" id=\"modalNews\">\n    <div class=\"modal-card\">\n      <div class=\"modal-header\"><h3 id=\"newsModalTitle\"><i class=\"fas fa-bullhorn\"></i> Duyuru Düzenle</h3><button class=\"modal-close\" onclick=\"closeModal('modalNews')\">&times;</button></div>\n      <input type=\"hidden\" id=\"newsId\">\n      <div class=\"form-group\"><label>Duyuru Başlığı *</label><input type=\"text\" id=\"newsTitle\" class=\"form-control\" placeholder=\"Duyuru başlığını yazınız...\"></div>\n      <div class=\"form-grid-3\">\n        <div class=\"form-group\"><label>Kategori / Rozet</label><input type=\"text\" id=\"newsCategory\" class=\"form-control\" placeholder=\"Genel Kurul, Taziye, Önemli...\"></div>\n        <div class=\"form-group\"><label>Duyuru Tarihi</label><input type=\"date\" id=\"newsDate\" class=\"form-control\"></div>\n        <div class=\"form-group\"><label>Ana Sayfada Göster</label><select id=\"newsShowHome\" class=\"form-control\"><option value=\"Evet\">Evet</option><option value=\"Hayır\">Hayır</option></select></div>\n      </div>\n      <div class=\"form-group\"><label>Duyuru Metni / İçeriği</label><div id=\"newsQuill\" style=\"height: 180px; background: white;\"></div></div>\n      <div class=\"form-group\"><label>Kapak Görseli (bilgisayarından seç — hızlı yüklenir)</label><input type=\"hidden\" id=\"newsCover\"><input type=\"file\" id=\"newsCoverFile\" class=\"form-control\" accept=\"image/*\" onchange=\"renderNewsImagePreview()\"></div>\n      <div class=\"form-group\"><label>Fotoğraflar (birden fazla seçebilirsiniz)</label><input type=\"file\" id=\"newsImageFiles\" class=\"form-control\" accept=\"image/*\" multiple onchange=\"renderNewsImagePreview()\"><small style=\"color:#64748b\">Fotoğraflar otomatik optimize edilip hızlıca yüklenir.</small></div>\n      <div id=\"newsImagePreview\" style=\"display:flex;gap:8px;overflow-x:auto;padding:6px 0;max-height:115px;\"></div>\n      <input type=\"hidden\" id=\"newsGalleryUrls\" value=\"[]\">\n      <div class=\"form-group\"><label>Yayın Durumu</label><select id=\"newsStatus\" class=\"form-control\"><option value=\"Yayınlandı\">Yayınlandı</option><option value=\"Taslak\">Taslak</option></select></div>\n      <div class=\"modal-footer\"><button type=\"button\" class=\"btn-cancel\" onclick=\"closeModal('modalNews')\">İptal</button><button type=\"button\" class=\"btn-save\" id=\"btnSaveNews\" onclick=\"saveNewsRecord()\"><i class=\"fas fa-check\"></i> Kaydet</button></div>\n    </div>\n  </div>\n  <div class=\"modal-overlay\" id=\"modalActivity\">\n    <div class=\"modal-card\">\n      <div class=\"modal-header\"><h3 id=\"actModalTitle\"><i class=\"fas fa-award\"></i> Faaliyet Düzenle</h3><button class=\"modal-close\" onclick=\"closeModal('modalActivity')\">&times;</button></div>\n      <input type=\"hidden\" id=\"actId\">\n      <div class=\"form-group\"><label>Faaliyet Başlığı *</label><input type=\"text\" id=\"actTitle\" class=\"form-control\" placeholder=\"Örn: 2025 Yılı TEV Eğitim Bursları...\"></div>\n      <div class=\"form-grid-3\">\n        <div class=\"form-group\"><label>Faaliyet Kategorisi (Sitedeki Bölüm)</label><select id=\"actCategory\" class=\"form-control\" required><option value=\"Eğitime Destek\">01 · Eğitime Destek</option><option value=\"Afet ve Yangın Dayanışması\">02 · Afet ve Yangın Dayanışması</option><option value=\"Nakdi ve Ayni Yardımlar\">03 · Nakdi ve Ayni Yardımlar</option><option value=\"Acı Tatlı Günlerde Yanınızdayız\">04 · Acı Tatlı Günlerde Yanınızdayız</option><option value=\"Mutlu Günlerde Birlikteyiz\">05 · Mutlu Günlerde Birlikteyiz</option><option value=\"Grup Kampları ve Buluşmalar\">06 · Grup Kampları ve Buluşmalar</option></select></div>\n        <div class=\"form-group\"><label>Faaliyet Tarihi / Yılı</label><input type=\"text\" id=\"actDate\" class=\"form-control\" placeholder=\"Örn: 2024-2025 veya 25.10.2024\"></div>\n        <div class=\"form-group\"><label>Yayın Durumu</label><select id=\"actStatus\" class=\"form-control\"><option value=\"Yayınlandı\">Yayınlandı</option><option value=\"Taslak\">Taslak</option></select></div>\n      </div>\n      <div class=\"form-group\"><label>Kısa Özet (Kartta Çıkacak Yazı)</label><textarea id=\"actSummary\" class=\"form-control\" rows=\"2\" placeholder=\"Faaliyetin kısa tanıtımı...\"></textarea></div>\n      <div class=\"form-group\"><label>Detaylı Açıklama</label><div id=\"actQuill\" style=\"height: 180px; background: white;\"></div></div>\n      <div class=\"form-group\"><label>Fotoğraf Galerisi (bilgisayarından seç — hızlı yüklenir)</label><input type=\"file\" id=\"actPhotoFiles\" class=\"form-control\" accept=\"image/*\" multiple onchange=\"renderActivityPhotoPreview()\"><textarea id=\"actPhotos\" class=\"form-control\" rows=\"2\" style=\"display:none\"></textarea><small style=\"color:#64748b\">Fotoğraflar otomatik optimize edilip hızlıca Drive'a yüklenir.</small><div id=\"actPhotoPreview\" style=\"display:flex;gap:8px;overflow-x:auto;padding:6px 0;max-height:115px\"></div></div>\n      <div class=\"form-group\"><label>YouTube Video Bağlantısı</label><input type=\"text\" id=\"actVideo\" class=\"form-control\" placeholder=\"https://www.youtube.com/watch?v=...\"></div>\n      <div class=\"modal-footer\"><button type=\"button\" class=\"btn-cancel\" onclick=\"closeModal('modalActivity')\">İptal</button><button type=\"button\" class=\"btn-save\" id=\"btnSaveActivity\" onclick=\"saveActivityRecord()\"><i class=\"fas fa-check\"></i> Kaydet</button></div>\n    </div>\n  </div>\n  <div class=\"modal-overlay\" id=\"modalDeparted\">\n    <div class=\"modal-card\">\n      <div class=\"modal-header\"><h3 id=\"depModalTitle\"><i class=\"fas fa-star-and-crescent\"></i> Vefat Kaydı Düzenle</h3><button class=\"modal-close\" onclick=\"closeModal('modalDeparted')\">&times;</button></div>\n      <input type=\"hidden\" id=\"depId\">\n      <div class=\"form-grid-3\">\n        <div class=\"form-group\"><label>Sıra No</label><input type=\"number\" id=\"depNo\" class=\"form-control\"></div>\n        <div class=\"form-group\"><label>Sınıf / Rütbe *</label><input type=\"text\" id=\"depRank\" class=\"form-control\" placeholder=\"Örn: Hv.P.Asb.Kd.Bçvş.\"></div>\n        <div class=\"form-group\"><label>Sicil Numarası *</label><input type=\"text\" id=\"depSicil\" class=\"form-control\" placeholder=\"Örn: 1982-L-48\"></div>\n      </div>\n      <div class=\"form-grid-2\">\n        <div class=\"form-group\"><label>Adı *</label><input type=\"text\" id=\"depName\" class=\"form-control\" placeholder=\"Adı...\"></div>\n        <div class=\"form-group\"><label>Soyadı *</label><input type=\"text\" id=\"depSurname\" class=\"form-control\" placeholder=\"Soyadı...\"></div>\n      </div>\n      <div class=\"form-grid-3\">\n        <div class=\"form-group\"><label>Ayrılış Tarihi</label><input type=\"text\" id=\"depLeft\" class=\"form-control\" placeholder=\"GG.AA.YYYY\"></div>\n        <div class=\"form-group\"><label>Vefat Tarihi *</label><input type=\"text\" id=\"depDied\" class=\"form-control\" placeholder=\"GG.AA.YYYY\"></div>\n        <div class=\"form-group\"><label>Şehit Mi?</label><select id=\"depSehit\" class=\"form-control\"><option value=\"Hayır\">Hayır</option><option value=\"Evet\">Evet (Şehit)</option></select></div>\n      </div>\n      <div class=\"form-group\"><label>Defin Yeri / Mezarlık</label><input type=\"text\" id=\"depBurial\" class=\"form-control\" placeholder=\"Örn: Asri Mezarlık Eskişehir\"></div>\n      <div class=\"form-group\"><label>Özel Not / Anma</label><input type=\"text\" id=\"depNote\" class=\"form-control\" placeholder=\"Varsa özel not...\"></div>\n      <div class=\"modal-footer\"><button type=\"button\" class=\"btn-cancel\" onclick=\"closeModal('modalDeparted')\">İptal</button><button type=\"button\" class=\"btn-save\" id=\"btnSaveDeparted\" onclick=\"saveDepartedRecord()\"><i class=\"fas fa-check\"></i> Kaydet</button></div>\n    </div>\n  </div>\n  <div class=\"modal-overlay\" id=\"modalManagement\">\n    <div class=\"modal-card\">\n      <div class=\"modal-header\"><h3 id=\"mgmtModalTitle\"><i class=\"fas fa-user-tie\"></i> Kurul Üyesi Düzenle</h3><button class=\"modal-close\" onclick=\"closeModal('modalManagement')\">&times;</button></div>\n      <input type=\"hidden\" id=\"mgmtId\">\n      <div class=\"form-grid-2\">\n        <div class=\"form-group\"><label>Kurul Türü</label><select id=\"mgmtBoardType\" class=\"form-control\"><option value=\"Yönetim Kurulu\">Yönetim Kurulu (Asil)</option><option value=\"Denetim Kurulu\">Denetim Kurulu</option><option value=\"Kurucu Üyeler\">Kurucu Üyeler</option></select></div>\n        <div class=\"form-group\"><label>Görevi</label><input type=\"text\" id=\"mgmtRole\" class=\"form-control\" placeholder=\"Başkan, Sayman...\"></div>\n      </div>\n      <div class=\"form-grid-2\">\n        <div class=\"form-group\"><label>Adı Soyadı *</label><input type=\"text\" id=\"mgmtName\" class=\"form-control\" placeholder=\"Ad Soyad...\"></div>\n        <div class=\"form-group\"><label>Gösterim Sırası</label><input type=\"number\" id=\"mgmtOrder\" class=\"form-control\" value=\"10\"></div>\n      </div>\n      <div class=\"modal-footer\"><button type=\"button\" class=\"btn-cancel\" onclick=\"closeModal('modalManagement')\">İptal</button><button type=\"button\" class=\"btn-save\" id=\"btnSaveManagement\" onclick=\"saveManagementRecord()\"><i class=\"fas fa-check\"></i> Kaydet</button></div>\n    </div>\n  </div>\n  <div class=\"modal-overlay\" id=\"modalDocument\">\n    <div class=\"modal-card\">\n      <div class=\"modal-header\"><h3 id=\"docModalTitle\"><i class=\"fas fa-file-pdf\"></i> Belge Düzenle</h3><button class=\"modal-close\" onclick=\"closeModal('modalDocument')\">&times;</button></div>\n      <input type=\"hidden\" id=\"docId\">\n      <div class=\"form-group\"><label>Belge Başlığı *</label><input type=\"text\" id=\"docTitle\" class=\"form-control\" placeholder=\"Örn: Güncel Tüzük Dosyası\"></div>\n      <div class=\"form-grid-2\">\n        <div class=\"form-group\"><label>Görüntüleneceği Sayfa</label><select id=\"docCategory\" class=\"form-control\"><option value=\"tuzuk\">Tüzük Sayfası (bylaws.html)</option><option value=\"uyelik\">Üyelik Sayfası (membership.html)</option><option value=\"diger\">Diğer Resmi Belgeler</option></select></div>\n        <div class=\"form-group\"><label>Dosya Bağlantısı</label><input type=\"text\" id=\"docUrl\" class=\"form-control\" placeholder=\"/belgeler/...pdf veya https://...\"></div>\n      </div>\n      <div class=\"form-group\"><label>Belge Açıklaması</label><textarea id=\"docDescription\" class=\"form-control\" rows=\"2\" placeholder=\"Belge hakkında açıklama...\"></textarea></div>\n      <div class=\"modal-footer\"><button type=\"button\" class=\"btn-cancel\" onclick=\"closeModal('modalDocument')\">İptal</button><button type=\"button\" class=\"btn-save\" id=\"btnSaveDocument\" onclick=\"saveDocumentRecord()\"><i class=\"fas fa-check\"></i> Kaydet</button></div>\n    </div>\n  </div>\n  <div class=\"toast-box\" id=\"toast\"></div>\n  <script src=\"https://cdn.quilljs.com/1.3.6/quill.min.js\"></script>\n  <script>\n    var currentAdminKey = sessionStorage.getItem(\"havacilar_adm_session\") || \"\";\n    var fullData = { news: [], activities: [], departed: [], management: [], documents: [], settings: [] };\n    var renderedLists = { news: [], activities: [], departed: [], management: [], documents: [] };\n    var pendingDelete = null;\n    var isSavingRecord = false;\n    var newsQuillEditor = null;\n    var actQuillEditor = null;\n    var TABLE_KEY_MAP = {\n      \"Duyurular\": \"news\",\n      \"Faaliyetler\": \"activities\",\n      \"Vefat_Edenler\": \"departed\",\n      \"Yonetim_Kurulu\": \"management\",\n      \"Belgeler\": \"documents\",\n      \"Genel_Bilgiler\": \"settings\"\n    };\n\n    function setButtonBusy(btnId, busy, idleHtml, busyText) {\n      var btn = document.getElementById(btnId);\n      if (!btn) return;\n      btn.disabled = !!busy;\n      btn.innerHTML = busy ? '<i class=\"fas fa-spinner fa-spin\"></i> ' + (busyText || \"Kaydediliyor...\") : idleHtml;\n    }\n\n    function compressImageForUpload(file) {\n      return new Promise(function(resolve) {\n        if (!file) { resolve(null); return; }\n        // Küçük dosyalar (< 280KB) veya GIF/SVG olduğu gibi okunur\n        if (file.size < 280000 || file.type === \"image/gif\" || file.type === \"image/svg+xml\") {\n          var r = new FileReader();\n          r.onload = function() { resolve({ name: file.name, type: file.type, data: r.result }); };\n          r.onerror = function() { resolve(null); };\n          r.readAsDataURL(file);\n          return;\n        }\n        var reader = new FileReader();\n        reader.onload = function(ev) {\n          var img = new Image();\n          img.onload = function() {\n            var maxDim = 1600;\n            var w = img.width;\n            var h = img.height;\n            if (w > maxDim || h > maxDim) {\n              if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }\n              else { w = Math.round(w * maxDim / h); h = maxDim; }\n            }\n            var canvas = document.createElement(\"canvas\");\n            canvas.width = w;\n            canvas.height = h;\n            var ctx = canvas.getContext(\"2d\");\n            ctx.drawImage(img, 0, 0, w, h);\n            var outType = (file.type === \"image/png\") ? \"image/jpeg\" : (file.type || \"image/jpeg\");\n            var compressed = canvas.toDataURL(outType, 0.84);\n            resolve({ name: file.name.replace(/\\.[^.]+$/, \".jpg\"), type: outType, data: compressed });\n          };\n          img.onerror = function() {\n            resolve({ name: file.name, type: file.type, data: ev.target.result });\n          };\n          img.src = ev.target.result;\n        };\n        reader.onerror = function() { resolve(null); };\n        reader.readAsDataURL(file);\n      });\n    }\n\n    function checkSession() {\n      if (currentAdminKey) {\n        document.getElementById(\"loginScreen\").style.display = \"none\";\n        document.getElementById(\"mainApp\").style.display = \"flex\";\n        initQuill();\n        loadAllAdminData();\n      } else {\n        document.getElementById(\"loginScreen\").style.display = \"flex\";\n        document.getElementById(\"mainApp\").style.display = \"none\";\n      }\n    }\n    function doLogin() {\n      var pass = document.getElementById(\"inputPass\").value.trim();\n      var errEl = document.getElementById(\"loginErrText\");\n      var btn = document.getElementById(\"btnLogin\");\n      if (!pass) { errEl.textContent = \"Lütfen şifrenizi giriniz.\"; errEl.style.display = \"block\"; return; }\n      errEl.style.display = \"none\";\n      btn.disabled = true;\n      btn.innerHTML = '<i class=\"fas fa-spinner fa-spin\"></i> Giriş Yapılıyor...';\n      google.script.run\n        .withSuccessHandler(function(resStr) {\n          btn.disabled = false;\n          btn.innerHTML = '<i class=\"fas fa-lock-open\"></i> Güvenli Giriş Yap';\n          var res = JSON.parse(resStr);\n          if (res.status === \"success\") {\n            currentAdminKey = pass;\n            sessionStorage.setItem(\"havacilar_adm_session\", pass);\n            checkSession();\n          } else {\n            errEl.textContent = res.message || \"Hatalı şifre!\";\n            errEl.style.display = \"block\";\n          }\n        })\n        .withFailureHandler(function(err) {\n          btn.disabled = false;\n          btn.innerHTML = '<i class=\"fas fa-lock-open\"></i> Güvenli Giriş Yap';\n          errEl.textContent = \"Bağlantı hatası: \" + err.toString();\n          errEl.style.display = \"block\";\n        })\n        .verifyAdminPassword(pass);\n    }\n    function doLogout() {\n      sessionStorage.removeItem(\"havacilar_adm_session\");\n      currentAdminKey = \"\";\n      checkSession();\n    }\n    function initQuill() {\n      if (!newsQuillEditor) { newsQuillEditor = new Quill(\"#newsQuill\", { theme: \"snow\", placeholder: \"Duyuru metnini yazınız...\" }); }\n      if (!actQuillEditor) { actQuillEditor = new Quill(\"#actQuill\", { theme: \"snow\", placeholder: \"Faaliyet detaylarını yazınız...\" }); }\n    }\n    function switchTab(tabId) {\n      document.querySelectorAll(\".tab-pane\").forEach(function(p) { p.style.display = \"none\"; });\n      document.querySelectorAll(\".nav-item\").forEach(function(i) { i.classList.remove(\"active\"); });\n      var targetPane = document.getElementById(\"tab-\" + tabId);\n      if (targetPane) targetPane.style.display = \"block\";\n      var navItems = document.querySelectorAll(\".nav-item\");\n      var map = { \"news\": 0, \"activities\": 1, \"departed\": 2, \"management\": 3, \"documents\": 4, \"settings\": 5 };\n      if (map[tabId] !== undefined && navItems[map[tabId]]) navItems[map[tabId]].classList.add(\"active\");\n    }\n    function loadAllAdminData() {\n      showToast(\"Veriler yükleniyor...\", \"info\");\n      google.script.run\n        .withSuccessHandler(function(resStr) {\n          var res = JSON.parse(resStr);\n          if (res.status === \"success\") {\n            fullData = res.data;\n            renderAllTables();\n            populateSettingsForm();\n            showToast(\"Veriler hazır! ✓\", \"success\");\n          } else {\n            showToast(\"Hata: \" + res.message, \"error\");\n          }\n        })\n        .withFailureHandler(function(err) {\n          showToast(\"Bağlantı hatası: \" + err.toString(), \"error\");\n        })\n        .getAdminFullData(currentAdminKey);\n    }\n    function renderTableByKey(tableName) {\n      var key = TABLE_KEY_MAP[tableName];\n      if (key === \"news\") filterNews();\n      else if (key === \"activities\") filterActivities();\n      else if (key === \"departed\") filterDeparted();\n      else if (key === \"management\") renderMgmtTable(fullData.management);\n      else if (key === \"documents\") renderDocsTable(fullData.documents);\n      else if (key === \"settings\") populateSettingsForm();\n    }\n    function renderAllTables() {\n      filterNews();\n      filterActivities();\n      filterDeparted();\n      renderMgmtTable(fullData.management);\n      renderDocsTable(fullData.documents);\n    }\n    function normalizeActivityCategory(category) {\n      var value = String(category || \"\").trim();\n      var map = {\n        \"Afet Dayanışması\": \"Afet ve Yangın Dayanışması\",\n        \"Medikal & Ayni Yardım\": \"Nakdi ve Ayni Yardımlar\",\n        \"Şehitlerimizi Anma / Lokma\": \"Acı Tatlı Günlerde Yanınızdayız\",\n        \"Devre Buluşmaları\": \"Grup Kampları ve Buluşmalar\",\n        \"Genel Faaliyet\": \"Mutlu Günlerde Birlikteyiz\"\n      };\n      return map[value] || value;\n    }\n    function renderNewsTable(items) {\n      renderedLists.news = items || [];\n      var tbody = document.getElementById(\"newsTableBody\");\n      if (!renderedLists.news.length) {\n        tbody.innerHTML = '<tr><td colspan=\"6\" style=\"text-align:center; padding:2rem; color:var(--muted);\">Kayıt bulunamadı.</td></tr>';\n        return;\n      }\n      tbody.innerHTML = renderedLists.news.map(function(item, idx) {\n        var stLow = String(item[\"Durum\"] || \"\").trim().toLowerCase();\n        var isPub = (stLow !== \"taslak\" && stLow !== \"draft\");\n        var badge = isPub ? '<span class=\"badge badge-pub\">Yayında</span>' : '<span class=\"badge badge-draft\">Taslak</span>';\n        var hLow = String(item[\"Ana Sayfada Göster\"] || \"\").trim().toLowerCase();\n        var homeBadge = (hLow !== \"hayır\" && hLow !== \"hayir\") ? '<span style=\"color:#16a34a; font-weight:700;\"><i class=\"fas fa-check\"></i> Evet</span>' : '<span style=\"color:var(--muted);\">Hayır</span>';\n        return '<tr>' +\n          '<td><strong>' + escapeHtml(item[\"Başlık\"]) + '</strong></td>' +\n          '<td>' + escapeHtml(item[\"Kategori\"] || \"-\") + '</td>' +\n          '<td>' + (item[\"Tarih_display\"] || item[\"Tarih\"] || \"-\") + '</td>' +\n          '<td>' + homeBadge + '</td>' +\n          '<td>' + badge + '</td>' +\n          '<td style=\"text-align: right;\">' +\n            '<div class=\"action-btns\">' +\n              '<button type=\"button\" class=\"btn-act\" onclick=\"editNews(' + idx + ')\"><i class=\"fas fa-edit\"></i> Düzenle</button>' +\n              '<button type=\"button\" class=\"btn-act danger\" onclick=\"deleteNewsItem(' + idx + ')\"><i class=\"fas fa-trash\"></i></button>' +\n            '</div>' +\n          '</td>' +\n        '</tr>';\n      }).join(\"\");\n    }\n    function renderActsTable(items) {\n      renderedLists.activities = items || [];\n      var tbody = document.getElementById(\"actsTableBody\");\n      if (!renderedLists.activities.length) {\n        tbody.innerHTML = '<tr><td colspan=\"6\" style=\"text-align:center; padding:2rem; color:var(--muted);\">Kayıt bulunamadı.</td></tr>';\n        return;\n      }\n      tbody.innerHTML = renderedLists.activities.map(function(item, idx) {\n        var isPub = (item[\"Durum\"] === \"Yayınlandı\");\n        var badge = isPub ? '<span class=\"badge badge-pub\">Yayında</span>' : '<span class=\"badge badge-draft\">Taslak</span>';\n        var photoCount = String(item[\"Fotoğraflar\"] || \"\").split(/[\\n,]+/).filter(Boolean).length;\n        return '<tr>' +\n          '<td><strong>' + escapeHtml(item[\"Başlık\"]) + '</strong></td>' +\n          '<td><span class=\"badge\" style=\"background:#f1f5f9; color:var(--navy);\">' + escapeHtml(normalizeActivityCategory(item[\"Kategori\"] || \"-\")) + '</span></td>' +\n          '<td>' + escapeHtml(item[\"Tarih\"] || \"-\") + '</td>' +\n          '<td>' + (photoCount > 0 ? photoCount + \" Fotoğraf\" : \"-\") + '</td>' +\n          '<td>' + badge + '</td>' +\n          '<td style=\"text-align: right;\">' +\n            '<div class=\"action-btns\">' +\n              '<button type=\"button\" class=\"btn-act\" onclick=\"editActivity(' + idx + ')\"><i class=\"fas fa-edit\"></i> Düzenle</button>' +\n              '<button type=\"button\" class=\"btn-act danger\" onclick=\"deleteActItem(' + idx + ')\"><i class=\"fas fa-trash\"></i></button>' +\n            '</div>' +\n          '</td>' +\n        '</tr>';\n      }).join(\"\");\n    }\n    function renderDepTable(items) {\n      renderedLists.departed = items || [];\n      var tbody = document.getElementById(\"depTableBody\");\n      if (!renderedLists.departed.length) {\n        tbody.innerHTML = '<tr><td colspan=\"8\" style=\"text-align:center; padding:2rem; color:var(--muted);\">Kayıt bulunamadı.</td></tr>';\n        return;\n      }\n      tbody.innerHTML = renderedLists.departed.map(function(item, idx) {\n        var isSehit = (item[\"Şehit\"] === \"Evet\");\n        var statusBadge = isSehit ? '<span class=\"badge badge-sehit\"><i class=\"fas fa-star-and-crescent\"></i> ŞEHİT</span>' : '<span style=\"color:var(--muted); font-size:0.8rem;\">Vefat</span>';\n        return '<tr>' +\n          '<td><strong>' + (item[\"No\"] || (idx + 1)) + '</strong></td>' +\n          '<td>' + escapeHtml(item[\"Rütbe / Sınıf\"] || \"-\") + '</td>' +\n          '<td><strong>' + escapeHtml(item[\"Adı\"]) + \" \" + escapeHtml(item[\"Soyadı\"]) + '</strong></td>' +\n          '<td><code>' + escapeHtml(item[\"Sicil No\"] || \"-\") + '</code></td>' +\n          '<td>' + escapeHtml(item[\"Vefat Tarihi\"] || \"-\") + '</td>' +\n          '<td>' + escapeHtml(item[\"Defin Yeri\"] || \"-\") + '</td>' +\n          '<td>' + statusBadge + '</td>' +\n          '<td style=\"text-align: right;\">' +\n            '<div class=\"action-btns\">' +\n              '<button type=\"button\" class=\"btn-act\" onclick=\"editDeparted(' + idx + ')\"><i class=\"fas fa-edit\"></i> Düzenle</button>' +\n              '<button type=\"button\" class=\"btn-act danger\" onclick=\"deleteDepItem(' + idx + ')\"><i class=\"fas fa-trash\"></i></button>' +\n            '</div>' +\n          '</td>' +\n        '</tr>';\n      }).join(\"\");\n    }\n    function renderMgmtTable(items) {\n      renderedLists.management = items || [];\n      var tbody = document.getElementById(\"mgmtTableBody\");\n      if (!renderedLists.management.length) {\n        tbody.innerHTML = '<tr><td colspan=\"5\" style=\"text-align:center; padding:2rem; color:var(--muted);\">Kayıt bulunamadı.</td></tr>';\n        return;\n      }\n      tbody.innerHTML = renderedLists.management.map(function(item, idx) {\n        return '<tr>' +\n          '<td><span class=\"badge\" style=\"background:#e0f2fe; color:#0369a1;\">' + escapeHtml(item[\"Kurul Türü\"] || \"-\") + '</span></td>' +\n          '<td><strong>' + escapeHtml(item[\"Görevi\"] || \"-\") + '</strong></td>' +\n          '<td>' + escapeHtml(item[\"Adı Soyadı\"] || \"-\") + '</td>' +\n          '<td>' + (item[\"Sıra\"] || \"-\") + '</td>' +\n          '<td style=\"text-align: right;\">' +\n            '<div class=\"action-btns\">' +\n              '<button type=\"button\" class=\"btn-act\" onclick=\"editManagement(' + idx + ')\"><i class=\"fas fa-edit\"></i> Düzenle</button>' +\n              '<button type=\"button\" class=\"btn-act danger\" onclick=\"deleteMgmtItem(' + idx + ')\"><i class=\"fas fa-trash\"></i></button>' +\n            '</div>' +\n          '</td>' +\n        '</tr>';\n      }).join(\"\");\n    }\n    function renderDocsTable(items) {\n      renderedLists.documents = items || [];\n      var tbody = document.getElementById(\"docsTableBody\");\n      if (!renderedLists.documents.length) {\n        tbody.innerHTML = '<tr><td colspan=\"5\" style=\"text-align:center; padding:2rem; color:var(--muted);\">Kayıt bulunamadı.</td></tr>';\n        return;\n      }\n      tbody.innerHTML = renderedLists.documents.map(function(item, idx) {\n        var link = item[\"Dosya URL\"] ? '<a href=\"' + item[\"Dosya URL\"] + '\" target=\"_blank\" style=\"color:var(--navy); font-weight:700;\"><i class=\"fas fa-file-pdf\"></i> Dosyayı Aç</a>' : \"-\";\n        return '<tr>' +\n          '<td><strong>' + escapeHtml(item[\"Başlık\"] || \"-\") + '</strong></td>' +\n          '<td><span class=\"badge\" style=\"background:#fef3c7; color:#92400e;\">' + escapeHtml(item[\"Kategori\"] || \"-\") + '</span></td>' +\n          '<td>' + link + '</td>' +\n          '<td>' + escapeHtml(item[\"Açıklama\"] || \"-\") + '</td>' +\n          '<td style=\"text-align: right;\">' +\n            '<div class=\"action-btns\">' +\n              '<button type=\"button\" class=\"btn-act\" onclick=\"editDocument(' + idx + ')\"><i class=\"fas fa-edit\"></i> Düzenle</button>' +\n              '<button type=\"button\" class=\"btn-act danger\" onclick=\"deleteDocItem(' + idx + ')\"><i class=\"fas fa-trash\"></i></button>' +\n            '</div>' +\n          '</td>' +\n        '</tr>';\n      }).join(\"\");\n    }\n    function populateSettingsForm() {\n      var s = fullData.settings || [];\n      var dict = {};\n      s.forEach(function(row) { dict[row[\"Anahtar\"]] = row[\"Değer\"]; });\n      var fields = [\"bank_name\", \"iban\", \"iban_receiver\", \"iban_note\", \"phone\", \"email\", \"address\", \"derbis_no\", \"tescil_no\", \"vergi_no\", \"mersis_no\"];\n      fields.forEach(function(f) {\n        var el = document.getElementById(\"set_\" + f);\n        if (el) el.value = dict[f] || \"\";\n      });\n    }\n    function saveSettingsForm() {\n      if (isSavingRecord) return;\n      isSavingRecord = true;\n      setButtonBusy(\"btnSaveSettings\", true, '<i class=\"fas fa-save\"></i> Değişiklikleri Kaydet', \"Kaydediliyor...\");\n      var payload = {\n        bank_name: document.getElementById(\"set_bank_name\").value.trim(),\n        iban: document.getElementById(\"set_iban\").value.trim(),\n        iban_receiver: document.getElementById(\"set_iban_receiver\").value.trim(),\n        iban_note: document.getElementById(\"set_iban_note\").value.trim(),\n        phone: document.getElementById(\"set_phone\").value.trim(),\n        email: document.getElementById(\"set_email\").value.trim(),\n        address: document.getElementById(\"set_address\").value.trim(),\n        derbis_no: document.getElementById(\"set_derbis_no\").value.trim(),\n        tescil_no: document.getElementById(\"set_tescil_no\").value.trim(),\n        vergi_no: document.getElementById(\"set_vergi_no\").value.trim(),\n        mersis_no: document.getElementById(\"set_mersis_no\").value.trim()\n      };\n      showToast(\"Ayarlar kaydediliyor...\", \"info\");\n      google.script.run\n        .withSuccessHandler(function(resStr) {\n          isSavingRecord = false;\n          setButtonBusy(\"btnSaveSettings\", false, '<i class=\"fas fa-save\"></i> Değişiklikleri Kaydet');\n          var res = JSON.parse(resStr);\n          if (res.status === \"success\") {\n            if (Array.isArray(res.updatedRows)) {\n              fullData.settings = res.updatedRows;\n              populateSettingsForm();\n            }\n            showToast(\"Genel ayarlar başarıyla kaydedildi! ✓\", \"success\");\n          } else {\n            showToast(\"Hata: \" + res.message, \"error\");\n          }\n        })\n        .withFailureHandler(function(err) {\n          isSavingRecord = false;\n          setButtonBusy(\"btnSaveSettings\", false, '<i class=\"fas fa-save\"></i> Değişiklikleri Kaydet');\n          showToast(\"Kayıt hatası: \" + err.toString(), \"error\");\n        })\n        .saveAdminSettings(payload, currentAdminKey);\n    }\n    function closeModal(id) {\n      if (isSavingRecord && id !== \"modalConfirmDelete\") return;\n      document.getElementById(id).style.display = \"none\";\n    }\n    function openNewsModal() {\n      document.getElementById(\"newsId\").value = \"\";\n      document.getElementById(\"newsModalTitle\").innerHTML = '<i class=\"fas fa-plus-circle\"></i> Yeni Duyuru Ekle';\n      document.getElementById(\"newsTitle\").value = \"\";\n      document.getElementById(\"newsCategory\").value = \"Genel Duyuru\";\n      document.getElementById(\"newsDate\").valueAsDate = new Date();\n      document.getElementById(\"newsShowHome\").value = \"Evet\";\n      document.getElementById(\"newsCover\").value = \"\";\n      document.getElementById(\"newsCoverFile\").value = \"\";\n      document.getElementById(\"newsImageFiles\").value = \"\";\n      document.getElementById(\"newsGalleryUrls\").value = \"[]\";\n      renderNewsImagePreview();\n      document.getElementById(\"newsStatus\").value = \"Yayınlandı\";\n      setButtonBusy(\"btnSaveNews\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      if (newsQuillEditor) newsQuillEditor.root.innerHTML = \"\";\n      document.getElementById(\"modalNews\").style.display = \"flex\";\n    }\n    function editNews(idx) {\n      var item = renderedLists.news[idx];\n      if (!item) return;\n      document.getElementById(\"newsId\").value = item[\"ID\"];\n      document.getElementById(\"newsModalTitle\").innerHTML = '<i class=\"fas fa-edit\"></i> Duyuruyu Düzenle';\n      document.getElementById(\"newsTitle\").value = item[\"Başlık\"] || \"\";\n      document.getElementById(\"newsCategory\").value = item[\"Kategori\"] || \"\";\n      document.getElementById(\"newsDate\").value = item[\"Tarih\"] || \"\";\n      var rawHome = String(item[\"Ana Sayfada Göster\"] || \"\").trim().toLowerCase();\n      document.getElementById(\"newsShowHome\").value = (rawHome === \"hayır\" || rawHome === \"hayir\") ? \"Hayır\" : \"Evet\";\n      document.getElementById(\"newsCover\").value = item[\"Kapak Görseli\"] || \"\";\n      document.getElementById(\"newsCoverFile\").value = \"\";\n      var savedGallery = item[\"Görseller\"] || \"[]\";\n      try { if (typeof savedGallery === \"string\") savedGallery = JSON.parse(savedGallery); } catch(e) { savedGallery = savedGallery ? String(savedGallery).split(/\\s*,\\s*|\\n/).filter(Boolean) : []; }\n      document.getElementById(\"newsGalleryUrls\").value = JSON.stringify(Array.isArray(savedGallery) ? savedGallery : []);\n      document.getElementById(\"newsImageFiles\").value = \"\";\n      renderNewsImagePreview();\n      var rawSt = String(item[\"Durum\"] || \"\").trim().toLowerCase();\n      document.getElementById(\"newsStatus\").value = (rawSt === \"taslak\" || rawSt === \"draft\") ? \"Taslak\" : \"Yayınlandı\";\n      setButtonBusy(\"btnSaveNews\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      if (newsQuillEditor) newsQuillEditor.root.innerHTML = item[\"İçerik\"] || \"\";\n      document.getElementById(\"modalNews\").style.display = \"flex\";\n    }\n    function removeNewsCover() {\n      document.getElementById(\"newsCover\").value = \"\";\n      renderNewsImagePreview();\n    }\n    function removeNewsGalleryImg(idx) {\n      var urls = [];\n      try { urls = JSON.parse(document.getElementById(\"newsGalleryUrls\").value || \"[]\"); } catch(e) { urls = []; }\n      urls.splice(idx, 1);\n      document.getElementById(\"newsGalleryUrls\").value = JSON.stringify(urls);\n      renderNewsImagePreview();\n    }\n    function renderNewsImagePreview() {\n      var box = document.getElementById(\"newsImagePreview\"); if (!box) return;\n      var urls = []; try { urls = JSON.parse(document.getElementById(\"newsGalleryUrls\").value || \"[]\"); } catch(e) { urls = []; }\n      var cover = document.getElementById(\"newsCover\").value.trim();\n      var html = \"\";\n      if (cover) {\n        html += '<div class=\"preview-thumb-wrap\"><img src=\"' + escapeHtml(cover) + '\" style=\"border:2px solid #c9a84c;\"><button type=\"button\" class=\"preview-thumb-remove\" onclick=\"removeNewsCover()\" title=\"Kapağı Kaldır\">&times;</button></div>';\n      }\n      urls.forEach(function(url, i) {\n        html += '<div class=\"preview-thumb-wrap\"><img src=\"' + escapeHtml(url) + '\"><button type=\"button\" class=\"preview-thumb-remove\" onclick=\"removeNewsGalleryImg(' + i + ')\" title=\"Görseli Kaldır\">&times;</button></div>';\n      });\n      box.innerHTML = html;\n      var coverFile = document.getElementById(\"newsCoverFile\").files[0]; if (coverFile) { var cr = new FileReader(); cr.onload = function(e) { var img = document.createElement(\"img\"); img.src = e.target.result; img.style.cssText = \"width:86px;height:86px;object-fit:cover;border-radius:8px;flex:0 0 auto;border:2px solid #c9a84c;\"; box.appendChild(img); }; cr.readAsDataURL(coverFile); }\n      Array.prototype.forEach.call(document.getElementById(\"newsImageFiles\").files || [], function(file) { var reader = new FileReader(); reader.onload = function(e) { var img = document.createElement(\"img\"); img.src = e.target.result; img.style.cssText = \"width:86px;height:86px;object-fit:cover;border-radius:8px;flex:0 0 auto;\"; box.appendChild(img); }; reader.readAsDataURL(file); });\n    }\n    function saveNewsRecord() {\n      if (isSavingRecord) return;\n      var title = document.getElementById(\"newsTitle\").value.trim();\n      if (!title) { showToast(\"Lütfen duyuru başlığını giriniz.\", \"error\"); return; }\n\n      isSavingRecord = true;\n      setButtonBusy(\"btnSaveNews\", true, '<i class=\"fas fa-check\"></i> Kaydet', \"Kaydediliyor...\");\n\n      var selectedGalleryFiles = Array.prototype.slice.call(document.getElementById(\"newsImageFiles\").files || []);\n      var selectedCoverFile = document.getElementById(\"newsCoverFile\").files[0] || null;\n      var existingUrls = []; try { existingUrls = JSON.parse(document.getElementById(\"newsGalleryUrls\").value || \"[]\"); } catch(e) { existingUrls = []; }\n      var existingCover = document.getElementById(\"newsCover\").value.trim();\n\n      function finishSave(uploaded) {\n        var coverUrl = existingCover; var galleryUrls = existingUrls.slice();\n        if (selectedCoverFile && uploaded.length) coverUrl = uploaded.shift();\n        galleryUrls = galleryUrls.concat(uploaded);\n        var payload = {\n          prefix: \"duyuru\",\n          ID: document.getElementById(\"newsId\").value,\n          \"Başlık\": title,\n          \"Kategori\": document.getElementById(\"newsCategory\").value.trim(),\n          \"Tarih\": document.getElementById(\"newsDate\").value,\n          \"Kapak Görseli\": coverUrl,\n          \"Görseller\": JSON.stringify(galleryUrls),\n          \"İçerik\": newsQuillEditor ? newsQuillEditor.root.innerHTML : \"\",\n          \"Ana Sayfada Göster\": document.getElementById(\"newsShowHome\").value || \"Evet\",\n          \"Sıra\": 10,\n          \"Durum\": document.getElementById(\"newsStatus\").value || \"Yayınlandı\"\n        };\n        sendSaveRequest(\"Duyurular\", payload, \"modalNews\", \"btnSaveNews\");\n      }\n\n      var filesToUpload = (selectedCoverFile ? [selectedCoverFile] : []).concat(selectedGalleryFiles);\n      if (!filesToUpload.length) { finishSave([]); return; }\n\n      showToast(\"Fotoğraflar optimize edilip Drive'a yükleniyor...\", \"info\");\n      Promise.all(filesToUpload.map(compressImageForUpload)).then(function(fileObjs) {\n        fileObjs = fileObjs.filter(Boolean);\n        google.script.run\n          .withSuccessHandler(function(resStr) {\n            var res = JSON.parse(resStr);\n            if (res.status === \"success\") {\n              finishSave(res.urls || []);\n            } else {\n              isSavingRecord = false;\n              setButtonBusy(\"btnSaveNews\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n              showToast(\"Fotoğraf yükleme hatası: \" + (res.message || \"Bilinmeyen hata\"), \"error\");\n            }\n          })\n          .withFailureHandler(function(err) {\n            isSavingRecord = false;\n            setButtonBusy(\"btnSaveNews\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n            showToast(\"Drive yükleme hatası: \" + err.toString(), \"error\");\n          })\n          .uploadAdminFiles(fileObjs, currentAdminKey);\n      });\n    }\n    function openActivityModal() {\n      document.getElementById(\"actId\").value = \"\";\n      document.getElementById(\"actModalTitle\").innerHTML = '<i class=\"fas fa-plus-circle\"></i> Yeni Faaliyet Ekle';\n      document.getElementById(\"actTitle\").value = \"\";\n      document.getElementById(\"actCategory\").value = \"Eğitime Destek\";\n      document.getElementById(\"actDate\").value = new Date().getFullYear().toString();\n      document.getElementById(\"actSummary\").value = \"\";\n      document.getElementById(\"actPhotos\").value = \"\";\n      document.getElementById(\"actPhotoFiles\").value = \"\";\n      renderActivityPhotoPreview();\n      document.getElementById(\"actVideo\").value = \"\";\n      document.getElementById(\"actStatus\").value = \"Yayınlandı\";\n      setButtonBusy(\"btnSaveActivity\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      if (actQuillEditor) actQuillEditor.root.innerHTML = \"\";\n      document.getElementById(\"modalActivity\").style.display = \"flex\";\n    }\n    function editActivity(idx) {\n      var item = renderedLists.activities[idx];\n      if (!item) return;\n      document.getElementById(\"actId\").value = item[\"ID\"];\n      document.getElementById(\"actModalTitle\").innerHTML = '<i class=\"fas fa-edit\"></i> Faaliyeti Düzenle';\n      document.getElementById(\"actTitle\").value = item[\"Başlık\"] || \"\";\n      document.getElementById(\"actCategory\").value = normalizeActivityCategory(item[\"Kategori\"] || \"Eğitime Destek\");\n      document.getElementById(\"actDate\").value = item[\"Tarih\"] || \"\";\n      document.getElementById(\"actSummary\").value = item[\"Özet\"] || \"\";\n      document.getElementById(\"actPhotos\").value = item[\"Fotoğraflar\"] || \"\";\n      document.getElementById(\"actPhotoFiles\").value = \"\";\n      renderActivityPhotoPreview();\n      document.getElementById(\"actVideo\").value = item[\"Video\"] || \"\";\n      var rawActSt = String(item[\"Durum\"] || \"\").trim().toLowerCase();\n      document.getElementById(\"actStatus\").value = (rawActSt === \"taslak\" || rawActSt === \"draft\") ? \"Taslak\" : \"Yayınlandı\";\n      setButtonBusy(\"btnSaveActivity\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      if (actQuillEditor) actQuillEditor.root.innerHTML = item[\"İçerik\"] || \"\";\n      document.getElementById(\"modalActivity\").style.display = \"flex\";\n    }\n    function removeActivitySavedImg(idx) {\n      var saved = String(document.getElementById(\"actPhotos\").value || \"\").split(/[\\n,]+/).map(function(u){return u.trim();}).filter(Boolean);\n      saved.splice(idx, 1);\n      document.getElementById(\"actPhotos\").value = saved.join(\"\\n\");\n      renderActivityPhotoPreview();\n    }\n    function renderActivityPhotoPreview() {\n      var box = document.getElementById(\"actPhotoPreview\"); if (!box) return; box.innerHTML = \"\";\n      var saved = String(document.getElementById(\"actPhotos\").value || \"\").split(/[\\n,]+/).map(function(u){return u.trim();}).filter(Boolean);\n      saved.forEach(function(url, i){\n        var wrap = document.createElement(\"div\"); wrap.className = \"preview-thumb-wrap\";\n        wrap.innerHTML = '<img src=\"' + escapeHtml(url) + '\"><button type=\"button\" class=\"preview-thumb-remove\" onclick=\"removeActivitySavedImg(' + i + ')\" title=\"Fotoğrafı Kaldır\">&times;</button>';\n        box.appendChild(wrap);\n      });\n      Array.prototype.forEach.call(document.getElementById(\"actPhotoFiles\").files || [], function(file){ var reader=new FileReader(); reader.onload=function(e){var img=document.createElement(\"img\");img.src=e.target.result;img.style.cssText=\"width:86px;height:86px;object-fit:cover;border-radius:8px;flex:0 0 auto;border:2px solid #c9a84c;\";box.appendChild(img);};reader.readAsDataURL(file); });\n    }\n    function saveActivityRecord() {\n      if (isSavingRecord) return;\n      var title = document.getElementById(\"actTitle\").value.trim();\n      if (!title) { showToast(\"Lütfen faaliyet başlığını giriniz.\", \"error\"); return; }\n\n      isSavingRecord = true;\n      setButtonBusy(\"btnSaveActivity\", true, '<i class=\"fas fa-check\"></i> Kaydet', \"Kaydediliyor...\");\n\n      var existingPhotos = String(document.getElementById(\"actPhotos\").value || \"\").split(/[\\n,]+/).map(function(u){return u.trim();}).filter(Boolean);\n      var selectedFiles = Array.prototype.slice.call(document.getElementById(\"actPhotoFiles\").files || []);\n\n      function finishSave(photoUrls) {\n        var payload = {\n          prefix: \"faaliyet\",\n          ID: document.getElementById(\"actId\").value,\n          \"Başlık\": title,\n          \"Kategori\": document.getElementById(\"actCategory\").value,\n          \"Tarih\": document.getElementById(\"actDate\").value.trim(),\n          \"Özet\": document.getElementById(\"actSummary\").value.trim(),\n          \"İçerik\": actQuillEditor ? actQuillEditor.root.innerHTML : \"\",\n          \"Fotoğraflar\": photoUrls.join(\"\\n\"),\n          \"Video\": document.getElementById(\"actVideo\").value.trim(),\n          \"Sıra\": 10,\n          \"Durum\": document.getElementById(\"actStatus\").value || \"Yayınlandı\"\n        };\n        sendSaveRequest(\"Faaliyetler\", payload, \"modalActivity\", \"btnSaveActivity\");\n      }\n\n      if (!selectedFiles.length) { finishSave(existingPhotos); return; }\n\n      showToast(\"Fotoğraflar optimize edilip Drive'a yükleniyor...\", \"info\");\n      Promise.all(selectedFiles.map(compressImageForUpload)).then(function(fileObjs) {\n        fileObjs = fileObjs.filter(Boolean);\n        google.script.run\n          .withSuccessHandler(function(resStr) {\n            var res = JSON.parse(resStr);\n            if (res.status === \"success\") {\n              finishSave(existingPhotos.concat(res.urls || []));\n            } else {\n              isSavingRecord = false;\n              setButtonBusy(\"btnSaveActivity\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n              showToast(\"Drive yükleme hatası: \" + (res.message || \"Bilinmeyen hata\"), \"error\");\n            }\n          })\n          .withFailureHandler(function(err) {\n            isSavingRecord = false;\n            setButtonBusy(\"btnSaveActivity\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n            showToast(\"Drive yükleme hatası: \" + err.toString(), \"error\");\n          })\n          .uploadAdminFiles(fileObjs, currentAdminKey);\n      });\n    }\n    function openDepartedModal() {\n      document.getElementById(\"depId\").value = \"\";\n      document.getElementById(\"depModalTitle\").innerHTML = '<i class=\"fas fa-user-plus\"></i> Yeni Vefat Kaydı Ekle';\n      document.getElementById(\"depNo\").value = (fullData.departed.length + 1);\n      document.getElementById(\"depRank\").value = \"\";\n      document.getElementById(\"depSicil\").value = \"\";\n      document.getElementById(\"depName\").value = \"\";\n      document.getElementById(\"depSurname\").value = \"\";\n      document.getElementById(\"depLeft\").value = \"\";\n      document.getElementById(\"depDied\").value = \"\";\n      document.getElementById(\"depSehit\").value = \"Hayır\";\n      document.getElementById(\"depBurial\").value = \"\";\n      document.getElementById(\"depNote\").value = \"-\";\n      setButtonBusy(\"btnSaveDeparted\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      document.getElementById(\"modalDeparted\").style.display = \"flex\";\n    }\n    function editDeparted(idx) {\n      var item = renderedLists.departed[idx];\n      if (!item) return;\n      document.getElementById(\"depId\").value = item[\"ID\"];\n      document.getElementById(\"depModalTitle\").innerHTML = '<i class=\"fas fa-edit\"></i> Vefat Kaydını Düzenle';\n      document.getElementById(\"depNo\").value = item[\"No\"] || (idx + 1);\n      document.getElementById(\"depRank\").value = item[\"Rütbe / Sınıf\"] || \"\";\n      document.getElementById(\"depSicil\").value = item[\"Sicil No\"] || \"\";\n      document.getElementById(\"depName\").value = item[\"Adı\"] || \"\";\n      document.getElementById(\"depSurname\").value = item[\"Soyadı\"] || \"\";\n      document.getElementById(\"depLeft\").value = item[\"Ayrılış Tarihi\"] || \"\";\n      document.getElementById(\"depDied\").value = item[\"Vefat Tarihi\"] || \"\";\n      document.getElementById(\"depSehit\").value = (item[\"Şehit\"] === \"Evet\") ? \"Evet\" : \"Hayır\";\n      document.getElementById(\"depBurial\").value = item[\"Defin Yeri\"] || \"\";\n      document.getElementById(\"depNote\").value = item[\"Not\"] || \"-\";\n      setButtonBusy(\"btnSaveDeparted\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      document.getElementById(\"modalDeparted\").style.display = \"flex\";\n    }\n    function saveDepartedRecord() {\n      if (isSavingRecord) return;\n      var name = document.getElementById(\"depName\").value.trim();\n      var surname = document.getElementById(\"depSurname\").value.trim();\n      if (!name || !surname) { showToast(\"Lütfen Ad ve Soyad giriniz.\", \"error\"); return; }\n      isSavingRecord = true;\n      setButtonBusy(\"btnSaveDeparted\", true, '<i class=\"fas fa-check\"></i> Kaydet', \"Kaydediliyor...\");\n      var payload = {\n        prefix: \"dep\",\n        ID: document.getElementById(\"depId\").value,\n        \"No\": parseInt(document.getElementById(\"depNo\").value, 10) || 1,\n        \"Rütbe / Sınıf\": document.getElementById(\"depRank\").value.trim(),\n        \"Adı\": name,\n        \"Soyadı\": surname,\n        \"Sicil No\": document.getElementById(\"depSicil\").value.trim(),\n        \"Ayrılış Tarihi\": document.getElementById(\"depLeft\").value.trim(),\n        \"Vefat Tarihi\": document.getElementById(\"depDied\").value.trim(),\n        \"Defin Yeri\": document.getElementById(\"depBurial\").value.trim(),\n        \"Şehit\": document.getElementById(\"depSehit\").value,\n        \"Not\": document.getElementById(\"depNote\").value.trim(),\n        \"Sıra\": parseInt(document.getElementById(\"depNo\").value, 10) || 1\n      };\n      sendSaveRequest(\"Vefat_Edenler\", payload, \"modalDeparted\", \"btnSaveDeparted\");\n    }\n    function openManagementModal() {\n      document.getElementById(\"mgmtId\").value = \"\";\n      document.getElementById(\"mgmtModalTitle\").innerHTML = '<i class=\"fas fa-plus-circle\"></i> Yeni Kurul Üyesi Ekle';\n      document.getElementById(\"mgmtBoardType\").value = \"Yönetim Kurulu\";\n      document.getElementById(\"mgmtRole\").value = \"Üye\";\n      document.getElementById(\"mgmtName\").value = \"\";\n      document.getElementById(\"mgmtOrder\").value = 10;\n      setButtonBusy(\"btnSaveManagement\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      document.getElementById(\"modalManagement\").style.display = \"flex\";\n    }\n    function editManagement(idx) {\n      var item = renderedLists.management[idx];\n      if (!item) return;\n      document.getElementById(\"mgmtId\").value = item[\"ID\"];\n      document.getElementById(\"mgmtModalTitle\").innerHTML = '<i class=\"fas fa-edit\"></i> Kurul Üyesini Düzenle';\n      document.getElementById(\"mgmtBoardType\").value = item[\"Kurul Türü\"] || \"Yönetim Kurulu\";\n      document.getElementById(\"mgmtRole\").value = item[\"Görevi\"] || \"\";\n      document.getElementById(\"mgmtName\").value = item[\"Adı Soyadı\"] || \"\";\n      document.getElementById(\"mgmtOrder\").value = item[\"Sıra\"] || 10;\n      setButtonBusy(\"btnSaveManagement\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      document.getElementById(\"modalManagement\").style.display = \"flex\";\n    }\n    function saveManagementRecord() {\n      if (isSavingRecord) return;\n      var name = document.getElementById(\"mgmtName\").value.trim();\n      if (!name) { showToast(\"Lütfen üyenin adını ve soyadını giriniz.\", \"error\"); return; }\n      isSavingRecord = true;\n      setButtonBusy(\"btnSaveManagement\", true, '<i class=\"fas fa-check\"></i> Kaydet', \"Kaydediliyor...\");\n      var payload = {\n        prefix: \"mgmt\",\n        ID: document.getElementById(\"mgmtId\").value,\n        \"Kurul Türü\": document.getElementById(\"mgmtBoardType\").value,\n        \"Görevi\": document.getElementById(\"mgmtRole\").value.trim(),\n        \"Adı Soyadı\": name,\n        \"Sıra\": parseInt(document.getElementById(\"mgmtOrder\").value, 10) || 10\n      };\n      sendSaveRequest(\"Yonetim_Kurulu\", payload, \"modalManagement\", \"btnSaveManagement\");\n    }\n    function openDocModal() {\n      document.getElementById(\"docId\").value = \"\";\n      document.getElementById(\"docModalTitle\").innerHTML = '<i class=\"fas fa-plus-circle\"></i> Yeni Belge Ekle';\n      document.getElementById(\"docTitle\").value = \"\";\n      document.getElementById(\"docCategory\").value = \"tuzuk\";\n      document.getElementById(\"docUrl\").value = \"\";\n      document.getElementById(\"docDescription\").value = \"\";\n      setButtonBusy(\"btnSaveDocument\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      document.getElementById(\"modalDocument\").style.display = \"flex\";\n    }\n    function editDocument(idx) {\n      var item = renderedLists.documents[idx];\n      if (!item) return;\n      document.getElementById(\"docId\").value = item[\"ID\"];\n      document.getElementById(\"docModalTitle\").innerHTML = '<i class=\"fas fa-edit\"></i> Belgeyi Düzenle';\n      document.getElementById(\"docTitle\").value = item[\"Başlık\"] || \"\";\n      document.getElementById(\"docCategory\").value = item[\"Kategori\"] || \"tuzuk\";\n      document.getElementById(\"docUrl\").value = item[\"Dosya URL\"] || \"\";\n      document.getElementById(\"docDescription\").value = item[\"Açıklama\"] || \"\";\n      setButtonBusy(\"btnSaveDocument\", false, '<i class=\"fas fa-check\"></i> Kaydet');\n      document.getElementById(\"modalDocument\").style.display = \"flex\";\n    }\n    function saveDocumentRecord() {\n      if (isSavingRecord) return;\n      var title = document.getElementById(\"docTitle\").value.trim();\n      if (!title) { showToast(\"Lütfen belge başlığını giriniz.\", \"error\"); return; }\n      isSavingRecord = true;\n      setButtonBusy(\"btnSaveDocument\", true, '<i class=\"fas fa-check\"></i> Kaydet', \"Kaydediliyor...\");\n      var payload = {\n        prefix: \"doc\",\n        ID: document.getElementById(\"docId\").value,\n        \"Başlık\": title,\n        \"Kategori\": document.getElementById(\"docCategory\").value,\n        \"Dosya URL\": document.getElementById(\"docUrl\").value.trim(),\n        \"Açıklama\": document.getElementById(\"docDescription\").value.trim(),\n        \"Sıra\": 10\n      };\n      sendSaveRequest(\"Belgeler\", payload, \"modalDocument\", \"btnSaveDocument\");\n    }\n    function deleteNewsItem(idx) {\n      var item = renderedLists.news[idx];\n      if (item) requestDeleteItem(\"Duyurular\", item[\"ID\"], item[\"_rowIndex\"], item[\"Başlık\"] || \"Bu duyuru\");\n    }\n    function deleteActItem(idx) {\n      var item = renderedLists.activities[idx];\n      if (item) requestDeleteItem(\"Faaliyetler\", item[\"ID\"], item[\"_rowIndex\"], item[\"Başlık\"] || \"Bu faaliyet\");\n    }\n    function deleteDepItem(idx) {\n      var item = renderedLists.departed[idx];\n      if (item) requestDeleteItem(\"Vefat_Edenler\", item[\"ID\"], item[\"_rowIndex\"], ((item[\"Adı\"] || \"\") + \" \" + (item[\"Soyadı\"] || \"\")).trim() || \"Bu vefat kaydı\");\n    }\n    function deleteMgmtItem(idx) {\n      var item = renderedLists.management[idx];\n      if (item) requestDeleteItem(\"Yonetim_Kurulu\", item[\"ID\"], item[\"_rowIndex\"], item[\"Adı Soyadı\"] || \"Bu kurul üyesi\");\n    }\n    function deleteDocItem(idx) {\n      var item = renderedLists.documents[idx];\n      if (item) requestDeleteItem(\"Belgeler\", item[\"ID\"], item[\"_rowIndex\"], item[\"Başlık\"] || \"Bu belge\");\n    }\n    function requestDeleteItem(table, id, rowIndex, label) {\n      pendingDelete = { table: table, id: id || \"\", rowIndex: rowIndex || 0 };\n      document.getElementById(\"confirmDeleteLabel\").textContent = label || \"Seçilen kayıt\";\n      var btn = document.getElementById(\"btnConfirmDelete\");\n      btn.disabled = false;\n      btn.innerHTML = '<i class=\"fas fa-trash\"></i> Evet, Sil';\n      document.getElementById(\"modalConfirmDelete\").style.display = \"flex\";\n    }\n    function executeConfirmedDelete() {\n      if (!pendingDelete || isSavingRecord) return;\n      isSavingRecord = true;\n      var target = pendingDelete;\n      var btn = document.getElementById(\"btnConfirmDelete\");\n      btn.disabled = true;\n      btn.innerHTML = '<i class=\"fas fa-spinner fa-spin\"></i> Siliniyor...';\n      showToast(\"Kayıt siliniyor...\", \"info\");\n      google.script.run\n        .withSuccessHandler(function(resStr) {\n          isSavingRecord = false;\n          btn.disabled = false;\n          btn.innerHTML = '<i class=\"fas fa-trash\"></i> Evet, Sil';\n          var res = JSON.parse(resStr);\n          if (res.status === \"success\") {\n            closeModal(\"modalConfirmDelete\");\n            pendingDelete = null;\n            var key = TABLE_KEY_MAP[target.table];\n            if (key && Array.isArray(res.updatedRows)) {\n              fullData[key] = res.updatedRows;\n              renderTableByKey(target.table);\n            } else {\n              loadAllAdminData();\n            }\n            showToast(\"Kayıt kalıcı olarak silindi! ✓\", \"success\");\n          } else {\n            showToast(\"Hata: \" + (res.message || \"Silinemedi\"), \"error\");\n          }\n        })\n        .withFailureHandler(function(err) {\n          isSavingRecord = false;\n          btn.disabled = false;\n          btn.innerHTML = '<i class=\"fas fa-trash\"></i> Evet, Sil';\n          showToast(\"Silme hatası: \" + err.toString(), \"error\");\n        })\n        .deleteAdminRecord(target.table, target.id, currentAdminKey, target.rowIndex);\n    }\n    function sendSaveRequest(table, payload, modalId, saveBtnId) {\n      showToast(\"Kaydediliyor...\", \"info\");\n      google.script.run\n        .withSuccessHandler(function(resStr) {\n          isSavingRecord = false;\n          if (saveBtnId) setButtonBusy(saveBtnId, false, '<i class=\"fas fa-check\"></i> Kaydet');\n          var res = JSON.parse(resStr);\n          if (res.status === \"success\") {\n            closeModal(modalId);\n            var key = TABLE_KEY_MAP[table];\n            if (key && Array.isArray(res.updatedRows)) {\n              fullData[key] = res.updatedRows;\n              renderTableByKey(table);\n            } else {\n              loadAllAdminData();\n            }\n            showToast(\"Başarıyla kaydedildi! ✓\", \"success\");\n          } else {\n            showToast(\"Hata: \" + res.message, \"error\");\n          }\n        })\n        .withFailureHandler(function(err) {\n          isSavingRecord = false;\n          if (saveBtnId) setButtonBusy(saveBtnId, false, '<i class=\"fas fa-check\"></i> Kaydet');\n          showToast(\"Kayıt hatası: \" + err.toString(), \"error\");\n        })\n        .saveAdminRecord(table, payload, currentAdminKey);\n    }\n    function filterNews() {\n      var q = (document.getElementById(\"searchNews\").value || \"\").toLowerCase();\n      var filtered = (fullData.news || []).filter(function(item) {\n        return !q || (item[\"Başlık\"] || \"\").toLowerCase().includes(q) || (item[\"Kategori\"] || \"\").toLowerCase().includes(q);\n      });\n      renderNewsTable(filtered);\n    }\n    function filterActivities() {\n      var q = (document.getElementById(\"searchActs\").value || \"\").toLowerCase();\n      var filtered = (fullData.activities || []).filter(function(item) {\n        return !q || (item[\"Başlık\"] || \"\").toLowerCase().includes(q) || normalizeActivityCategory(item[\"Kategori\"] || \"\").toLowerCase().includes(q);\n      });\n      renderActsTable(filtered);\n    }\n    function filterDeparted() {\n      var q = (document.getElementById(\"searchDep\").value || \"\").toLowerCase();\n      var filtered = (fullData.departed || []).filter(function(item) {\n        var full = ((item[\"Adı\"] || \"\") + \" \" + (item[\"Soyadı\"] || \"\") + \" \" + (item[\"Sicil No\"] || \"\")).toLowerCase();\n        return !q || full.includes(q);\n      });\n      renderDepTable(filtered);\n    }\n    function showToast(msg, type) {\n      var t = document.getElementById(\"toast\");\n      t.textContent = msg;\n      t.style.display = \"block\";\n      t.style.borderLeftColor = (type === \"success\" ? \"#22c55e\" : (type === \"error\" ? \"#ef4444\" : \"#c9a84c\"));\n      setTimeout(function() { t.style.display = \"none\"; }, 4000);\n    }\n    function escapeHtml(str) {\n      if (!str) return \"\";\n      return String(str).replace(/&/g, \"&amp;\").replace(/</g, \"&lt;\").replace(/>/g, \"&gt;\").replace(/\"/g, \"&quot;\");\n    }\n    window.onload = function() {\n      checkSession();\n    };\n  </script>\n</body>\n</html>";
}
