/**
 * 1982 Mezunu Havacılar Sosyal Yardımlaşma ve Dayanışma Derneği
 * Google Sheets -> Web Sitesi Dinamik İçerik API'si
 * 
 * Bu kod, Google Sheets tablonuzdaki "Yayınlandı" olarak işaretlenmiş
 * faaliyet ve etkinlikleri güvenli bir JSON API olarak web sitenize sunar.
 */

function doGet(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const data = sheet.getDataRange().getValues();

    if (data.length <= 1) {
      return jsonResponse({ status: "success", count: 0, data: [] });
    }

    const headers = data[0].map(h => String(h).trim().toLowerCase());
    
    // Sütun indekslerini başlığa göre otomatik tespit et (veya varsayılan sütun sırası)
    const colIndex = {
      timestamp: findCol(headers, ['zaman damgası', 'timestamp', 'tarih']),
      title: findCol(headers, ['başlık', 'faaliyet başlığı', 'etkinlik başlığı', 'title'], 1),
      category: findCol(headers, ['kategori', 'içerik türü', 'tür', 'category'], 2),
      date: findCol(headers, ['tarih', 'etkinlik tarihi', 'faaliyet tarihi', 'date'], 3),
      description: findCol(headers, ['açıklama', 'faaliyet açıklaması', 'detay', 'description'], 4),
      photos: findCol(headers, ['fotoğraflar', 'fotoğraf', 'görseller', 'resim', 'photos'], 5),
      caption: findCol(headers, ['fotoğraf altı notu', 'fotoğraf altı yazısı', 'caption', 'alt yazı'], 6),
      video: findCol(headers, ['video', 'youtube', 'video bağlantısı'], 7),
      submitter: findCol(headers, ['ekleyen', 'gönderen', 'submitter'], 8),
      status: findCol(headers, ['yayın durumu', 'durum', 'status'], 9),
      order: findCol(headers, ['sıra no', 'sıra', 'order'], 10)
    };

    const items = [];

    // Satırları tara (başlık satırını atla)
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const status = String(row[colIndex.status] || '').trim().toLowerCase();

      // SADECE "yayınlandı" olan kayıtlar listelenir!
      if (status !== 'yayınlandı' && status !== 'yayinlandi') {
        continue;
      }

      const rawPhotos = String(row[colIndex.photos] || '');
      const photoUrls = processDrivePhotos(rawPhotos);
      const rawVideo = String(row[colIndex.video] || '');
      const videoData = processYoutubeLink(rawVideo);

      const orderVal = parseInt(row[colIndex.order], 10);
      const order = isNaN(orderVal) ? 9999 : orderVal;

      items.push({
        id: i,
        title: String(row[colIndex.title] || '').trim(),
        category: String(row[colIndex.category] || 'Genel Faaliyet').trim(),
        date: formatDate(row[colIndex.date]),
        description: String(row[colIndex.description] || '').trim(),
        photos: photoUrls,
        caption: String(row[colIndex.caption] || '').trim(),
        video: videoData,
        order: order
      });
    }

    // Sıralama: Önce Sıra No (küçükten büyüğe), eşitse ID'ye göre ters sıra (en yeni önce)
    items.sort((a, b) => {
      if (a.order !== b.order) {
        return a.order - b.order;
      }
      return b.id - a.id;
    });

    return jsonResponse({
      status: "success",
      count: items.length,
      data: items
    });

  } catch (error) {
    return jsonResponse({
      status: "error",
      message: error.toString()
    });
  }
}

/**
 * Başlık eşleştirme yardımcısı
 */
function findCol(headers, names, defaultIndex) {
  for (let name of names) {
    const idx = headers.findIndex(h => h.includes(name));
    if (idx !== -1) return idx;
  }
  return typeof defaultIndex !== 'undefined' ? defaultIndex : -1;
}

/**
 * Google Drive bağlantılarını doğrudan görüntülenebilir web linkine dönüştürür
 * ve dosya izinlerini "bağlantıya sahip herkes görüntüleyebilir" yapar.
 */
function processDrivePhotos(raw) {
  if (!raw) return [];
  const urls = raw.split(/[\n,]+/).map(u => u.trim()).filter(Boolean);
  const processed = [];

  urls.forEach(url => {
    // Drive File ID tespiti
    let fileId = null;
    const match1 = url.match(/id=([a-zA-Z0-9_-]{20,})/);
    const match2 = url.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
    
    if (match1) fileId = match1[1];
    else if (match2) fileId = match2[1];

    if (fileId) {
      try {
        const file = DriveApp.getFileById(fileId);
        // Sadece görüntüleme izni ver
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (e) {
        // İzin verme sırasında bir hata olursa devam et
      }
      // Web'de en hızlı ve güvenli doğrudan resim adresi (lh3 Google CDN)
      processed.push(`https://lh3.googleusercontent.com/d/${fileId}`);
    } else if (url.startsWith('http://') || url.startsWith('https://')) {
      // Normal web resmi ise olduğu gibi al
      processed.push(url);
    }
  });

  return processed;
}

/**
 * YouTube video bağlantısını ayrıştırır ve standart embed linki üretir
 */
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

/**
 * Tarih alanını okunabilir metne dönüştürür (Örn: "19 Kasım 2025")
 */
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

/**
 * JSON yanıtı oluşturucu (CORS destekli)
 */
function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
