/**
 * 1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği
 * Görsel Blok Tabanlı Sayfa & İçerik Yöneticisi (Block-Based CMS) & Web API
 * 
 * Sürüm: 3.0 (Google Sites Mantığında Modüler Bölüm / Blok Mimarisi)
 */

// ==========================================
// GÜVENLİK AYARLARI
// ==========================================
const ADMIN_PASSWORD = "1982Havacilar!";
const AUTHORIZED_USER = "itsaygin@gmail.com";

// ==========================================
// HTTP ENDPOINTLERİ
// ==========================================

function doGet(e) {
  e = e || { parameter: {} };

  // Web sitesi için herkese açık yayınlanmış blokları JSON olarak sun
  if (e.parameter.action === 'get_published' || (!e.parameter.view && e.parameter.format === 'json') || e.parameter.api === 'true') {
    return getPublishedBlocksJson();
  }

  // Tarayıcıdan açıldığında Blok Yönetim Panelini (CMS) aç
  return HtmlService.createHtmlOutput(renderBlockBuilderHtml())
    .setTitle("1982 Havacılar Derneği - Sayfa & Bölüm Yöneticisi")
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
      return jsonResponse({ status: "error", message: "Yetkisiz erişim! Geçersiz şifre." });
    }

    const action = payload.action;
    if (action === 'save_block') {
      return jsonResponse(saveOrUpdateBlockInternal(payload));
    } else if (action === 'delete_block') {
      return jsonResponse(deleteBlockInternal(payload.id));
    } else if (action === 'reorder_blocks') {
      return jsonResponse(reorderBlocksInternal(payload.orders || []));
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
// ==========================================

function verifyAdminPassword(pass) {
  if (String(pass || '').trim() === ADMIN_PASSWORD) {
    return JSON.stringify({ status: "success", message: "Giriş başarılı.", user: AUTHORIZED_USER });
  }
  return JSON.stringify({ status: "error", message: "Hatalı şifre! Lütfen tekrar deneyiniz." });
}

function getAdminBlocks(adminKey) {
  if (String(adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }
  return JSON.stringify(getAllBlocksData());
}

function saveAdminBlock(payload) {
  if (!payload || String(payload.adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }
  return JSON.stringify(saveOrUpdateBlockInternal(payload));
}

function deleteAdminBlock(id, adminKey) {
  if (String(adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }
  return JSON.stringify(deleteBlockInternal(id));
}

function reorderAdminBlocks(orders, adminKey) {
  if (String(adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }
  return JSON.stringify(reorderBlocksInternal(orders));
}

function uploadAdminImages(images, adminKey) {
  if (String(adminKey || '').trim() !== ADMIN_PASSWORD) {
    return JSON.stringify({ status: "error", message: "Yetkisiz erişim!" });
  }
  return JSON.stringify(uploadImagesInternal(images));
}

// ==========================================
// E-TABLO VERİ TABANI YÖNETİMİ
// ==========================================

function getBlocksSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Sayfa_Bloklari");
  if (!sheet) {
    sheet = ss.insertSheet("Sayfa_Bloklari");
    sheet.appendRow([
      "ID", "Blok Türü", "Hedef Alan", "Başlık", "Alt Başlık / Etiket", 
      "Tarih", "İçerik (HTML)", "Fotoğraflar", "Video", "Ek Not", "Yayın Durumu", "Sıra No", "Güncellenme"
    ]);
  }
  return sheet;
}

/**
 * Web sitesi için sadece yayınlanmış blokları döner
 */
function getPublishedBlocksJson() {
  try {
    const sheet = getBlocksSheet();
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return jsonResponse({ status: "success", count: 0, data: [] });
    }

    const items = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const status = String(row[10] || '').trim().toLowerCase();

      if (status !== 'yayınlandı' && status !== 'yayinlandi') {
        continue;
      }

      const rawPhotos = String(row[7] || '');
      const photoUrls = processDrivePhotos(rawPhotos);
      const rawVideo = String(row[8] || '');
      const videoData = processYoutubeLink(rawVideo);
      const orderVal = parseInt(row[11], 10);

      items.push({
        id: row[0] || i,
        blockType: String(row[1] || 'text').trim(),
        targetArea: String(row[2] || 'activities').trim(),
        title: String(row[3] || '').trim(),
        subtitle: String(row[4] || '').trim(),
        date: formatDate(row[5]),
        content: String(row[6] || '').trim(),
        photos: photoUrls,
        video: videoData,
        caption: String(row[9] || '').trim(),
        status: 'Yayınlandı',
        order: isNaN(orderVal) ? (i * 10) : orderVal
      });
    }

    // Sıralama: Sıra No küçükten büyüğe
    items.sort((a, b) => a.order - b.order);

    return jsonResponse({ status: "success", count: items.length, data: items });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.toString() });
  }
}

