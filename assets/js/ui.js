/* Helper tampilan bersama: template aman (auto-escape), ikon, format, toast, formulir. */
(function () {
  'use strict';
  const SA = window.SA;

  class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
  const esc = (v) => String(v).replace(/[&<>"'`]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
  const out = (v) => {
    if (v instanceof Safe) return v.s;
    if (Array.isArray(v)) return v.map(out).join('');
    if (v === null || v === undefined || v === false) return '';
    return esc(v);
  };
  const html = (strings, ...values) =>
    new Safe(strings.reduce((acc, s, i) => acc + s + (i < values.length ? out(values[i]) : ''), ''));
  const render = (el, content) => { el.innerHTML = out(content); };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const money = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
  const date = (v) => new Date(v).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  const ICONS = {
    arrow: '<path d="M5 12h14M14 7l5 5-5 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    bag: '<path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
    heart: '<path d="M20.8 5.8c-2-2.2-5.3-1.9-7.1.4L12 8.3l-1.7-2.1C8.5 3.9 5.2 3.6 3.2 5.8c-2 2.2-1.5 5.7.6 7.7L12 21l8.2-7.5c2.1-2 2.6-5.5.6-7.7Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    box: '<path d="m4 7 8-4 8 4-8 4-8-4Z"/><path d="M4 7v10l8 4 8-4V7M12 11v10"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m4 7 8 7 8-7"/>'
  };
  const icon = (name, size) => {
    const sz = Number(size) || 18;
    const p = ICONS[name] || '';
    return new Safe(`<svg class="icon" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`);
  };

  let toastTimer;
  function toast(message, link) {
    const box = $('#toast');
    render(box, html`<span>${message}</span>${link ? html`<a href="${link.href}">${link.label}</a>` : ''}`);
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('show'), 4200);
  }

  /* Tampilkan pesan kesalahan di bawah setiap field dan fokus ke yang pertama. */
  function showErrors(form, errors) {
    $$('.field-error[id^="err-"]', form).forEach((n) => n.remove());
    $$('[aria-invalid]', form).forEach((n) => { n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby'); });
    let first = null;
    Object.entries(errors).forEach(([name, message]) => {
      const input = form.elements[name];
      const el = input && !input.tagName ? input[0] : input;
      if (!el) return;
      const id = 'err-' + name;
      const p = document.createElement('p');
      p.className = 'field-error'; p.id = id; p.textContent = message;
      (el.closest('.field') || el.parentElement).appendChild(p);
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', id);
      first = first || el;
    });
    if (first) first.focus();
  }

  const formData = (form) => Object.fromEntries(new FormData(form).entries());

  function field(label, name, value, opts) {
    const o = opts || {};
    const id = o.id || 'f-' + name;
    const attrs = html`id="${id}" name="${name}" ${o.required ? new Safe('required') : ''} ${o.autocomplete ? html`autocomplete="${o.autocomplete}"` : ''}`;
    let control;
    if (o.type === 'textarea') control = html`<textarea ${attrs} rows="${o.rows || 4}" placeholder="${o.placeholder || ''}">${value ?? ''}</textarea>`;
    else if (o.type === 'select') control = html`<select ${attrs}>${o.options.map(([v, l]) => html`<option value="${v}" ${v === value ? new Safe('selected') : ''}>${l}</option>`)}</select>`;
    else control = html`<input ${attrs} type="${o.type || 'text'}" value="${value ?? ''}" ${o.min !== undefined ? html`min="${o.min}"` : ''} ${o.inputmode ? html`inputmode="${o.inputmode}"` : ''} ${o.placeholder ? html`placeholder="${o.placeholder}"` : ''}>`;
    return html`<div class="field ${o.wide ? 'wide' : ''}"><label for="${id}">${label}</label>${control}${o.hint ? html`<small>${o.hint}</small>` : ''}</div>`;
  }

  const logo = (cls) => {
    const s = SA.store.get().settings;
    return html`<img class="${cls}" src="${SA.store.safeImage(s.logo) || SA.store.DEFAULT_LOGO}" alt="${s.storeName} — ${s.tagline}">`;
  };

  /* Paragraf & subjudul "## " dari teks biasa; HTML dari pengguna tidak pernah dijalankan. */
  const prose = (body) => String(body).split(/\n+/).filter((l) => l.trim()).map((line) =>
    line.startsWith('## ') ? html`<h2>${line.slice(3)}</h2>` : html`<p>${line}</p>`);

  SA.ui = { html, raw: (s) => new Safe(s), render, esc, $, $$, money, date, icon, toast, showErrors, formData, field, logo, prose };
})();
