/* Router berbasis hash, header/footer, pencarian, dan sinkronisasi data. */
(function () {
  'use strict';
  const SA = window.SA;
  const { html, render, $, $$, money, toast, showErrors } = SA.ui;
  const S = SA.store;
  const view = $('#view');
  let cleanup = null;
  let lastPath = null;

  function parse() {
    const hash = location.hash.replace(/^#\/?/, '');
    const [path, qs] = hash.split('?');
    let parts = path.split('/').filter(Boolean);
    try { parts = parts.map(decodeURIComponent); } catch (e) { parts = ['404']; }
    return { path: parts.join('/'), parts, query: Object.fromEntries(new URLSearchParams(qs || '')) };
  }

  let revealObserver = null;
  function observeReveals() {
    if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return;
    const blocks = $$('.intro, .story-split, .collection-band, .collections-band, .home-journal, .values, .quotes, .shop-heading, .about-hero, .manifesto, .about-cards, .featured-story, .contact-page', view);
    const items = $$('.product-card, .depts .dept, .collections li, .posts .post, .values > div, .story-row', view);
    items.forEach((el, i) => el.style.setProperty('--delay', `${(i % 4) * 70}ms`));
    const targets = [...blocks, ...items];
    const vh = window.innerHeight || 800;
    revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        obs.unobserve(e.target);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
    targets.forEach((el) => {
      const top = el.getBoundingClientRect().top;
      if (top < vh * 0.96) return;
      el.classList.add('sa-reveal');
      revealObserver.observe(el);
    });
  }

  function route() {
    const r = parse();
    const navigated = r.path !== lastPath;
    const focusKey = !navigated && document.activeElement?.dataset?.focus;
    const scroll = window.scrollY;
    if (typeof cleanup === 'function') cleanup();
    const key = r.parts[0] || '';
    const page = (Object.prototype.hasOwnProperty.call(SA.views, key) ? SA.views[key] : SA.pages.notFound)(r);
    render(view, page.body);
    cleanup = page.mount ? page.mount() : null;
    const s = S.get().settings;
    document.title = page.title ? `${page.title} | ${s.storeName}` : `${s.storeName} — ${s.tagline}`;
    $$('#nav a').forEach((a) => a.setAttribute('aria-current', a.getAttribute('href') === '#/' + key ? 'page' : 'false'));
    if (navigated) {
      closeMenu();
      if ($('#search').open) $('#search').close();
      window.scrollTo(0, 0);
      view.classList.remove('sa-enter');
      void view.offsetWidth;
      view.classList.add('sa-enter');
      observeReveals();
      if (lastPath !== null) $('h1', view)?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, scroll);
      if (focusKey) $(`[data-focus="${CSS.escape(focusKey)}"]`, view)?.focus({ preventScroll: true });
    }
    lastPath = r.path;
  }

  /* ---------- Shell ---------- */
  function chrome() {
    const s = S.get().settings;
    const customLogo = S.safeImage(s.logo);
    $$('[data-logo]').forEach((img) => {
      img.src = customLogo || S.DEFAULT_LOGO;
      img.alt = `${s.storeName} — ${s.tagline}`;
      img.hidden = !customLogo;
    });
    $$('[data-brand-name]').forEach((el) => {
      el.textContent = s.storeName;
      if (el.closest('.site-header')) el.hidden = !!customLogo;
    });
    $$('[data-brand-tag]').forEach((el) => {
      el.textContent = s.tagline;
      if (el.closest('.site-header')) el.hidden = !!customLogo;
    });
    $('#announce').textContent = s.announcement;
    $('#announce').hidden = !s.announcement;
    $('#foot-name').textContent = `${s.storeName} — ${s.tagline}`;
  }

  function badges() {
    const counts = { bag: SA.cart.count(), wishlist: SA.wishlist.products().length };
    Object.entries(counts).forEach(([key, n]) => {
      const badge = $(`[data-count="${key}"]`);
      if (!badge) return;
      badge.textContent = n; badge.hidden = !n;
      badge.closest('a').setAttribute('aria-label', `${key === 'bag' ? 'Shopping bag' : 'Wishlist'}, ${n} item`);
    });
  }

  function openMenu() {
    const drawer = $('#mobile-menu');
    if (drawer) { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); }
    $('#menu').setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    const drawer = $('#mobile-menu');
    if (drawer) { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
    $('#menu').setAttribute('aria-expanded', 'false');
  }

  /* ---------- Pencarian ---------- */
  function searchResults(term) {
    const t = term.trim().toLowerCase();
    if (!t) return html`<p class="note">Ketik nama produk, warna, atau topik artikel.</p>`;
    const products = SA.pages.published().filter((p) => [p.name, p.material, ...p.colors.map((c) => c.name)].join(' ').toLowerCase().includes(t));
    const articles = SA.pages.posts().filter((a) => (a.title + ' ' + a.excerpt + ' ' + a.category).toLowerCase().includes(t));
    if (!products.length && !articles.length) return html`<p>Tidak ada hasil untuk “${term}”. Coba kata lain.</p>`;
    return html`<ul>${products.slice(0, 6).map((p) => html`<li><a href="${SA.pages.productUrl(p)}"><img src="${SA.productImages(p)[0]}" alt=""><span>${p.name}<small>${money(p.price)}</small></span></a></li>`)}
      ${articles.slice(0, 3).map((a) => html`<li><a href="${'#/journal/' + a.slug}"><span>${a.title}<small>Artikel Journal</small></span></a></li>`)}</ul>
      ${products.length ? html`<a class="btn small" href="${'#/shop?q=' + encodeURIComponent(term.trim())}">Lihat ${products.length} produk di Shop</a>` : ''}`;
  }

  $('#open-search').addEventListener('click', () => {
    closeMenu();
    $('#search').showModal();
    $('#search-input').value = '';
    render($('#search-results'), searchResults(''));
    $('#search-input').focus();
  });
  $('#search-input').addEventListener('input', (e) => render($('#search-results'), searchResults(e.target.value)));
  $('#search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const term = $('#search-input').value.trim();
    $('#search').close();
    location.hash = '#/shop' + (term ? '?q=' + encodeURIComponent(term) : '');
    if (lastPath === 'shop') route();
  });
  $('#close-search').addEventListener('click', () => $('#search').close());
  $('#search').addEventListener('click', (e) => { if (e.target.closest('a')) $('#search').close(); });

  $('#menu').addEventListener('click', openMenu);
  $('#close-menu')?.addEventListener('click', closeMenu);
  $('#mobile-menu')?.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  $('.skip').addEventListener('click', (e) => { e.preventDefault(); view.focus(); });

  $('#newsletter').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email = form.elements.email.value.trim();
    const ok = S.isEmail(email);
    showErrors(form, ok ? {} : { email: 'Isi email yang valid.' });
    $('#newsletter-done').textContent = ok ? 'Simulasi berhasil. Email Anda tidak dikirim atau disimpan.' : '';
    if (ok) form.reset();
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    if (b.dataset.action === 'print') window.print();
    if (b.dataset.action === 'wish') {
      try { toast(SA.wishlist.toggle(b.dataset.id) ? 'Disimpan ke wishlist.' : 'Dihapus dari wishlist.'); }
      catch (err) { toast(err.message); }
    }
  });

  /* ---------- Sinkronisasi ---------- */
  S.onChange((key) => {
    badges();
    const page = parse().parts[0] || '';
    if (key === S.WISH) {
      $$('[data-action="wish"]').forEach((b) => b.setAttribute('aria-pressed', String(SA.wishlist.has(b.dataset.id))));
      if (page === 'wishlist') route();
      return;
    }
    if (key === S.KEY) chrome();
    if (page === 'contact') return;
    if (key === S.CART && !['bag', 'product', 'checkout'].includes(page)) return;
    route();
  });
  window.addEventListener('hashchange', route);

  if (!S.persistent) $('#storage-warning').hidden = false;
  chrome();
  badges();
  route();
})();
