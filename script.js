(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js-ready');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

  const siteHeader = document.getElementById('siteHeader');
  const scrollProgress = document.getElementById('scrollProgress');
  const cursorLens = document.getElementById('cursorLens');
  const lensToggle = document.getElementById('lensToggle');
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));

  // 1. Scroll progress bar, floating header state, and active section highlight
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      return id && id.startsWith('#') ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function updateScrollUI() {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(100, (scrollY / maxScroll) * 100) : 0;

    if (scrollProgress) {
      scrollProgress.style.width = `${progress.toFixed(2)}%`;
    }

    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', scrollY > 36);
    }

    const triggerY = scrollY + window.innerHeight * 0.34;
    let activeId = '';
    for (const section of sections) {
      if (section.offsetTop <= triggerY) {
        activeId = `#${section.id}`;
      }
    }

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === activeId);
    });
  }

  let scrollTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(() => {
          updateScrollUI();
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    },
    { passive: true }
  );
  updateScrollUI();

  // 2. Optical Blur-to-Focus Scroll Reveal
  const revealItems = document.querySelectorAll('.reveal-focus');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.14,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // 3. Optical Cursor Lens Spotlight (toggled by Optical Mode button)
  let lensEnabled = !prefersReducedMotion && !isTouchDevice;
  document.body.classList.toggle('lens-active', lensEnabled);

  if (lensToggle) {
    lensToggle.setAttribute('aria-pressed', String(lensEnabled));
    lensToggle.addEventListener('click', () => {
      lensEnabled = !lensEnabled;
      document.body.classList.toggle('lens-active', lensEnabled);
      lensToggle.setAttribute('aria-pressed', String(lensEnabled));
      if (!lensEnabled && cursorLens) {
        cursorLens.classList.remove('is-visible');
      }
    });
  }

  if (cursorLens && !prefersReducedMotion && !isTouchDevice) {
    let targetX = -9999;
    let targetY = -9999;
    let currentX = -9999;
    let currentY = -9999;
    let rafActive = false;

    const animateLens = () => {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      cursorLens.style.transform = `translate3d(${currentX - 210}px, ${currentY - 210}px, 0)`;

      if (Math.abs(targetX - currentX) > 0.3 || Math.abs(targetY - currentY) > 0.3) {
        window.requestAnimationFrame(animateLens);
      } else {
        rafActive = false;
      }
    };

    window.addEventListener(
      'pointermove',
      (event) => {
        if (!lensEnabled) return;
        targetX = event.clientX;
        targetY = event.clientY;
        if (currentX === -9999) {
          currentX = targetX;
          currentY = targetY;
        }
        cursorLens.classList.add('is-visible');
        if (!rafActive) {
          rafActive = true;
          window.requestAnimationFrame(animateLens);
        }
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => {
      cursorLens.classList.remove('is-visible');
    });
  }

  // 4. 3D Glass Tilt & Dynamic Specular Reflection
  if (!prefersReducedMotion && !isTouchDevice) {
    const tiltCards = document.querySelectorAll('.glass-tilt');
    tiltCards.forEach((card) => {
      const maxTilt = Number(card.dataset.tilt) || 6;

      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const px = x / rect.width;
        const py = y / rect.height;

        const rotateY = (px - 0.5) * maxTilt * 2;
        const rotateX = (0.5 - py) * maxTilt * 2;

        card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
        card.style.transform = `perspective(950px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // 5. Accessible Mobile Glass Drawer
  if (menuToggle && mobileDrawer) {
    const closeDrawer = () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileDrawer.hidden = true;
    };

    menuToggle.addEventListener('click', () => {
      const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!isExpanded));
      mobileDrawer.hidden = isExpanded;
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        closeDrawer();
        menuToggle.focus();
      }
    });
  }
})();
