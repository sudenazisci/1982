/**
 * 1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği
 * Google Tabanlı Zengin İçerik Yönetim Paneli (CMS) & Web API
 * 
 * Sürüm: 2.1 (Tam Güvenlikli ve RPC Destekli)
 */

// ==========================================
// YÖNETİCİ GÜVENLİK AYARLARI
// ==========================================
const ADMIN_PASSWORD = "1982Havacilar!";
const AUTHORIZED_USER = "itsaygin@gmail.com";

// ==========================================
// HTTP ENDPOINTLERİ (GET & POST)
// ==========================================

function doGet(e) {
  e = e || { parameter: {} };
  
  // Web sitesi yayınlanan faaliyetleri çekmek istediğinde
  if (e.parameter.action === 'get_published' || (!e.parameter.view && e.parameter.format === 'json') || e.parameter.api === 'true') {
    return getPublishedContentJson();
  }

  // Tarayıcıdan açıldığında Yönetici Panelini HTML olarak sun
  return HtmlService.createHtmlOutput(renderAdminPanelHtml())
    .setTitle("1982 Havacılar Derneği - Güvenli Yönetim Paneli")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doPost(e) {
  try {
    let payload = {};
    if (e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    } else {
      payload = e.parameter || {};
    }

    if (payload.adminKey !== ADMIN_PASSWORD) {
      return jsonResponse({ status: "error", message: "Yetkisiz erişim! Yönetici şifresi geçersiz." });
    }

    const action = payload.action;
    if (action === 'save_content') {
      return jsonResponse(saveOrUpdateContentInternal(payload));
    } else if (action === 'delete_content') {
      return jsonResponse(deleteContentInternal(payload.id));
    } else if (action === 'upload_images') {
      return jsonResponse(uploadImagesInternal(payload.images || []));
    }

    return jsonResponse({ status: "error", message: "Bilinmeyen işlem." });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.toString() });
  }
}

// ==========================================
// YÖNETİM PANELİ SERVER FONKSİYONLARI (RPC)
// google.script.run tarafından çağrılan güvenli metotlar
// ==========================================

/**
 * 1. Şifre Doğrulama
 */
function verifyAdminPassword(pass) {
  if (String(pass || '').trim() === ADMIN_PASSWORD) {
    return JSON.stringify({ status: "success", message: "Giriş başarılı.", user: AUTHORIZED_USER });
  }
  return JSON.stringify({ status: "error", message: "Hatalı şifre! Lütfen tekrar deneyiniz." });
}

/**
 * 2. Tüm İçerikleri Getir (Şifre Korumalı)
 */
function getAdminContents(adminKey) {
  if (String(adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }
  return JSON.stringify(getAllContentData());
}

/**
 * 3. İçerik Kaydet / Güncelle (Şifre Korumalı)
 */
function saveAdminContent(payload) {
  if (!payload || String(payload.adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim! Yönetici şifresi geçersiz." });
  }
  const result = saveOrUpdateContentInternal(payload);
  return JSON.stringify(result);
}

/**
 * 4. İçerik Sil (Şifre Korumalı)
 */
function deleteAdminContent(id, adminKey) {
  if (String(adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }
  const result = deleteContentInternal(id);
  return JSON.stringify(result);
}

/**
 * 5. Fotoğraf Yükle (Şifre Korumalı)
 */
function uploadAdminImages(images, adminKey) {
  if (String(adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }
  const result = uploadImagesInternal(images);
  return JSON.stringify(result);
}

// ==========================================
// E-TABLO VE GOOGLE DRIVE İÇ İŞLEMLERİ
// ==========================================

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("İçerikler");
  if (!sheet) {
    sheet = ss.getSheets()[0];
  }
  return sheet;
}

function getPublishedContentJson() {
  try {
    const sheet = getSheet();
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return jsonResponse({ status: "success", count: 0, data: [] });
    }

    const items = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const status = String(row[8] || '').trim().toLowerCase();

      if (status !== 'yayınlandı' && status !== 'yayinlandi') {
        continue;
      }

      const rawPhotos = String(row[5] || '');
      const photoUrls = processDrivePhotos(rawPhotos);
      const rawVideo = String(row[7] || '');
      const videoData = processYoutubeLink(rawVideo);
      const orderVal = parseInt(row[9], 10);

      items.push({
        id: row[0] || i,
        rowNumber: i + 1,
        title: String(row[1] || '').trim(),
        category: String(row[2] || 'Genel Faaliyet').trim(),
        date: formatDate(row[3]),
        rawDate: row[3] instanceof Date ? row[3].toISOString() : String(row[3]),
        description: String(row[4] || '').trim(),
        photos: photoUrls,
        caption: String(row[6] || '').trim(),
        video: videoData,
        status: 'Yayınlandı',
        order: isNaN(orderVal) ? 9999 : orderVal
      });
    }

    items.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return b.id - a.id;
    });

    return jsonResponse({ status: "success", count: items.length, data: items });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.toString() });
  }
}

