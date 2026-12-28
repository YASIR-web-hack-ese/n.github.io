(() => {
  'use strict';

  const OWNER_EMAIL = 'attaleghyasiralikhan@gmail.com';
  const root = document.documentElement;
  root.classList.add('js-enabled');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  const siteHeader = document.getElementById('siteHeader');
  const progressFill = document.getElementById('progressFill');
  const navLinks = Array.from(document.querySelectorAll('#navLinks a'));
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');

  // 1. Scroll progress bar, floating header elevation & active section link
  const sections = navLinks
    .map((link) => {
      const href = link.getAttribute('href');
      return href && href.startsWith('#') ? document.querySelector(href) : null;
    })
    .filter(Boolean);

  function updateScrollState() {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, (scrollY / maxScroll) * 100) : 0;

    if (progressFill) {
      progressFill.style.width = `${pct.toFixed(2)}%`;
    }

    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', scrollY > 28);
    }

    const trigger = scrollY + window.innerHeight * 0.34;
    let activeId = '';
    for (const section of sections) {
      if (section.offsetTop <= trigger) {
        activeId = `#${section.id}`;
      }
    }

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === activeId);
    });
  }

  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          updateScrollState();
          ticking = false;
        });
        ticking = true;
      }
    },
    { passive: true }
  );
  updateScrollState();

  // 2. Smooth staggered scroll reveals
  const revealNodes = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    revealNodes.forEach((node) => observer.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  }

  // 3. Subtle pointer-tracked specular light sheen on frosted glass cards
  if (!prefersReducedMotion && !isTouch) {
    const glassCards = document.querySelectorAll('.glass-card');
    glassCards.forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${x.toFixed(1)}%`);
        card.style.setProperty('--my', `${y.toFixed(1)}%`);
      });
    });
  }

  // 4. Interactive Projects category filter
  const filterButtons = Array.from(document.querySelectorAll('.filter-pill'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.filter || 'all';

      filterButtons.forEach((other) => {
        const isCurrent = other === btn;
        other.classList.toggle('is-active', isCurrent);
        other.setAttribute('aria-pressed', String(isCurrent));
      });

      projectCards.forEach((card) => {
        const match = category === 'all' || card.dataset.category === category;
        card.classList.toggle('is-filtered-out', !match);
        if (match) {
          card.classList.add('is-visible');
        }
      });
    });
  });

  // Clipboard helper with textarea fallback
  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.top = '-9999px';
    document.body.appendChild(temp);
    temp.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(temp);
    return ok;
  }

  // 5. One-click Copy Email button
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const copyEmailLabel = document.getElementById('copyEmailLabel');

  if (copyEmailBtn && copyEmailLabel) {
    let resetTimer = null;
    copyEmailBtn.addEventListener('click', async () => {
      try {
        await copyToClipboard(OWNER_EMAIL);
        copyEmailBtn.classList.add('is-copied');
        copyEmailLabel.textContent = 'Copied!';
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          copyEmailBtn.classList.remove('is-copied');
          copyEmailLabel.textContent = 'Copy';
        }, 2200);
      } catch {
        copyEmailLabel.textContent = 'Select & Copy';
      }
    });
  }

  // 6. Working UI Contact Form with validation, mailto handoff & copy action
  const contactForm = document.getElementById('contactForm');
  const formSuccess = document.getElementById('formSuccess');
  const successSummary = document.getElementById('successSummary');
  const mailtoLaunchBtn = document.getElementById('mailtoLaunchBtn');
  const copyMessageBtn = document.getElementById('copyMessageBtn');
  const copyMessageLabel = document.getElementById('copyMessageLabel');
  const resetFormBtn = document.getElementById('resetFormBtn');

  let preparedPlainMessage = '';

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (!input || !errorEl) return;
    const field = input.closest('.form-field');
    if (field) {
      field.classList.toggle('has-error', Boolean(message));
    }
    errorEl.textContent = message;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  if (contactForm && formSuccess) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const name = (document.getElementById('contactName')?.value || '').trim();
      const email = (document.getElementById('contactEmail')?.value || '').trim();
      const subject = (document.getElementById('contactSubject')?.value || '').trim();
      const message = (document.getElementById('contactMessage')?.value || '').trim();

      let valid = true;

      if (name.length < 2) {
        setFieldError('contactName', 'nameError', 'Please enter your name.');
        valid = false;
      } else {
        setFieldError('contactName', 'nameError', '');
      }

      if (!isValidEmail(email)) {
        setFieldError('contactEmail', 'emailError', 'Please enter a valid email address.');
        valid = false;
      } else {
        setFieldError('contactEmail', 'emailError', '');
      }

      if (subject.length < 3) {
        setFieldError('contactSubject', 'subjectError', 'Please add a brief subject.');
        valid = false;
      } else {
        setFieldError('contactSubject', 'subjectError', '');
      }

      if (message.length < 10) {
        setFieldError('contactMessage', 'messageError', 'Please write at least 10 characters.');
        valid = false;
      } else {
        setFieldError('contactMessage', 'messageError', '');
      }

      if (!valid) return;

      preparedPlainMessage = `Subject: ${subject}\nFrom: ${name} (${email})\n\n${message}`;
      const mailtoBody = `Hi Yasir,\n\n${message}\n\nBest regards,\n${name}\n(${email})`;
      const mailtoHref = `mailto:${OWNER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailtoBody)}`;

      if (mailtoLaunchBtn) {
        mailtoLaunchBtn.setAttribute('href', mailtoHref);
      }

      if (successSummary) {
        successSummary.textContent = `Thanks, ${name}! Your note "${subject}" is ready to send to ${OWNER_EMAIL}.`;
      }

      contactForm.hidden = true;
      formSuccess.hidden = false;
    });

    // Clear field errors while typing
    [
      ['contactName', 'nameError'],
      ['contactEmail', 'emailError'],
      ['contactSubject', 'subjectError'],
      ['contactMessage', 'messageError'],
    ].forEach(([inputId, errorId]) => {
      const input = document.getElementById(inputId);
      if (input) {
        input.addEventListener('input', () => setFieldError(inputId, errorId, ''));
      }
    });
  }

  if (copyMessageBtn && copyMessageLabel) {
    let msgTimer = null;
    copyMessageBtn.addEventListener('click', async () => {
      if (!preparedPlainMessage) return;
      try {
        await copyToClipboard(preparedPlainMessage);
        copyMessageLabel.textContent = 'Message Copied!';
        window.clearTimeout(msgTimer);
        msgTimer = window.setTimeout(() => {
          copyMessageLabel.textContent = 'Copy Message';
        }, 2200);
      } catch {
        copyMessageLabel.textContent = 'Copy Failed';
      }
    });
  }

  if (resetFormBtn && contactForm && formSuccess) {
    resetFormBtn.addEventListener('click', () => {
      contactForm.reset();
      formSuccess.hidden = true;
      contactForm.hidden = false;
      preparedPlainMessage = '';
      if (copyMessageLabel) {
        copyMessageLabel.textContent = 'Copy Message';
      }
    });
  }

  // 7. Accessible Mobile Drawer Menu
  if (menuToggle && mobileMenu) {
    const closeMenu = () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileMenu.hidden = true;
    };

    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      mobileMenu.hidden = expanded;
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menuToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        menuToggle.getAttribute('aria-expanded') === 'true' &&
        !mobileMenu.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }
    });
  }
})();
