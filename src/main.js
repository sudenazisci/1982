// ==========================================
// 1982 MEZUNU HAVACILAR DERNEĞİ - MAIN JS
// ==========================================

// ---- DOM Ready ----
document.addEventListener('DOMContentLoaded', () => {
  initCleanHomeUrl();
  initPageTexts();
  initNavbar();
  initMobileMenu();
  initHero();
  initScrollAnimations();
  initCounters();
  initSmoothScroll();
  initScrollToTop();
  initActiveNavLinks();
  initParallax();
  initTextReveal();
  initImageLightbox();
  initActivitySliders();
  initDynamicActivities();
  initAlbum();
});

// ==========================================
// NAVBAR - Scroll behavior
// ==========================================
function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }, { passive: true });
}

// ==========================================
// MOBILE MENU
// ==========================================
function initMobileMenu() {
  const toggle = document.getElementById('navToggle');
  const menu = document.getElementById('navMenu');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('open');
    toggle.classList.toggle('active', isOpen);
    toggle.setAttribute('aria-expanded', isOpen);
  });

  // Close on link click
  menu.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      menu.classList.remove('open');
      toggle.classList.remove('active');
    });
  });

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (!navbar.contains(e.target)) {
      menu.classList.remove('open');
      toggle.classList.remove('active');
    }
  });
}

const navbar = document.getElementById('navbar');

// ==========================================
// HERO
// ==========================================
function initHero() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  // Trigger zoom-out animation
  setTimeout(() => {
    hero.classList.add('loaded');
  }, 100);

  // Try to load the hero image
  const heroImg = document.getElementById('heroBgImg');

  if (heroImg) {
    heroImg.addEventListener('error', () => {
      // Fallback: Create a beautiful CSS gradient background
      heroImg.style.display = 'none';

      const wrapper = heroImg.closest('.hero-image-wrapper');

      if (wrapper) {
        wrapper.style.background = `
          linear-gradient(
            135deg,
            #0d1b2a 0%,
            #1a2f4a 25%,
            #2d3a1e 50%,
            #1a2f4a 75%,
            #0d1b2a 100%
          )
        `;

        wrapper.style.backgroundSize = '400% 400%';
        wrapper.style.animation = 'gradientShift 12s ease infinite';

        const style = document.createElement('style');

        style.textContent = `
          @keyframes gradientShift {
            0%, 100% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
          }
        `;

        document.head.appendChild(style);
      }
    });
  }
}

// ==========================================
// SCROLL ANIMATIONS
// ==========================================
function initScrollAnimations() {
  const animatables = document.querySelectorAll(`
    .about-info-card,
    .membership-card,
    .purpose-card,
    .founder-card,
    .board-panel,
    .activity-card,
    .timeline-content,
    .martyrs-panel,
    .anma-card,
    .dp-item,
    .tuzuk-banner,
    .contact-info-panel,
    .contact-form-panel
  `);

  animatables.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = `${(i % 6) * 0.08}s`;
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: '0px 0px -40px 0px'
  });

  animatables.forEach(el => observer.observe(el));
}

// ==========================================
// COUNTER ANIMATION
// ==========================================
function initCounters() {
  const counters = document.querySelectorAll('.stat-number[data-target]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(counter => observer.observe(counter));
}

function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  const duration = 2000;
  const step = target / (duration / 16);
  let current = 0;

  const timer = setInterval(() => {
    current += step;

    if (current >= target) {
      current = target;
      clearInterval(timer);
    }

    el.textContent = Math.floor(current);
  }, 16);
}

// ==========================================
// SMOOTH SCROLL
// ==========================================
function initSmoothScroll() {
  const isCurrentPage = (urlPath) => {
    if (!urlPath) return true;

    const clean = urlPath.replace(/^\.\//, '').replace(/^\//, '');
    const current = window.location.pathname.replace(/^\.\//, '').replace(/^\//, '');

    if (clean === current) return true;

    if (
      (current === '' || current.endsWith('index.html')) &&
      (clean === '' || clean.endsWith('index.html'))
    ) {
      return true;
    }

    return false;
  };

  document.querySelectorAll('a[href*="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;

      const [path, hash] = href.split('#');
      if (!hash) return;

      if (isCurrentPage(path)) {
        const target = document.getElementById(hash);

        if (target) {
          e.preventDefault();

          const nav = document.getElementById('navbar');
          const offset = (nav ? nav.offsetHeight : 80) + 8;
          const top = target.getBoundingClientRect().top + window.scrollY - offset;

          window.scrollTo({
            top,
            behavior: 'smooth'
          });

          // Adres çubuğunda sade adres kalsın (#bolum ve index.html görünmesin)
          replaceWithCleanUrl();
        }
      }
    });
  });
}

// ==========================================
// SADE ADRES (ana sayfa her zaman www.1982havacilar.org.tr/ olarak görünür)
// ==========================================
function cleanPathname() {
  return window.location.pathname.replace(/\/index\.html$/i, '/');
}

function replaceWithCleanUrl() {
  try {
    const clean = cleanPathname() + window.location.search;
    if (clean !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.replaceState(window.history.state, '', clean);
    }
  } catch (e) { /* eski tarayıcılarda adres olduğu gibi kalır */ }
}

function initCleanHomeUrl() {
  const isHome = /(^|\/)(index\.html)?$/i.test(window.location.pathname);
  if (!isHome) return;
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (!hash && !/index\.html$/i.test(window.location.pathname)) return;

  replaceWithCleanUrl();

  // Başka sayfadan "Biz Kimiz" gibi bir bölüme gelindiyse o bölüme kaydır
  const target = hash ? document.getElementById(hash) : null;
  if (!target) return;
  const scrollToTarget = () => {
    const nav = document.getElementById('navbar');
    const offset = (nav ? nav.offsetHeight : 80) + 8;
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: 'auto' });
  };
  requestAnimationFrame(scrollToTarget);
  window.addEventListener('load', scrollToTarget, { once: true });

  // Duyurular/faaliyetler sonradan yüklenip sayfayı kaydırırsa bölüme yeniden hizala
  // (ziyaretçi kendisi kaydırmaya başladıysa dokunulmaz)
  pendingHashScroll = scrollToTarget;
  const cancel = () => { pendingHashScroll = null; };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(ev => window.addEventListener(ev, cancel, { once: true, passive: true }));
  setTimeout(cancel, 8000);
}

let pendingHashScroll = null;

// ==========================================
// SCROLL TO TOP BUTTON
// ==========================================
function initScrollToTop() {
  const btn = document.getElementById('scrollTopBtn');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 400) {
      btn.classList.add('visible');
    } else {
      btn.classList.remove('visible');
    }
  }, { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });
}
// ==========================================
// ACTIVE NAV LINKS (scroll spy)
// ==========================================
function initActiveNavLinks() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link[data-section]');
  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          link.classList.toggle('active', link.dataset.section === id);
        });
      }
    });
  }, {
    threshold: 0.3,
    rootMargin: '-80px 0px -60% 0px'
  });

  sections.forEach(section => observer.observe(section));
}

// ==========================================
// PARALLAX (Hero image)
// ==========================================
function initParallax() {
  const heroImg = document.querySelector('.hero-bg-img');
  if (!heroImg) return;

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    if (scrollY < window.innerHeight) {
      heroImg.style.transform = `scale(1) translateY(${scrollY * 0.3}px)`;
    }
  }, { passive: true });
}

// ==========================================
// COPY IBAN
// ==========================================
window.copyIban = function () {
  const ibanEl = document.getElementById('ibanText');
  const iban = (ibanEl && ibanEl.textContent.trim()) || 'TR97 0006 4000 0013 4560 4835 26';
  const btn = document.getElementById('copyIbanBtn');

  if (navigator.clipboard) {
    navigator.clipboard.writeText(iban).then(() => {
      showCopySuccess(btn);
    }).catch(() => {
      fallbackCopy(iban, btn);
    });
  } else {
    fallbackCopy(iban, btn);
  }
};

function fallbackCopy(text, btn) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showCopySuccess(btn);
  } catch (err) {
    showToast('Kopyalama başarısız. Lütfen manuel kopyalayın.', 'error');
  }
  document.body.removeChild(ta);
}

function showCopySuccess(btn) {
  if (!btn) return;
  btn.classList.add('copied');
  btn.innerHTML = '<i class="fas fa-check"></i>';
  showToast('IBAN panoya kopyalandı! ✓', 'success');

  setTimeout(() => {
    btn.classList.remove('copied');
    btn.innerHTML = '<i class="fas fa-copy"></i>';
  }, 3000);
}

// ==========================================
// TOAST NOTIFICATION
// ==========================================
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.style.borderLeftColor = type === 'success' ? '#2d7a4a'
    : type === 'error' ? '#8b1a1a' : 'var(--gold)';
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}

// ==========================================
// CONTACT FORM
// ==========================================
window.handleFormSubmit = function (e) {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('submitFormBtn');
  const success = document.getElementById('formSuccess');

  // Basic validation
  const required = form.querySelectorAll('[required]');
  let valid = true;
  required.forEach(field => {
    if (!field.value.trim()) {
      field.style.borderColor = 'var(--red-honor)';
      valid = false;
    } else {
      field.style.borderColor = '';
    }
  });

  if (!valid) {
    showToast('Lütfen zorunlu alanları doldurunuz.', 'error');
    return;
  }

  // Simulate form submission
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Gönderiliyor...';

  setTimeout(() => {
    btn.style.display = 'none';
    if (success) {
      success.classList.add('visible');
    }
    showToast('Mesajınız başarıyla iletildi!', 'success');
    form.reset();

    setTimeout(() => {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> Gönder';
      btn.style.display = '';
      if (success) {
        success.classList.remove('visible');
      }
    }, 5000);
  }, 1500);
};