function getAllContentData() {
  try {
    const sheet = getSheet();
    const data = sheet.getDataRange().getValues();
    const items = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row[1] && !row[4]) continue;

      items.push({
        id: row[0] || i,
        rowNumber: i + 1,
        title: String(row[1] || '').trim(),
        category: String(row[2] || 'Faaliyet').trim(),
        date: formatDate(row[3]),
        rawDate: row[3] instanceof Date ? Utilities.formatDate(row[3], "GMT+3", "yyyy-MM-dd") : String(row[3]),
        description: String(row[4] || '').trim(),
        photos: String(row[5] || '').split(/[\n,]+/).map(u => u.trim()).filter(Boolean),
        caption: String(row[6] || '').trim(),
        video: String(row[7] || '').trim(),
        status: String(row[8] || 'Taslak').trim(),
        order: row[9] || ''
      });
    }

    items.sort((a, b) => b.id - a.id);
    return { status: "success", data: items };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

function saveOrUpdateContentInternal(payload) {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();

  if (data.length === 0 || !data[0][0]) {
    sheet.appendRow([
      "ID", "Başlık", "Kategori", "Tarih", "Açıklama (HTML)", 
      "Fotoğraflar", "Fotoğraf Altı Notu", "Video", "Yayın Durumu", "Sıra No", "Zaman Damgası"
    ]);
  }

  const id = payload.id;
  const title = payload.title || '';
  const category = payload.category || 'Faaliyet';
  const dateVal = payload.date ? new Date(payload.date) : new Date();
  const description = payload.description || '';
  const photos = Array.isArray(payload.photos) ? payload.photos.join('\n') : (payload.photos || '');
  const caption = payload.caption || '';
  const video = payload.video || '';
  const status = payload.status === 'Yayınlandı' ? 'Yayınlandı' : 'Taslak';
  const order = payload.order ? parseInt(payload.order, 10) : '';
  const timestamp = new Date();

  let targetRow = -1;
  if (id) {
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(id)) {
        targetRow = i + 1;
        break;
      }
    }
  }

  if (targetRow !== -1) {
    sheet.getRange(targetRow, 1, 1, 11).setValues([[
      id, title, category, dateVal, description, photos, caption, video, status, order, timestamp
    ]]);
    return { status: "success", message: "İçerik başarıyla güncellendi.", id: id };
  } else {
    const newId = new Date().getTime();
    sheet.appendRow([
      newId, title, category, dateVal, description, photos, caption, video, status, order, timestamp
    ]);
    return { status: "success", message: "İçerik başarıyla kaydedildi.", id: newId };
  }
}

function deleteContentInternal(id) {
  if (!id) return { status: "error", message: "ID belirtilmedi." };
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { status: "success", message: "İçerik başarıyla silindi." };
    }
  }
  return { status: "error", message: "Kayıt bulunamadı." };
}

function uploadImagesInternal(images) {
  const uploadedUrls = [];
  let folder;
  
  const folders = DriveApp.getFoldersByName("1982 Havacılar Web Görselleri");
  if (folders.hasNext()) {
    folder = folders.next();
  } else {
    folder = DriveApp.createFolder("1982 Havacılar Web Görselleri");
  }
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  images.forEach((imgObj, idx) => {
    try {
      const base64Data = imgObj.data.split(',')[1] || imgObj.data;
      const contentType = imgObj.type || 'image/jpeg';
      const decoded = Utilities.base64Decode(base64Data);
      const fileName = `foto_${new Date().getTime()}_${idx + 1}.jpg`;
      const blob = Utilities.newBlob(decoded, contentType, fileName);
      const file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      uploadedUrls.push(`https://lh3.googleusercontent.com/d/${file.getId()}`);
    } catch (e) {}
  });

  return { status: "success", urls: uploadedUrls };
}

