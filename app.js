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
     3. Pinned Full-Viewport Scroll Showcases (Cases & Projects)
     ------------------------------------------------------------------------ */
  const showcaseElements = Array.from(document.querySelectorAll('[data-showcase]'));
  const showcases = [];

  showcaseElements.forEach((section) => {
    const track = section.querySelector('.cases-track');
    const allSlides = Array.from(section.querySelectorAll('.case-slide'));
    const allTabs = Array.from(section.querySelectorAll('.case-tab-btn'));
    const controlsInner = section.querySelector('.cases-controls-inner');
    const counterCurrent = section.querySelector('[data-showcase-current]');
    const counterTotal = section.querySelector('[data-showcase-total]');
    const filterButtons = Array.from(section.querySelectorAll('.stage-filter-btn'));

    if (!track || !allSlides.length) return;

    const state = {
      section,
      track,
      allSlides,
      allTabs,
      controlsInner,
      counterCurrent,
      counterTotal,
      visibleSlides: allSlides.slice(),
      visibleTabs: allTabs.slice(),
      activeIndex: -1,
    };

    const syncTrackSize = () => {
      const count = Math.max(1, state.visibleSlides.length);
      track.style.setProperty('--showcase-slides', String(count));
      if (counterTotal) {
        counterTotal.textContent = String(count).padStart(2, '0');
      }
    };

    const setActive = (index, segmentProgress, force = false) => {
      const total = state.visibleSlides.length;
      if (!total) return;

      const clamped = Math.max(0, Math.min(total - 1, index));

      if (force || clamped !== state.activeIndex) {
        state.activeIndex = clamped;

        state.visibleSlides.forEach((slide, i) => {
          const slideState = i < clamped ? 'past' : i === clamped ? 'active' : 'upcoming';
          slide.setAttribute('data-state', slideState);
          slide.setAttribute('aria-hidden', String(i !== clamped));
        });

        if (counterCurrent) {
          counterCurrent.textContent = String(clamped + 1).padStart(2, '0');
        }

        // Gently keep the active tab centered inside horizontally scrollable strip (mobile)
        const activeTab = state.visibleTabs[clamped];
        if (controlsInner && activeTab && controlsInner.scrollWidth > controlsInner.clientWidth + 4) {
          const targetLeft =
            activeTab.offsetLeft - (controlsInner.clientWidth - activeTab.offsetWidth) / 2;
          controlsInner.scrollTo({
            left: Math.max(0, targetLeft),
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        }
      }

      state.visibleTabs.forEach((btn, i) => {
        const isActive = i === clamped;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));

        const fill = btn.querySelector('.case-tab-fill');
        if (fill) {
          let ratio = 0;
          if (i < clamped) ratio = 1;
          else if (i === clamped) ratio = Math.max(0.06, Math.min(1, segmentProgress));
          fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }
      });
    };

    // Clickable / tappable step tabs jump smoothly to that slide's scroll anchor
    allTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const visibleIdx = state.visibleTabs.indexOf(btn);
        if (visibleIdx < 0) return;
        const rect = track.getBoundingClientRect();
        const trackTop = window.scrollY + rect.top;
        const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
        const total = Math.max(1, state.visibleSlides.length);
        const targetRatio = (visibleIdx + 0.14) / total;
        const targetY = trackTop + scrollable * targetRatio;
        window.scrollTo({ top: targetY, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });

    // Optional category filter buttons inside showcase topbar
    if (filterButtons.length) {
      filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const filter = btn.dataset.filter || 'all';

          filterButtons.forEach((b) => {
            const isSelected = b === btn;
            b.classList.toggle('active', isSelected);
            b.setAttribute('aria-selected', String(isSelected));
          });

          state.visibleSlides = [];
          state.visibleTabs = [];

          allSlides.forEach((slide, i) => {
            const match = filter === 'all' || slide.dataset.category === filter;
            slide.classList.toggle('is-filtered-out', !match);
            if (match) {
              state.visibleSlides.push(slide);
            } else {
              slide.setAttribute('aria-hidden', 'true');
            }

            const tab = allTabs[i];
            if (tab) {
              tab.classList.toggle('is-filtered-out', !match);
              if (match) state.visibleTabs.push(tab);
            }
          });

          syncTrackSize();
          setActive(0, 0.08, true);

          // Align viewport cleanly to the start of this showcase so slide 01 is immediately visible
          const rect = track.getBoundingClientRect();
          const trackTop = window.scrollY + rect.top;
          if (window.scrollY > trackTop + 40) {
            window.scrollTo({ top: trackTop, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          }
        });
      });
    }

    syncTrackSize();
    setActive(0, 0.08, true);
    state.setActive = setActive;
    showcases.push(state);
  });

  /* ------------------------------------------------------------------------
     4. Experience Scroll-Drawn Timeline + Global Scroll Telemetry Loop (rAF)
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

    // Update all pinned full-viewport showcases (Cases + Projects)
    if (showcases.length && window.innerHeight > 600 && !prefersReducedMotion) {
      showcases.forEach((sc) => {
        const rect = sc.track.getBoundingClientRect();
        const scrollable = Math.max(1, sc.track.offsetHeight - window.innerHeight);
        const raw = -rect.top / scrollable;
        const clamped = Math.max(0, Math.min(0.9999, raw));
        const total = Math.max(1, sc.visibleSlides.length);
        const scaled = clamped * total;
        const idx = Math.floor(scaled);
        const segProgress = scaled - idx;
        sc.setActive(idx, raw < 0 ? 0.06 : raw >= 1 ? 1 : segProgress);
      });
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
     5. Active Section Tracking (Navbar + Desktop Edge Rail + Detail Page TOC)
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
     6. Detail Pages: Code Block Copy Button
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
        btn.textContent = 'Selecionar';
      }
    });
  });

  /* ------------------------------------------------------------------------
     7. Detail Pages: Image Lightbox Zoom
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