// ==========================================
// EXPOSE global functions (for inline HTML calls)
// ==========================================
window.showToast = showToast;

// ==========================================
// TEXT & IMAGE REVEAL ANIMATIONS
// ==========================================
function initTextReveal() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Başlıkları kelime kelime böl
  const titles = document.querySelectorAll(
    '.hero-year, .hero-subtitle-text, .section-title, .sec-head h2, .about-text h2, .give-intro h2, .reach-intro h2'
  );
  titles.forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words
      .map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`)
      .join(' ');
    el.classList.add('split');
  });

  // Metin blokları ve fotoğraflar
  const blocks = document.querySelectorAll(
    '.eyebrow, .section-subtitle, .about-lead, .about-facts > div, .mstep, .membership-lead, .membership-note, ' +
    '.purpose-lead, .purpose-list li, .act-row, .history-box, .give-intro p, .give-card, .reach-intro p, ' +
    '.call-card, .reach-list > div, .hero-eyebrow, .hero-desc, .hero-cta, .foot-col, .foot-brand, .board-section-title'
  );

  blocks.forEach(el => {
    el.classList.add('rv');
    const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
    el.style.setProperty('--d', `${Math.min(siblings.indexOf(el), 6) * 90}ms`);
  });

  const figures = document.querySelectorAll(
    '.about-photos figure, .act-media img, .gallery-grid figure, .history-photo, .foot-ata, .act-photo-item'
  );

  figures.forEach((el, i) => {
    el.classList.add('img-rv');
    el.style.setProperty('--d', `${(i % 3) * 120}ms`);
  });

  const targets = [...titles, ...blocks, ...figures];

  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(t => t.classList.add('in'));
    return;
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -6% 0px'
  });

  targets.forEach(t => io.observe(t));
}

// ==========================================
// IMAGE LIGHTBOX MODAL
// ==========================================
function initImageLightbox() {
  let lightbox = document.getElementById('imageLightbox');
  if (!lightbox) {
    lightbox = document.createElement('div');
    lightbox.id = 'imageLightbox';
    lightbox.className = 'image-lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.innerHTML = `
      <div class="lightbox-content">
        <button class="lightbox-close" id="lightboxClose" aria-label="Kapat">
          <i class="fas fa-times"></i>
        </button>
        <img src="" alt="" class="lightbox-img" id="lightboxImg" />
        <div class="lightbox-caption" id="lightboxCaption"></div>
      </div>
    `;
    document.body.appendChild(lightbox);
  }

  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const closeBtn = document.getElementById('lightboxClose');

  // Albümde: sağ/sol oklarla diğer fotoğraflara geçiş
  let navList = [];
  let navIndex = -1;
  const prevBtn = document.createElement('button');
  prevBtn.className = 'lightbox-nav lightbox-prev';
  prevBtn.setAttribute('aria-label', 'Önceki fotoğraf');
  prevBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';
  const nextBtn = document.createElement('button');
  nextBtn.className = 'lightbox-nav lightbox-next';
  nextBtn.setAttribute('aria-label', 'Sonraki fotoğraf');
  nextBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
  const counter = document.createElement('div');
  counter.className = 'lightbox-counter';
  lightbox.appendChild(prevBtn);
  lightbox.appendChild(nextBtn);
  lightbox.querySelector('.lightbox-content').appendChild(counter);

  function updateNav() {
    const on = navList.length > 1;
    lightbox.classList.toggle('has-nav', on);
    counter.textContent = on ? `${navIndex + 1} / ${navList.length}` : '';
  }
  function showFromTrigger(trigger) {
    const img = trigger.querySelector('img');
    const src = trigger.getAttribute('data-full') || img?.currentSrc || img?.src;
    const caption = trigger.getAttribute('data-caption') || img?.alt || trigger.querySelector('figcaption')?.textContent?.trim();
    if (src) openLightbox(src, caption);
  }
  function step(dir) {
    if (navList.length < 2) return;
    navIndex = (navIndex + dir + navList.length) % navList.length;
    showFromTrigger(navList[navIndex]);
    updateNav();
  }
  prevBtn.addEventListener('click', e => { e.stopPropagation(); step(-1); });
  nextBtn.addEventListener('click', e => { e.stopPropagation(); step(1); });
  // Telefonda parmakla sağa/sola kaydırma
  let touchX = null;
  lightbox.addEventListener('touchstart', e => { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  lightbox.addEventListener('touchend', e => {
    if (touchX === null || !navList.length) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  function openLightbox(src, caption, videoUrl) {
    if (!lightboxImg) return;
    const content = lightbox.querySelector('.lightbox-content');
    let videoBox = lightbox.querySelector('.lightbox-video');
    if (videoUrl) {
      if (!videoBox) {
        videoBox = document.createElement('div');
        videoBox.className = 'lightbox-video';
        content.insertBefore(videoBox, lightboxImg);
      }
      videoBox.innerHTML = `<iframe src="${escapeHTML(withAutoplay(videoUrl))}" title="${escapeHTML(caption || 'Video')}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
      videoBox.style.display = '';
      lightboxImg.style.display = 'none';
      lightboxImg.removeAttribute('src');
    } else {
      if (videoBox) { videoBox.innerHTML = ''; videoBox.style.display = 'none'; }
      lightboxImg.style.display = '';
    }
    if (!videoUrl) lightboxImg.src = src;
    lightboxImg.alt = caption || 'Büyütülmüş Görsel';
    if (lightboxCaption) lightboxCaption.textContent = caption || '';
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    lightbox.classList.remove('has-nav');
    navList = [];
    const videoBox = lightbox.querySelector('.lightbox-video');
    if (videoBox) videoBox.innerHTML = ''; // video kapanınca sesi de kesilsin
    document.body.style.overflow = '';
  }

  // Hem mevcut statik hem de sonradan dinamik eklenen fotoğraflar için tek merkezli delegasyon
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.lightbox-trigger');
    if (!trigger) return;
    const video = trigger.getAttribute('data-video');
    if (video) {
      openLightbox('', trigger.getAttribute('data-caption') || trigger.querySelector('figcaption')?.textContent?.trim(), video);
      return;
    }
    const albumGrid = trigger.closest('#albumGrid');
    if (albumGrid) {
      navList = Array.from(albumGrid.querySelectorAll('.album-item'))
        .sort((a, b) => (+a.dataset.idx || 0) - (+b.dataset.idx || 0));
      navIndex = navList.indexOf(trigger);
    } else {
      navList = [];
      navIndex = -1;
    }
    showFromTrigger(trigger);
    updateNav();
  });

  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });
}

// ==========================================
// ACTIVITY GALLERY SLIDERS
// ==========================================
// Telefonda uzun faaliyet açıklamaları birkaç satırla kısaltılır (CSS line-clamp);
// kısaltılan kartlara "Devamını oku" etiketi eklenir, dokununca tam metin büyük görselde okunur.
function markClampedCaptions(container = document) {
  container.querySelectorAll('.act-gallery-item figcaption').forEach(cap => {
    const item = cap.closest('.act-gallery-item');
    if (item) item.classList.toggle('is-clamped', cap.scrollHeight > cap.clientHeight + 2);
  });
}

let clampTimer;
window.addEventListener('resize', () => {
  clearTimeout(clampTimer);
  clampTimer = setTimeout(() => markClampedCaptions(), 150);
});
window.addEventListener('load', () => markClampedCaptions());

function initActivitySliders(container = document) {
  requestAnimationFrame(() => markClampedCaptions(container));
  const sliderWraps = container.querySelectorAll('.act-slider-wrap');
  sliderWraps.forEach(wrap => {
    const track = wrap.querySelector('.act-slider-track');
    const prevBtn = wrap.querySelector('.act-slider-arrow.prev');
    const nextBtn = wrap.querySelector('.act-slider-arrow.next');
    if (!track || !prevBtn || !nextBtn) return;

    const items = track.querySelectorAll('.act-gallery-item');
    if (items.length <= 2) {
      prevBtn.style.display = 'none';
      nextBtn.style.display = 'none';
    } else {
      prevBtn.style.display = 'flex';
      nextBtn.style.display = 'flex';
    }

    if (wrap.dataset.sliderInit) return;
    wrap.dataset.sliderInit = 'true';

    const getScrollStep = () => {
      const firstItem = track.querySelector('.act-gallery-item');
      return firstItem ? (firstItem.offsetWidth + 20) : 320;
    };

    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      track.scrollBy({ left: -getScrollStep(), behavior: 'smooth' });
    });

    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      track.scrollBy({ left: getScrollStep(), behavior: 'smooth' });
    });
  });
}

// ==========================================
// DİNAMİK İÇERİK YÖNETİMİ (Google Sheets & Apps Script Entegrasyonu)
// ==========================================
// Google Apps Script Web App URL'si:
const GOOGLE_APPS_SCRIPT_URL = window.HAVACILAR_SHEETS_API_URL || 'https://script.google.com/macros/s/AKfycbwAnWMZwiibhVrTEDd1ugDaWEia-jEgr5xlSjAXG8Xy0jxm8zv93bjDm2ZCidxcEy3PvA/exec';

function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const str = String(dateStr).trim();
  if (/^\d{4}$/.test(str) || /^\d{4}\s*[-–]\s*\d{4}$/.test(str) || /^\d{1,2}\.\d{1,2}\.\d{4}$/.test(str)) {
    return str;
  }
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }
  return str;
}