function processDrivePhotos(raw) {
  if (!raw) return [];
  const urls = raw.split(/[\n,]+/).map(u => u.trim()).filter(Boolean);
  const processed = [];

  urls.forEach(url => {
    let fileId = null;
    const match1 = url.match(/id=([a-zA-Z0-9_-]{20,})/);
    const match2 = url.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
    if (match1) fileId = match1[1];
    else if (match2) fileId = match2[1];

    if (fileId) {
      try {
        const file = DriveApp.getFileById(fileId);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (e) {}
      processed.push(`https://lh3.googleusercontent.com/d/${fileId}`);
    } else if (url.startsWith('http')) {
      processed.push(url);
    }
  });

  return processed;
}

function processYoutubeLink(url) {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (match && match[1]) {
    const videoId = match[1];
    return {
      videoId: videoId,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      originalUrl: url
    };
  }
  return null;
}

function formatDate(val) {
  if (!val) return '';
  if (val instanceof Date) {
    try {
      return Utilities.formatDate(val, "GMT+3", "dd.MM.yyyy");
    } catch (e) {
      return val.toString();
    }
  }
  return String(val).trim();
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==========================================
// GÜVENLİK KORUMALI HTML YÖNETİM PANELİ
// ==========================================
function renderAdminPanelHtml() {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1982 Havacılar Derneği - Güvenli Yönetim Paneli</title>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
  <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
  <style>
    :root {
      --navy: #0d1b2a;
      --navy-light: #1a2f4a;
      --gold: #c9a84c;
      --gold-dark: #9d7a30;
      --bg: #f4f6f9;
      --card: #ffffff;
      --text: #1e293b;
      --border: #e2e8f0;
      --radius: 10px;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Manrope', sans-serif; }
    body { background-color: var(--bg); color: var(--text); min-height: 100vh; }
    
    .login-overlay {
      position: fixed;
      top: 0; left: 0; width: 100%; height: 100%;
      background: linear-gradient(135deg, #0d1b2a 0%, #1a2f4a 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 99999;
      padding: 1rem;
    }
    .login-card {
      background: white;
      border-radius: 14px;
      padding: 2.5rem 2rem;
      max-width: 420px;
      width: 100%;
      box-shadow: 0 10px 40px rgba(0,0,0,0.3);
      text-align: center;
      border-top: 5px solid var(--gold);
    }
    .login-logo {
      width: 60px; height: 60px; border-radius: 50%; background: var(--navy); color: var(--gold);
      display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: 800; margin: 0 auto 1rem auto;
    }
    .login-title { font-size: 1.3rem; font-weight: 800; color: var(--navy); margin-bottom: 0.3rem; }
    .login-subtitle { font-size: 0.82rem; color: #64748b; margin-bottom: 1.5rem; }
    .login-auth-box {
      background: #f8fafc; border: 1px solid var(--border); border-radius: 8px; padding: 0.8rem; margin-bottom: 1.2rem;
      font-size: 0.85rem; color: #334155; display: flex; align-items: center; gap: 0.6rem; justify-content: center;
    }
    .login-input {
      width: 100%; padding: 0.85rem 1rem; border: 2px solid var(--border); border-radius: 8px;
      font-size: 1rem; margin-bottom: 1rem; transition: all 0.2s;
    }
    .login-input:focus { outline: none; border-color: var(--navy); }
    .btn-login {
      width: 100%; padding: 0.85rem; background: var(--navy); color: white; border: none; border-radius: 8px;
      font-weight: 700; font-size: 1rem; cursor: pointer; transition: all 0.2s;
    }
    .btn-login:hover { background: var(--navy-light); }
    .btn-login:disabled { opacity: 0.6; cursor: not-allowed; }
    .login-error { color: #dc2626; font-size: 0.85rem; margin-top: 0.8rem; display: none; font-weight: 600; }

    .header {
      background: linear-gradient(135deg, var(--navy) 0%, var(--navy-light) 100%);
      color: white; padding: 1.25rem 2rem; display: flex; justify-content: space-between; align-items: center;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15); border-bottom: 3px solid var(--gold);
    }
    .header-brand { display: flex; align-items: center; gap: 1rem; }
    .header-logo { width: 44px; height: 44px; border-radius: 50%; background: var(--gold); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.2rem; color: var(--navy); }
    .header-title h1 { font-size: 1.2rem; font-weight: 700; }
    .header-title p { font-size: 0.8rem; color: #cbd5e1; }
    .header-user { font-size: 0.85rem; background: rgba(255,255,255,0.1); padding: 0.4rem 0.8rem; border-radius: 20px; display: flex; align-items: center; gap: 0.5rem; }
    .btn-logout { background: transparent; border: 1px solid rgba(255,255,255,0.3); color: white; padding: 0.3rem 0.6rem; border-radius: 4px; cursor: pointer; font-size: 0.75rem; margin-left: 0.5rem; }
    .btn-logout:hover { background: rgba(255,255,255,0.2); }

    .container { max-width: 1080px; margin: 2rem auto; padding: 0 1rem; display: none; }
    .card { background: var(--card); border-radius: var(--radius); padding: 2rem; box-shadow: 0 2px 10px rgba(0,0,0,0.05); margin-bottom: 2rem; border: 1px solid var(--border); }
    .card-title { font-size: 1.25rem; font-weight: 700; color: var(--navy); margin-bottom: 1.5rem; display: flex; align-items: center; gap: 0.6rem; border-bottom: 2px solid #f1f5f9; padding-bottom: 0.8rem; }
    .card-title i { color: var(--gold); }

    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.2rem; margin-bottom: 1.2rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.4rem; }
    .form-group label { font-size: 0.85rem; font-weight: 600; color: #475569; }
    .form-control { padding: 0.75rem 0.9rem; border: 1.5px solid var(--border); border-radius: 6px; font-size: 0.95rem; }
    .form-control:focus { outline: none; border-color: var(--navy); box-shadow: 0 0 0 3px rgba(13,27,42,0.1); }
    #editor-container { height: 260px; background: white; border-bottom-left-radius: 6px; border-bottom-right-radius: 6px; font-size: 1rem; }
    .ql-toolbar.ql-snow { border-top-left-radius: 6px; border-top-right-radius: 6px; border-color: var(--border); background: #f8fafc; }
    .ql-container.ql-snow { border-color: var(--border); }
    .upload-zone { border: 2px dashed #cbd5e1; border-radius: 8px; padding: 1.5rem; text-align: center; background: #f8fafc; cursor: pointer; }
    .upload-zone:hover { border-color: var(--gold); background: #fdfbf7; }
    .upload-zone i { font-size: 2rem; color: var(--gold); margin-bottom: 0.5rem; }
    .preview-grid { display: flex; flex-wrap: wrap; gap: 0.8rem; margin-top: 1rem; }
    .preview-thumb { position: relative; width: 90px; height: 90px; border-radius: 6px; overflow: hidden; border: 1px solid #cbd5e1; }
    .preview-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .preview-thumb .remove-img { position: absolute; top: 2px; right: 2px; background: rgba(0,0,0,0.7); color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 0.7rem; }
    .btn-actions { display: flex; gap: 1rem; justify-content: flex-end; margin-top: 1.5rem; }
    .btn { padding: 0.85rem 1.8rem; border-radius: 6px; font-size: 0.95rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem; border: none; transition: all 0.2s; }
    .btn-primary { background: var(--navy); color: white; }
    .btn-gold { background: var(--gold); color: var(--navy); }
    .btn-gold:hover { background: var(--gold-dark); color: white; }
    .btn-outline { background: transparent; border: 1.5px solid #cbd5e1; color: #475569; }
    .table-responsive { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem; }
    th { background: #f8fafc; padding: 0.85rem 1rem; font-weight: 700; color: #475569; border-bottom: 2px solid var(--border); }
    td { padding: 0.9rem 1rem; border-bottom: 1px solid var(--border); vertical-align: middle; }
    tr:hover td { background: #fdfbf7; }
    .badge { display: inline-block; padding: 0.25rem 0.6rem; border-radius: 4px; font-size: 0.75rem; font-weight: 700; }
    .badge-published { background: #dcfce7; color: #166534; }
    .badge-draft { background: #fef3c7; color: #92400e; }
    .action-btn { background: none; border: none; cursor: pointer; padding: 0.35rem 0.6rem; border-radius: 4px; font-size: 0.9rem; }
    .btn-edit { color: var(--navy); }
    .btn-delete { color: #dc2626; }
    .toast { position: fixed; bottom: 20px; right: 20px; background: var(--navy); color: white; padding: 1rem 1.5rem; border-radius: 8px; box-shadow: 0 4px 15px rgba(0,0,0,0.2); border-left: 5px solid var(--gold); display: none; z-index: 999999; }
  </style>
</head>
<body>

  <!-- GÜVENLİK GİRİŞ EKRANI -->
  <div class="login-overlay" id="loginOverlay">
    <div class="login-card">
      <div class="login-logo"><i class="fas fa-shield-alt"></i></div>
      <h2 class="login-title">Yönetici Girişi</h2>
      <p class="login-subtitle">1982 Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği</p>
      
      <div class="login-auth-box">
        <i class="fas fa-user-check" style="color: #16a34a;"></i>
        <span>Yetkili Hesap: <strong>itsaygin@gmail.com</strong></span>
      </div>

      <input type="password" id="inputPassword" class="login-input" placeholder="Yönetici Giriş Şifrenizi Giriniz..." onkeydown="if(event.key==='Enter') verifyAdminLogin()">
      <button type="button" class="btn-login" id="btnLogin" onclick="verifyAdminLogin()">
        <i class="fas fa-key"></i> Güvenli Giriş Yap
      </button>

      <div class="login-error" id="loginError">Hatalı şifre! Lütfen tekrar deneyiniz.</div>
    </div>
  </div>

  <!-- YÖNETİM PANELİ -->
  <header class="header">
    <div class="header-brand">
      <div class="header-logo">1982</div>
      <div class="header-title">
        <h1>İçerik Yönetim Paneli (CMS)</h1>
        <p>1982 Mezunu Havacılar Derneği</p>
      </div>
    </div>
    <div class="header-user">
      <i class="fas fa-user-shield"></i>
      <span>itsaygin@gmail.com</span>
      <button class="btn-logout" onclick="logoutAdmin()">Çıkış Yap</button>
    </div>
  </header>

  <div class="container" id="adminContainer">
    <div class="card" id="formCard">
      <h2 class="card-title" id="formCardTitle">
        <i class="fas fa-feather-alt"></i> Yeni İçerik Oluştur
      </h2>
      <input type="hidden" id="editContentId" value="">
      <div class="form-grid">
        <div class="form-group">
          <label>İçerik Türü *</label>
          <select id="contentType" class="form-control">
            <option value="Faaliyet">Faaliyet</option>
            <option value="Duyuru">Duyuru</option>
            <option value="Haber">Haber</option>
            <option value="Etkinlik">Etkinlik & Buluşma</option>
            <option value="Anma & Tören">Anma & Tören</option>
          </select>
        </div>
        <div class="form-group">
          <label>Tarih *</label>
          <input type="date" id="contentDate" class="form-control">
        </div>
        <div class="form-group">
          <label>Sıra No (Sitedeki sırası)</label>
          <input type="number" id="contentOrder" class="form-control" placeholder="Örn: 1, 2...">
        </div>
      </div>
      <div class="form-group" style="margin-bottom: 1.2rem;">
        <label>Başlık *</label>
        <input type="text" id="contentTitle" class="form-control" placeholder="Etkinlik, duyuru veya faaliyet başlığı...">
      </div>
      <div class="form-group" style="margin-bottom: 1.5rem;">
        <label>İçerik Açıklaması (Zengin Metin, Başlıklar, Paragraflar) *</label>
        <div id="editor-container"></div>
      </div>
      <div class="form-group" style="margin-bottom: 1.2rem;">
        <label>Fotoğraflar (Birden fazla seçilebilir - Google Drive'a kaydedilir)</label>
        <div class="upload-zone" onclick="document.getElementById('fileInput').click()">
          <i class="fas fa-cloud-upload-alt"></i>
          <p><strong>Fotoğraf seçmek için tıklayın</strong> veya buraya sürükleyin</p>
          <span style="font-size: 0.8rem; color: #64748b;">(JPG, PNG dosyaları)</span>
          <input type="file" id="fileInput" multiple accept="image/*" style="display:none;" onchange="handleFileSelect(event)">
        </div>
        <div class="preview-grid" id="previewGrid"></div>
      </div>
      <div class="form-grid">
        <div class="form-group">
          <label>Fotoğraf Altı Notu / Açıklaması</label>
          <input type="text" id="contentCaption" class="form-control" placeholder="Görsellerin altında çıkacak açıklama...">
        </div>
        <div class="form-group">
          <label>YouTube Video Bağlantısı (İsteğe bağlı)</label>
          <input type="text" id="contentVideo" class="form-control" placeholder="https://www.youtube.com/watch?v=...">
        </div>
      </div>
      <div class="btn-actions">
        <button type="button" class="btn btn-outline" id="btnCancelEdit" style="display:none;" onclick="cancelEdit()">
          <i class="fas fa-times"></i> Vazgeç
        </button>
        <button type="button" class="btn btn-primary" onclick="submitContent('Taslak')">
          <i class="fas fa-save"></i> Taslak Olarak Kaydet
        </button>
        <button type="button" class="btn btn-gold" onclick="submitContent('Yayınlandı')">
          <i class="fas fa-check-circle"></i> Sitede Yayınla
        </button>
      </div>
    </div>

    <div class="card">
      <h2 class="card-title">
        <i class="fas fa-list-check"></i> Kayıtlı İçerikler & Durumları
      </h2>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Tür</th>
              <th>Başlık</th>
              <th>Tarih</th>
              <th>Durum</th>
              <th>Sıra</th>
              <th style="text-align: right;">İşlemler</th>
            </tr>
          </thead>
          <tbody id="contentTableBody">
            <tr><td colspan="6" style="text-align:center; padding: 2rem;">İçerikler yükleniyor...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <div class="toast" id="toast"></div>

  <script src="https://cdn.quilljs.com/1.3.6/quill.min.js"></script>
  <script>
    var currentAdminKey = sessionStorage.getItem('havacilar_admin_key') || '';

    function checkSession() {
      if (currentAdminKey) {
        document.getElementById('loginOverlay').style.display = 'none';
        document.getElementById('adminContainer').style.display = 'block';
        loadAdminContents();
      } else {
        document.getElementById('loginOverlay').style.display = 'flex';
        document.getElementById('adminContainer').style.display = 'none';
      }
    }

    function verifyAdminLogin() {
      var pass = document.getElementById('inputPassword').value.trim();
      var errEl = document.getElementById('loginError');
      var btn = document.getElementById('btnLogin');

      if (!pass) {
        errEl.textContent = 'Lütfen şifrenizi giriniz.';
        errEl.style.display = 'block';
        return;
      }

      errEl.style.display = 'none';
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Doğrulanıyor...';

      google.script.run
        .withSuccessHandler(function(resStr) {
          btn.disabled = false;
          btn.innerHTML = '<i class="fas fa-key"></i> Güvenli Giriş Yap';
          
          var res = JSON.parse(resStr);
          if (res.status === 'success') {
            currentAdminKey = pass;
            sessionStorage.setItem('havacilar_admin_key', pass);
            document.getElementById('loginOverlay').style.display = 'none';
            document.getElementById('adminContainer').style.display = 'block';
            loadAdminContents();
          } else {
            errEl.textContent = res.message || 'Hatalı şifre!';
            errEl.style.display = 'block';
          }
        })
        .withFailureHandler(function(err) {
          btn.disabled = false;
          btn.innerHTML = '<i class="fas fa-key"></i> Güvenli Giriş Yap';
          errEl.textContent = 'Bağlantı hatası: ' + err.toString();
          errEl.style.display = 'block';
        })
        .verifyAdminPassword(pass);
    }

    function logoutAdmin() {
      sessionStorage.removeItem('havacilar_admin_key');
      currentAdminKey = '';
      checkSession();
    }

    var quill = new Quill('#editor-container', {
      modules: {
        toolbar: [
          [{ 'header': [1, 2, 3, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ 'list': 'ordered'}, { 'list': 'bullet' }],
          ['blockquote'],
          [{ 'color': [] }, { 'background': [] }],
          ['link', 'clean']
        ]
      },
      placeholder: 'Detaylı duyuru veya faaliyet metninizi buraya yazabilirsiniz...',
      theme: 'snow'
    });

    document.getElementById('contentDate').valueAsDate = new Date();
    var existingPhotos = [];
    var newPhotosBase64 = [];
    var allItems = [];

    function handleFileSelect(e) {
      var files = e.target.files;
      for (var i = 0; i < files.length; i++) {
        var file = files[i];
        var reader = new FileReader();
        reader.onload = (function(f) {
          return function(evt) {
            newPhotosBase64.push({ name: f.name, type: f.type, data: evt.target.result });
            renderPhotoPreviews();
          };
        })(file);
        reader.readAsDataURL(file);
      }
    }

    function renderPhotoPreviews() {
      var grid = document.getElementById('previewGrid');
      grid.innerHTML = '';
      existingPhotos.forEach(function(url, idx) {
        var div = document.createElement('div');
        div.className = 'preview-thumb';
        div.innerHTML = '<img src="' + url + '"><span class="remove-img" onclick="removeExistingPhoto(' + idx + ')">&times;</span>';
        grid.appendChild(div);
      });
      newPhotosBase64.forEach(function(item, idx) {
        var div = document.createElement('div');
        div.className = 'preview-thumb';
        div.innerHTML = '<img src="' + item.data + '"><span class="remove-img" onclick="removeNewPhoto(' + idx + ')">&times;</span>';
        grid.appendChild(div);
      });
    }

    function removeExistingPhoto(idx) {
      existingPhotos.splice(idx, 1);
      renderPhotoPreviews();
    }
    function removeNewPhoto(idx) {
      newPhotosBase64.splice(idx, 1);
      renderPhotoPreviews();
    }

    function loadAdminContents() {
      if (!currentAdminKey) return;
      
      google.script.run
        .withSuccessHandler(function(response) {
          var res = JSON.parse(response);
          if (res.status === 'success') {
            allItems = res.data || [];
            renderContentTable(allItems);
          } else {
            showToast(res.message, 'error');
          }
        })
        .withFailureHandler(function(err) {
          showToast('İçerikler yüklenemedi: ' + err.toString(), 'error');
        })
        .getAdminContents(currentAdminKey);
    }

    function renderContentTable(items) {
      var tbody = document.getElementById('contentTableBody');
      if (!items.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 2rem;">Henüz içerik eklenmemiş.</td></tr>';
        return;
      }
      tbody.innerHTML = items.map(function(item) {
        var isPub = (item.status === 'Yayınlandı');
        var badge = isPub 
          ? '<span class="badge badge-published"><i class="fas fa-check"></i> Yayınlandı</span>' 
          : '<span class="badge badge-draft"><i class="fas fa-clock"></i> Taslak</span>';

        return '<tr>' +
          '<td><strong>' + escapeHtml(item.category) + '</strong></td>' +
          '<td>' + escapeHtml(item.title) + '</td>' +
          '<td>' + escapeHtml(item.date) + '</td>' +
          '<td>' + badge + '</td>' +
          '<td>' + (item.order || '-') + '</td>' +
          '<td style="text-align: right;">' +
            '<button class="action-btn btn-edit" title="Düzenle" onclick="editContent(' + item.id + ')"><i class="fas fa-edit"></i> Düzenle</button>' +
            '<button class="action-btn btn-delete" title="Sil" onclick="deleteItem(' + item.id + ')"><i class="fas fa-trash"></i></button>' +
          '</td>' +
        '</tr>';
      }).join('');
    }

    function editContent(id) {
      var item = allItems.find(function(x) { return String(x.id) === String(id); });
      if (!item) return;
      document.getElementById('editContentId').value = item.id;
      document.getElementById('contentType').value = item.category;
      document.getElementById('contentTitle').value = item.title;
      document.getElementById('contentDate').value = item.rawDate || '';
      document.getElementById('contentOrder').value = item.order || '';
      document.getElementById('contentCaption').value = item.caption || '';
      document.getElementById('contentVideo').value = item.video || '';
      quill.root.innerHTML = item.description || '';
      existingPhotos = item.photos || [];
      newPhotosBase64 = [];
      renderPhotoPreviews();
      document.getElementById('formCardTitle').innerHTML = '<i class="fas fa-edit"></i> İçeriği Düzenle: ' + escapeHtml(item.title);
      document.getElementById('btnCancelEdit').style.display = 'inline-flex';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function cancelEdit() {
      document.getElementById('editContentId').value = '';
      document.getElementById('contentTitle').value = '';
      document.getElementById('contentCaption').value = '';
      document.getElementById('contentVideo').value = '';
      document.getElementById('contentOrder').value = '';
      quill.root.innerHTML = '';
      existingPhotos = [];
      newPhotosBase64 = [];
      renderPhotoPreviews();
      document.getElementById('formCardTitle').innerHTML = '<i class="fas fa-feather-alt"></i> Yeni İçerik Oluştur';
      document.getElementById('btnCancelEdit').style.display = 'none';
    }

    function submitContent(targetStatus) {
      var title = document.getElementById('contentTitle').value.trim();
      if (!title) {
        showToast('Lütfen bir başlık giriniz.', 'error');
        return;
      }
      showToast('İçerik kaydediliyor...', 'info');

      if (newPhotosBase64.length > 0) {
        google.script.run
          .withSuccessHandler(function(uploadResStr) {
            var uploadRes = JSON.parse(uploadResStr);
            var finalPhotos = existingPhotos.concat(uploadRes.urls || []);
            saveRecord(finalPhotos, targetStatus);
          })
          .withFailureHandler(function(err) {
            showToast('Fotoğraf yükleme hatası: ' + err.toString(), 'error');
          })
          .uploadAdminImages(newPhotosBase64, currentAdminKey);
      } else {
        saveRecord(existingPhotos, targetStatus);
      }
    }

    function saveRecord(photos, targetStatus) {
      var payload = {
        adminKey: currentAdminKey,
        id: document.getElementById('editContentId').value,
        title: document.getElementById('contentTitle').value.trim(),
        category: document.getElementById('contentType').value,
        date: document.getElementById('contentDate').value,
        order: document.getElementById('contentOrder').value,
        description: quill.root.innerHTML,
        photos: photos,
        caption: document.getElementById('contentCaption').value.trim(),
        video: document.getElementById('contentVideo').value.trim(),
        status: targetStatus
      };

      google.script.run
        .withSuccessHandler(function(resStr) {
          var res = JSON.parse(resStr);
          if (res.status === 'success') {
            showToast(targetStatus === 'Yayınlandı' ? 'İçerik sitede yayınlandı! ✓' : 'Taslak olarak kaydedildi. ✓', 'success');
            cancelEdit();
            loadAdminContents();
          } else {
            showToast('Hata: ' + res.message, 'error');
          }
        })
        .withFailureHandler(function(err) {
          showToast('Kaydetme hatası: ' + err.toString(), 'error');
        })
        .saveAdminContent(payload);
    }

    function deleteItem(id) {
      if (!confirm('Bu içeriği silmek istediğinize emin misiniz?')) return;
      showToast('Siliniyor...', 'info');
      google.script.run
        .withSuccessHandler(function(resStr) {
          var res = JSON.parse(resStr);
          if (res.status === 'success') {
            showToast('İçerik silindi.', 'success');
            loadAdminContents();
          } else {
            showToast('Hata: ' + res.message, 'error');
          }
        })
        .withFailureHandler(function(err) {
          showToast('Silme hatası: ' + err.toString(), 'error');
        })
        .deleteAdminContent(id, currentAdminKey);
    }

    function showToast(msg, type) {
      var t = document.getElementById('toast');
      t.textContent = msg;
      t.style.display = 'block';
      t.style.borderLeftColor = (type === 'success' ? '#22c55e' : (type === 'error' ? '#ef4444' : '#c9a84c'));
      setTimeout(function() { t.style.display = 'none'; }, 4000);
    }

    function escapeHtml(str) {
      if (!str) return '';
      return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    window.onload = function() {
      checkSession();
    };
  </script>
</body>
</html>`;
}
