(() => {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Enable progressive reveal styles only when JS runs (keeps crawlers & no-JS 100% visible)
  if (!prefersReducedMotion) {
    root.classList.add('js-ready');
  }

  /* ------------------------------------------------------------------------
     1. Mobile Navigation Drawer & Navbar Scroll State
     ------------------------------------------------------------------------ */
  const navbar = document.querySelector('.navbar');
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');

  const closeMenu = () => {
    if (!menuToggle || !navLinks) return;
    navLinks.classList.remove('open');
    document.body.classList.remove('nav-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menu');
  };

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      document.body.classList.toggle('nav-open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Progressive Scroll Reveal (IntersectionObserver)
     ------------------------------------------------------------------------ */
  const revealTargets = document.querySelectorAll('[data-reveal], [data-line-draw]');

  if (!prefersReducedMotion && 'IntersectionObserver' in window && revealTargets.length) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    revealTargets.forEach((el) => revealObserver.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     3. Project Category Filter Tabs
     ------------------------------------------------------------------------ */
  const filterButtons = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('#projects-grid .project-card');

  if (filterButtons.length && projectCards.length) {
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.filter;

        filterButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });

        projectCards.forEach((card) => {
          const visible = target === 'all' || card.dataset.category === target;
          card.classList.toggle('hidden', !visible);
          if (visible) {
            card.classList.add('is-visible');
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Pinned Full-Viewport Cases Scroll Storytelling
     ------------------------------------------------------------------------ */
  const casesTrack = document.querySelector('.cases-track');
  const caseSlides = Array.from(document.querySelectorAll('.case-slide'));
  const caseTabBtns = Array.from(document.querySelectorAll('.case-tab-btn'));
  const caseCounterCurrent = document.getElementById('case-counter-current');

  let activeCaseIndex = 0;

  const setActiveCase = (index, segmentProgress) => {
    const total = caseSlides.length;
    if (!total) return;

    const clampedIndex = Math.max(0, Math.min(total - 1, index));

    if (clampedIndex !== activeCaseIndex || !caseSlides[clampedIndex].hasAttribute('data-state')) {
      activeCaseIndex = clampedIndex;
      caseSlides.forEach((slide, i) => {
        const state = i < clampedIndex ? 'past' : i === clampedIndex ? 'active' : 'upcoming';
        slide.setAttribute('data-state', state);
        slide.setAttribute('aria-hidden', String(i !== clampedIndex));
      });

      if (caseCounterCurrent) {
        caseCounterCurrent.textContent = String(clampedIndex + 1).padStart(2, '0');
      }
    }

    caseTabBtns.forEach((btn, i) => {
      const isActive = i === clampedIndex;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));

      const fill = btn.querySelector('.case-tab-fill');
      if (fill) {
        let ratio = 0;
        if (i < clampedIndex) ratio = 1;
        else if (i === clampedIndex) ratio = Math.max(0.06, Math.min(1, segmentProgress));
        fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    });
  };

  if (casesTrack && caseSlides.length) {
    setActiveCase(0, 0.08);

    // Clickable / tappable step tabs jump smoothly to that case's scroll anchor
    caseTabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const rect = casesTrack.getBoundingClientRect();
        const trackTop = window.scrollY + rect.top;
        const scrollable = Math.max(1, casesTrack.offsetHeight - window.innerHeight);
        const total = caseSlides.length;
        const targetRatio = (idx + 0.12) / total;
        const targetY = trackTop + scrollable * targetRatio;
        window.scrollTo({ top: targetY, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Experience Scroll-Drawn Timeline + Global Scroll Telemetry Loop (rAF)
     ------------------------------------------------------------------------ */
  const timeline = document.querySelector('.timeline');
  const timelineFill = document.querySelector('.timeline-rail-fill');
  const timelineItems = Array.from(document.querySelectorAll('.timeline-item'));
  const scrollCue = document.querySelector('.scroll-cue');

  let ticking = false;

  const updateOnScroll = () => {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.max(0, Math.min(1, scrollY / docHeight)) : 0;

    root.style.setProperty('--scroll-progress', progress.toFixed(4));

    if (navbar) {
      navbar.classList.toggle('scrolled', scrollY > 18);
    }

    if (scrollCue) {
      scrollCue.style.opacity = scrollY > 90 ? '0' : '1';
      scrollCue.style.pointerEvents = scrollY > 90 ? 'none' : 'auto';
    }

    // Update pinned Cases stage
    if (casesTrack && caseSlides.length && window.innerHeight > 600 && !prefersReducedMotion) {
      const rect = casesTrack.getBoundingClientRect();
      const scrollable = Math.max(1, casesTrack.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const clamped = Math.max(0, Math.min(0.9999, raw));
      const total = caseSlides.length;
      const scaled = clamped * total;
      const idx = Math.floor(scaled);
      const segProgress = scaled - idx;
      setActiveCase(idx, raw < 0 ? 0.06 : raw >= 1 ? 1 : segProgress);
    }

    // Update Experience timeline line draw
    if (timeline && timelineFill) {
      const tRect = timeline.getBoundingClientRect();
      const anchorY = window.innerHeight * 0.62;
      const tProgress = Math.max(0, Math.min(1, (anchorY - tRect.top) / Math.max(1, tRect.height)));
      timelineFill.style.transform = `scaleY(${tProgress.toFixed(4)})`;

      timelineItems.forEach((item) => {
        const iRect = item.getBoundingClientRect();
        item.classList.toggle('is-lit', iRect.top < anchorY);
      });
    }
  };

  const requestScrollTick = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  };

  window.addEventListener('scroll', requestScrollTick, { passive: true });
  window.addEventListener('resize', requestScrollTick, { passive: true });
  updateOnScroll();

  /* ------------------------------------------------------------------------
     6. Active Section Tracking (Navbar + Desktop Edge Rail + Detail Page TOC)
     ------------------------------------------------------------------------ */
  const setupScrollSpy = (sectionSelector, linkSelector) => {
    const sections = Array.from(document.querySelectorAll(sectionSelector));
    const links = Array.from(document.querySelectorAll(linkSelector));
    if (!sections.length || !links.length || !('IntersectionObserver' in window)) return;

    const map = new Map();
    links.forEach((a) => {
      const hash = a.getAttribute('href');
      if (hash && hash.startsWith('#')) {
        map.set(hash.slice(1), a);
      }
    });

    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          if (!map.has(id)) return;
          links.forEach((l) => l.classList.remove('active'));
          map.get(id).classList.add('active');
        });
      },
      { rootMargin: '-28% 0px -60% 0px', threshold: 0 }
    );

    sections.forEach((s) => spy.observe(s));
  };

  setupScrollSpy('header[id], main section[id]', '.nav-links a[href^="#"]');
  setupScrollSpy('header[id], main section[id]', '.section-rail a[href^="#"]');
  setupScrollSpy('.doc-section[id]', '.doc-toc a[href^="#"]');

  /* ------------------------------------------------------------------------
     7. Detail Pages: Code Block Copy Button
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.code-copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const block = btn.closest('.code-block');
      const code = block ? block.querySelector('pre code') : null;
      if (!code) return;

      try {
        await navigator.clipboard.writeText(code.textContent || '');
        const original = btn.textContent;
        btn.textContent = 'Copiado';
        btn.classList.add('copied');
        window.setTimeout(() => {
          btn.textContent = original;
          btn.classList.remove('copied');
        }, 1800);
      } catch {
        // Fallback if clipboard API unavailable
        btn.textContent = 'Selecionar';
      }
    });
  });

  /* ------------------------------------------------------------------------
     8. Detail Pages: Image Lightbox Zoom
     ------------------------------------------------------------------------ */
  const lightboxTriggers = document.querySelectorAll('[data-lightbox]');
  if (lightboxTriggers.length) {
    const overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Visualização ampliada da imagem');
    overlay.innerHTML = `
      <div class="lightbox-inner">
        <div class="lightbox-bar">
          <span class="lightbox-caption"></span>
          <button type="button" class="lightbox-close">Fechar (Esc)</button>
        </div>
        <img src="" alt="" />
      </div>
    `;
    document.body.appendChild(overlay);

    const lbImg = overlay.querySelector('img');
    const lbCap = overlay.querySelector('.lightbox-caption');
    const lbClose = overlay.querySelector('.lightbox-close');
    let lastTrigger = null;

    const closeLightbox = () => {
      overlay.classList.remove('open');
      document.body.classList.remove('lightbox-open');
      if (lastTrigger) lastTrigger.focus();
    };

    lightboxTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const img = trigger.querySelector('img');
        if (!img) return;
        lastTrigger = trigger;
        lbImg.src = img.currentSrc || img.src;
        lbImg.alt = img.alt || '';
        lbCap.textContent = trigger.getAttribute('data-caption') || img.alt || '';
        overlay.classList.add('open');
        document.body.classList.add('lightbox-open');
        lbClose.focus();
      });
    });

    lbClose.addEventListener('click', closeLightbox);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) {
        closeLightbox();
      }
    });
  }
})();