function sanitizeRichHtml(html) {
  if (!html) return '';
  if (!/<[a-z][\s\S]*>/i.test(html)) {
    return `<p>${escapeHTML(html).replace(/\n/g, '<br>')}</p>`;
  }
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/on\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

async function initDynamicActivities() {
  const NEWS_CACHE_KEY = '1982_home_news_cache';

  // 1. ÖNCE KAYITLI DUYURULARI HEMEN GÖSTER
  try {
    const cachedNews = localStorage.getItem(NEWS_CACHE_KEY);

    if (cachedNews) {
      const parsedNews = JSON.parse(cachedNews);

      if (Array.isArray(parsedNews)) {
        renderDynamicNews(parsedNews);
      }
    }
  } catch (cacheError) {
    console.warn('Duyuru önbelleği okunamadı:', cacheError);
  }

  // 2. ARDINDAN GÜNCEL VERİYİ GOOGLE'DAN AL
  const separator = GOOGLE_APPS_SCRIPT_URL.includes('?') ? '&' : '?';
  const apiUrl = `${GOOGLE_APPS_SCRIPT_URL}${separator}action=getAllPublicData&v=2&_=${Date.now()}`;

  let result = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error(`HTTP hata: ${response.status}`);
      }

      const data = await response.json();

      if (data && data.status === 'success') {
        result = data;
        break;
      }

      throw new Error('API başarılı veri döndürmedi.');
    } catch (err) {
      console.warn(`Veri yükleme denemesi ${attempt}/3:`, err);

      if (attempt < 3) {
        await new Promise(resolve => setTimeout(resolve, attempt * 700));
      }
    }
  }

  // Google'dan veri alınamazsa önbellekteki duyuru ekranda kalır.
  if (!result) {
    console.error('Güncel veriler alınamadı. Önbellekteki veriler gösteriliyor.');
    return;
  }

  // 3. GÜNCEL DUYURULARI GÖSTER VE ÖNBELLEĞE KAYDET
  if (Array.isArray(result.news)) {
    renderDynamicNews(result.news);

    try {
      localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(result.news));
    } catch (cacheError) {
      console.warn('Duyuru önbelleğe kaydedilemedi:', cacheError);
    }
  }

  // 3b. SAYFA YAZILARI (panelden değiştirilen yazı ve fotoğraflar)
  if (result.pageTexts) {
    updatePageTexts(result.pageTexts);
  }

  // 4. FAALİYETLER
  latestStaticActivityData = {
    managed: result.staticActivitiesManaged === true,
    items: Array.isArray(result.staticActivities) ? result.staticActivities : [],
    activityCategories: Array.isArray(result.activityCategories) ? result.activityCategories : []
  };
  if (Array.isArray(result.activities)) {
    renderDynamicActivities(result.activities);
  }

  // 5. GENEL AYARLAR
  if (result.settings) {
    applyDynamicSettings(result.settings);
  }

  // 6. YÖNETİM KURULU
  if (Array.isArray(result.management)) {
    applyDynamicManagement(result.management);
  }

  // 7. RESMİ BELGELER
  if (Array.isArray(result.documents)) {
    applyDynamicDocuments(result.documents);
  }

  if (pendingHashScroll) requestAnimationFrame(pendingHashScroll);
}

function applyDynamicDocuments(docs) {
  const tuzukDoc = docs.find(d => d.category === 'tuzuk');
  if (tuzukDoc && tuzukDoc.fileUrl) {
    const downBtn = document.getElementById('bylawsDownloadBtn');
    const openBtn = document.getElementById('bylawsOpenBtn');
    const homeDown = document.getElementById('homepageBylawsDownload');
    if (downBtn) downBtn.href = tuzukDoc.fileUrl;
    if (openBtn) openBtn.href = tuzukDoc.fileUrl;
    if (homeDown) homeDown.href = tuzukDoc.fileUrl;
  }

  const uyelikDoc = docs.find(d => d.category === 'uyelik');
  if (uyelikDoc && uyelikDoc.fileUrl) {
    const memLink = document.querySelector('a[download*="UyelikKayitFormu"]') || document.querySelector('a[href*="HAVACILAR"]');
    if (memLink) memLink.href = uyelikDoc.fileUrl;
  }
}

function renderDynamicNews(newsItems) {
  const homeNews = (newsItems || []).filter(n => n.showOnHome !== false);

  let newsWrap = document.getElementById('homepageAnnouncementSlot');

  if (!newsWrap) {
    const heroSec = document.getElementById('hero');

    if (heroSec) {
      newsWrap = document.createElement('div');
      newsWrap.id = 'homepageAnnouncementSlot';
      heroSec.after(newsWrap);
    }
  }

  if (!newsWrap) return;

  // Duyuru yoksa alanı temizle
  if (!homeNews.length) {
    newsWrap.innerHTML = '';
    return;
  }

  const isSingle = homeNews.length === 1;

  const cardsHtml = homeNews.map(n => {
    const title = escapeHTML(n.title || '');
    const allImgs = [];
    if (n.coverImage) allImgs.push(String(n.coverImage).trim());
    if (Array.isArray(n.images)) {
      n.images.forEach(u => {
        const trimmed = String(u || '').trim();
        if (trimmed && !allImgs.includes(trimmed)) allImgs.push(trimmed);
      });
    }
    const newsVideo = parseVideoLink(n.video);
    const videoThumb = newsVideo ? getVideoThumbUrl(newsVideo.embedUrl) : '';

    // Medya listesi: önce fotoğraflar, sonra video. İlki büyük gösterilir, kalanlar küçük kareler.
    const media = allImgs.map((url, idx) => ({ type: 'img', url, caption: `${n.title || ''}${allImgs.length > 1 ? ` (${idx + 1}/${allImgs.length})` : ''}` }));
    if (newsVideo) media.push({ type: 'video', url: newsVideo.embedUrl, thumb: videoThumb, caption: n.title || 'Video' });

    const mediaAttrs = m => m.type === 'video'
      ? `class="lightbox-trigger news-media-video" data-video="${escapeHTML(m.url)}" data-caption="${escapeHTML(m.caption)}" role="button" tabindex="0" aria-label="${escapeHTML(m.caption)} – videoyu oynat"`
      : `class="lightbox-trigger" data-full="${escapeHTML(m.url)}" data-caption="${escapeHTML(m.caption)}" role="button" tabindex="0" aria-label="${escapeHTML(m.caption)} – büyüt"`;
    const mediaImgSrc = m => m.type === 'video' ? m.thumb : m.url;

    let mediaHtml = '';
    if (media.length) {
      const main = media[0];
      const mainSrc = mediaImgSrc(main);
      mediaHtml = `
        <div class="news-media">
          <figure ${mediaAttrs(main)} data-main="1">
            ${mainSrc ? `<span class="news-media-bg" style="background-image: url('${escapeHTML(mainSrc)}')" aria-hidden="true"></span>
            <img src="${escapeHTML(mainSrc)}" alt="${title}" loading="lazy" onerror="this.previousElementSibling && this.previousElementSibling.remove(); this.remove()" />` : ''}
            ${main.type === 'video' ? '<span class="act-play" aria-hidden="true"><i class="fas fa-play"></i></span>' : '<span class="news-zoom" aria-hidden="true"><i class="fas fa-expand"></i></span>'}
          </figure>
          ${media.length > 1 ? `
          <div class="news-thumbs">
            ${media.slice(1).map(m => `
              <figure ${mediaAttrs(m)}>
                ${mediaImgSrc(m) ? `<img src="${escapeHTML(mediaImgSrc(m))}" alt="${title}" loading="lazy" onerror="this.remove()" />` : ''}
                ${m.type === 'video' ? '<span class="act-play" aria-hidden="true"><i class="fas fa-play"></i></span>' : ''}
              </figure>`).join('')}
          </div>` : ''}
        </div>`;
    }

    if (!mediaHtml) {
      // Görseli olmayan duyuruda kartlar aynı hizada dursun diye sade bir simge alanı
      mediaHtml = '<div class="news-media news-media-empty" aria-hidden="true"><div class="news-placeholder"><img src="/logo-dernek-circle.png" alt="" loading="lazy" onerror="this.remove()" /></div></div>';
    }

    return `
      <article class="news-card${media.length ? '' : ' no-media'}">
        ${mediaHtml}
        <div class="news-body">
          <div class="news-meta">
            ${n.category ? `<span class="news-badge">${escapeHTML(n.category)}</span>` : ''}
            ${n.date ? `<span class="news-date"><i class="far fa-calendar-alt" aria-hidden="true"></i> ${escapeHTML(n.date)}</span>` : ''}
          </div>
          <h3 class="news-title">${title}</h3>
          ${n.content ? `<div class="news-text rich-content">${sanitizeRichHtml(n.content)}</div>
          <button type="button" class="news-more" aria-expanded="false">Devamını oku <i class="fas fa-chevron-down" aria-hidden="true"></i></button>` : ''}
        </div>
      </article>`;
  }).join('');

  newsWrap.innerHTML = `
    <section class="homepage-announcement-section">
      <div class="news-container">
        <div class="news-head">
          <div class="news-head-title"><i class="fas fa-bullhorn" aria-hidden="true"></i> Güncel Duyurular ve Haberler</div>
          <span class="news-head-sub">1982 Mezunu Havacılar Derneği</span>
        </div>
        <div class="news-slider ${isSingle ? 'is-single' : 'is-multi'}" data-count="${homeNews.length}">
          <div class="news-list">${cardsHtml}</div>
        </div>
        ${isSingle ? '' : `
        <div class="news-controls" hidden>
          <button type="button" class="news-arrow prev" aria-label="Önceki duyurular"><i class="fas fa-chevron-left"></i></button>
          <div class="news-dots"></div>
          <button type="button" class="news-arrow next" aria-label="Sonraki duyurular"><i class="fas fa-chevron-right"></i></button>
        </div>`}
      </div>
    </section>
  `;
  initNewsSlider(newsWrap);
}