/**
 * Yönetici paneli için tüm blokları döner
 */
function getAllBlocksData() {
  try {
    const sheet = getBlocksSheet();
    const data = sheet.getDataRange().getValues();
    const items = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row[0] && !row[3]) continue;

      items.push({
        id: row[0] || i,
        rowNumber: i + 1,
        blockType: String(row[1] || 'text').trim(),
        targetArea: String(row[2] || 'activities').trim(),
        title: String(row[3] || '').trim(),
        subtitle: String(row[4] || '').trim(),
        date: formatDate(row[5]),
        rawDate: row[5] instanceof Date ? Utilities.formatDate(row[5], "GMT+3", "yyyy-MM-dd") : String(row[5]),
        content: String(row[6] || '').trim(),
        photos: String(row[7] || '').split(/[\n,]+/).map(u => u.trim()).filter(Boolean),
        video: String(row[8] || '').trim(),
        caption: String(row[9] || '').trim(),
        status: String(row[10] || 'Taslak').trim(),
        order: parseInt(row[11], 10) || (i * 10)
      });
    }

    items.sort((a, b) => a.order - b.order);
    return { status: "success", data: items };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

function saveOrUpdateBlockInternal(payload) {
  const sheet = getBlocksSheet();
  const data = sheet.getDataRange().getValues();

  const id = payload.id;
  const blockType = payload.blockType || 'text';
  const targetArea = payload.targetArea || 'activities';
  const title = payload.title || '';
  const subtitle = payload.subtitle || '';
  const dateVal = payload.date ? new Date(payload.date) : new Date();
  const content = payload.content || '';
  const photos = Array.isArray(payload.photos) ? payload.photos.join('\n') : (payload.photos || '');
  const video = payload.video || '';
  const caption = payload.caption || '';
  const status = payload.status === 'Yayınlandı' ? 'Yayınlandı' : 'Taslak';
  const order = payload.order ? parseInt(payload.order, 10) : (data.length * 10);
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
    sheet.getRange(targetRow, 1, 1, 13).setValues([[
      id, blockType, targetArea, title, subtitle, dateVal, content, photos, video, caption, status, order, timestamp
    ]]);
    return { status: "success", message: "Bölüm güncellendi.", id: id };
  } else {
    const newId = 'blk_' + new Date().getTime();
    sheet.appendRow([
      newId, blockType, targetArea, title, subtitle, dateVal, content, photos, video, caption, status, order, timestamp
    ]);
    return { status: "success", message: "Yeni bölüm eklendi.", id: newId };
  }
}

function deleteBlockInternal(id) {
  if (!id) return { status: "error", message: "ID belirtilmedi." };
  const sheet = getBlocksSheet();
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { status: "success", message: "Bölüm silindi." };
    }
  }
  return { status: "error", message: "Bölüm bulunamadı." };
}

