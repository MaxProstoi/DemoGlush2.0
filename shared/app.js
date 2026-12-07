/* Логика всех вариантов: разметка секций строится из shared/content.js */
(function () {
  'use strict';

  const C = window.RENG;
  if (!C) return;

  const ROOT = '/';
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEND_TIMEOUT_MS = 12000;
  const DESKTOP_QUERY = '(min-width: 1024px)';

  const ICONS = {
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
    pulse: '<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M6 11h3l1.5-3 3 6 1.5-3h3M9 21h6M12 17v4"/>',
    camera: '<path d="M4 7h4l1.5-2.5h5L16 7h4v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8z"/>',
    arrows: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
  };

  /* ---------- Утилиты ---------- */

  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (value === false || value === null || value === undefined) return;
      if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
      else el.setAttribute(key, value === true ? '' : value);
    });
    el.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
    return el;
  }

  function icon(name, className) {
    const wrap = h('span', { class: className || 'icon', 'aria-hidden': 'true' });
    // Только статичные строки из ICONS, внешних данных здесь нет
    wrap.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false">${ICONS[name] || ''}</svg>`;
    return wrap;
  }

  const lookup = (path) => path.split('.').reduce((node, key) => (node ? node[key] : undefined), C);
  const asset = (path) => (/^(https?:)?\/\//.test(path) || path.startsWith('/') ? path : ROOT + path);
  const money = (value) => `${value.toLocaleString('ru-RU')} ₽`;
  const priceFrom = (value) => `${C.services.pricePrefix} ${money(value)}`;

  function picture(src, alt, width, height, className) {
    // SVG-заглушки получают класс, чтобы дизайн мог их тонировать; настоящие фото не тонируются
    const placeholder = src.endsWith('.svg') ? ' is-placeholder' : '';
    return h('span', { class: `media${placeholder} ${className || ''}`.trim() },
      h('img', { src: asset(src), alt, width, height, loading: 'lazy', decoding: 'async' }));
  }

  function sectionHead(data, id, lead) {
    return h('header', { class: 'section-head', 'data-reveal': true },
      h('p', { class: 'eyebrow' }, data.eyebrow),
      h('h2', { class: 'section-title', id: `${id}-title`, tabindex: '-1' }, data.title),
      lead ? h('p', { class: 'section-lead' }, lead) : null);
  }

  function scrollToElement(el) {
    el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  }

  const prefill = (detail) => document.dispatchEvent(new CustomEvent('reng:prefill', { detail }));

  /* ---------- Статичная разметка (шапка, hero) синхронизируется с content.js ---------- */

  function bindStatic() {
    document.querySelectorAll('[data-text]').forEach((el) => {
      const value = lookup(el.dataset.text);
      if (typeof value === 'string' && el.textContent !== value) el.textContent = value;
    });
    document.querySelectorAll('[data-tel]').forEach((el) => el.setAttribute('href', C.contacts.phoneHref));
    document.querySelectorAll('[data-src]').forEach((el) => {
      const value = lookup(el.dataset.src);
      if (!value) return;
      if (el.getAttribute('src') !== asset(value)) el.setAttribute('src', asset(value));
    });
    document.querySelectorAll('[data-metrics] > li').forEach((li, index) => {
      const metric = C.metrics[index];
      if (!metric) return;
      li.querySelector('strong').textContent = metric.value;
      li.querySelector('span').textContent = metric.label;
    });
    if (!C.demo.showBanner) document.querySelectorAll('[data-banner]').forEach((el) => el.remove());
  }

  /* ---------- Секции ---------- */

  function renderAdvantages(root) {
    root.append(h('div', { class: 'container' },
      sectionHead(C.advantages, root.id),
      h('ul', { class: 'advantages-list' }, C.advantages.items.map((item) =>
        h('li', { class: 'advantage', 'data-reveal': true }, icon(item.icon, 'advantage-icon'), h('p', {}, item.title))))));
  }

  function renderServices(root) {
    root.append(h('div', { class: 'container' },
      sectionHead(C.services, root.id, C.services.note),
      h('ul', { class: 'services-list' }, C.services.items.map((s) =>
        h('li', { class: 'service', 'data-reveal': true },
          h('h3', { class: 'service-name' }, s.name),
          h('p', { class: 'service-text' }, s.text),
          h('p', { class: 'service-price' }, priceFrom(s.price)),
          h('button', { type: 'button', class: 'btn btn--ghost service-btn', 'aria-label': `${C.ui.book}: ${s.name}`, onclick: () => prefill({ serviceId: s.id }) }, C.ui.book))))));
  }

  function estimate(classId, serviceIds) {
    const cfg = C.calculator;
    const carClass = cfg.classes.find((c) => c.id === classId);
    const chosen = C.services.items.filter((s) => serviceIds.includes(s.id));
    const low = chosen.reduce((sum, s) => sum + s.price, 0) * carClass.coefficient;
    const round = (v) => Math.round(v / cfg.roundTo) * cfg.roundTo;
    const range = `${cfg.resultPrefix} ${round(low).toLocaleString('ru-RU')} ${cfg.resultTo} ${money(round(low * cfg.upperFactor))}`;
    return { carClass, chosen, range };
  }

  function calcChoice(type, name, value, label, extra) {
    return h('label', { class: 'choice' },
      h('input', { type, name, value }),
      h('span', { class: 'choice-body' }, h('span', { class: 'choice-label' }, label), h('span', { class: 'choice-extra' }, extra)));
  }

  function calcPanels(result) {
    const cfg = C.calculator;
    return [
      h('fieldset', { class: 'calc-panel' },
        h('legend', { tabindex: '-1' }, cfg.classQuestion),
        h('div', { class: 'choices choices--class' }, cfg.classes.map((c) => calcChoice('radio', 'car-class', c.id, c.name, c.examples)))),
      h('fieldset', { class: 'calc-panel' },
        h('legend', { tabindex: '-1' }, cfg.servicesQuestion),
        h('p', { class: 'calc-hint' }, cfg.servicesHint),
        h('div', { class: 'choices choices--services' }, C.services.items.map((s) => calcChoice('checkbox', 'calc-service', s.id, s.name, priceFrom(s.price))))),
      h('div', { class: 'calc-panel' }, result),
    ];
  }

  function calcResult(state, onRestart) {
    const cfg = C.calculator;
    const data = estimate(state.classId, state.serviceIds);
    const summary = `${data.carClass.name}; ${data.chosen.map((s) => s.name).join(', ')}; ${data.range}`;
    const serviceId = data.chosen.length === 1 ? data.chosen[0].id : 'many';
    return [
      h('h3', { class: 'calc-result-title', tabindex: '-1' }, cfg.resultTitle),
      h('p', { class: 'calc-sum' }, data.range),
      h('p', { class: 'calc-disclaimer' }, cfg.disclaimer),
      h('ul', { class: 'calc-summary' },
        h('li', {}, h('span', {}, data.carClass.name)),
        data.chosen.map((s) => h('li', {}, h('span', {}, s.name), h('span', {}, priceFrom(s.price))))),
      h('div', { class: 'calc-result-actions' },
        h('button', { type: 'button', class: 'btn btn--primary', onclick: () => prefill({ serviceId, calc: summary }) }, cfg.send),
        h('button', { type: 'button', class: 'btn btn--ghost', onclick: onRestart }, cfg.restart)),
    ];
  }

  function renderCalculator(root) {
    const cfg = C.calculator;
    const initial = { step: 0, classId: null, serviceIds: [] };
    let state = initial;

    const progressText = h('p', { class: 'calc-progress-text', 'aria-live': 'polite' });
    const dots = cfg.stepNames.map((name, i) => h('li', {}, h('span', { class: 'calc-dot' }, String(i + 1)), h('span', { class: 'calc-dot-name' }, name)));
    const error = h('p', { class: 'field-error calc-error', role: 'alert' });
    const result = h('div', { class: 'calc-result' });
    const panels = calcPanels(result);
    const back = h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => go(state.step - 1) }, cfg.back);
    const nav = h('div', { class: 'calc-nav' }, back, h('button', { type: 'submit', class: 'btn btn--primary calc-next' }, cfg.next));
    const form = h('form', { class: 'calc', novalidate: true, 'data-reveal': true },
      h('div', { class: 'calc-progress' }, progressText, h('ol', { class: 'calc-dots' }, dots)),
      panels, error, nav);

    function paint() {
      panels.forEach((panel, i) => { panel.hidden = i !== state.step; });
      dots.forEach((dot, i) => {
        dot.classList.toggle('is-done', i < state.step);
        if (i === state.step) dot.setAttribute('aria-current', 'step');
        else dot.removeAttribute('aria-current');
      });
      progressText.textContent = `${cfg.stepLabel} ${state.step + 1} ${cfg.of} ${panels.length}`;
      error.textContent = '';
      back.hidden = state.step === 0;
      nav.hidden = state.step === panels.length - 1;
    }

    function go(step) {
      state = { ...state, step };
      if (step === panels.length - 1) result.replaceChildren(...calcResult(state, restart));
      paint();
      panels[step].querySelector('legend, .calc-result-title').focus({ preventScroll: true });
      if (form.getBoundingClientRect().top < 0) scrollToElement(form);
    }

    function restart() {
      form.reset();
      state = initial;
      go(0);
    }

    form.addEventListener('change', () => {
      const picked = form.querySelector('input[name="car-class"]:checked');
      state = {
        ...state,
        classId: picked ? picked.value : null,
        serviceIds: [...form.querySelectorAll('input[name="calc-service"]:checked')].map((i) => i.value),
      };
      error.textContent = '';
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.step === 0 && !state.classId) { error.textContent = cfg.errorClass; return; }
      if (state.step === 1 && !state.serviceIds.length) { error.textContent = cfg.errorServices; return; }
      if (state.step < panels.length - 1) go(state.step + 1);
    });

    paint();
    root.append(h('div', { class: 'container' }, sectionHead(cfg, root.id, cfg.lead), form));
  }

  function renderProcess(root) {
    root.append(h('div', { class: 'container' },
      sectionHead(C.process, root.id),
      h('ol', { class: 'steps' }, C.process.steps.map((step, i) =>
        h('li', { class: 'step', 'data-reveal': true },
          h('span', { class: 'step-num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
          h('h3', {}, step.title),
          h('p', {}, step.text))))));
  }

  function buildCompare(cfg) {
    const box = h('div', { class: 'compare' });
    const range = h('input', {
      type: 'range', min: '0', max: '100', value: '50', class: 'compare-range', 'aria-label': cfg.sliderLabel,
      oninput: (event) => box.style.setProperty('--pos', `${event.target.value}%`),
    });
    box.append(
      picture(cfg.after.image, cfg.after.alt, 1200, 750, 'compare-after'),
      picture(cfg.before.image, cfg.before.alt, 1200, 750, 'compare-before'),
      h('span', { class: 'compare-tag compare-tag--before', 'aria-hidden': 'true' }, cfg.beforeLabel),
      h('span', { class: 'compare-tag compare-tag--after', 'aria-hidden': 'true' }, cfg.afterLabel),
      h('span', { class: 'compare-line', 'aria-hidden': 'true' }, icon('arrows', 'compare-knob')),
      range);
    return h('figure', { class: 'compare-wrap', 'data-reveal': true }, box,
      h('figcaption', {}, h('strong', {}, cfg.title), h('span', {}, cfg.hint)));
  }

  function renderWorks(root) {
    const cfg = C.works;
    root.append(h('div', { class: 'container' },
      sectionHead(cfg, root.id, cfg.lead),
      buildCompare(cfg.compare),
      h('ul', { class: 'gallery' }, cfg.items.map((item) =>
        h('li', { class: 'work', 'data-reveal': true },
          h('figure', {}, picture(item.image, item.alt, 800, 600), h('figcaption', {}, item.title)))))));
  }

  function renderReviews(root) {
    const cfg = C.reviews;
    root.append(h('div', { class: 'container' },
      sectionHead(cfg, root.id, cfg.note),
      h('ul', { class: 'reviews-list' }, cfg.items.map((r) =>
        h('li', { class: 'review', 'data-reveal': true },
          h('p', { class: 'stars', role: 'img', 'aria-label': cfg.ratingLabel.replace('{n}', r.rating) },
            Array.from({ length: r.rating }, () => icon('star', 'star'))),
          h('blockquote', {}, h('p', {}, r.text)),
          h('p', { class: 'review-author' }, h('strong', {}, r.name), h('span', {}, r.car)))))));
  }

  // Если список прокручивается по горизонтали, он должен быть доступен с клавиатуры
  function initScrollers() {
    document.querySelectorAll('.reviews-list').forEach((list) => {
      const update = () => {
        if (list.scrollWidth > list.clientWidth + 1) list.setAttribute('tabindex', '0');
        else list.removeAttribute('tabindex');
      };
      update();
      window.addEventListener('resize', update);
    });
  }

  function renderTeam(root) {
    const cfg = C.team;
    root.append(h('div', { class: 'container' },
      sectionHead(cfg, root.id),
      h('ul', { class: 'team-list' }, cfg.items.map((m) =>
        h('li', { class: 'member', 'data-reveal': true },
          picture(m.image, `${m.name}, ${m.role.toLowerCase()}`, 600, 750),
          h('div', { class: 'member-info' },
            h('h3', {}, m.name),
            h('p', { class: 'member-role' }, m.role),
            h('p', { class: 'member-exp' }, `${cfg.experienceLabel}: ${m.experience}`)))))));
  }

  function faqItem(item, i) {
    const panelId = `faq-panel-${i}`;
    const buttonId = `faq-button-${i}`;
    const button = h('button', { type: 'button', class: 'faq-button', id: buttonId, 'aria-expanded': 'false', 'aria-controls': panelId },
      h('span', {}, item.q), h('span', { class: 'faq-sign', 'aria-hidden': 'true' }));
    const wrap = h('div', { class: 'faq-item', 'data-reveal': true },
      h('h3', {}, button),
      h('div', { class: 'faq-panel', id: panelId, role: 'region', 'aria-labelledby': buttonId },
        h('div', { class: 'faq-panel-inner' }, h('p', {}, item.a))));
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      wrap.classList.toggle('is-open', open);
    });
    return wrap;
  }

  function renderFaq(root) {
    root.append(h('div', { class: 'container' }, sectionHead(C.faq, root.id), h('div', { class: 'faq-list' }, C.faq.items.map(faqItem))));
  }

  /* ---------- Форма ---------- */

  // Возвращает 10 цифр номера без кода страны
  function phoneDigits(value) {
    const all = value.replace(/\D/g, '');
    const hasPrefix = value.trim().startsWith('+7') || /^[78]/.test(all);
    return { national: (hasPrefix ? all.slice(1) : all).slice(0, 10), touched: all.length > 0 };
  }

  function formatPhone(value) {
    const { national: d, touched } = phoneDigits(value);
    if (!touched) return '';
    const parts = [
      '+7',
      d.length ? ` (${d.slice(0, 3)}` : '',
      d.length > 3 ? `) ${d.slice(3, 6)}` : '',
      d.length > 6 ? `-${d.slice(6, 8)}` : '',
      d.length > 8 ? `-${d.slice(8, 10)}` : '',
    ];
    return parts.join('');
  }

  const isValidPhone = (value) => /^[3489]\d{9}$/.test(phoneDigits(value).national);

  // Маска +7 с сохранением позиции курсора при правке в середине номера
  function applyMask(input) {
    const caret = input.selectionStart;
    const atEnd = caret === input.value.length;
    const digitsBefore = input.value.slice(0, caret).replace(/\D/g, '').length;
    input.value = formatPhone(input.value);
    if (atEnd) return;
    let position = 0;
    for (let seen = 0; position < input.value.length && seen < digitsBefore; position += 1) {
      if (/\d/.test(input.value[position])) seen += 1;
    }
    input.setSelectionRange(position, position);
  }

  function field(id, label, control, note) {
    return h('div', { class: `field field--${id}` },
      h('label', { for: id }, label, note ? h('span', { class: 'field-note' }, ` — ${note}`) : null),
      control,
      h('p', { class: 'field-error', id: `${id}-error` }));
  }

  function setError(control, message) {
    const errorEl = document.getElementById(`${control.id}-error`);
    errorEl.textContent = message;
    control.setAttribute('aria-invalid', String(Boolean(message)));
    if (message) control.setAttribute('aria-describedby', errorEl.id);
    else control.removeAttribute('aria-describedby');
  }

  function formControls() {
    const cfg = C.form;
    return {
      name: h('input', { id: 'f-name', name: 'name', type: 'text', autocomplete: 'name', placeholder: cfg.namePlaceholder, required: true, maxlength: '60' }),
      phone: h('input', { id: 'f-phone', name: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: cfg.phonePlaceholder, required: true }),
      car: h('input', { id: 'f-car', name: 'car', type: 'text', placeholder: cfg.carPlaceholder, maxlength: '80' }),
      service: h('select', { id: 'f-service', name: 'service' },
        h('option', { value: '' }, cfg.serviceEmpty),
        C.services.items.map((s) => h('option', { value: s.name }, s.name)),
        h('option', { value: cfg.serviceMany }, cfg.serviceMany),
        h('option', { value: cfg.serviceOther }, cfg.serviceOther)),
      time: h('select', { id: 'f-time', name: 'time' }, cfg.times.map((t) => h('option', { value: t }, t))),
      comment: h('textarea', { id: 'f-comment', name: 'comment', rows: '4', placeholder: cfg.commentPlaceholder, maxlength: '1000' }),
    };
  }

  function calcAttachment() {
    const input = h('input', { type: 'hidden', name: 'calculation' });
    const text = h('p', {});
    const set = (value) => {
      input.value = value;
      text.textContent = value;
      box.hidden = !value;
    };
    const box = h('div', { class: 'form-calc', hidden: true },
      h('strong', {}, C.form.calcTitle), text,
      h('button', { type: 'button', class: 'link-button', onclick: () => set('') }, C.form.calcRemove));
    return { input, box, set };
  }

  // Netlify Forms: поля должны совпадать со скрытой формой name="zapis" в HTML
  async function postForm(form) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    try {
      const response = await fetch(window.location.pathname, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    } finally {
      clearTimeout(timer);
    }
  }

  function renderForm(root) {
    const cfg = C.form;
    const controls = formControls();
    const { name, phone, service } = controls;
    const calc = calcAttachment();
    const submit = h('button', { type: 'submit', class: 'btn btn--primary form-submit' }, cfg.submit);
    const failure = h('div', { class: 'form-failure', role: 'alert' });
    const success = h('div', { class: 'form-success', role: 'status', tabindex: '-1' });

    const form = h('form', { class: 'form', name: 'zapis', method: 'POST', 'data-netlify': 'true', 'netlify-honeypot': 'bot-field', novalidate: true, 'data-reveal': true },
      h('input', { type: 'hidden', name: 'form-name', value: 'zapis' }),
      h('input', { type: 'hidden', name: 'design', value: document.body.dataset.variant || '' }),
      calc.input,
      h('p', { class: 'honeypot', 'aria-hidden': 'true' }, h('label', {}, 'Не заполняйте это поле', h('input', { name: 'bot-field', tabindex: '-1', autocomplete: 'off' }))),
      calc.box,
      field('f-name', cfg.name, name),
      field('f-phone', cfg.phone, phone),
      field('f-car', cfg.car, controls.car, cfg.optional),
      field('f-service', cfg.service, service),
      field('f-time', cfg.time, controls.time),
      field('f-comment', cfg.comment, controls.comment, cfg.optional),
      failure, submit);

    phone.addEventListener('input', () => { applyMask(phone); if (isValidPhone(phone.value)) setError(phone, ''); });
    name.addEventListener('input', () => { if (name.value.trim()) setError(name, ''); });

    function validate() {
      setError(name, name.value.trim() ? '' : cfg.errorName);
      setError(phone, isValidPhone(phone.value) ? '' : cfg.errorPhone);
      return [name, phone].find((c) => c.getAttribute('aria-invalid') === 'true');
    }

    function showForm() {
      success.replaceChildren();
      form.hidden = false;
    }

    function showSuccess() {
      success.replaceChildren(
        icon('check', 'success-icon'),
        h('p', {}, cfg.success),
        h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => { showForm(); name.focus(); } }, cfg.again));
      form.reset();
      calc.set('');
      form.hidden = true;
      success.focus({ preventScroll: true });
      scrollToElement(root);
    }

    function showFailure() {
      failure.replaceChildren(h('p', {}, cfg.error), h('a', { href: C.contacts.phoneHref, class: 'form-failure-phone' }, C.contacts.phone));
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      failure.replaceChildren();
      const invalid = validate();
      if (invalid) { invalid.focus(); return; }
      submit.disabled = true;
      submit.textContent = cfg.sending;
      try {
        await postForm(form);
        showSuccess();
      } catch (error) {
        console.error('Не удалось отправить заявку:', error);
        showFailure();
      } finally {
        submit.disabled = false;
        submit.textContent = cfg.submit;
      }
    });

    document.addEventListener('reng:prefill', (event) => {
      const { serviceId, calc: summary } = event.detail;
      const found = C.services.items.find((s) => s.id === serviceId);
      showForm();
      service.value = found ? found.name : cfg.serviceMany;
      calc.set(summary || '');
      scrollToElement(root);
      root.querySelector('.section-title').focus({ preventScroll: true });
    });

    root.append(h('div', { class: 'container form-layout' },
      sectionHead(cfg, root.id, cfg.lead),
      h('div', { class: 'form-box' }, form, success)));
  }

  /* ---------- Контакты и футер ---------- */

  function renderContacts(root) {
    const cfg = C.contactsSection;
    const info = C.contacts;
    const query = encodeURIComponent(cfg.mapQuery);
    const row = (label, value) => h('div', { class: 'contact-row' }, h('dt', {}, label), h('dd', {}, value));
    root.append(h('div', { class: 'container' },
      sectionHead(cfg, root.id),
      h('div', { class: 'contacts-grid' },
        h('div', { class: 'contacts-info', 'data-reveal': true },
          h('dl', {},
            row(cfg.addressLabel, `${info.city}, ${info.address}`),
            row(cfg.phoneLabel, h('a', { href: info.phoneHref }, info.phone)),
            row(cfg.hoursLabel, info.hours)),
          h('div', { class: 'contacts-actions' },
            h('a', { class: 'btn btn--primary', href: info.whatsapp, target: '_blank', rel: 'noopener' }, cfg.whatsapp),
            h('a', { class: 'btn btn--ghost', href: info.phoneHref, 'data-call': 'duplicate' }, C.ui.call))),
        h('div', { class: 'map-wrap', 'data-reveal': true },
          h('div', { class: 'map' },
            h('p', { class: 'map-fallback' }, cfg.mapFallback),
            h('iframe', { src: `https://yandex.ru/map-widget/v1/?text=${query}&z=16`, title: cfg.mapTitle, loading: 'lazy', allowfullscreen: true })),
          h('a', { class: 'map-link', href: `https://yandex.ru/maps/?text=${query}`, target: '_blank', rel: 'noopener' }, cfg.route)))));
  }

  function renderFooter(root) {
    const info = C.contacts;
    root.append(h('div', { class: 'container footer-grid' },
      h('p', { class: 'footer-logo' }, info.logo),
      h('address', {},
        h('span', {}, `${info.city}, ${info.address}`),
        h('a', { href: info.phoneHref }, info.phone),
        h('span', {}, info.hours)),
      h('p', { class: 'footer-note' }, C.footer.note)));
  }

  function renderPicker(root) {
    root.querySelectorAll('[data-design]').forEach((card, i) => {
      const design = C.picker.designs[i];
      if (!design) return;
      card.querySelector('a').setAttribute('href', design.href);
      const img = card.querySelector('img');
      img.setAttribute('src', asset(design.image));
      img.setAttribute('alt', design.alt);
      ['letter', 'name', 'text'].forEach((key) => { card.querySelector(`[data-key="${key}"]`).textContent = design[key]; });
    });
  }

  const RENDERERS = {
    advantages: renderAdvantages,
    services: renderServices,
    calculator: renderCalculator,
    process: renderProcess,
    works: renderWorks,
    reviews: renderReviews,
    team: renderTeam,
    faq: renderFaq,
    form: renderForm,
    contacts: renderContacts,
    footer: renderFooter,
    picker: renderPicker,
  };

  /* ---------- Меню, появление, нижняя панель ---------- */

  function initMenu() {
    const toggle = document.querySelector('[data-menu-open]');
    const menu = document.getElementById('menu');
    if (!toggle || !menu) return;
    const root = document.documentElement;
    const outside = () => document.querySelectorAll('[data-banner], .logo, .header-call, .burger, main, footer, .mobile-bar');

    function setOpen(open) {
      root.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      outside().forEach((el) => { el.inert = open; });
    }

    const closeAndRestore = () => { setOpen(false); toggle.focus(); };

    toggle.addEventListener('click', () => {
      setOpen(true);
      menu.querySelector('[data-menu-close]').focus({ preventScroll: true });
    });
    menu.querySelector('[data-menu-close]').addEventListener('click', closeAndRestore);
    menu.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && root.classList.contains('menu-open')) closeAndRestore();
    });
    window.matchMedia(DESKTOP_QUERY).addEventListener('change', () => setOpen(false));
  }

  function initReveal() {
    if (REDUCED || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
        entry.target.style.setProperty('--delay', `${Math.min(i, 5) * 70}ms`);
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('[data-reveal]').forEach((el) => {
      el.classList.add('reveal');
      observer.observe(el);
    });
  }

  // Прячем нижнюю панель, пока открыта клавиатура
  function initMobileBar() {
    const bar = document.querySelector('.mobile-bar');
    if (!bar) return;
    const typing = 'input:not([type="radio"]):not([type="checkbox"]):not([type="range"]), textarea';
    document.addEventListener('focusin', (event) => bar.classList.toggle('is-hidden', event.target.matches(typing)));
    document.addEventListener('focusout', () => bar.classList.remove('is-hidden'));
  }

  /* ---------- Кнопки «Позвонить»: на компьютере ведут в WhatsApp ---------- */

  const MOUSE_QUERY = '(hover: hover) and (pointer: fine)';

  function isDesktop() {
    const ua = navigator.userAgent;
    const isMobileUa = /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle|Opera Mini|IEMobile/i.test(ua);
    // iPad с iPadOS представляется как Mac, отличаем его по сенсорному экрану
    const isIpad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    return window.matchMedia(MOUSE_QUERY).matches && !isMobileUa && !isIpad;
  }

  function applyCallMode() {
    const desktop = isDesktop();
    document.querySelectorAll('[data-call]').forEach((el) => {
      const label = el.querySelector('span') || el;
      label.textContent = desktop ? C.ui.callDesktop : C.ui.call;
      el.setAttribute('href', desktop ? C.contacts.whatsapp : C.contacts.phoneHref);
      if (desktop) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener');
      } else {
        el.removeAttribute('target');
        el.removeAttribute('rel');
      }
      // Рядом уже есть кнопка WhatsApp, вторую такую же не показываем
      if (el.dataset.call === 'duplicate') el.hidden = desktop;
    });
  }

  function initCallButtons() {
    applyCallMode();
    window.matchMedia(MOUSE_QUERY).addEventListener('change', applyCallMode);
  }

  function init() {
    bindStatic();
    document.querySelectorAll('[data-render]').forEach((root) => {
      const render = RENDERERS[root.dataset.render];
      if (!render) return;
      try {
        render(root);
      } catch (error) {
        console.error(`Секция «${root.dataset.render}» не отрисована:`, error);
      }
    });
    initMenu();
    initReveal();
    initMobileBar();
    initScrollers();
    initCallButtons();
    // Ссылка вида /navy/#zapis: после отрисовки секций повторяем прокрутку
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView();
  }

  init();
})();