// Duyuru kartları: uzun metinler kısaltılır ("Devamını oku" ile açılır);
// ekrana sığmayan duyurular yana kayar, oklar ve noktalarla sayfa sayfa ilerletilir.
function initNewsSlider(root) {
  const section = root.querySelector('.homepage-announcement-section');
  if (!section) return;

  const markClamped = () => {
    section.querySelectorAll('.news-card').forEach(card => {
      const text = card.querySelector('.news-text');
      if (!text || card.classList.contains('is-open')) return;
      card.classList.toggle('is-clamped', text.scrollHeight > text.clientHeight + 2);
    });
  };
  section.querySelectorAll('.news-more').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.news-card');
      const open = card.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.innerHTML = open ? 'Daha az göster <i class="fas fa-chevron-up" aria-hidden="true"></i>' : 'Devamını oku <i class="fas fa-chevron-down" aria-hidden="true"></i>';
    });
  });
  // Klavyeyle de görsel/video açılabilsin
  section.querySelectorAll('.news-media .lightbox-trigger').forEach(fig => {
    fig.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fig.click(); }
    });
  });

  const track = section.querySelector('.news-slider.is-multi .news-list');
  const controls = section.querySelector('.news-controls');
  let refresh = () => {};

  if (track && controls) {
    const cards = Array.from(track.querySelectorAll('.news-card'));
    const prev = controls.querySelector('.prev');
    const next = controls.querySelector('.next');
    const dotsBox = controls.querySelector('.news-dots');
    const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth) || track.clientWidth;
    const perView = () => Math.max(1, Math.round((track.clientWidth + 1) / step()));
    const pageCount = () => Math.max(1, Math.ceil((cards.length - perView()) / perView()) + 1);
    const maxScroll = () => track.scrollWidth - track.clientWidth;
    const currentPage = () => {
      if (track.scrollLeft >= maxScroll() - 4) return pageCount() - 1;
      return Math.round(track.scrollLeft / (perView() * step()));
    };
    const go = page => {
      const p = Math.max(0, Math.min(pageCount() - 1, page));
      track.scrollTo({ left: Math.min(p * perView() * step(), maxScroll()), behavior: 'smooth' });
    };
    const update = () => {
      const pages = pageCount();
      controls.hidden = pages <= 1;
      if (dotsBox.children.length !== pages) {
        dotsBox.innerHTML = Array.from({ length: pages }, (_, i) => `<button type="button" class="news-dot" aria-label="${i + 1}. sayfa"></button>`).join('');
        Array.from(dotsBox.children).forEach((d, i) => d.addEventListener('click', () => go(i)));
      }
      const cur = currentPage();
      prev.disabled = cur <= 0;
      next.disabled = cur >= pages - 1;
      Array.from(dotsBox.children).forEach((d, i) => d.classList.toggle('active', i === cur));
    };
    prev.addEventListener('click', () => go(currentPage() - 1));
    next.addEventListener('click', () => go(currentPage() + 1));
    let t;
    track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(update, 60); }, { passive: true });
    refresh = update;
  }

  const relayout = () => { markClamped(); refresh(); };
  relayout();
  section.querySelectorAll('img').forEach(img => img.addEventListener('load', markClamped, { once: true }));
  if (window.ResizeObserver) {
    if (root._newsObserver) root._newsObserver.disconnect();
    root._newsObserver = new ResizeObserver(() => relayout());
    root._newsObserver.observe(section);
  }
}

function applyDynamicSettings(settings) {
  if (settings.iban) {
    const ibanEl = document.getElementById('ibanText');
    if (ibanEl) ibanEl.textContent = settings.iban;
  }
  if (settings.bank_name) {
    const bankEl = document.querySelector('.give-bank strong');
    if (bankEl) bankEl.textContent = settings.bank_name;
  }
  if (settings.phone) {
    const telClean = settings.phone.replace(/[^+\d]/g, '');
    document.querySelectorAll('a[href^="tel:"]').forEach(a => {
      if (telClean) a.href = `tel:${telClean.startsWith('0') ? '+9' + telClean : telClean}`;
      if (!a.classList.contains('call-act')) a.textContent = settings.phone;
    });
  }
  if (settings.email) {
    document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
      const query = (a.getAttribute('href') || '').split('?')[1];
      a.href = `mailto:${settings.email}` + (query ? `?${query}` : '');
      const addrSpan = a.querySelector('.contact-email-addr');
      if (addrSpan) {
        addrSpan.textContent = settings.email;
      } else if (a.textContent.includes('@')) {
        a.textContent = settings.email;
      }
    });
  }
}

function applyDynamicManagement(mgmtList) {
  const founders = mgmtList.filter(m => m.boardType === 'Kurucu Üyeler');
  const board = mgmtList.filter(m => m.boardType === 'Yönetim Kurulu');
  const audit = mgmtList.filter(m => m.boardType === 'Denetim Kurulu');

  if (founders.length > 0) {
    const foundersGrid = document.querySelector('.founders-grid');
    if (foundersGrid) {
      foundersGrid.innerHTML = founders.map(f => `
        <div class="founder-card">
          <div class="founder-avatar"><i class="fas fa-user-tie"></i></div>
          <div class="founder-name">${escapeHTML(f.name)}</div>
          <div class="founder-role">${escapeHTML(f.role || 'Kurucu Üye')}</div>
        </div>
      `).join('');
    }
  }

  if (board.length > 0) {
    const boardWrap = document.querySelector('.board-panel:not(.audit) .board-members');
    if (boardWrap) {
      boardWrap.innerHTML = board.map(b => {
        const isPresident = b.role && b.role.toLowerCase().includes('başkan') && !b.role.toLowerCase().includes('yardımcısı');
        return `
          <div class="board-member ${isPresident ? 'president' : ''}">
            <div class="bm-rank">${escapeHTML(b.role)}</div>
            <div class="bm-avatar ${isPresident ? 'president-avatar' : ''}">
              <i class="fas ${isPresident ? 'fa-crown' : 'fa-user-tie'}"></i>
            </div>
            <div class="bm-name">${escapeHTML(b.name)}</div>
          </div>
        `;
      }).join('');
    }
  }

  if (audit.length > 0) {
    const auditWrap = document.querySelector('.board-panel.audit .board-members');
    if (auditWrap) {
      auditWrap.innerHTML = audit.map(a => `
        <div class="board-member">
          <div class="bm-rank">${escapeHTML(a.role || 'Denetçi')}</div>
          <div class="bm-avatar audit-avatar"><i class="fas fa-user-shield"></i></div>
          <div class="bm-name">${escapeHTML(a.name)}</div>
        </div>
      `).join('');
    }
  }
}

/**
 * Video bağlantısını tanır ve sitede gömülebilecek adrese çevirir.
 * Desteklenen: YouTube (watch, youtu.be, shorts, live, embed, mobil, oynatma listesi),
 * Vimeo, Google Drive ve Facebook videoları. Gömme kodu (<iframe ...>) yapıştırılırsa içindeki adres alınır.
 * Tanınmazsa null döner.
 */