function reorderBlocksInternal(orders) {
  const sheet = getBlocksSheet();
  const data = sheet.getDataRange().getValues();

  orders.forEach(item => {
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(item.id)) {
        sheet.getRange(i + 1, 12).setValue(item.order);
        break;
      }
    }
  });

  return { status: "success", message: "Bölüm sıralaması kaydedildi." };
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
      const fileName = `bolum_foto_${new Date().getTime()}_${idx + 1}.jpg`;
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
// GÖRSEL BLOK YÖNETİCİSİ (BLOCK BUILDER UI)
// ==========================================
function renderBlockBuilderHtml() {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sayfa & Bölüm Yöneticisi - 1982 Havacılar</title>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
  <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
  <style>
    :root {
      --navy: #0d1b2a;
      --navy-light: #1a2f4a;
      --gold: #c9a84c;
      --gold-dark: #9d7a30;
      --bg: #f1f5f9;
      --card: #ffffff;
      --text: #0f172a;
      --muted: #64748b;
      --border: #e2e8f0;
      --radius: 12px;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Manrope', sans-serif; }
    body { background-color: var(--bg); color: var(--text); padding-bottom: 80px; }

    /* Login Modal */
    .login-overlay {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: linear-gradient(135deg, #0d1b2a 0%, #1a2f4a 100%);
      display: flex; align-items: center; justify-content: center; z-index: 99999; padding: 1rem;
    }
    .login-card {
      background: white; border-radius: 16px; padding: 2.5rem 2rem; max-width: 420px; width: 100%;
      box-shadow: 0 10px 40px rgba(0,0,0,0.3); text-align: center; border-top: 5px solid var(--gold);
    }
    .login-logo { width: 64px; height: 64px; border-radius: 50%; background: var(--navy); color: var(--gold); display: flex; align-items: center; justify-content: center; font-size: 1.6rem; font-weight: 800; margin: 0 auto 1.2rem auto; }
    .login-input { width: 100%; padding: 0.85rem 1rem; border: 2px solid var(--border); border-radius: 8px; font-size: 1rem; margin-bottom: 1rem; }
    .login-input:focus { outline: none; border-color: var(--navy); }
    .btn-login { width: 100%; padding: 0.85rem; background: var(--navy); color: white; border: none; border-radius: 8px; font-weight: 700; font-size: 1rem; cursor: pointer; }
    .btn-login:hover { background: var(--navy-light); }
    .login-error { color: #dc2626; font-size: 0.85rem; margin-top: 0.8rem; display: none; font-weight: 600; }

    /* Header */
    .top-bar {
      background: var(--navy); color: white; padding: 1rem 2rem; display: flex; justify-content: space-between; align-items: center;
      border-bottom: 3px solid var(--gold); position: sticky; top: 0; z-index: 1000; box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    .top-brand { display: flex; align-items: center; gap: 0.8rem; font-size: 1.1rem; font-weight: 700; }
    .top-actions { display: flex; align-items: center; gap: 1rem; }
    .btn-add-section {
      background: var(--gold); color: var(--navy); padding: 0.6rem 1.2rem; border-radius: 8px; font-weight: 700;
      border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem; transition: all 0.2s;
    }
    .btn-add-section:hover { background: var(--gold-dark); color: white; }
    .btn-logout { background: rgba(255,255,255,0.1); color: white; border: none; padding: 0.5rem 0.8rem; border-radius: 6px; cursor: pointer; font-size: 0.8rem; }

    /* Main Container */
    .container { max-width: 1000px; margin: 2rem auto; padding: 0 1rem; display: none; }
    .page-lead {
      background: white; border-radius: var(--radius); padding: 1.5rem; margin-bottom: 2rem; border: 1px solid var(--border);
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;
    }
    .page-lead-text h2 { font-size: 1.3rem; color: var(--navy); font-weight: 800; }
    .page-lead-text p { font-size: 0.85rem; color: var(--muted); margin-top: 0.2rem; }

    /* Bölüm Kartları (Layout Canvas) */
    .block-list { display: flex; flex-direction: column; gap: 1.2rem; }
    .block-card {
      background: white; border-radius: var(--radius); border: 2px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,0.04);
      padding: 1.4rem; display: flex; align-items: center; justify-content: space-between; gap: 1.2rem; transition: all 0.2s;
    }
    .block-card:hover { border-color: #cbd5e1; box-shadow: 0 4px 14px rgba(0,0,0,0.08); }
    .block-left { display: flex; align-items: center; gap: 1.2rem; flex: 1; }
    .block-order-handle {
      display: flex; flex-direction: column; gap: 4px; align-items: center;
    }
    .order-btn { background: #f8fafc; border: 1px solid var(--border); border-radius: 4px; padding: 4px 8px; cursor: pointer; color: var(--muted); }
    .order-btn:hover { background: var(--navy); color: white; }
    .block-type-icon {
      width: 48px; height: 48px; border-radius: 10px; display: flex; align-items: center; justify-content: center;
      font-size: 1.3rem; flex-shrink: 0;
    }
    .icon-text { background: #e0f2fe; color: #0284c7; }
    .icon-gallery { background: #fef3c7; color: #d97706; }
    .icon-news { background: #fee2e2; color: #dc2626; }
    .icon-video { background: #f3e8ff; color: #9333ea; }
    .icon-activity { background: #dcfce7; color: #16a34a; }

    .block-details h3 { font-size: 1.05rem; font-weight: 700; color: var(--navy); }
    .block-details p { font-size: 0.82rem; color: var(--muted); margin-top: 0.2rem; max-width: 500px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .block-tags { display: flex; gap: 0.5rem; margin-top: 0.4rem; align-items: center; }
    .tag-type { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; background: #f1f5f9; padding: 2px 8px; border-radius: 4px; color: var(--navy); }
    .tag-status { font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 4px; }
    .status-published { background: #dcfce7; color: #166534; }
    .status-draft { background: #fef3c7; color: #92400e; }

    .block-actions { display: flex; gap: 0.5rem; flex-shrink: 0; }
    .act-btn { padding: 0.5rem 0.9rem; border-radius: 6px; border: 1.5px solid var(--border); background: white; cursor: pointer; font-size: 0.85rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.4rem; }
    .act-btn:hover { background: #f8fafc; }
    .act-btn.btn-del { color: #dc2626; border-color: #fecaca; }
    .act-btn.btn-del:hover { background: #fee2e2; }

    /* Modal (Editör) */
    .modal-overlay {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(13,27,42,0.7);
      display: none; align-items: center; justify-content: center; z-index: 9999; padding: 1rem; overflow-y: auto;
    }
    .modal-box {
      background: white; border-radius: 16px; width: 100%; max-width: 850px; max-height: 90vh; overflow-y: auto;
      padding: 2rem; position: relative; box-shadow: 0 10px 40px rgba(0,0,0,0.25);
    }
    .modal-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid var(--border); padding-bottom: 1rem; margin-bottom: 1.5rem; }
    .modal-head h2 { font-size: 1.3rem; color: var(--navy); font-weight: 800; display: flex; align-items: center; gap: 0.6rem; }
    .modal-close { background: none; border: none; font-size: 1.4rem; cursor: pointer; color: var(--muted); }

    /* Blok Türü Seçim Kartları */
    .type-selector { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.8rem; margin-bottom: 1.5rem; }
    .type-card {
      border: 2px solid var(--border); border-radius: 10px; padding: 1rem 0.5rem; text-align: center; cursor: pointer; transition: all 0.2s;
    }
    .type-card:hover { border-color: var(--navy); }
    .type-card.active { border-color: var(--gold); background: #fdfbf7; box-shadow: 0 0 0 2px var(--gold); }
    .type-card i { font-size: 1.5rem; margin-bottom: 0.4rem; display: block; }
    .type-card span { font-size: 0.78rem; font-weight: 700; display: block; }

    .form-group { margin-bottom: 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; }
    .form-group label { font-size: 0.85rem; font-weight: 700; color: #334155; }
    .form-control { padding: 0.75rem 0.9rem; border: 1.5px solid var(--border); border-radius: 8px; font-size: 0.95rem; }
    .form-control:focus { outline: none; border-color: var(--navy); }
    .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }

    #editor-container { height: 240px; background: white; border-bottom-left-radius: 8px; border-bottom-right-radius: 8px; }
    .ql-toolbar.ql-snow { border-top-left-radius: 8px; border-top-right-radius: 8px; border-color: var(--border); background: #f8fafc; }
    .ql-container.ql-snow { border-color: var(--border); }

    /* Fotoğraf Yükleyici */
    .upload-zone { border: 2px dashed #cbd5e1; border-radius: 10px; padding: 1.4rem; text-align: center; background: #f8fafc; cursor: pointer; }
    .upload-zone:hover { border-color: var(--gold); background: #fdfbf7; }
    .preview-grid { display: flex; flex-wrap: wrap; gap: 0.8rem; margin-top: 1rem; }
    .preview-thumb { position: relative; width: 85px; height: 85px; border-radius: 8px; overflow: hidden; border: 1px solid #cbd5e1; }
    .preview-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .preview-thumb .remove-img { position: absolute; top: 2px; right: 2px; background: rgba(0,0,0,0.7); color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 0.7rem; }

    .modal-foot { display: flex; justify-content: flex-end; gap: 1rem; margin-top: 1.8rem; border-top: 1px solid var(--border); padding-top: 1.2rem; }
    .btn-save-draft { background: #f1f5f9; color: var(--navy); border: 1px solid var(--border); padding: 0.75rem 1.4rem; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .btn-publish { background: var(--navy); color: white; border: none; padding: 0.75rem 1.8rem; border-radius: 8px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem; }
    .btn-publish:hover { background: var(--navy-light); }

    .toast { position: fixed; bottom: 20px; right: 20px; background: var(--navy); color: white; padding: 1rem 1.5rem; border-radius: 8px; box-shadow: 0 4px 15px rgba(0,0,0,0.2); border-left: 5px solid var(--gold); display: none; z-index: 999999; }
  </style>
</head>
<body>

  <!-- LOGIN OVERLAY -->
  <div class="login-overlay" id="loginOverlay">
    <div class="login-card">
      <div class="login-logo"><i class="fas fa-cubes"></i></div>
      <h2 style="font-size: 1.3rem; font-weight: 800; color: var(--navy);">Sayfa & Bölüm Yöneticisi</h2>
      <p style="font-size: 0.82rem; color: var(--muted); margin: 0.4rem 0 1.5rem 0;">1982 Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği</p>
      
      <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 8px; padding: 0.7rem; margin-bottom: 1.2rem; font-size: 0.85rem; color: #334155;">
        <i class="fas fa-shield-halved" style="color: #16a34a; margin-right: 4px;"></i>
        Yetkili: <strong>itsaygin@gmail.com</strong>
      </div>

      <input type="password" id="inputPassword" class="login-input" placeholder="Yönetici Şifrenizi Giriniz..." onkeydown="if(event.key==='Enter') verifyAdminLogin()">
      <button type="button" class="btn-login" id="btnLogin" onclick="verifyAdminLogin()">
        <i class="fas fa-lock-open"></i> Paneli Aç
      </button>

      <div class="login-error" id="loginError">Hatalı şifre! Lütfen tekrar deneyiniz.</div>
    </div>
  </div>

  <!-- TOP BAR -->
  <header class="top-bar">
    <div class="top-brand">
      <i class="fas fa-layer-group" style="color: var(--gold);"></i>
      <span>1982 Havacılar · Sayfa & Bölüm Yöneticisi</span>
    </div>
    <div class="top-actions">
      <button class="btn-add-section" onclick="openNewBlockModal()">
        <i class="fas fa-plus"></i> Yeni Bölüm Ekle
      </button>
      <button class="btn-logout" onclick="logoutAdmin()">Çıkış</button>
    </div>
  </header>

  <!-- MAIN CANVAS -->
  <div class="container" id="adminContainer">
    
    <div class="page-lead">
      <div class="page-lead-text">
        <h2>Web Sitesi Sayfa Düzeni</h2>
        <p>Aşağıdaki bölümleri yukarı/aşağı taşıyarak sitenizdeki sırasını değiştirebilir, düzenleyebilir veya yeni bölümler ekleyebilirsiniz.</p>
      </div>
      <div>
        <a href="https://1982havacilar.org.tr/" target="_blank" style="font-size: 0.85rem; color: var(--navy); font-weight: 700; text-decoration: underline;">
          <i class="fas fa-external-link-alt"></i> Canlı Siteyi Görüntüle
        </a>
      </div>
    </div>

    <!-- BLOK LİSTESİ -->
    <div class="block-list" id="blockList">
      <div style="text-align:center; padding: 3rem; color: var(--muted);">Bölümler yükleniyor...</div>
    </div>

  </div>

  <!-- MODAL: BÖLÜM EKLE / DÜZENLE -->
  <div class="modal-overlay" id="blockModal">
    <div class="modal-box">
      <div class="modal-head">
        <h2 id="modalTitle"><i class="fas fa-plus-circle" style="color: var(--gold);"></i> Yeni Bölüm Ekle</h2>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>

      <input type="hidden" id="blockId" value="">
      <input type="hidden" id="selectedBlockType" value="text">

      <!-- BLOK TÜRÜ SEÇİCİ -->
      <div class="type-selector" id="typeSelector">
        <div class="type-card active" onclick="selectType('text')" id="type-text">
          <i class="fas fa-align-left" style="color: #0284c7;"></i>
          <span>Zengin Metin</span>
        </div>
        <div class="type-card" onclick="selectType('gallery')" id="type-gallery">
          <i class="fas fa-images" style="color: #d97706;"></i>
          <span>Foto Galeri</span>
        </div>
        <div class="type-card" onclick="selectType('news')" id="type-news">
          <i class="fas fa-bullhorn" style="color: #dc2626;"></i>
          <span>Duyuru & Haber</span>
        </div>
        <div class="type-card" onclick="selectType('video')" id="type-video">
          <i class="fab fa-youtube" style="color: #9333ea;"></i>
          <span>Video Bloğu</span>
        </div>
        <div class="type-card" onclick="selectType('activity')" id="type-activity">
          <i class="fas fa-award" style="color: #16a34a;"></i>
          <span>Faaliyet Kartı</span>
        </div>
      </div>

      <!-- FORM ALANLARI -->
      <div class="form-row">
        <div class="form-group">
          <label>Bölüm Başlığı *</label>
          <input type="text" id="blockTitle" class="form-control" placeholder="Bölüm başlığı...">
        </div>
        <div class="form-group" id="groupSubtitle">
          <label id="lblSubtitle">Alt Başlık / Kategori</label>
          <input type="text" id="blockSubtitle" class="form-control" placeholder="Örn: Eğitime Destek, Özel Duyuru...">
        </div>
      </div>

      <div class="form-row" id="groupDateArea">
        <div class="form-group">
          <label>Tarih</label>
          <input type="date" id="blockDate" class="form-control">
        </div>
        <div class="form-group">
          <label>Görüntüleneceği Alan</label>
          <select id="blockTargetArea" class="form-control">
            <option value="activities">Faaliyetlerimiz Bölümü</option>
            <option value="announcements">Duyurular & Haberler Bölümü</option>
            <option value="custom">Özel İçerik Bölümü</option>
          </select>
        </div>
      </div>

      <!-- ZENGİN METİN EDİTÖRÜ -->
      <div class="form-group" id="groupContent">
        <label>Bölüm İçeriği (İstediğiniz gibi başlıklar, listeler, kalın yazılar ekleyebilirsiniz)</label>
        <div id="editor-container"></div>
      </div>

      <!-- FOTOĞRAF YÜKLEME -->
      <div class="form-group" id="groupPhotos">
        <label>Fotoğraflar (Google Drive'a doğrudan yüklenir)</label>
        <div class="upload-zone" onclick="document.getElementById('fileInput').click()">
          <i class="fas fa-cloud-arrow-up" style="font-size: 1.8rem; color: var(--gold); margin-bottom: 0.4rem;"></i>
          <p><strong>Fotoğraf seçmek için tıklayın</strong> veya buraya sürükleyin</p>
          <input type="file" id="fileInput" multiple accept="image/*" style="display:none;" onchange="handleFileSelect(event)">
        </div>
        <div class="preview-grid" id="previewGrid"></div>
      </div>

      <!-- VİDEO VE AÇIKLAMA -->
      <div class="form-row">
        <div class="form-group" id="groupVideo">
          <label>YouTube Video Bağlantısı</label>
          <input type="text" id="blockVideo" class="form-control" placeholder="https://www.youtube.com/watch?v=...">
        </div>
        <div class="form-group" id="groupCaption">
          <label>Fotoğraf / Video Altı Açıklaması</label>
          <input type="text" id="blockCaption" class="form-control" placeholder="Görsellerin altında çıkacak not...">
        </div>
      </div>

      <!-- MODAL BUTONLARI -->
      <div class="modal-foot">
        <button type="button" class="btn-save-draft" onclick="submitBlock('Taslak')">
          <i class="fas fa-floppy-disk"></i> Taslak Olarak Kaydet
        </button>
        <button type="button" class="btn-publish" onclick="submitBlock('Yayınlandı')">
          <i class="fas fa-circle-check"></i> Sitede Yayınla
        </button>
      </div>

    </div>
  </div>

  <div class="toast" id="toast"></div>

  <!-- QUILL JS -->
  <script src="https://cdn.quilljs.com/1.3.6/quill.min.js"></script>
  <script>
    var currentAdminKey = sessionStorage.getItem('havacilar_admin_key') || '';
    var allBlocks = [];
    var existingPhotos = [];
    var newPhotosBase64 = [];

    var quill = new Quill('#editor-container', {
      modules: {
        toolbar: [
          [{ 'header': [1, 2, 3, false] }],
          ['bold', 'italic', 'underline'],
          [{ 'list': 'ordered'}, { 'list': 'bullet' }],
          ['blockquote'],
          [{ 'color': [] }, { 'background': [] }],
          ['link', 'clean']
        ]
      },
      placeholder: 'Bu bölüme ait açıklamaları, duyuru veya metinleri buraya yazabilirsiniz...',
      theme: 'snow'
    });

    // Oturum Kontrolü
    function checkSession() {
      if (currentAdminKey) {
        document.getElementById('loginOverlay').style.display = 'none';
        document.getElementById('adminContainer').style.display = 'block';
        loadBlocks();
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
          btn.innerHTML = '<i class="fas fa-lock-open"></i> Paneli Aç';
          var res = JSON.parse(resStr);
          if (res.status === 'success') {
            currentAdminKey = pass;
            sessionStorage.setItem('havacilar_admin_key', pass);
            document.getElementById('loginOverlay').style.display = 'none';
            document.getElementById('adminContainer').style.display = 'block';
            loadBlocks();
          } else {
            errEl.textContent = res.message || 'Hatalı şifre!';
            errEl.style.display = 'block';
          }
        })
        .withFailureHandler(function(err) {
          btn.disabled = false;
          btn.innerHTML = '<i class="fas fa-lock-open"></i> Paneli Aç';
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

    // Blok Türü Değişimi
    function selectType(type) {
      document.getElementById('selectedBlockType').value = type;
      document.querySelectorAll('.type-card').forEach(function(c) { c.classList.remove('active'); });
      var activeCard = document.getElementById('type-' + type);
      if (activeCard) activeCard.classList.add('active');

      // Alanların görünürlüğünü dinamik ayarla
      var pPhotos = document.getElementById('groupPhotos');
      var pVideo = document.getElementById('groupVideo');
      var pCaption = document.getElementById('groupCaption');
      var pContent = document.getElementById('groupContent');
      var lblSub = document.getElementById('lblSubtitle');

      if (type === 'text') {
        lblSub.textContent = 'Alt Başlık';
        pPhotos.style.display = 'none';
        pVideo.style.display = 'none';
        pCaption.style.display = 'none';
        pContent.style.display = 'block';
      } else if (type === 'gallery') {
        lblSub.textContent = 'Galeri Açıklaması';
        pPhotos.style.display = 'block';
        pVideo.style.display = 'none';
        pCaption.style.display = 'block';
        pContent.style.display = 'none';
      } else if (type === 'video') {
        lblSub.textContent = 'Video Kategorisi';
        pPhotos.style.display = 'none';
        pVideo.style.display = 'block';
        pCaption.style.display = 'block';
        pContent.style.display = 'block';
      } else if (type === 'news') {
        lblSub.textContent = 'Duyuru Rozeti (Örn: Önemli Duyuru, Genel Kurul)';
        pPhotos.style.display = 'block';
        pVideo.style.display = 'none';
        pCaption.style.display = 'none';
        pContent.style.display = 'block';
      } else { // activity
        lblSub.textContent = 'Faaliyet Kategorisi';
        pPhotos.style.display = 'block';
        pVideo.style.display = 'block';
        pCaption.style.display = 'block';
        pContent.style.display = 'block';
      }
    }

    // Blokları Yükle
    function loadBlocks() {
      if (!currentAdminKey) return;
      google.script.run
        .withSuccessHandler(function(resStr) {
          var res = JSON.parse(resStr);
          if (res.status === 'success') {
            allBlocks = res.data || [];
            renderBlockList(allBlocks);
          } else {
            showToast(res.message, 'error');
          }
        })
        .withFailureHandler(function(err) {
          showToast('Yüklenemedi: ' + err.toString(), 'error');
        })
        .getAdminBlocks(currentAdminKey);
    }

    function renderBlockList(items) {
      var list = document.getElementById('blockList');
      if (!items.length) {
        list.innerHTML = '<div style="background:white; border-radius:12px; padding:3rem; text-align:center; border:2px dashed #cbd5e1;">' +
          '<i class="fas fa-layer-group" style="font-size:2.5rem; color:#cbd5e1; margin-bottom:1rem;"></i>' +
          '<h3 style="color:var(--navy); font-size:1.1rem; margin-bottom:0.4rem;">Henüz bir bölüm eklenmemiş</h3>' +
          '<p style="color:var(--muted); font-size:0.85rem; margin-bottom:1.5rem;">Sağ üstteki "Yeni Bölüm Ekle" butonuna basarak ilk metin, galeri veya duyuru bloğunuzu oluşturun.</p>' +
          '<button class="btn-add-section" onclick="openNewBlockModal()"><i class="fas fa-plus"></i> İlk Bölümü Ekle</button>' +
        '</div>';
        return;
      }

      list.innerHTML = items.map(function(item, index) {
        var isPub = (item.status === 'Yayınlandı');
        var statusBadge = isPub 
          ? '<span class="tag-status status-published"><i class="fas fa-check"></i> Yayında</span>' 
          : '<span class="tag-status status-draft"><i class="fas fa-clock"></i> Taslak</span>';

        var typeNames = {
          'text': 'Zengin Metin',
          'gallery': 'Foto Galeri',
          'news': 'Duyuru & Haber',
          'video': 'Video',
          'activity': 'Faaliyet Kartı'
        };

        var typeIcons = {
          'text': '<div class="block-type-icon icon-text"><i class="fas fa-align-left"></i></div>',
          'gallery': '<div class="block-type-icon icon-gallery"><i class="fas fa-images"></i></div>',
          'news': '<div class="block-type-icon icon-news"><i class="fas fa-bullhorn"></i></div>',
          'video': '<div class="block-type-icon icon-video"><i class="fab fa-youtube"></i></div>',
          'activity': '<div class="block-type-icon icon-activity"><i class="fas fa-award"></i></div>'
        };

        return '<div class="block-card" id="card-' + item.id + '">' +
          '<div class="block-left">' +
            '<div class="block-order-handle">' +
              '<button class="order-btn" title="Yukarı Taşı" onclick="moveBlock(' + index + ', -1)" ' + (index === 0 ? 'disabled style="opacity:0.3;"' : '') + '><i class="fas fa-chevron-up"></i></button>' +
              '<span style="font-size:0.75rem; font-weight:800; color:var(--muted);">' + (index + 1) + '</span>' +
              '<button class="order-btn" title="Aşağı Taşı" onclick="moveBlock(' + index + ', 1)" ' + (index === items.length - 1 ? 'disabled style="opacity:0.3;"' : '') + '><i class="fas fa-chevron-down"></i></button>' +
            '</div>' +
            (typeIcons[item.blockType] || typeIcons['text']) +
            '<div class="block-details">' +
              '<h3>' + escapeHtml(item.title) + '</h3>' +
              '<p>' + (item.subtitle ? escapeHtml(item.subtitle) + ' · ' : '') + (item.content ? stripHtml(item.content) : (item.photos ? item.photos.length + ' Fotoğraf' : '')) + '</p>' +
              '<div class="block-tags">' +
                '<span class="tag-type">' + (typeNames[item.blockType] || 'Bölüm') + '</span>' +
                statusBadge +
                (item.date ? '<span style="font-size:0.75rem; color:var(--muted);"><i class="far fa-calendar"></i> ' + item.date + '</span>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="block-actions">' +
            '<button class="act-btn" onclick="editBlock(' + index + ')"><i class="fas fa-edit"></i> Düzenle</button>' +
            '<button class="act-btn btn-del" onclick="deleteBlock(' + index + ')"><i class="fas fa-trash"></i></button>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    // Sıralama Değiştirme
    function moveBlock(fromIdx, dir) {
      var toIdx = fromIdx + dir;
      if (toIdx < 0 || toIdx >= allBlocks.length) return;

      var temp = allBlocks[fromIdx];
      allBlocks[fromIdx] = allBlocks[toIdx];
      allBlocks[toIdx] = temp;

      // Yeni sıra numaraları ata
      var orders = allBlocks.map(function(b, i) {
        b.order = (i + 1) * 10;
        return { id: b.id, order: b.order };
      });

      renderBlockList(allBlocks);
      showToast('Sıralama güncelleniyor...', 'info');

      google.script.run
        .withSuccessHandler(function() {
          showToast('Sıralama kaydedildi! ✓', 'success');
        })
        .reorderAdminBlocks(orders, currentAdminKey);
    }

    // Modal İşlemleri
    function openNewBlockModal() {
      document.getElementById('blockId').value = '';
      document.getElementById('modalTitle').innerHTML = '<i class="fas fa-plus-circle" style="color: var(--gold);"></i> Yeni Bölüm Ekle';
      document.getElementById('blockTitle').value = '';
      document.getElementById('blockSubtitle').value = '';
      document.getElementById('blockDate').valueAsDate = new Date();
      document.getElementById('blockVideo').value = '';
      document.getElementById('blockCaption').value = '';
      quill.root.innerHTML = '';
      existingPhotos = [];
      newPhotosBase64 = [];
      renderPhotoPreviews();

      selectType('text');
      document.getElementById('blockModal').style.display = 'flex';
    }

    function editBlock(idx) {
      var item = allBlocks[idx];
      if (!item) return;

      document.getElementById('blockId').value = item.id;
      document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit" style="color: var(--gold);"></i> Bölümü Düzenle';
      document.getElementById('blockTitle').value = item.title;
      document.getElementById('blockSubtitle').value = item.subtitle || '';
      document.getElementById('blockDate').value = item.rawDate || '';
      document.getElementById('blockTargetArea').value = item.targetArea || 'activities';
      document.getElementById('blockVideo').value = item.video || '';
      document.getElementById('blockCaption').value = item.caption || '';
      quill.root.innerHTML = item.content || '';
      existingPhotos = item.photos || [];
      newPhotosBase64 = [];
      renderPhotoPreviews();

      selectType(item.blockType || 'text');
      document.getElementById('blockModal').style.display = 'flex';
    }

    function closeModal() {
      document.getElementById('blockModal').style.display = 'none';
    }

    // Fotoğraf Seçimi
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

    // Kaydet / Yayınla
    function submitBlock(targetStatus) {
      var title = document.getElementById('blockTitle').value.trim();
      if (!title) {
        showToast('Lütfen bir başlık giriniz.', 'error');
        return;
      }
      showToast('Bölüm kaydediliyor...', 'info');

      if (newPhotosBase64.length > 0) {
        google.script.run
          .withSuccessHandler(function(resStr) {
            var uploadRes = JSON.parse(resStr);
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
        id: document.getElementById('blockId').value,
        blockType: document.getElementById('selectedBlockType').value,
        targetArea: document.getElementById('blockTargetArea').value,
        title: document.getElementById('blockTitle').value.trim(),
        subtitle: document.getElementById('blockSubtitle').value.trim(),
        date: document.getElementById('blockDate').value,
        content: quill.root.innerHTML,
        photos: photos,
        video: document.getElementById('blockVideo').value.trim(),
        caption: document.getElementById('blockCaption').value.trim(),
        status: targetStatus
      };

      google.script.run
        .withSuccessHandler(function(resStr) {
          var res = JSON.parse(resStr);
          if (res.status === 'success') {
            showToast(targetStatus === 'Yayınlandı' ? 'Bölüm sitede yayınlandı! ✓' : 'Taslak olarak kaydedildi. ✓', 'success');
            closeModal();
            loadBlocks();
          } else {
            showToast('Hata: ' + res.message, 'error');
          }
        })
        .withFailureHandler(function(err) {
          showToast('Kaydetme hatası: ' + err.toString(), 'error');
        })
        .saveAdminBlock(payload);
    }

    function deleteBlock(idx) {
      var item = allBlocks[idx];
      if (!item || !item.id) return;
      if (!confirm('Bu bölümü silmek istediğinize emin misiniz?')) return;
      showToast('Bölüm siliniyor...', 'info');
      google.script.run
        .withSuccessHandler(function(resStr) {
          var res = JSON.parse(resStr);
          if (res.status === 'success') {
            showToast('Bölüm silindi.', 'success');
            loadBlocks();
          } else {
            showToast('Hata: ' + res.message, 'error');
          }
        })
        .withFailureHandler(function(err) {
          showToast('Silme hatası: ' + err.toString(), 'error');
        })
        .deleteAdminBlock(item.id, currentAdminKey);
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

    function stripHtml(html) {
      var tmp = document.createElement("DIV");
      tmp.innerHTML = html;
      return tmp.textContent || tmp.innerText || "";
    }

    window.onload = function() {
      checkSession();
    };
  </script>
</body>
</html>`;
}
