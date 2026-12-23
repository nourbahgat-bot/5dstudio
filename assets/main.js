{
  const doc = document.documentElement;
  doc.classList.add('js');
  /* Open the home page at the top, not where the last visit left off */
  if (document.querySelector('[data-hero]') && !location.hash) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header: overlay state, hide on scroll down, mobile menu ---------- */
  const header = document.querySelector('[data-header]');
  const toggle = document.querySelector('[data-menu-toggle]');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (!header) return;
    header.classList.toggle('is-scrolled', y > 40);
    const hide = y > 400 && y > lastY && !header.classList.contains('is-open');
    header.classList.toggle('is-hidden', hide);
    document.body.classList.toggle('header-hidden', hide);
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setMenu = (open) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.menu-label').textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (toggle) {
    toggle.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    header.querySelectorAll('.main-nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    window.matchMedia('(min-width: 1181px)').addEventListener('change', (m) => m.matches && setMenu(false));
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal, .reveal-img');
  if ('IntersectionObserver' in window && !reduce) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            revealObserver.unobserve(en.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Hero slideshow ---------- */
  const heroEl = document.querySelector('[data-hero]');
  if (heroEl) {
    const slides = [...heroEl.querySelectorAll('[data-slide]')];
    const dots = [...heroEl.querySelectorAll('[data-slide-to]')];
    const pauseBtn = heroEl.querySelector('[data-hero-pause]');
    const MS = 6500;
    heroEl.style.setProperty('--slide-ms', MS + 'ms');
    let i = 0;
    let timer = null;
    let paused = reduce;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('is-active', k === i));
      dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
      // restart progress animation
      const bar = dots[i] && dots[i].querySelector('.dot-bar i');
      if (bar) {
        bar.style.animation = 'none';
        void bar.offsetWidth;
        bar.style.animation = '';
      }
    };
    const start = () => {
      clearInterval(timer);
      if (!paused) timer = setInterval(() => show(i + 1), MS);
    };
    const setPaused = (p) => {
      paused = p;
      heroEl.classList.toggle('is-paused', p);
      pauseBtn.setAttribute('aria-pressed', String(p));
      pauseBtn.textContent = p ? 'Play' : 'Pause';
      start();
    };
    dots.forEach((d) =>
      d.addEventListener('click', () => {
        show(Number(d.dataset.slideTo));
        start();
      }),
    );
    pauseBtn.addEventListener('click', () => setPaused(!paused));
    document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(timer) : start()));
    setPaused(paused);
  }

  /* ---------- Sub navigation: highlight current section ---------- */
  const subLinks = [...document.querySelectorAll('.subnav a')];
  if (subLinks.length && 'IntersectionObserver' in window) {
    const subObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) subLinks.forEach((a) => a.classList.toggle('is-current', a.hash === '#' + en.target.id));
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    subLinks.forEach((a) => {
      const t = document.getElementById(a.hash.slice(1));
      if (t) subObserver.observe(t);
    });
  }

  /* ---------- Project filters ---------- */
  const projectsEl = document.querySelector('[data-projects]');
  if (projectsEl) {
    const chips = [...projectsEl.querySelectorAll('[data-filter]')];
    const cards = [...projectsEl.querySelectorAll('.card')];
    const countEl = projectsEl.querySelector('[data-count]');
    const emptyEl = projectsEl.querySelector('[data-empty]');
    const resetBtns = projectsEl.querySelectorAll('[data-filter-reset]');
    const state = { sector: '', discipline: '' };
    const KEY = 'projectFilters';

    const apply = () => {
      let shown = 0;
      cards.forEach((c) => {
        const okS = !state.sector || c.dataset.sectors.split('|').includes(state.sector);
        const okD = !state.discipline || c.dataset.disciplines.split('|').includes(state.discipline);
        const show = okS && okD;
        if (show && c.hidden) {
          c.classList.remove('is-entering');
          void c.offsetWidth;
          c.classList.add('is-entering');
        }
        c.hidden = !show;
        if (show) {
          shown++;
          c.querySelectorAll('.reveal-img, .reveal').forEach((r) => r.classList.add('is-in'));
        }
      });
      chips.forEach((ch) => ch.setAttribute('aria-pressed', String(state[ch.dataset.filterGroup] === ch.dataset.filter)));
      const active = state.sector || state.discipline;
      countEl.textContent = `${shown} ${shown === 1 ? 'project' : 'projects'}` + (active ? ` in ${[state.sector, state.discipline].filter(Boolean).join(' and ')}` : '');
      emptyEl.hidden = shown !== 0;
      resetBtns[0].hidden = !active;
      try {
        sessionStorage.setItem(KEY, JSON.stringify(state));
      } catch (e) {}
    };

    chips.forEach((ch) =>
      ch.addEventListener('click', () => {
        const g = ch.dataset.filterGroup;
        state[g] = state[g] === ch.dataset.filter ? '' : ch.dataset.filter;
        apply();
      }),
    );
    resetBtns.forEach((b) =>
      b.addEventListener('click', () => {
        state.sector = '';
        state.discipline = '';
        apply();
      }),
    );

    const fromHash = () => {
      const h = location.hash.slice(1);
      const chip = chips.find((c) => c.dataset.hash === h);
      if (chip) {
        state.sector = '';
        state.discipline = '';
        state[chip.dataset.filterGroup] = chip.dataset.filter;
        return true;
      }
      return false;
    };
    if (!fromHash()) {
      try {
        Object.assign(state, JSON.parse(sessionStorage.getItem(KEY) || '{}'));
      } catch (e) {}
    }
    window.addEventListener('hashchange', () => fromHash() && apply());
    apply();
  }


  /* ---------- Sliding images inside project cards ---------- */
  const slideBoxes = [...document.querySelectorAll('[data-card-slides]')];
  if (slideBoxes.length) {
    const visible = new Set();
    const step = (box) => {
      const imgs = [...box.querySelectorAll('.card-slide')];
      const dots = [...box.querySelectorAll('.card-dots i')];
      const cur = imgs.findIndex((im) => im.classList.contains('is-active'));
      const next = (cur + 1) % imgs.length;
      imgs.forEach((im, k) => im.classList.toggle('is-active', k === next));
      dots.forEach((d, k) => d.classList.toggle('is-active', k === next));
    };
    if ('IntersectionObserver' in window) {
      const slideObserver = new IntersectionObserver((entries) => entries.forEach((en) => (en.isIntersecting ? visible.add(en.target) : visible.delete(en.target))), { threshold: 0.4 });
      slideBoxes.forEach((b) => slideObserver.observe(b));
    } else slideBoxes.forEach((b) => visible.add(b));
    let tick = 0;
    if (!reduce) {
      setInterval(() => {
        tick++;
        slideBoxes.forEach((b, k) => {
          if (visible.has(b) && !b.matches(':hover') && (tick + k) % 2 === 0) step(b);
        });
      }, 1800);
    }
    // Hovering shows the next image straight away.
    slideBoxes.forEach((b) => b.closest('.card').addEventListener('mouseenter', () => step(b)));
  }

  /* ---------- Inquiry form ---------- */
  const form = document.querySelector('[data-inquiry]');
  if (form) {
    const success = document.querySelector('[data-form-success]');
    const errorBox = form.querySelector('[data-form-error]');
    const submit = form.querySelector('[data-submit]');
    const DRAFT = 'inquiryDraft';

    const msgFor = (el) => {
      let m = el.parentElement.querySelector('.field-msg');
      if (!m) {
        m = document.createElement('p');
        m.className = 'field-msg';
        m.id = (el.id || el.name) + '-msg';
        el.closest('.field').appendChild(m);
      }
      return m;
    };
    const setError = (el, text) => {
      const target = el.closest('fieldset') || el;
      const m = msgFor(target.matches('fieldset') ? target.querySelector('input') : el);
      if (text) {
        m.textContent = text;
        if (!target.matches('fieldset')) {
          el.setAttribute('aria-invalid', 'true');
          el.setAttribute('aria-describedby', m.id);
        }
      } else {
        m.remove();
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
      }
    };

    const validate = () => {
      const errors = {};
      const v = (n) => (form.elements[n].value || '').trim();
      if (v('fullName').length < 2) errors.fullName = 'Please enter your full name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) errors.email = 'Please enter a valid email address.';
      if (!v('sector')) errors.sector = 'Please choose a project type.';
      if (!form.querySelectorAll('input[name="services"]:checked').length) errors.services = 'Please choose at least one service.';
      if (v('description').length < 20) errors.description = 'Please describe the project in at least 20 characters.';
      if (v('phone') && !/^[+()\d\s.-]{6,40}$/.test(v('phone'))) errors.phone = 'Please enter a valid phone number.';
      return errors;
    };
    const showErrors = (errors) => {
      ['fullName', 'email', 'sector', 'description', 'phone'].forEach((n) => setError(form.elements[n], errors[n]));
      setError(form.querySelector('input[name="services"]'), errors.services);
      const first = Object.keys(errors)[0];
      if (first) {
        const el = first === 'services' ? form.querySelector('input[name="services"]') : form.elements[first];
        el.focus();
      }
    };

    // Keep an unsent draft in this browser so a refresh does not lose it.
    const textFields = ['fullName', 'company', 'email', 'phone', 'sector', 'location', 'area', 'budget', 'description'];
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) || 'null');
      if (d) {
        textFields.forEach((n) => d[n] && (form.elements[n].value = d[n]));
        (d.services || []).forEach((s) => {
          const box = [...form.querySelectorAll('input[name="services"]')].find((b) => b.value === s);
          if (box) box.checked = true;
        });
      }
    } catch (e) {}
    form.addEventListener('input', () => {
      try {
        const d = {};
        textFields.forEach((n) => (d[n] = form.elements[n].value));
        d.services = [...form.querySelectorAll('input[name="services"]:checked')].map((b) => b.value);
        localStorage.setItem(DRAFT, JSON.stringify(d));
      } catch (e) {}
    });

    // GitHub Pages has no server, so the brief opens in the visitor's own email app, addressed to the studio.
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      errorBox.hidden = true;
      if (form.elements.website && form.elements.website.value) return;
      const errors = validate();
      showErrors(errors);
      if (Object.keys(errors).length) return;
      const v = (n) => (form.elements[n].value || '').trim();
      const services = [...form.querySelectorAll('input[name="services"]:checked')].map((b) => b.value).join(', ');
      const lines = [
        ['Full name', v('fullName')],
        ['Company / organization', v('company')],
        ['Email', v('email')],
        ['Phone / WhatsApp', v('phone')],
        ['Project type', v('sector')],
        ['Project location', v('location')],
        ['Estimated project area', v('area')],
        ['Project budget', v('budget')],
        ['Required services', services],
      ].filter(([, val]) => val).map(([k, val]) => `${k}: ${val}`);
      const body = `${lines.join('\n')}\n\nProject brief:\n${v('description')}\n`;
      const subject = `Project brief: ${v('sector')}${v('location') ? ' in ' + v('location') : ''} (${v('fullName')})`;
      const to = (form.getAttribute('action') || '').replace(/^mailto:/i, '') || 'nourbahgat@gmail.com';
      window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      try {
        localStorage.removeItem(DRAFT);
      } catch (err) {}
      form.hidden = true;
      success.hidden = false;
      success.focus();
    });
  }
}