function parseVideoLink(raw) {
  if (!raw) return null;
  if (typeof raw === 'object' && raw.embedUrl) return { provider: raw.provider || '', embedUrl: raw.embedUrl };
  var str = String(raw).trim();
  if (!str) return null;
  var iframeSrc = str.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
  if (iframeSrc) str = iframeSrc[1];
  str = str.replace(/&amp;/g, '&');
  if (/^\/\//.test(str)) str = 'https:' + str;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(str)) str = 'https://' + str;
  var u;
  try { u = new URL(str); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  var host = u.hostname.toLowerCase().replace(/^(www|m|music|mobile)\./, '');
  var parts = u.pathname.split('/').filter(Boolean);
  var q = function(k) { return u.searchParams.get(k) || ''; };
  var ytId = /^[A-Za-z0-9_-]{11}$/;

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    var id = '';
    if (host === 'youtu.be') id = parts[0] || '';
    else if (q('v')) id = q('v');
    else if (parts.length >= 2 && /^(embed|shorts|live|v|e)$/.test(parts[0])) id = parts[1];
    var list = q('list');
    var params = [];
    var t = q('start') || q('t');
    var secs = 0;
    if (t) {
      if (/^\d+$/.test(t)) secs = parseInt(t, 10);
      else {
        var hms = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
        if (hms) secs = (parseInt(hms[1] || 0, 10) * 3600) + (parseInt(hms[2] || 0, 10) * 60) + parseInt(hms[3] || 0, 10);
      }
    }
    if (secs > 0) params.push('start=' + secs);
    if (ytId.test(id)) {
      return { provider: 'YouTube', embedUrl: 'https://www.youtube.com/embed/' + id + (params.length ? '?' + params.join('&') : '') };
    }
    if (id === 'videoseries' || (list && /^[A-Za-z0-9_-]+$/.test(list))) {
      if (list && /^[A-Za-z0-9_-]+$/.test(list)) return { provider: 'YouTube', embedUrl: 'https://www.youtube.com/embed/videoseries?list=' + list };
    }
    return null;
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    var vid = '', hash = q('h');
    for (var i = 0; i < parts.length; i++) {
      if (/^\d{5,}$/.test(parts[i])) {
        vid = parts[i];
        if (!hash && parts[i + 1] && /^[0-9a-f]{6,}$/i.test(parts[i + 1])) hash = parts[i + 1];
        break;
      }
    }
    if (!vid) return null;
    return { provider: 'Vimeo', embedUrl: 'https://player.vimeo.com/video/' + vid + (hash ? '?h=' + encodeURIComponent(hash) : '') };
  }

  if (host === 'drive.google.com' || host === 'docs.google.com') {
    var fid = '';
    var di = parts.indexOf('d');
    if (parts[0] === 'file' && di === 1 && parts[2]) fid = parts[2];
    else if (q('id')) fid = q('id');
    if (!/^[A-Za-z0-9_-]{10,}$/.test(fid)) return null;
    return { provider: 'Google Drive', embedUrl: 'https://drive.google.com/file/d/' + fid + '/preview' };
  }

  if (host === 'facebook.com' || host === 'fb.watch') {
    if (parts[0] === 'plugins' && q('href')) return { provider: 'Facebook', embedUrl: 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(q('href')) + '&show_text=false' };
    var looksVideo = host === 'fb.watch' || /(videos|watch|reel|share)/.test(u.pathname) || q('v');
    if (!looksVideo) return null;
    return { provider: 'Facebook', embedUrl: 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(u.href) + '&show_text=false' };
  }
  return null;
}

function getYoutubeEmbedUrl(rawUrl) {
  const v = parseVideoLink(rawUrl);
  return v ? v.embedUrl : '';
}

function renderPhotosHtml(photos, safeCaption, safeTitle) {
  if (!Array.isArray(photos) || photos.length === 0) return '';
  if (photos.length === 1) {
    return `
      <div class="act-gallery">
        <figure class="act-gallery-item lightbox-trigger" data-caption="${safeCaption || safeTitle}">
          <div class="act-img-box"><img src="${escapeHTML(photos[0])}" alt="${safeTitle}" loading="lazy" /></div>
          ${safeCaption ? `<figcaption><strong>${safeTitle}</strong>${safeCaption}</figcaption>` : ''}
        </figure>
      </div>
    `;
  } else if (photos.length === 2) {
    return `
      <div class="act-gallery act-gallery-2">
        ${photos.map((p, pIdx) => `
          <figure class="act-gallery-item lightbox-trigger" data-caption="${safeCaption || `${safeTitle} (${pIdx + 1})`}">
            <div class="act-img-box"><img src="${escapeHTML(p)}" alt="${safeTitle} ${pIdx + 1}" loading="lazy" /></div>
            ${safeCaption ? `<figcaption><strong>${safeTitle}</strong>${safeCaption}</figcaption>` : ''}
          </figure>
        `).join('')}
      </div>
    `;
  } else {
    return `
      <div class="act-slider-wrap">
        <button class="act-slider-arrow prev" aria-label="Önceki Fotoğraflar"><i class="fas fa-chevron-left"></i></button>
        <div class="act-gallery act-slider-track">
          ${photos.map((p, pIdx) => `
            <figure class="act-gallery-item lightbox-trigger" data-caption="${safeCaption || `${safeTitle} (${pIdx + 1})`}">
              <div class="act-img-box"><img src="${escapeHTML(p)}" alt="${safeTitle} ${pIdx + 1}" loading="lazy" /></div>
              ${safeCaption ? `<figcaption><strong>${safeTitle}</strong>${safeCaption}</figcaption>` : ''}
            </figure>
          `).join('')}
        </div>
        <button class="act-slider-arrow next" aria-label="Sonraki Fotoğraflar"><i class="fas fa-chevron-right"></i></button>
      </div>
    `;
  }
}

function withAutoplay(embedUrl) {
  if (!/youtube\.com\/embed|player\.vimeo\.com/.test(embedUrl)) return embedUrl;
  return embedUrl + (embedUrl.includes('?') ? '&' : '?') + 'autoplay=1';
}

function getVideoThumbUrl(embedUrl) {
  const yt = String(embedUrl).match(/youtube\.com\/embed\/([A-Za-z0-9_-]{11})/);
  if (yt) return `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`;
  const drive = String(embedUrl).match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w800`;
  return '';
}

/**
 * Video, fotoğraf kartlarıyla aynı boyutta bir kart olarak gösterilir;
 * tıklanınca büyük pencerede oynatılır.
 */
function createVideoCard(rawVideo, title, captionText, order) {
  const v = parseVideoLink(rawVideo);
  if (!v) return null;
  const thumb = getVideoThumbUrl(v.embedUrl);
  const icon = v.provider === 'Vimeo' ? 'fab fa-vimeo-v' : v.provider === 'Facebook' ? 'fab fa-facebook-f' : v.provider === 'Google Drive' ? 'fab fa-google-drive' : 'fab fa-youtube';
  const fig = document.createElement('figure');
  fig.className = 'act-gallery-item lightbox-trigger act-video-item';
  fig.setAttribute('data-dynamic-act', 'true');
  fig.setAttribute('data-video', v.embedUrl);
  fig.setAttribute('data-caption', `${title || ''}${captionText ? (title ? ' – ' : '') + captionText : ''}`);
  fig.setAttribute('role', 'button');
  fig.setAttribute('tabindex', '0');
  fig.setAttribute('aria-label', `${title || 'Video'} – videoyu oynat`);
  if (order !== undefined) fig.dataset.order = String(order);
  fig.innerHTML = `
    <div class="act-img-box act-video-thumb${thumb ? '' : ' no-thumb'}">
      ${thumb ? `<img src="${escapeHTML(thumb)}" alt="${escapeHTML(title || 'Video')}" loading="lazy" onerror="this.parentNode.classList.add('no-thumb');this.remove()" />` : ''}
      <span class="act-video-provider"><i class="${icon}"></i></span>
      <span class="act-play" aria-hidden="true"><i class="fas fa-play"></i></span>
    </div>
    ${(title || captionText) ? `<figcaption>${title ? `<strong>${escapeHTML(title)}</strong>` : ''}${captionText ? escapeHTML(captionText) : ''}</figcaption>` : ''}
  `;
  return fig;
}

// Klavyeyle de oynatılabilsin (Enter / Boşluk)
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest && e.target.closest('.act-video-item, .news-video-item');
  if (!card) return;
  e.preventDefault();
  card.click();
});

function renderVideoHtml(video, safeTitle) {
  const embedUrl = getYoutubeEmbedUrl(video);
  if (!embedUrl) return '';
  return `
    <div class="act-video-wrap">
      <div class="act-video-responsive">
        <iframe 
          src="${escapeHTML(embedUrl)}" 
          title="${safeTitle}" 
          loading="lazy" 
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
          allowfullscreen>
        </iframe>
      </div>
    </div>
  `;
}

function findCategoryBlock(category) {
  const raw = String(category || '').trim().toLocaleLowerCase('tr-TR');
  const map = [
    { id: 'faaliyet-egitim', keys: ['eğitime destek', 'egitime destek', '01'] },
    { id: 'faaliyet-afet', keys: ['afet ve yangın', 'afet dayanışması', 'afet', 'yangın', '02'] },
    { id: 'faaliyet-yardim', keys: ['nakdi ve ayni', 'medikal', 'ayni yardım', 'yardım', '03'] },
    { id: 'faaliyet-dayanisma', keys: ['acı tatlı', 'aci tatli', 'şehit', 'lokma', '04'] },
    { id: 'faaliyet-mutlu', keys: ['mutlu günler', 'mutlu gunler', 'genel faaliyet', '05'] },
    { id: 'faaliyet-kamplar', keys: ['grup kampları', 'grup kamplari', 'devre buluşma', 'buluşma', '06'] }
  ];
  for (const entry of map) {
    if (entry.keys.some(k => raw.includes(k))) {
      return document.getElementById(entry.id);
    }
  }
  return null;
}

function extractPlainText(htmlOrText) {
  if (!htmlOrText) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = sanitizeRichHtml(htmlOrText);
  return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
}

function getOrCreateCategoryGallery(targetBlock) {
  let track = targetBlock.querySelector('.act-slider-wrap .act-slider-track') || targetBlock.querySelector('.act-gallery');
  if (!track) {
    track = document.createElement('div');
    track.className = 'act-gallery';
    track.setAttribute('data-dynamic-gallery', 'true');
    targetBlock.appendChild(track);
  }
  return track;
}

function syncCategoryBlockGalleries() {
  document.querySelectorAll('#activities .act-block').forEach(block => {
    const gallery = block.querySelector('.act-gallery');
    if (!gallery) return;
    const itemCount = gallery.querySelectorAll('.act-gallery-item').length;
    const existingWrap = gallery.closest('.act-slider-wrap');

    if (itemCount >= 3 && !existingWrap) {
      const wrap = document.createElement('div');
      wrap.className = 'act-slider-wrap';
      wrap.setAttribute('data-dynamic-slider-upgraded', 'true');

      const prevBtn = document.createElement('button');
      prevBtn.className = 'act-slider-arrow prev';
      prevBtn.setAttribute('aria-label', 'Önceki Fotoğraflar');
      prevBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';

      const nextBtn = document.createElement('button');
      nextBtn.className = 'act-slider-arrow next';
      nextBtn.setAttribute('aria-label', 'Sonraki Fotoğraflar');
      nextBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';

      gallery.parentNode.insertBefore(wrap, gallery);
      gallery.classList.remove('act-gallery-2');
      gallery.classList.add('act-slider-track');
      wrap.appendChild(prevBtn);
      wrap.appendChild(gallery);
      wrap.appendChild(nextBtn);
    } else if (itemCount === 2 && !existingWrap) {
      gallery.classList.add('act-gallery-2');
    }
  });
}

// ==========================================
// SİTEDEKİ MEVCUT FAALİYET FOTOĞRAFLARININ PANELDEN YÖNETİMİ
// index.html'deki fotoğraflar ilk açılışta oldukları gibi görünür. Panelde yalnızca
// değiştirilen kısım güncellenir; silinen ya da taslağa alınan fotoğraf siteden kalkar.
// Veri alınamazsa site hiçbir değişiklik olmadan aynen görünür.
// ==========================================
let latestStaticActivityData = null;
const STATIC_ACT_SNAPSHOT = new Map();
const STATIC_CAT_SNAPSHOT = new Map();

function normText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function snapshotStaticActivities() {
  if (STATIC_ACT_SNAPSHOT.size || STATIC_CAT_SNAPSHOT.size) return;
  document.querySelectorAll('#activities .act-block[id^="faaliyet-"]').forEach(block => {
    const key = block.id.replace('faaliyet-', '');
    const h3 = block.querySelector('.act-block-title-wrap h3');
    const desc = block.querySelector('.act-block-title-wrap > p.act-block-desc');
    STATIC_CAT_SNAPSHOT.set(key, {
      h3,
      desc,
      title: h3 ? h3.textContent : '',
      description: desc ? desc.textContent : ''
    });
    block.querySelectorAll('.act-gallery-item:not([data-dynamic-act])').forEach((fig, i) => {
      const id = `sabit_${key}_${i + 1}`;
      fig.setAttribute('data-static-act', id);
      STATIC_ACT_SNAPSHOT.set(id, {
        fig,
        block,
        html: fig.innerHTML,
        caption: fig.getAttribute('data-caption'),
        placeholder: document.createComment(id),
        modified: false,
        removed: false
      });
    });
  });
}

function photoFileName(url) {
  try {
    return (decodeURIComponent(new URL(url, window.location.href).pathname).split('/').pop() || '').toLowerCase();
  } catch (e) {
    return String(url || '').toLowerCase();
  }
}

function isSamePhoto(a, b) {
  const fa = photoFileName(a);
  const fb = photoFileName(b);
  if (fa === fb) return true;
  // Vite derlemesindeki "-AbCd1234" ekini yok say (05-Bm7vyeDc.jpg = 05.jpg)
  const strip = f => f.replace(/-[A-Za-z0-9_-]{8}(\.[a-z0-9]+)$/i, '$1');
  return strip(fa) === fb || fa === strip(fb);
}

function restoreStaticActivities() {
  STATIC_ACT_SNAPSHOT.forEach(s => {
    if (s.removed) {
      s.placeholder.replaceWith(s.fig);
      s.removed = false;
    }
    if (s.modified) {
      s.fig.innerHTML = s.html;
      if (s.caption === null) s.fig.removeAttribute('data-caption');
      else s.fig.setAttribute('data-caption', s.caption);
      s.modified = false;
    }
  });
  STATIC_CAT_SNAPSHOT.forEach(c => {
    if (c.h3 && c.h3.textContent !== c.title) c.h3.textContent = c.title;
    if (c.desc && c.desc.textContent !== c.description) c.desc.textContent = c.description;
  });
}

function updateStaticFigure(s, rec) {
  const fig = s.fig;
  const figcap = fig.querySelector('figcaption');
  let changed = false;

  if (figcap) {
    const strong = figcap.querySelector('strong');
    const small = figcap.querySelector('small');
    const clone = figcap.cloneNode(true);
    clone.querySelectorAll('strong, small').forEach(n => n.remove());
    const same =
      normText(rec.title) === normText(strong ? strong.textContent : '') &&
      normText(rec.caption) === normText(clone.textContent) &&
      normText(rec.note) === normText(small ? small.textContent : '');
    if (!same) {
      figcap.innerHTML = `<strong>${escapeHTML(rec.title || '')}</strong>${escapeHTML(rec.caption || '')}` +
        (normText(rec.note) ? `<small style="color: #64748b; margin-top: 0.25rem; display: block; font-weight: 600;">${escapeHTML(rec.note)}</small>` : '');
      changed = true;
    }
  }

  const fallbackCaption = `${rec.title || ''}${rec.caption ? ' – ' + rec.caption : ''}`;
  const wantedCaption = normText(rec.lightbox) ? rec.lightbox : fallbackCaption;
  if (normText(wantedCaption) !== normText(s.caption)) {
    fig.setAttribute('data-caption', wantedCaption);
    changed = true;
  }

  const photos = Array.isArray(rec.photos) ? rec.photos.filter(Boolean) : [];
  const img = fig.querySelector('img');
  if (img && photos[0] && !isSamePhoto(photos[0], img.getAttribute('src'))) {
    img.src = photos[0];
    changed = true;
  }

  // Panelden eklenen ek fotoğraflar bu fotoğrafın hemen yanına gelir
  fig.dataset.order = String(Number(rec.order) || 0);
  let anchor = fig;
  photos.slice(1).forEach((url, i) => {
    const extra = document.createElement('figure');
    extra.className = 'act-gallery-item lightbox-trigger';
    extra.dataset.order = String((Number(rec.order) || 0) + (i + 1) / 1000);
    extra.setAttribute('data-dynamic-act', 'true');
    extra.setAttribute('data-caption', wantedCaption);
    extra.innerHTML = `
      <div class="act-img-box"><img src="${escapeHTML(url)}" alt="${escapeHTML(rec.title || '')} ${i + 2}" loading="lazy" /></div>
      <figcaption><strong>${escapeHTML(rec.title || '')}</strong></figcaption>
    `;
    anchor.insertAdjacentElement('afterend', extra);
    anchor = extra;
  });

  const videoCard = rec.video ? createVideoCard(rec.video, rec.title || '', '', (Number(rec.order) || 0) + 0.999) : null;
  if (videoCard) anchor.insertAdjacentElement('afterend', videoCard);

  s.modified = changed;
}

/**
 * Sabit fotoğraflara panel verisini uygular.
 * Başka bölüme taşınan kayıtları, normal (dinamik) faaliyet olarak eklenmek üzere döndürür.
 */
function applyStaticActivities(data) {
  snapshotStaticActivities();
  restoreStaticActivities();
  if (!data) return [];

  (data.activityCategories || []).forEach(c => {
    const s = STATIC_CAT_SNAPSHOT.get(c.key);
    if (!s) return;
    if (s.h3 && normText(c.title) && normText(c.title) !== normText(s.title)) s.h3.textContent = c.title;
    if (s.desc && normText(c.description) !== normText(s.description)) s.desc.textContent = c.description || '';
  });

  if (!data.managed) return [];

  const byId = new Map((data.items || []).map(item => [item.id, item]));
  const moved = [];
  STATIC_ACT_SNAPSHOT.forEach((s, id) => {
    const rec = byId.get(id);
    const targetBlock = rec ? findCategoryBlock(rec.category) : null;
    if (!rec || rec.hidden || (targetBlock && targetBlock !== s.block)) {
      s.fig.replaceWith(s.placeholder);
      s.removed = true;
      if (rec && !rec.hidden) {
        moved.push({
          id: rec.id,
          title: rec.title,
          category: rec.category,
          summary: rec.caption,
          content: rec.lightbox,
          photos: rec.photos,
          video: rec.video,
          order: rec.order
        });
      }
      return;
    }
    updateStaticFigure(s, rec);
  });
  return moved;
}

/**
 * Panelde ▲▼ ile belirlenen sırayı uygular (yalnızca panel verisi geldiyse).
 * Varsayılan sıra sitedeki mevcut sırayla aynı olduğundan, panelde sıra
 * değiştirilmedikçe hiçbir şey yer değiştirmez.
 */
function sortActivityGalleries() {
  if (!latestStaticActivityData || !latestStaticActivityData.managed) return;
  document.querySelectorAll('#activities .act-gallery').forEach(gallery => {
    const items = Array.from(gallery.children).filter(el => el.classList.contains('act-gallery-item'));
    if (items.length < 2 || items.some(el => el.dataset.order === undefined)) return;
    const sorted = items
      .map((el, i) => ({ el, i, o: Number(el.dataset.order) }))
      .sort((a, b) => (a.o - b.o) || (a.i - b.i))
      .map(x => x.el);
    if (sorted.some((el, i) => el !== items[i])) {
      sorted.forEach(el => gallery.appendChild(el));
    }
  });
}

/** İçinde hiç fotoğraf kalmayan galeri alanlarını gizler (boş kutu görünmesin). */
function updateEmptyActivityGalleries() {
  document.querySelectorAll('#activities .act-block').forEach(block => {
    block.querySelectorAll('.act-slider-wrap, .act-gallery').forEach(el => {
      const count = el.querySelectorAll('.act-gallery-item').length;
      el.style.display = count ? '' : 'none';
    });
  });
}

function renderDynamicActivities(items) {
  // Önceki tüm dinamik eklenen kartları/kutuları temizle
  const fallbackContainer = document.getElementById('dynamicActivitiesList');
  if (fallbackContainer) fallbackContainer.innerHTML = '';
  document.querySelectorAll('#activities [data-dynamic-act="true"], #activities .act-category-dynamic-list').forEach(el => el.remove());
  document.querySelectorAll('#activities [data-dynamic-gallery="true"]').forEach(el => el.remove());
  document.querySelectorAll('#activities [data-dynamic-slider-upgraded="true"]').forEach(wrap => {
    const gallery = wrap.querySelector('.act-gallery');
    if (gallery) {
      gallery.classList.remove('act-slider-track');
      wrap.parentNode.insertBefore(gallery, wrap);
    }
    wrap.remove();
  });

  const movedStaticItems = applyStaticActivities(latestStaticActivityData);
  items = (Array.isArray(items) ? items : []).concat(movedStaticItems);

  if (items.length === 0) {
    sortActivityGalleries();
    updateEmptyActivityGalleries();
    syncCategoryBlockGalleries();
    initActivitySliders(document);
    return;
  }

  items.forEach((item, index) => {
    const safeTitle = escapeHTML(item.title || 'Faaliyet');
    const summaryText = extractPlainText(item.summary || '');
    const contentText = extractPlainText(item.content || item.description || '');
    let fullDescText = summaryText;
    if (contentText && (!summaryText || !contentText.includes(summaryText))) {
      fullDescText = summaryText ? `${summaryText} ${contentText}` : contentText;
    }
    const safeDescText = escapeHTML(fullDescText);
    const safeRichDesc = sanitizeRichHtml(item.content || item.description || '');
    const safeSubtitle = escapeHTML(item.subtitle || item.category || 'Faaliyet');
    const safeDate = escapeHTML(formatDisplayDate(item.date));
    const photos = Array.isArray(item.photos) ? item.photos.filter(Boolean) : [];
    const embedUrl = getYoutubeEmbedUrl(item.video);

    const targetBlock = findCategoryBlock(item.category);

    if (targetBlock) {
      if (photos.length > 0 || embedUrl) {
        // Seçilen kategorinin mevcut galeri/slider sırasının yanına doğrudan fotoğraf kartlarını ekle
        const gallery = getOrCreateCategoryGallery(targetBlock);
        const fullCaptionAttr = `${item.title || ''}${fullDescText ? ' – ' + fullDescText : ''}`;

        photos.forEach((photoUrl, pIdx) => {
          const fig = document.createElement('figure');
          fig.className = 'act-gallery-item lightbox-trigger';
          fig.setAttribute('data-dynamic-act', 'true');
          fig.setAttribute('data-caption', fullCaptionAttr);
          fig.dataset.order = String((Number(item.order) || 0) + pIdx / 1000);

          const captionBody = (pIdx === 0 && safeDescText) ? safeDescText : '';
          fig.innerHTML = `
            <div class="act-img-box"><img src="${escapeHTML(photoUrl)}" alt="${safeTitle}${photos.length > 1 ? ` ${pIdx + 1}` : ''}" loading="lazy" /></div>
            <figcaption><strong>${safeTitle}</strong>${captionBody}</figcaption>
          `;
          gallery.appendChild(fig);
        });
        // Video, fotoğraflarla aynı boyutta bir kart olarak hemen yanlarına gelir
        const videoCard = embedUrl
          ? createVideoCard(item.video, item.title || '', photos.length ? '' : fullDescText, (Number(item.order) || 0) + 0.999)
          : null;
        if (videoCard) gallery.appendChild(videoCard);
      } else if (fullDescText || safeRichDesc) {
        // Fotoğrafsız metin faaliyeti eklendiyse kategorinin altına açıklama kutusu olarak ekle
        const noteBox = document.createElement('div');
        noteBox.className = 'act-event-caption-box';
        noteBox.setAttribute('data-dynamic-act', 'true');
        noteBox.innerHTML = `
          <p><strong>${safeTitle}</strong>${safeDate ? ` <span style="color:#64748b;font-size:0.82rem;font-weight:600;">(${safeDate})</span>` : ''}</p>
          ${summaryText ? `<p>${escapeHTML(summaryText)}</p>` : ''}
          ${safeRichDesc ? `<div class="act-block-desc rich-content">${safeRichDesc}</div>` : ''}
        `;
        targetBlock.appendChild(noteBox);
      }
    } else if (fallbackContainer) {
      const blockEl = document.createElement('div');
      blockEl.className = 'act-block dynamic-act-block';
      blockEl.id = `faaliyet-dinamik-${item.id || index + 1}`;
      const orderNo = String(index + 7).padStart(2, '0');
      blockEl.innerHTML = `
        <div class="act-block-header">
          <span class="act-no">${orderNo}</span>
          <div class="act-block-title-wrap">
            <div class="act-meta">
              <span class="act-category-badge">${safeSubtitle}</span>
              ${safeDate ? `<span class="act-date-badge"><i class="far fa-calendar-alt"></i> ${safeDate}</span>` : ''}
            </div>
            <h3>${safeTitle}</h3>
            ${summaryText ? `<p class="act-sub-item-summary">${escapeHTML(summaryText)}</p>` : ''}
            ${safeRichDesc ? `<div class="act-block-desc rich-content">${safeRichDesc}</div>` : ''}
          </div>
        </div>
        ${renderPhotosHtml(photos, safeDescText, safeTitle)}
        ${renderVideoHtml(item.video, safeTitle)}
      `;
      fallbackContainer.appendChild(blockEl);
    }
  });

  sortActivityGalleries();
  updateEmptyActivityGalleries();
  syncCategoryBlockGalleries();
  initActivitySliders(document);
}

// Konsol / test erişimi için global referanslar
window.loadDynamicActivities = initDynamicActivities;
window.renderDynamicActivities = renderDynamicActivities;

// ==========================================
// SAYFA YAZILARI (Yönetim panelinden düzenlenen yazı ve fotoğraflar)
// Panelde hiçbir şey değiştirilmediyse sayfaya dokunulmaz.
// ==========================================
const PAGE_TEXTS_CACHE_KEY = '1982_page_texts_v1';
const pageTextState = new Map();
const pageImageState = new Map();

function domToMarkup(el) {
  let out = '';
  el.childNodes.forEach(node => {
    if (node.nodeType === 3) {
      out += node.nodeValue.replace(/\s+/g, ' ');
    } else if (node.nodeType === 1) {
      const tag = node.tagName.toLowerCase();
      if (tag === 'br') out += '\n';
      else if (tag === 'strong' || tag === 'b') out += `**${node.textContent.replace(/\s+/g, ' ').trim()}**`;
      else if (tag !== 'i') out += node.textContent.replace(/\s+/g, ' ');
    }
  });
  return out.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).join('\n').trim();
}

function markupToHtml(text) {
  return escapeHTML(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br />');
}

function capturePageTextDefaults() {
  document.querySelectorAll('[data-edit]').forEach(el => {
    const key = el.getAttribute('data-edit');
    if (!key) return;
    const kids = Array.from(el.childNodes);
    const firstText = kids.findIndex(n => (n.nodeType === 3 && n.nodeValue.trim()) || (n.nodeType === 1 && n.tagName !== 'I'));
    const iconsBefore = [];
    const iconsAfter = [];
    kids.forEach((n, idx) => {
      if (n.nodeType === 1 && n.tagName === 'I') (firstText === -1 || idx < firstText ? iconsBefore : iconsAfter).push(n);
    });
    const markup = domToMarkup(el);
    if (!pageTextState.has(key)) pageTextState.set(key, []);
    pageTextState.get(key).push({ el, original: markup, current: markup, iconsBefore, iconsAfter });
  });
  document.querySelectorAll('img[data-edit-img]').forEach(img => {
    const key = img.getAttribute('data-edit-img');
    if (!pageImageState.has(key)) pageImageState.set(key, []);
    pageImageState.get(key).push({ img, original: img.getAttribute('src'), current: img.getAttribute('src') });
  });
}

function setEditableText(entry, text) {
  const el = entry.el;
  if (el.classList.contains('split')) {
    // Kelime kelime animasyonlu başlıklar
    const plain = text.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', plain);
    el.innerHTML = plain.split(' ')
      .map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${escapeHTML(w)}</span>`)
      .join(' ');
  } else {
    el.innerHTML = markupToHtml(text);
    entry.iconsBefore.slice().reverse().forEach(icon => {
      el.insertBefore(document.createTextNode(' '), el.firstChild);
      el.insertBefore(icon, el.firstChild);
    });
    entry.iconsAfter.forEach(icon => {
      el.appendChild(document.createTextNode(' '));
      el.appendChild(icon);
    });
  }
  entry.current = text;
}

function applyPageTexts(map) {
  if (!map || typeof map !== 'object') return;
  pageTextState.forEach((entries, key) => {
    const value = typeof map[key] === 'string' && map[key].trim() ? map[key].trim() : null;
    entries.forEach(entry => {
      const desired = value !== null ? value : entry.original;
      if (desired !== entry.current) setEditableText(entry, desired);
    });
  });
  pageImageState.forEach((entries, key) => {
    const raw = typeof map[key] === 'string' ? map[key].trim() : '';
    const value = /^https:\/\//i.test(raw) ? raw : null;
    entries.forEach(entry => {
      const desired = value || entry.original;
      if (desired !== entry.current) {
        entry.img.removeAttribute('srcset');
        entry.img.setAttribute('src', desired);
        entry.current = desired;
      }
    });
  });
}

function initPageTexts() {
  try {
    capturePageTextDefaults();
    const cached = localStorage.getItem(PAGE_TEXTS_CACHE_KEY);
    if (cached) applyPageTexts(JSON.parse(cached));
  } catch (e) {
    console.warn('Sayfa yazıları önbelleği okunamadı:', e);
  }
}

function updatePageTexts(map) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) return;
  applyPageTexts(map);
  try {
    localStorage.setItem(PAGE_TEXTS_CACHE_KEY, JSON.stringify(map));
  } catch (e) {}
}


// ==========================================
// HATIRA ALBÜMÜ (/album) — fotoğraflar panelden eklenir (Apps Script ?action=getAlbum)
// ==========================================
const ALBUM_CACHE_KEY = '1982_album_cache_v1';
const ALBUM_PAGE_SIZE = 24;
// Albümün hazır fotoğrafları (public/album-foto). Panel bağlanınca bunlar E-Tablo'dan gelir ve
// oradan düzenlenir; bu liste yalnızca albüm verisi hiç alınamazsa gösterilir.
// batch: hangi grupta geldiği (Apps Script ALBUM_SEED_BATCHES ile aynı sıra)
const ALBUM_SEED_VERSION = 2;
const ALBUM_DEFAULTS = [
  {"id": "sabit_album_1", "photo": "/album-foto/01.jpg", "year": "", "title": "Gaziemir'de devre arkadaşları", "sender": "", "description": "", "ratio": 0.69},
  {"id": "sabit_album_2", "photo": "/album-foto/02.jpg", "year": "", "title": "Uçak üstüne and içtiler", "sender": "", "description": "Temel askerlik eğitimini tamamlayan astsubay adaylarının yemin töreni.", "ratio": 0.786},
  {"id": "sabit_album_3", "photo": "/album-foto/03.jpg", "year": "", "title": "Bizler nam-ı değer temelcileriz", "sender": "", "description": "", "ratio": 0.68},
  {"id": "sabit_album_4", "photo": "/album-foto/04.jpg", "year": "", "title": "Bunlar da operatörlerimiz", "sender": "", "description": "", "ratio": 0.685},
  {"id": "sabit_album_5", "photo": "/album-foto/05.jpg", "year": "", "title": "Modern Tulumbacılar", "sender": "", "description": "", "ratio": 0.684},
  {"id": "sabit_album_6", "photo": "/album-foto/06.jpg", "year": "", "title": "Afedersiniz buzdolapçı mısınız?", "sender": "", "description": "", "ratio": 0.757},
  {"id": "sabit_album_7", "photo": "/album-foto/07.jpg", "year": "", "title": "Hava İstihkam Okul Komutanlığı", "sender": "", "description": "", "ratio": 0.664},
  {"id": "sabit_album_8", "photo": "/album-foto/08.jpg", "year": "", "title": "Sınıfta eğitim", "sender": "", "description": "", "ratio": 0.664},
  {"id": "sabit_album_9", "photo": "/album-foto/09.jpg", "year": "", "title": "Derste", "sender": "", "description": "", "ratio": 0.664},
  {"id": "sabit_album_10", "photo": "/album-foto/10.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_11", "photo": "/album-foto/11.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_12", "photo": "/album-foto/12.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_13", "photo": "/album-foto/13.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_14", "photo": "/album-foto/14.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_15", "photo": "/album-foto/15.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_16", "photo": "/album-foto/16.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_17", "photo": "/album-foto/17.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_18", "photo": "/album-foto/18.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2},
  {"id": "sabit_album_19", "photo": "/album-foto/19.jpg", "year": "", "title": "", "sender": "", "description": "", "ratio": 0.75, "batch": 2}
];

/** Drive / Google fotoğraf adresini istenen genişlikte küçük kopyaya çevirir. */
function albumImageUrl(url, width) {
  let raw = String(url || '').trim();
  // Sitenin kendi fotoğrafları (ör. /album-foto/01.jpg) aynı adresten açılır
  raw = raw.replace(/^https:\/\/(www\.)?1982havacilar\.org\.tr(?=\/)/i, '');
  if (/^\/(?!\/)/.test(raw)) return raw;
  if (!/^https:\/\//i.test(raw)) return '';
  let id = '';
  let m = raw.match(/^https:\/\/lh3\.googleusercontent\.com\/d\/([\w-]{20,})/i);
  if (m) id = m[1];
  if (!id) { m = raw.match(/drive\.google\.com\/file\/d\/([\w-]{20,})/i); if (m) id = m[1]; }
  if (!id) { m = raw.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:.*&)?id=([\w-]{20,})/i); if (m) id = m[1]; }
  if (id) return `https://lh3.googleusercontent.com/d/${id}=w${width}`;
  return raw;
}

function albumColumnCount() {
  const w = window.innerWidth;
  if (w >= 1100) return 4;
  if (w >= 820) return 3;
  if (w >= 520) return 2;
  return 1;
}

function initAlbum() {
  const grid = document.getElementById('albumGrid');
  if (!grid) return;
  const emptyEl = document.getElementById('albumEmpty');
  const moreWrap = document.getElementById('albumMoreWrap');
  const moreBtn = document.getElementById('albumMore');

  let items = [];
  let shown = ALBUM_PAGE_SIZE;
  let cols = 0;
  let lastSignature = '';

  const render = () => {
    cols = albumColumnCount();
    const visible = items.slice(0, shown);
    if (!items.length) {
      grid.innerHTML = '';
      grid.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      if (moreWrap) moreWrap.hidden = true;
      return;
    }
    grid.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    // Her fotoğraf en kısa sütuna eklenir (oran panelde yüklenirken kaydedilir)
    const columns = Array.from({ length: cols }, () => []);
    const heights = new Array(cols).fill(0);
    visible.forEach((it, idx) => {
      const r = parseFloat(it.ratio);
      const ratio = r > 0.2 && r < 5 ? r : 0.8;
      const caption = (it.title || it.year || it.sender ? 0.42 : 0) + (it.description ? 0.22 : 0);
      let target = 0;
      for (let c = 1; c < cols; c++) if (heights[c] < heights[target] - 0.05) target = c;
      columns[target].push(albumItemHtml(it, idx));
      heights[target] += ratio + caption + 0.12;
    });
    grid.innerHTML = columns.map(c => `<div class="album-col">${c.join('')}</div>`).join('');
    grid.querySelectorAll('.album-photo img').forEach(img => {
      const box = img.parentElement;
      const done = () => box.classList.add('is-loaded');
      if (img.complete && img.naturalWidth) done();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', () => {
        // Küçük kopya açılmazsa asıl adresi bir kez dene
        const orig = img.getAttribute('data-orig');
        if (orig && img.src !== orig) { img.src = orig; return; }
        box.classList.add('is-broken');
        box.insertAdjacentHTML('beforeend', '<i class="fas fa-image" aria-hidden="true"></i>');
      });
    });
    if (moreWrap) moreWrap.hidden = items.length <= shown;
  };

  const setItems = (list, fromCache) => {
    const clean = (Array.isArray(list) ? list : []).filter(it => it && albumImageUrl(it.photo, 100));
    const sig = JSON.stringify(clean);
    if (sig === lastSignature) return;
    lastSignature = sig;
    items = clean;
    render();
    if (!fromCache) {
      try { localStorage.setItem(ALBUM_CACHE_KEY, sig); } catch (e) {}
    }
  };

  // Klavye ile açma (Enter / Boşluk)
  grid.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('album-item')) {
      e.preventDefault();
      e.target.click();
    }
  });

  if (moreBtn) moreBtn.addEventListener('click', () => { shown += ALBUM_PAGE_SIZE; render(); });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (items.length && albumColumnCount() !== cols) render(); }, 150);
  }, { passive: true });

  // 1) Önbellekteki albümü hemen göster
  let hadCache = false;
  try {
    const cached = JSON.parse(localStorage.getItem(ALBUM_CACHE_KEY) || 'null');
    if (Array.isArray(cached)) { setItems(cached, true); hadCache = true; }
  } catch (e) {}

  // 2) Güncel albümü Google'dan al
  const separator = GOOGLE_APPS_SCRIPT_URL.includes('?') ? '&' : '?';
  const apiUrl = `${GOOGLE_APPS_SCRIPT_URL}${separator}action=getAlbum&_=${Date.now()}`;
  (async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(apiUrl, { method: 'GET', redirect: 'follow', cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data && data.status === 'success' && Array.isArray(data.items)) {
          // Albüm panelde henüz kurulmadıysa (managed değil) hazır fotoğraflar gösterilir
          if (data.managed === false && !data.items.length) { setItems(ALBUM_DEFAULTS, true); return; }
          // Apps Script henüz son hazır fotoğraf grubunu E-Tablo'ya yazmadıysa o fotoğraflar sona eklenir
          const serverSeed = Number(data.seedVersion) || 1;
          let list = data.items;
          if (serverSeed < ALBUM_SEED_VERSION) {
            const have = new Set(list.map(it => it.id));
            list = list.concat(ALBUM_DEFAULTS.filter(d => (d.batch || 1) > serverSeed && !have.has(d.id)));
          }
          setItems(list, false);
          return;
        }
        throw new Error('Albüm verisi alınamadı');
      } catch (err) {
        console.warn(`Albüm yükleme denemesi ${attempt}/3:`, err);
        if (attempt < 3) await new Promise(r => setTimeout(r, attempt * 700));
      }
    }
    // Hiç alınamadıysa ve önbellek de yoksa hazır fotoğrafları göster
    if (!hadCache) setItems(ALBUM_DEFAULTS, true);
  })();
}

function albumItemHtml(it, idx) {
  const title = String(it.title || '').trim();
  const year = String(it.year || '').trim();
  const sender = String(it.sender || '').trim();
  const desc = String(it.description || '').trim();
  const thumb = albumImageUrl(it.photo, 900);
  const full = albumImageUrl(it.photo, 2000);
  const captionParts = [];
  const head = [year, title].filter(Boolean).join(' · ');
  if (head) captionParts.push(head);
  if (desc) captionParts.push(desc);
  if (sender) captionParts.push(`Gönderen: ${sender}`);
  const caption = captionParts.join(' — ');
  const alt = title || desc || 'Hatıra albümü fotoğrafı';
  return `
    <figure class="album-item lightbox-trigger" data-idx="${idx}" tabindex="0" role="button" aria-label="${escapeHTML('Büyüt: ' + alt)}"
      data-full="${escapeHTML(full)}" data-caption="${escapeHTML(caption)}">
      <div class="album-photo"><img src="${escapeHTML(thumb)}" data-orig="${escapeHTML(String(it.photo || ''))}" alt="${escapeHTML(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" /></div>
      ${(year || title || sender || desc) ? `<figcaption>
        ${year ? `<span class="album-year">${escapeHTML(year)}</span>` : ''}
        ${title ? `<h3 class="album-item-title">${escapeHTML(title)}</h3>` : ''}
        ${sender ? `<span class="album-sender">Gönderen: ${escapeHTML(sender)}</span>` : ''}
        ${desc ? `<p class="album-desc">${escapeHTML(desc)}</p>` : ''}
      </figcaption>` : ''}
    </figure>`;
}
