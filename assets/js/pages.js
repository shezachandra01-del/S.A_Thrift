/* Halaman publik. Setiap view mengembalikan { title, body, mount? }. */
(function () {
  'use strict';
  const SA = window.SA;
  const { html, raw, render, $, $$, money, date, icon, toast, showErrors, formData, field, logo, prose } = SA.ui;
  const S = SA.store;

  const db = () => S.get();
  const published = () => db().products.filter((p) => p.status === 'published').sort((a, b) => b.createdAt - a.createdAt);
  const posts = () => db().articles.filter((a) => a.status === 'published').sort((a, b) => b.date.localeCompare(a.date));
  const category = (id) => db().categories.find((c) => c.id === id) || { name: '', group: 'apparel' };
  const stockOf = (p) => p.variants.reduce((n, v) => n + v.stock, 0);
  const productUrl = (p) => '#/product/' + p.slug;
  const inDept = (p, dept) => {
    const acc = category(p.categoryId).group === 'accessories';
    if (dept === 'accessories') return acc;
    return !acc && (p.gender === dept || p.gender === 'unisex');
  };
  const articleImage = (a) => S.safeImage(a.image) || SA.art(a.art, a.hex, 0);

  const wishButton = (p, withText) => {
    const on = SA.wishlist.has(p.id);
    return html`<button type="button" class="${withText ? 'wishlist-large' : 'wish'}" data-action="wish" data-id="${p.id}" data-focus="wish-${p.id}" aria-pressed="${String(on)}" aria-label="${'Wishlist: ' + p.name}">${icon('heart', 18)}${withText ? html`<span>Wishlist</span>` : ''}</button>`;
  };
  const price = (p) => html`${money(p.price)}${p.compareAt > p.price ? html` <s><span class="sr">harga sebelumnya </span>${money(p.compareAt)}</s>` : ''}`;

  function card(p) {
    const img = SA.productImages(p)[0];
    const sold = stockOf(p) === 0;
    return html`<article class="product-card">
      <a class="product-image" href="${productUrl(p)}">
        ${sold ? html`<span class="product-badge">Stok habis</span>` : p.compareAt > p.price ? html`<span class="product-badge sale">Sale</span>` : ''}
        <img src="${img}" alt="${p.name}" loading="lazy" width="400" height="500">
        <span class="quick-view">Lihat detail</span>
      </a>
      ${wishButton(p)}
      <div class="product-info">
        <div>
          <h3><a href="${productUrl(p)}">${p.name}</a></h3>
          <div class="sub-row">
            <span class="dots" role="img" aria-label="${'Warna: ' + p.colors.map((c) => c.name).join(', ')}">${p.colors.map((c) => html`<i style="background:${S.safeHex(c.hex)}"></i>`)}</span>
            <span>${p.colors.map((c) => c.name).slice(0, 2).join(' · ')}</span>
          </div>
        </div>
        <span class="price">${price(p)}</span>
      </div>
    </article>`;
  }

  const grid = (list, cls) => html`<div class="product-grid ${cls || ''}">${list.map(card)}</div>`;
  const empty = (title, text, href, label) => html`<div class="empty">${icon('bag', 34)}<h2>${title}</h2><p>${text}</p><a class="btn" href="${href}">${label} ${icon('arrow', 16)}</a></div>`;

  const articleCard = (a) => html`<article class="post">
    <a class="post-img" href="${'#/journal/' + a.slug}" tabindex="-1" aria-hidden="true"><img src="${articleImage(a)}" alt="" loading="lazy" width="400" height="300"></a>
    <p class="meta">${a.category} · ${date(a.date)}</p>
    <h3><a href="${'#/journal/' + a.slug}">${a.title}</a></h3>
    <p>${a.excerpt}</p>
  </article>`;

  const sectionHead = (eyebrow, title, action, to) => html`<div class="section-head">
    <div><p class="eyebrow">${eyebrow}</p><h2>${title}</h2></div>
    ${action ? html`<a class="text-link" href="${to || '#/shop'}">${action} ${icon('arrow', 16)}</a>` : ''}
  </div>`;

  /* ---------- Home ---------- */
  function home() {
    const s = db().settings;
    const all = published();
    const featured = (all.filter((p) => p.featured).length ? all.filter((p) => p.featured) : all).slice(0, 4);
    const depts = [
      ['women', 'Women', 'assets/images/look-slip.png'],
      ['men', 'Men', 'assets/images/look-blazer.png'],
      ['accessories', 'Accessories', 'assets/images/still-bag.png']
    ];
    return {
      title: '',
      body: html`
      <section class="hero">
        <img src="assets/images/hero.png" alt="${s.storeName + ' — ' + s.tagline}">
        <div class="hero-drape" id="drape" aria-hidden="true"></div>
        <div class="hero-copy">
          <p class="eyebrow">ATELIER NO. 04 · 2026</p>
          <h1 tabindex="-1">${s.heroTitle}</h1>
          <p>${s.heroText}</p>
          <div class="actions">
            <a class="btn light" href="#/shop">Jelajahi koleksi ${icon('arrow', 16)}</a>
            <a class="btn light" href="#/journal">Baca Journal</a>
          </div>
        </div>
        <span class="hero-index">01 / 04</span>
      </section>

      <section class="intro">
        <p class="eyebrow">THE S.A. PERSPECTIVE</p>
        <h2>Dirancang untuk menemukan<br>keindahan di ruang <em>tenang.</em></h2>
        <p>Busana yang mempertemukan desain terukur dengan kenyamanan sehari-hari — ekspresif, penuh intensi, dan bertahan melampaui satu musim.</p>
      </section>

      <section class="product-section">
        ${sectionHead('PILIHAN TERKINI', 'Pilihan untuk dilihat', 'Lihat semua produk', '#/shop')}
        ${featured.length ? grid(featured, 'home-products') : empty('Belum ada produk', 'Produk yang dipublikasikan akan tampil di sini.', '#/about', 'Tentang kami')}
      </section>

      <section class="story-split">
        <div class="story-image"><img src="assets/images/look-blazer.png" alt="Studi dalam bentuk" loading="lazy"></div>
        <div class="story-copy">
          <p class="eyebrow">THE EDIT · 01</p>
          <h2>Studi<br>dalam <em>bentuk.</em></h2>
          <p>Garis arsitektural bertemu gerak kain yang lembut. Menjelajahi ruang antara struktur yang rapi dan kemudahan berpakaian.</p>
          <a class="text-link" href="#/journal">Baca Journal ${icon('arrow', 16)}</a>
        </div>
      </section>

      <section class="collection-band">
        <div>
          <p class="eyebrow">OBJECTS OF DESIRE</p>
          <h2>Esensial,<br>ditinjau ulang.</h2>
          <p class="band-copy">Tas berstruktur, alas kaki kulit, dan pelengkap harian dalam palet hangat yang saling terhubung.</p>
          <a class="btn" href="#/accessories">Jelajahi aksesoris ${icon('arrow', 16)}</a>
        </div>
        <img src="assets/images/still-life.png" alt="Koleksi aksesoris S.A." loading="lazy">
      </section>

      <section class="depts">
        ${depts.map(([k, label, img]) => html`<a class="dept" href="${'#/' + k}"><img src="${img}" alt="${label}" loading="lazy"><span>${label}</span></a>`)}
      </section>

      <section class="collections-band">
        ${sectionHead('KOLEKSI', 'Kurasi musim ini', 'Buka katalog', '#/shop')}
        <ul class="collections">${db().collections.map((c) => html`<li><a href="${'#/shop?col=' + c.id}">
          <span class="swatch-bar" style="background:${S.safeHex(c.hex)}"></span>
          <h3>${c.name}</h3>
          <p>${c.description}</p>
        </a></li>`)}</ul>
      </section>

      <section class="home-journal">
        ${sectionHead('DARI JOURNAL', 'Catatan terbaru', 'Semua artikel', '#/journal')}
        <div class="posts">${posts().slice(0, 3).map(articleCard)}</div>
      </section>

      <section class="values">
        <div><span>01</span><h3>Desain yang terukur</h3><p>Setiap detail memiliki alasan, setiap siluet membawa sudut pandang yang tenang.</p></div>
        <div><span>02</span><h3>Dibuat dengan intensi</h3><p>Produksi dalam jumlah terjaga dengan material yang dipilih untuk bertahan lama.</p></div>
        <div><span>03</span><h3>Melampaui satu musim</h3><p>Potongan yang menyatu dengan isi lemari Anda, bukan sekadar tren sesaat.</p></div>
      </section>

      <section class="quotes" aria-labelledby="q-title">
        <div class="section-head"><h2 id="q-title">Testimoni</h2><span class="demo-label">Demonstrasi, bukan ulasan pelanggan nyata</span></div>
        <div>
          ${[['Potongannya rapi dan tetap nyaman dipakai seharian.', 'Contoh pelanggan A'],
             ['Warnanya mudah dipadukan dengan isi lemari saya.', 'Contoh pelanggan B'],
             ['Pilihan ukuran dan stoknya jelas sebelum checkout.', 'Contoh pelanggan C']]
            .map(([q, who]) => html`<figure><blockquote>“${q}”</blockquote><figcaption>${who} (demonstrasi)</figcaption></figure>`)}
        </div>
      </section>`,
      mount: () => (s.enable3d && SA.hero3d ? SA.hero3d.mount($('#drape')) : undefined)
    };
  }

  /* ---------- Katalog ---------- */
  const TITLES = {
    shop: ['Shop', 'Seluruh koleksi yang tersedia, dirancang untuk ritme keseharian.'],
    women: ['Women', 'Pakaian wanita dan potongan uniseks dengan garis yang lembut.'],
    men: ['Men', 'Pakaian pria dan potongan uniseks berstruktur bersih.'],
    accessories: ['Accessories', 'Tas, sepatu, dan pelengkap esensial.']
  };
  const SORTS = [['featured', 'Unggulan'], ['new', 'Terbaru'], ['low', 'Harga terendah'], ['high', 'Harga tertinggi'], ['name', 'Nama A–Z']];

  function applyFilters(list, q) {
    const term = (q.q || '').trim().toLowerCase();
    const min = Number(q.min) || 0, max = Number(q.max) || Infinity;
    const out = list.filter((p) => {
      if (term) {
        const hay = [p.name, p.description, p.material, category(p.categoryId).name, ...p.colors.map((c) => c.name)].join(' ').toLowerCase();
        if (!term.split(/\s+/).every((t) => hay.includes(t))) return false;
      }
      if (q.cat && p.categoryId !== q.cat) return false;
      if (q.col && p.collectionId !== q.col) return false;
      if (p.price < min || p.price > max) return false;
      if (q.sale && !(p.compareAt > p.price)) return false;
      if (q.size || q.color || q.stock) {
        return p.variants.some((v) => (!q.size || v.size === q.size) && (!q.color || v.color === q.color) && (!q.stock || v.stock > 0));
      }
      return true;
    });
    const sorters = {
      featured: (a, b) => b.featured - a.featured || b.createdAt - a.createdAt,
      new: (a, b) => b.createdAt - a.createdAt,
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
      name: (a, b) => a.name.localeCompare(b.name, 'id')
    };
    return out.sort(sorters[q.sort] || sorters.featured);
  }

  function catalog(route) {
    const dept = route.parts[0];
    const q = route.query;
    const base = dept === 'shop' ? published() : published().filter((p) => inDept(p, dept));
    const uniq = (a) => Array.from(new Set(a));
    const cats = db().categories.filter((c) => base.some((p) => p.categoryId === c.id));
    const opt = (label, name, options) => field(label, name, q[name] || '', { type: 'select', options: [['', 'Semua'], ...options] });
    const [title, intro] = TITLES[dept];
    const active = Object.keys(q).some((k) => !['sort', 'cat'].includes(k) && q[k]);

    const results = () => {
      const list = applyFilters(base, q);
      return html`
        ${list.length ? grid(list, 'shop-grid') : html`<div class="empty">${icon('bag', 34)}<h2>Tidak ada yang cocok</h2><p>Coba kata kunci lain atau kurangi filter yang aktif.</p><button class="btn" type="button" data-reset>Hapus semua filter</button></div>`}`;
    };
    const countText = () => `${applyFilters(base, q).length} produk`;

    return {
      title,
      body: html`<div class="page-shell shop-page">
        <div class="shop-heading">
          <div><p class="eyebrow">${dept === 'shop' ? 'COLLECTION' : dept.toUpperCase()} · 2026</p><h1 tabindex="-1">${title}</h1></div>
          <p>${intro}</p>
        </div>
        <div class="category-scroll" role="tablist" aria-label="Kategori">
          <button type="button" class="${!q.cat ? 'active' : ''}" data-cat="">Semua</button>
          ${cats.map((c) => html`<button type="button" class="${q.cat === c.id ? 'active' : ''}" data-cat="${c.id}">${c.name}</button>`)}
        </div>
        <div class="shop-tools">
          <span class="count" role="status">${countText()}</span>
          <div>
            <button type="button" id="toggle-filters" aria-expanded="${String(active)}">Filter ${icon('plus', 15)}</button>
            <label>Urutkan:
              <select id="sort-bar" aria-label="Urutkan produk">
                ${SORTS.map(([v, l]) => html`<option value="${v}" ${(q.sort || 'featured') === v ? raw('selected') : ''}>${l}</option>`)}
              </select>
            </label>
          </div>
        </div>
        <div class="filter-panel" id="filter-panel" ${active ? '' : raw('hidden')}>
          <form id="filters" novalidate>
            ${field('Cari produk', 'q', q.q || '', { type: 'search', placeholder: 'Nama, bahan, warna…' })}
            ${field('Urutkan', 'sort', q.sort || 'featured', { type: 'select', options: SORTS })}
            ${opt('Kategori', 'cat', cats.map((c) => [c.id, c.name]))}
            ${opt('Koleksi', 'col', db().collections.map((c) => [c.id, c.name]))}
            ${opt('Ukuran', 'size', uniq(base.flatMap((p) => p.sizes)).map((v) => [v, v]))}
            ${opt('Warna', 'color', uniq(base.flatMap((p) => p.colors.map((c) => c.name))).sort().map((v) => [v, v]))}
            <div class="pair">${field('Harga min.', 'min', q.min || '', { type: 'number', min: 0 })}${field('Harga maks.', 'max', q.max || '', { type: 'number', min: 0 })}</div>
            <div class="filter-checks">
              <label class="check"><input type="checkbox" name="stock" value="1" ${q.stock ? raw('checked') : ''}> Hanya tersedia</label>
              <label class="check"><input type="checkbox" name="sale" value="1" ${q.sale ? raw('checked') : ''}> Diskon</label>
            </div>
            <button type="button" class="btn ghost small" data-reset>Hapus filter</button>
          </form>
        </div>
        <div id="results">${results()}</div>
      </div>`,
      mount: () => {
        const form = $('#filters');
        const panel = $('#filter-panel');
        const sortBar = $('#sort-bar');
        const toggleBtn = $('#toggle-filters');
        const sync = () => {
          Object.keys(q).forEach((k) => delete q[k]);
          Object.entries(formData(form)).forEach(([k, v]) => { if (v && !(k === 'sort' && v === 'featured')) q[k] = v; });
          sortBar.value = q.sort || 'featured';
          $$('.category-scroll button').forEach((b) => b.classList.toggle('active', b.dataset.cat === (q.cat || '')));
          const qs = new URLSearchParams(q).toString();
          history.replaceState(null, '', '#/' + dept + (qs ? '?' + qs : ''));
          $('.shop-tools .count').textContent = countText();
          render($('#results'), results());
        };
        toggleBtn.addEventListener('click', () => {
          const open = panel.hidden;
          panel.hidden = !open;
          toggleBtn.setAttribute('aria-expanded', String(open));
        });
        sortBar.addEventListener('change', () => {
          $('#f-sort').value = sortBar.value;
          sync();
        });
        $('.category-scroll').addEventListener('click', (e) => {
          const b = e.target.closest('button[data-cat]');
          if (!b) return;
          $('#f-cat').value = b.dataset.cat;
          sync();
        });
        form.addEventListener('input', sync);
        form.addEventListener('submit', (e) => e.preventDefault());
        $('.shop-page').addEventListener('click', (e) => {
          if (!e.target.closest('[data-reset]')) return;
          $$('input, select', form).forEach((el) => {
            if (el.type === 'checkbox') el.checked = false; else el.value = el.name === 'sort' ? 'featured' : '';
          });
          sync();
        });
      }
    };
  }

  /* ---------- Detail produk ---------- */
  const picks = {};

  function product(route) {
    const p = published().find((x) => x.slug === route.parts[1]);
    if (!p) return notFound();
    const pick = (picks[p.id] = picks[p.id] || { color: '', size: '', qty: 1, view: 0 });
    if (!p.colors.some((c) => c.name === pick.color)) {
      pick.color = (p.colors.find((c) => p.variants.some((v) => v.color === c.name && v.stock > 0)) || p.colors[0]).name;
    }
    if (!p.sizes.includes(pick.size)) pick.size = p.sizes.length === 1 ? p.sizes[0] : '';
    const variant = () => p.variants.find((v) => v.color === pick.color && v.size === pick.size);
    const related = published().filter((x) => x.id !== p.id && (x.categoryId === p.categoryId || x.collectionId === p.collectionId)).slice(0, 4);

    const gallery = () => {
      const imgs = SA.productImages(p, pick.color);
      pick.view = Math.min(pick.view, imgs.length - 1);
      const uploaded = p.images.length > 0;
      return html`
        <div class="gallery-main"><img src="${imgs[pick.view]}" alt="${p.name + (uploaded ? '' : ', ilustrasi warna ' + pick.color)}" width="400" height="500"></div>
        ${imgs.length > 1 ? html`<div class="gallery-thumbs">${imgs.map((src, i) => html`<button type="button" data-view="${i}" data-focus="view-${i}" aria-pressed="${String(i === pick.view)}" aria-label="${'Gambar ' + (i + 1)}"><img src="${src}" alt=""></button>`)}</div>` : ''}
        ${uploaded ? '' : html`<p class="note">Ilustrasi demonstrasi. Unggah foto asli lewat Admin > Products.</p>`}`;
    };

    const options = () => {
      const v = variant();
      const inBag = v ? SA.cart.qtyOf(v.id) : 0;
      const room = v ? Math.max(0, v.stock - inBag) : 0;
      pick.qty = Math.max(1, Math.min(pick.qty, room || 1));
      let status = 'Pilih ukuran untuk melihat ketersediaan stok.';
      if (v) {
        if (!v.stock) status = 'Varian ini sedang habis.';
        else if (!room) status = `Semua stok (${v.stock}) sudah berada di bag Anda.`;
        else status = `${v.stock <= db().settings.lowStock ? 'Stok terbatas: tinggal' : 'Tersedia'} ${v.stock}${inBag ? ` (${inBag} sudah di bag)` : ''}.`;
      }
      return html`
        <fieldset><legend>Warna — ${pick.color}</legend><div class="swatches">
          ${p.colors.map((c) => html`<button type="button" class="swatch" data-color="${c.name}" data-focus="c-${c.name}" aria-pressed="${String(c.name === pick.color)}" aria-label="${c.name}" title="${c.name}"><i style="background:${S.safeHex(c.hex)}"></i></button>`)}
        </div></fieldset>
        <fieldset><legend>Pilih ukuran</legend><div class="sizes">
          ${p.sizes.map((s) => {
            const sv = p.variants.find((x) => x.color === pick.color && x.size === s);
            const out = !sv || !sv.stock;
            return html`<button type="button" data-size="${s}" data-focus="s-${s}" aria-pressed="${String(s === pick.size)}" ${out ? raw('disabled') : ''} aria-label="${s + (out ? ', habis' : '')}">${s}</button>`;
          })}
        </div><button type="button" class="link" data-guide>Panduan ukuran</button></fieldset>
        <p class="stock" role="status">${status}</p>
        <div class="buy">
          <div class="qty" role="group" aria-label="Jumlah">
            <button type="button" data-step="-1" data-focus="minus" aria-label="Kurangi jumlah" ${pick.qty <= 1 ? raw('disabled') : ''}>−</button>
            <output>${pick.qty}</output>
            <button type="button" data-step="1" data-focus="plus" aria-label="Tambah jumlah" ${pick.qty >= room ? raw('disabled') : ''}>+</button>
          </div>
          <button type="button" class="btn grow" data-add data-focus="add" ${(v && !room) || !stockOf(p) ? raw('disabled') : ''}>${stockOf(p) ? html`Tambah ke bag ${icon('bag', 16)}` : 'Stok habis'}</button>
          ${wishButton(p, true)}
        </div>`;
    };

    return {
      title: p.name,
      body: html`<div class="wrap section">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="#/shop">Shop</a> / <a href="${'#/shop?cat=' + p.categoryId}">${category(p.categoryId).name}</a></nav>
        <div class="product-detail">
          <div class="product-gallery" id="gallery">${gallery()}</div>
          <aside class="product-buy">
            <p class="eyebrow">${category(p.categoryId).name.toUpperCase()} · ATELIER NO. 04</p>
            <h1 tabindex="-1">${p.name}</h1>
            <p class="big-price">${price(p)}</p>
            <p class="description">${p.description}</p>
            <div id="options">${options()}</div>
            <details open><summary>Material ${icon('plus', 15)}</summary><p>${p.material || 'Belum ada keterangan.'}</p></details>
            <details><summary>Perawatan ${icon('plus', 15)}</summary><p>${p.care || 'Belum ada keterangan.'}</p></details>
            <details><summary>Pengiriman ${icon('plus', 15)}</summary><p>Standar ${money(db().settings.shippingStandard)}${db().settings.freeShippingMin ? `, gratis untuk belanja minimal ${money(db().settings.freeShippingMin)}` : ''}. Ekspres ${money(db().settings.shippingExpress)}. Simulasi saja.</p></details>
          </aside>
        </div>
        ${related.length ? html`<section class="related">${sectionHead('COMPLETE THE STORY', 'Mungkin Anda suka')}${grid(related)}</section>` : ''}
        <dialog id="guide" aria-labelledby="guide-t">
          <h2 id="guide-t">Panduan ukuran</h2>
          <p class="note">Angka contoh untuk demonstrasi, dalam cm. Sepatu mengikuti nomor EU, ukuran One Size tidak disesuaikan.</p>
          <table><thead><tr><th>Ukuran</th><th>Dada</th><th>Pinggang</th><th>Pinggul</th></tr></thead>
          <tbody>${[['S', 88, 70, 94], ['M', 94, 76, 100], ['L', 100, 82, 106], ['XL', 108, 90, 114]].map((r) => html`<tr>${r.map((c) => html`<td>${c}</td>`)}</tr>`)}</tbody></table>
          <form method="dialog"><button class="btn small">Tutup</button></form>
        </dialog>
      </div>`,
      mount: () => {
        const refresh = (focusKey) => {
          render($('#options'), options());
          const el = focusKey && $(`#options [data-focus="${CSS.escape(focusKey)}"]`);
          if (el && !el.disabled) el.focus({ preventScroll: true });
        };
        const root = $('.product-detail');
        root.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.view !== undefined) {
            pick.view = Number(b.dataset.view); render($('#gallery'), gallery());
            $(`#gallery [data-view="${pick.view}"]`)?.focus();
          } else if (b.dataset.color) {
            pick.color = b.dataset.color; pick.qty = 1;
            render($('#gallery'), gallery()); refresh(b.dataset.focus);
          } else if (b.dataset.size) {
            pick.size = b.dataset.size; pick.qty = 1; refresh(b.dataset.focus);
          } else if (b.dataset.step) {
            pick.qty += Number(b.dataset.step); refresh(b.dataset.focus);
          } else if (b.hasAttribute('data-guide')) {
            $('#guide').showModal();
          } else if (b.hasAttribute('data-add')) {
            const v = variant();
            if (!v) { toast('Pilih ukuran terlebih dahulu.'); const first = $('.sizes button:not(:disabled)'); if (first) first.focus(); return; }
            try {
              const qty = pick.qty;
              pick.qty = 1;
              SA.cart.add(p.id, v.id, qty);
              toast(`${p.name} masuk ke bag.`, { href: '#/bag', label: 'Lihat bag' });
            } catch (err) { toast(err.message); }
          }
        });
      }
    };
  }

  /* ---------- Bag ---------- */
  function summary(subtotal, shipping) {
    return html`<dl class="totals"><div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div>
      <div><dt>Pengiriman</dt><dd>${shipping === null ? 'Dihitung saat checkout' : shipping ? money(shipping) : 'Gratis'}</dd></div>
      <div class="total"><dt>Total</dt><dd>${money(subtotal + (shipping || 0))}</dd></div></dl>`;
  }

  function bag() {
    const { rows, removed, subtotal, ok } = SA.cart.resolve();
    const s = db().settings;
    const totalCount = rows.reduce((n, r) => n + r.qty, 0);
    return {
      title: 'Shopping Bag',
      body: html`<div class="page-shell cart-page wrap">
        <p class="eyebrow">YOUR SELECTION</p>
        <h1 tabindex="-1">Shopping Bag <sup>${totalCount}</sup></h1>
        ${removed ? html`<p class="notice" role="alert">${removed} item dihapus dari bag karena tidak lagi tersedia.</p>` : ''}
        ${!rows.length ? empty('Bag Anda kosong', 'Pilih ukuran dan warna di halaman produk untuk mulai mengisi.', '#/shop', 'Mulai belanja') : html`
        <div class="cart-layout">
          <ul class="lines">${rows.map((r) => html`<li>
            <img src="${SA.productImages(r.product, r.variant.color)[0]}" alt="${r.product.name}" width="120" height="155">
            <div>
              <h2><a href="${productUrl(r.product)}">${r.product.name}</a></h2>
              <p>${r.variant.color} · Ukuran ${r.variant.size}</p>
              <p>${money(r.product.price)}</p>
              ${r.problem ? html`<p class="field-error">${r.problem}</p>` : ''}
              <div class="line-actions">
                <div class="qty" role="group" aria-label="${'Jumlah ' + r.product.name}">
                  <button type="button" data-qty="${Math.min(r.qty - 1, r.variant.stock)}" data-v="${r.variantId}" data-focus="m-${r.variantId}" aria-label="Kurangi" ${r.qty <= 1 || !r.variant.stock ? raw('disabled') : ''}>−</button>
                  <output>${r.qty}</output>
                  <button type="button" data-qty="${r.qty + 1}" data-v="${r.variantId}" data-focus="p-${r.variantId}" aria-label="Tambah" ${r.qty >= r.variant.stock ? raw('disabled') : ''}>+</button>
                </div>
                <button type="button" class="link" data-remove="${r.variantId}">Hapus</button>
              </div>
            </div>
            <p class="line-total">${money(r.product.price * r.qty)}</p>
          </li>`)}</ul>
          <aside class="summary">
            <h2>Ringkasan pesanan</h2>
            ${summary(subtotal, null)}
            ${s.freeShippingMin > subtotal ? html`<p class="note">Tambah ${money(s.freeShippingMin - subtotal)} lagi untuk ongkir standar gratis.</p>` : ''}
            ${ok ? html`<a class="btn block" href="#/checkout">Lanjut ke checkout ${icon('arrow', 16)}</a>` : html`<button class="btn block" disabled>Perbaiki item dulu</button>`}
          </aside>
        </div>`}
      </div>`,
      mount: () => {
        const list = $('.lines');
        if (!list) return;
        list.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          try {
            if (b.dataset.remove) { SA.cart.remove(b.dataset.remove); toast('Item dihapus dari bag.'); }
            else if (b.dataset.qty) SA.cart.setQty(b.dataset.v, Number(b.dataset.qty));
          } catch (err) { toast(err.message); }
        });
      }
    };
  }

  /* ---------- Checkout ---------- */
  const DRAFT = 'sa_checkout_draft';
  const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT)) || {}; } catch (e) { return {}; } };
  const writeDraft = (d) => { try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch (e) { /* opsional */ } };
  let draft = readDraft();
  let shownTotal = null;

  function checkout() {
    const { rows, subtotal, ok } = SA.cart.resolve();
    if (!ok) {
      shownTotal = null;
      return {
        title: 'Checkout',
        body: html`<div class="wrap section"><h1 class="sr" tabindex="-1">Checkout</h1>${empty(rows.length ? 'Periksa bag Anda' : 'Bag Anda kosong',
          rows.length ? 'Ada item dengan stok yang tidak mencukupi.' : 'Tambahkan produk sebelum checkout.', rows.length ? '#/bag' : '#/shop', rows.length ? 'Buka bag' : 'Mulai belanja')}</div>`
      };
    }
    const s = db().settings;
    draft.token = draft.token || S.uid('chk');
    draft.shippingMethod = draft.shippingMethod || 'standard';
    draft.payment = draft.payment || 'transfer';
    writeDraft(draft);
    const totalFor = () => subtotal + S.shippingCost(s, draft.shippingMethod, subtotal);
    const changed = shownTotal !== null && shownTotal !== totalFor();
    shownTotal = totalFor();
    const side = () => html`<h2>Pesanan Anda</h2>
      <ul class="mini">${rows.map((r) => html`<li><span>${r.qty} × ${r.product.name}<small>${r.variant.color}, ${r.variant.size}</small></span><span>${money(r.qty * r.product.price)}</span></li>`)}</ul>
      ${summary(subtotal, S.shippingCost(s, draft.shippingMethod, subtotal))}`;
    const input = (label, name, o) => field(label, name, draft[name], { required: true, ...o });
    const radio = (name, value, label) => html`<label class="check"><input type="radio" name="${name}" value="${value}" ${draft[name] === value ? raw('checked') : ''}> ${label}</label>`;
    return {
      title: 'Checkout',
      body: html`<div class="checkout-shell">
        <div class="checkout-progress">
          <span class="active"><i>1</i>Informasi</span>
          <span class="active"><i>2</i>Pengiriman</span>
          <span class="active"><i>3</i>Konfirmasi</span>
        </div>
        <div class="checkout-heading">
          <p class="eyebrow">SIMULASI CHECKOUT</p>
          <h1 tabindex="-1">Selesaikan pesanan Anda</h1>
          <p>Simulasi: tidak ada pembayaran atau pengiriman nyata. Gunakan data contoh.</p>
        </div>
        ${changed ? html`<p class="notice" role="alert">Total pesanan berubah mengikuti data toko terbaru. Periksa kembali sebelum membuat pesanan.</p>` : ''}
        <div class="split">
          <form id="checkout" class="form-grid" novalidate>
            <h2 class="wide">Data pembeli</h2>
            ${input('Nama lengkap', 'name', { autocomplete: 'name', wide: true })}
            ${input('Email', 'email', { type: 'email', autocomplete: 'email' })}
            ${input('Nomor telepon', 'phone', { type: 'tel', autocomplete: 'tel' })}
            ${input('Alamat', 'address', { type: 'textarea', rows: 3, wide: true, autocomplete: 'street-address' })}
            ${input('Kota', 'city', { autocomplete: 'address-level2' })}
            ${input('Provinsi', 'province', { autocomplete: 'address-level1' })}
            ${input('Kode pos', 'postal', { inputmode: 'numeric', autocomplete: 'postal-code' })}
            ${field('Catatan (opsional)', 'note', draft.note)}
            <fieldset class="wide delivery-options"><legend>Pengiriman</legend>
              ${radio('shippingMethod', 'standard', `Standar, ${S.shippingCost(s, 'standard', subtotal) ? money(s.shippingStandard) : 'gratis'}`)}
              ${radio('shippingMethod', 'express', `Ekspres, ${money(s.shippingExpress)}`)}</fieldset>
            <fieldset class="wide delivery-options"><legend>Pembayaran (simulasi)</legend>
              ${radio('payment', 'transfer', 'Transfer bank (simulasi)')}
              ${radio('payment', 'cod', 'Bayar di tempat (simulasi)')}</fieldset>
            <div class="field wide"><label class="check"><input type="checkbox" name="agree" value="1" ${draft.agree ? raw('checked') : ''}> Saya mengerti ini pesanan demonstrasi dan data disimpan di browser ini.</label></div>
            <p class="field-error wide" id="form-error" role="alert" hidden></p>
            <button class="btn wide" type="submit">Buat pesanan ${icon('arrow', 16)}</button>
          </form>
          <aside class="summary">
            <h2>Ringkasan pesanan</h2>
            ${summary(subtotal, null)}
            ${s.freeShippingMin > subtotal ? html`<p class="note">Tambah ${money(s.freeShippingMin - subtotal)} lagi untuk ongkir standar gratis.</p>` : ''}
            <div class="actions">
              ${ok ? html`<a class="btn block" href="#/checkout">Lanjut ke checkout ${icon('arrow', 16)}</a>` : html`<button class="btn block" disabled>Perbaiki item dulu</button>`}
              <a class="btn ghost block" href="#/shop">Lanjut belanja</a>
            </div>
          </aside>
        </div>`}
      </div>`,
      mount: () => {
        const list = $('.lines');
        if (!list) return;
        list.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          try {
            if (b.dataset.remove) { SA.cart.remove(b.dataset.remove); toast('Item dihapus dari bag.'); }
            else if (b.dataset.qty) SA.cart.setQty(b.dataset.v, Number(b.dataset.qty));
          } catch (err) { toast(err.message); }
        });
      }
    };
  }

  /* ---------- Checkout ---------- */
  const DRAFT = 'sa_checkout_draft';
  const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT)) || {}; } catch (e) { return {}; } };
  const writeDraft = (d) => { try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch (e) { /* opsional */ } };
  let draft = readDraft();
  let shownTotal = null;

  const shippingOptions = (s, subtotal) => [
    { id: 'standard', title: 'Pengiriman Standar', eta: 'Estimasi 2–4 hari kerja', cost: S.shippingCost(s, 'standard', subtotal) },
    { id: 'express', title: 'Pengiriman Ekspres', eta: 'Estimasi 1–2 hari kerja · Prioritas', cost: S.shippingCost(s, 'express', subtotal) }
  ];
  const PAYMENT_OPTIONS = [
    { id: 'transfer', title: 'Transfer Bank (Demo)', desc: 'Virtual Account BCA / Mandiri (simulasi)', status: 'Menunggu verifikasi simulasi (Transfer Bank)', hint: 'Pesanan demo dicatat dengan nomor Virtual Account simulasi tanpa pemotongan saldo nyata.' },
    { id: 'ewallet', title: 'E-Wallet (Demo)', desc: 'QRIS, GoPay, OVO, Dana (simulasi)', status: 'Simulasi E-Wallet terverifikasi', hint: 'Simulasi pembayaran digital QRIS / E-Wallet. Tidak ada pemindaian atau tagihan nyata.' },
    { id: 'cod', title: 'Bayar di Tempat / COD (Demo)', desc: 'Bayar tunai saat kurir tiba (simulasi)', status: 'Bayar di tempat saat pengantaran (COD simulasi)', hint: 'Simulasi pembayaran tunai di tempat ketika kurir mengantarkan pesanan demo.' }
  ];
  const findPay = (id) => PAYMENT_OPTIONS.find((p) => p.id === id) || PAYMENT_OPTIONS[0];

  function checkout() {
    const { rows, subtotal, ok } = SA.cart.resolve();
    if (!ok) {
      shownTotal = null;
      return {
        title: 'Checkout',
        body: html`<div class="wrap section"><h1 class="sr" tabindex="-1">Checkout</h1>${empty(rows.length ? 'Stok di bag perlu diperiksa' : 'Bag Anda kosong',
          rows.length ? 'Ada item dengan stok yang tidak mencukupi atau sudah habis.' : 'Tambahkan produk sebelum melanjutkan ke checkout.', rows.length ? '#/bag' : '#/shop', rows.length ? 'Kembali ke bag' : 'Mulai belanja')}</div>`
      };
    }
    const s = db().settings;
    draft.token = draft.token || S.uid('chk');
    draft.shippingMethod = ['standard', 'express'].includes(draft.shippingMethod) ? draft.shippingMethod : 'standard';
    draft.payment = PAYMENT_OPTIONS.some((p) => p.id === draft.payment) ? draft.payment : 'transfer';
    draft.step = [1, 2, 3, 4].includes(Number(draft.step)) ? Number(draft.step) : 1;
    writeDraft(draft);

    const totalFor = () => subtotal + S.shippingCost(s, draft.shippingMethod, subtotal);
    const changed = shownTotal !== null && shownTotal !== totalFor();
    shownTotal = totalFor();

    const shipOpts = () => shippingOptions(s, subtotal);
    const currentShip = () => shipOpts().find((x) => x.id === draft.shippingMethod) || shipOpts()[0];
    const currentPay = () => findPay(draft.payment);

    const side = () => html`<h2>Ringkasan belanja</h2>
      <ul class="mini">${rows.map((r) => html`<li>
        <div class="mini-thumb">
          <img src="${SA.productImages(r.product, r.variant.color)[0]}" alt="">
          <span>${r.qty} × ${r.product.name}<small>${r.variant.color}, ${r.variant.size}</small></span>
        </div>
        <span>${money(r.qty * r.product.price)}</span>
      </li>`)}</ul>
      ${summary(subtotal, S.shippingCost(s, draft.shippingMethod, subtotal))}`;

    const STEPS = [
      [1, 'Informasi'],
      [2, 'Pengiriman'],
      [3, 'Pembayaran'],
      [4, 'Tinjau']
    ];
    const progress = () => html`<div class="checkout-progress" aria-label="Tahap checkout">
      ${STEPS.map(([n, label]) => {
        const cls = n < draft.step ? 'done' : n === draft.step ? 'active' : '';
        return html`<button type="button" class="${cls}" data-goto="${n}" ${n >= draft.step ? raw('disabled') : ''} aria-current="${n === draft.step ? 'step' : 'false'}">
          <i>${n < draft.step ? '✓' : n}</i>${label}
        </button>`;
      })}
    </div>`;

    const input = (label, name, o) => field(label, name, draft[name], { required: true, ...o });

    const stepBody = () => {
      if (draft.step === 1) {
        return html`
          <div class="checkout-heading">
            <p class="eyebrow">LANGKAH 01 OF 04 · INFORMASI</p>
            <h1 tabindex="-1">Alamat pengiriman</h1>
            <p>Isi data penerima dan alamat pengiriman. Simulasi: gunakan data contoh.</p>
          </div>
          <form id="checkout-step" class="form-grid" novalidate>
            ${input('Nama lengkap', 'name', { autocomplete: 'name', wide: true, placeholder: 'Nama lengkap penerima' })}
            ${input('Nomor telepon', 'phone', { type: 'tel', autocomplete: 'tel', placeholder: '0812 3456 7890' })}
            ${input('Email', 'email', { type: 'email', autocomplete: 'email', placeholder: 'nama@contoh.com' })}
            ${input('Alamat lengkap', 'address', { type: 'textarea', rows: 3, wide: true, autocomplete: 'street-address', placeholder: 'Nama jalan, nomor rumah, RT/RW' })}
            ${input('Kota / Kabupaten', 'city', { autocomplete: 'address-level2', placeholder: 'Jakarta Selatan' })}
            ${input('Provinsi', 'province', { autocomplete: 'address-level1', placeholder: 'DKI Jakarta' })}
            ${input('Kode pos', 'postal', { inputmode: 'numeric', autocomplete: 'postal-code', placeholder: '12345' })}
            ${field('Catatan kurir (opsional)', 'note', draft.note, { placeholder: 'Patokan rumah atau jam terima' })}
            <div class="wide checkout-nav">
              <a class="btn ghost" href="#/bag">Kembali ke Bag</a>
              <button class="btn" type="submit">Lanjut ke Pengiriman ${icon('arrow', 16)}</button>
            </div>
          </form>`;
      }
      if (draft.step === 2) {
        return html`
          <div class="checkout-heading">
            <p class="eyebrow">LANGKAH 02 OF 04 · PENGIRIMAN</p>
            <h1 tabindex="-1">Pilih metode pengiriman</h1>
            <p>Pilih layanan pengiriman beserta estimasi waktu tiba dan biaya.</p>
          </div>
          <form id="checkout-step" novalidate>
            <div class="delivery-options" role="radiogroup" aria-label="Metode pengiriman">
              ${shipOpts().map((o) => html`<label class="option-card ${draft.shippingMethod === o.id ? 'selected' : ''}">
                <input type="radio" name="shippingMethod" value="${o.id}" ${draft.shippingMethod === o.id ? raw('checked') : ''}>
                <span><strong>${o.title}</strong><small>${o.eta}</small></span>
                <b class="opt-price">${o.cost ? money(o.cost) : 'Gratis'}</b>
              </label>`)}
            </div>
            <div class="checkout-nav">
              <button type="button" class="btn ghost" data-back>Kembali</button>
              <button class="btn" type="submit">Lanjut ke Pembayaran ${icon('arrow', 16)}</button>
            </div>
          </form>`;
      }
      if (draft.step === 3) {
        const pay = currentPay();
        return html`
          <div class="checkout-heading">
            <p class="eyebrow">LANGKAH 03 OF 04 · PEMBAYARAN</p>
            <h1 tabindex="-1">Pilih pembayaran demo</h1>
            <p>Semua metode di bawah ini bersifat simulasi dan tidak memproses dana nyata.</p>
          </div>
          <form id="checkout-step" novalidate>
            <div class="delivery-options" role="radiogroup" aria-label="Metode pembayaran">
              ${PAYMENT_OPTIONS.map((p) => html`<label class="option-card ${draft.payment === p.id ? 'selected' : ''}">
                <input type="radio" name="payment" value="${p.id}" ${draft.payment === p.id ? raw('checked') : ''}>
                <span><strong>${p.title}</strong><small>${p.desc}</small></span>
                <b class="opt-price">Simulasi</b>
              </label>`)}
            </div>
            <div class="payment-hint" id="payment-hint">
              <strong>Info Simulasi — ${pay.title}</strong>
              ${pay.hint}
            </div>
            <div class="checkout-nav">
              <button type="button" class="btn ghost" data-back>Kembali</button>
              <button class="btn" type="submit">Tinjau Pesanan ${icon('arrow', 16)}</button>
            </div>
          </form>`;
      }
      const ship = currentShip(), pay = currentPay();
      return html`
        <div class="checkout-heading">
          <p class="eyebrow">LANGKAH 04 OF 04 · TINJAU PESANAN</p>
          <h1 tabindex="-1">Periksa detail pesanan</h1>
          <p>Pastikan alamat, pengiriman, metode pembayaran, dan daftar produk sudah sesuai.</p>
        </div>
        <form id="checkout-step" novalidate>
          <div class="review-grid">
            <div class="review-block">
              <div class="review-head"><h3>Penerima & Alamat Pengiriman</h3><button type="button" class="link" data-goto="1">Ubah</button></div>
              <p><strong>${draft.name}</strong> · ${draft.phone} · ${draft.email}<br>
              ${draft.address}, ${draft.city}, ${draft.province} ${draft.postal}
              ${draft.note ? html`<br><small>Catatan: ${draft.note}</small>` : ''}</p>
            </div>
            <div class="review-block">
              <div class="review-head"><h3>Metode Pengiriman</h3><button type="button" class="link" data-goto="2">Ubah</button></div>
              <p><strong>${ship.title}</strong> — ${ship.eta}<br>Biaya pengiriman: <strong>${ship.cost ? money(ship.cost) : 'Gratis'}</strong></p>
            </div>
            <div class="review-block">
              <div class="review-head"><h3>Metode Pembayaran</h3><button type="button" class="link" data-goto="3">Ubah</button></div>
              <p><strong>${pay.title}</strong> — ${pay.desc}</p>
            </div>
            <div class="review-block">
              <div class="review-head"><h3>Produk (${rows.reduce((n, r) => n + r.qty, 0)} item)</h3><a class="link" href="#/bag">Ubah di Bag</a></div>
              <ul class="mini">${rows.map((r) => html`<li>
                <div class="mini-thumb">
                  <img src="${SA.productImages(r.product, r.variant.color)[0]}" alt="">
                  <span>${r.qty} × ${r.product.name}<small>${r.variant.color}, ${r.variant.size} · ${money(r.product.price)}/pcs</small></span>
                </div>
                <span>${money(r.qty * r.product.price)}</span>
              </li>`)}</ul>
              ${summary(subtotal, ship.cost)}
            </div>
          </div>
          <div class="field">
            <label class="check"><input type="checkbox" name="agree" value="1" ${draft.agree ? raw('checked') : ''}> Saya mengerti ini adalah pesanan demonstrasi dan data hanya disimpan di browser ini.</label>
          </div>
          <div class="notice" id="form-error" role="alert" hidden></div>
          <div class="checkout-nav">
            <button type="button" class="btn ghost" data-back>Kembali</button>
            <button class="btn" id="place-order-btn" type="submit">Buat pesanan ${icon('arrow', 16)}</button>
          </div>
        </form>`;
    };

    return {
      title: 'Checkout',
      body: html`<div class="checkout-shell">
        <div id="checkout-progress">${progress()}</div>
        ${changed ? html`<p class="notice" role="alert">Total pesanan berubah mengikuti data toko terbaru. Periksa kembali sebelum membuat pesanan.</p>` : ''}
        <div class="split">
          <div id="checkout-main">${stepBody()}</div>
          <aside class="panel" id="side">${side()}</aside>
        </div>
        <dialog id="confirm-order" class="confirm-dialog" aria-labelledby="confirm-title">
          <h2 id="confirm-title">Konfirmasi pesanan</h2>
          <p class="note">Periksa ringkasan akhir sebelum membuat pesanan demonstrasi ini:</p>
          <div class="confirm-box" id="confirm-summary"></div>
          <div class="actions">
            <button type="button" class="btn ghost small" id="cancel-confirm">Periksa kembali</button>
            <button type="button" class="btn small" id="do-confirm">Konfirmasi & Buat Pesanan</button>
          </div>
        </dialog>
      </div>`,
      mount: () => {
        const shell = $('.checkout-shell');
        const main = $('#checkout-main');
        const prog = $('#checkout-progress');
        const confirmDlg = $('#confirm-order');

        const renderStep = (focusTitle) => {
          render(prog, progress());
          render(main, stepBody());
          shownTotal = totalFor();
          render($('#side'), side());
          if (focusTitle) $('h1', main)?.focus({ preventScroll: true });
        };

        const saveCurrentInputs = () => {
          const form = $('#checkout-step');
          if (!form) return;
          const data = formData(form);
          Object.assign(draft, data);
          if (draft.step === 4) draft.agree = !!data.agree;
          writeDraft(draft);
        };

        const submitFinalOrder = async () => {
          const btn = $('#place-order-btn');
          const box = $('#form-error');
          const liveCheck = SA.cart.resolve();
          if (!liveCheck.ok) {
            box.textContent = 'Stok produk baru saja berubah atau habis. Kembali ke Bag untuk menyesuaikan jumlah.';
            box.hidden = false;
            return;
          }
          btn.disabled = true;
          render(btn, html`<span class="spin" aria-hidden="true"></span> Memproses pesanan…`);
          box.hidden = true;
          try {
            await new Promise((r) => setTimeout(r, 350));
            const order = await S.placeOrder({
              token: draft.token,
              customer: draft,
              shippingMethod: draft.shippingMethod,
              payment: draft.payment,
              lines: liveCheck.rows.map((r) => ({ productId: r.productId, variantId: r.variantId, qty: r.qty })),
              expectedTotal: shownTotal
            });
            draft = {}; writeDraft(draft); shownTotal = null;
            location.hash = '#/confirmation/' + order.id;
            SA.cart.subtract(order.items);
          } catch (err) {
            box.textContent = err.message;
            box.hidden = false;
            btn.disabled = false;
            render(btn, html`Buat pesanan ${icon('arrow', 16)}`);
          }
        };

        shell.addEventListener('click', (e) => {
          const gotoBtn = e.target.closest('[data-goto]');
          if (gotoBtn) {
            saveCurrentInputs();
            draft.step = Number(gotoBtn.dataset.goto);
            writeDraft(draft);
            renderStep(true);
            return;
          }
          if (e.target.closest('[data-back]')) {
            saveCurrentInputs();
            draft.step = Math.max(1, draft.step - 1);
            writeDraft(draft);
            renderStep(true);
          }
        });

        main.addEventListener('input', (e) => {
          saveCurrentInputs();
          if (e.target.name === 'shippingMethod') {
            $$('.delivery-options .option-card', main).forEach((el) => el.classList.toggle('selected', $('input', el).checked));
            shownTotal = totalFor();
            render($('#side'), side());
          } else if (e.target.name === 'payment') {
            $$('.delivery-options .option-card', main).forEach((el) => el.classList.toggle('selected', $('input', el).checked));
            const pay = currentPay();
            const hint = $('#payment-hint');
            if (hint) render(hint, html`<strong>Info Simulasi — ${pay.title}</strong>${pay.hint}`);
          }
        });

        main.addEventListener('submit', (e) => {
          e.preventDefault();
          const form = e.target;
          saveCurrentInputs();
          if (draft.step === 1) {
            const { errors } = S.validateCustomer(draft);
            showErrors(form, errors);
            if (Object.keys(errors).length) return;
            draft.step = 2; writeDraft(draft); renderStep(true);
          } else if (draft.step === 2) {
            draft.step = 3; writeDraft(draft); renderStep(true);
          } else if (draft.step === 3) {
            draft.step = 4; writeDraft(draft); renderStep(true);
          } else if (draft.step === 4) {
            const errors = {};
            const custCheck = S.validateCustomer(draft);
            if (Object.keys(custCheck.errors).length) {
              draft.step = 1; writeDraft(draft); renderStep(true);
              showErrors($('#checkout-step'), custCheck.errors);
              return;
            }
            if (!draft.agree) errors.agree = 'Centang persetujuan untuk melanjutkan.';
            showErrors(form, errors);
            if (Object.keys(errors).length) return;

            const ship = currentShip(), pay = currentPay();
            render($('#confirm-summary'), html`
              <div><span>Penerima</span><b>${draft.name}</b></div>
              <div><span>Pengiriman</span><b>${ship.title} (${ship.cost ? money(ship.cost) : 'Gratis'})</b></div>
              <div><span>Pembayaran</span><b>${pay.title}</b></div>
              <div><span>Total Akhir</span><b>${money(totalFor())}</b></div>
            `);
            confirmDlg.showModal();
          }
        });

        $('#cancel-confirm').addEventListener('click', () => confirmDlg.close());
        $('#do-confirm').addEventListener('click', () => {
          confirmDlg.close();
          submitFinalOrder();
        });
      }
    };
  }

  function confirmation(route) {
    const o = db().orders.find((x) => x.id === route.parts[1]);
    if (!o) return notFound();
    const pay = findPay(o.payment);
    const shipTitle = o.shippingMethod === 'express' ? 'Pengiriman Ekspres (1–2 hari kerja)' : 'Pengiriman Standar (2–4 hari kerja)';
    return {
      title: 'Order Confirmation',
      body: html`<div class="success">
        <span class="success-badge">${icon('check', 30)}</span>
        <p class="eyebrow">ORDER ${o.number}</p>
        <h1 tabindex="-1">Terima kasih,<br><em>pesanan tercatat.</em></h1>
        <p class="lead-note">Halo ${o.customer.name}, pesanan demonstrasi Anda berhasil dibuat. Tidak ada tagihan atau pengiriman nyata.</p>
        <div class="panel">
          <div class="meta-grid">
            <div><strong>Status Pesanan</strong>${S.STATUS[o.status]} · ${date(o.createdAt)}</div>
            <div><strong>Status Pembayaran (Demo)</strong>${pay.status}</div>
            <div><strong>Pengiriman</strong>${shipTitle}</div>
            <div><strong>Tujuan Pengiriman</strong>${o.customer.name} (${o.customer.phone})<br>${o.customer.address}, ${o.customer.city}, ${o.customer.province} ${o.customer.postal}</div>
          </div>
          <ul class="mini">${o.items.map((i) => html`<li><span>${i.qty} × ${i.name}<small>${i.color}, ${i.size}</small></span><span>${money(i.qty * i.price)}</span></li>`)}</ul>
          ${summary(o.subtotal, o.shipping)}
        </div>
        <div class="actions">
          <a class="btn" href="#/shop">Lanjut belanja ${icon('arrow', 16)}</a>
          <button type="button" class="btn ghost" data-action="print">Cetak ringkasan</button>
        </div>
      </div>`
    };
  }

  function wishlist() {
    const list = SA.wishlist.products();
    return {
      title: 'Wishlist',
      body: html`<div class="page-shell wishlist-page wrap">
        <p class="eyebrow">SAVED FOR LATER</p>
        <h1 tabindex="-1">Wishlist <sup>${list.length}</sup></h1>
        ${list.length ? grid(list, 'shop-grid') : empty('Belum ada yang disimpan', 'Tekan ikon hati pada produk untuk menyimpannya di sini.', '#/shop', 'Lihat produk')}
      </div>`
    };
  }

  /* ---------- Journal ---------- */
  function journal(route) {
    if (route.parts[1]) return article(route);
    const all = posts();
    const cats = Array.from(new Set(all.map((a) => a.category)));
    const current = route.query.topic || '';
    const list = current ? all.filter((a) => a.category === current) : all;
    const feat = list[0];
    return {
      title: 'Journal',
      body: html`
      <div class="journal-hero">
        <p class="eyebrow">S.A. JOURNAL · VOL. 04</p>
        <h1 tabindex="-1">Catatan tentang<br><em>hidup yang terukur.</em></h1>
      </div>
      ${feat ? html`<div class="featured-story">
        <img src="${articleImage(feat)}" alt="${feat.title}">
        <div>
          <p class="eyebrow">FEATURED · ${feat.category.toUpperCase()}</p>
          <h2>${feat.title}</h2>
          <p>${feat.excerpt}</p>
          <a class="text-link" href="${'#/journal/' + feat.slug}">Baca artikel ${icon('arrow', 16)}</a>
        </div>
      </div>` : ''}
      <div class="wrap">
        <nav class="chips" aria-label="Topik">
          <a href="#/journal" ${!current ? raw('aria-current="true"') : ''}>Semua</a>
          ${cats.map((c) => html`<a href="${'#/journal?topic=' + encodeURIComponent(c)}" ${c === current ? raw('aria-current="true"') : ''}>${c}</a>`)}
        </nav>
      </div>
      <section class="story-list">
        ${list.length ? list.map((a, i) => html`<a class="story-row" href="${'#/journal/' + a.slug}">
          <span class="idx">${String(i + 1).padStart(2, '0')}</span>
          <img src="${articleImage(a)}" alt="" loading="lazy">
          <div>
            <p class="eyebrow">${a.category} · ${date(a.date)}</p>
            <h2>${a.title}</h2>
            <p>${a.excerpt}</p>
          </div>
          ${icon('arrow', 18)}
        </a>`) : empty('Belum ada artikel', 'Artikel yang dipublikasikan akan tampil di sini.', '#/journal', 'Semua artikel')}
      </section>`
    };
  }

  function article(route) {
    const a = posts().find((x) => x.slug === route.parts[1]);
    if (!a) return notFound();
    const others = posts().filter((x) => x.id !== a.id).slice(0, 3);
    return {
      title: a.title,
      body: html`<article class="article-page">
        <header>
          <a href="#/journal">Journal</a>
          <p class="eyebrow">${a.category.toUpperCase()} · ${date(a.date)}</p>
          <h1 tabindex="-1">${a.title}</h1>
          <p>${a.excerpt}</p>
        </header>
        <img class="article-hero" src="${articleImage(a)}" alt="${a.title}">
        <div class="article-body">
          ${prose(a.body)}
          <a class="text-link" href="#/journal">Kembali ke semua artikel ${icon('arrow', 16)}</a>
        </div>
      </article>
      <section class="wrap home-journal">
        ${sectionHead('BACAAN LAIN', 'Cerita berikutnya')}
        <div class="posts">${others.map(articleCard)}</div>
      </section>`
    };
  }

  /* ---------- About & Contact ---------- */
  function about() {
    const s = db().settings;
    return {
      title: 'About',
      body: html`<div class="about-page">
        <section class="about-hero">
          <div><p class="eyebrow">OUR PERSPECTIVE</p><h1 tabindex="-1">Ordinary,<br><em>reimagined.</em></h1></div>
          <img src="assets/images/hero.png" alt="${s.storeName}">
        </section>
        <section class="manifesto">
          <p class="eyebrow">${s.storeName} — ${s.tagline}</p>
          <h2>Kami percaya keseharian layak<br>mendapat <em>perhatian penuh.</em></h2>
          <div class="manifesto-grid">
            <div>${logo('about-logo')}</div>
            <div class="manifesto-copy">${prose(s.aboutText)}<p><a class="text-link" href="#/shop">Lihat koleksi ${icon('arrow', 16)}</a></p></div>
          </div>
        </section>
        <section class="about-cards">
          <div><img src="assets/images/still-life.png" alt="Material" loading="lazy"><h3>Material yang bermakna</h3><p>Dipilih berdasarkan karakter, daya tahan, dan kenyamanan saat dipakai berulang kali.</p></div>
          <div><img src="assets/images/look-blazer.png" alt="Skala manusia" loading="lazy"><h3>Skala yang terjaga</h3><p>Diproduksi dengan cermat dalam jumlah yang terukur bersama penjahit tepercaya.</p></div>
        </section>
      </div>`
    };
  }

  function contact() {
    const s = db().settings;
    const info = [['Email', s.contactEmail], ['Telepon', s.contactPhone], ['Alamat', s.contactAddress], ['Instagram', s.instagram]].filter((x) => x[1]);
    return {
      title: 'Contact',
      body: html`<div class="contact-page">
        <div class="contact-intro">
          <p class="eyebrow">CLIENT CARE</p>
          <h1 tabindex="-1">Kami senang<br>mendengar dari Anda.</h1>
          <p>Formulir ini adalah simulasi demonstrasi. Pesan tidak dikirim dan tidak disimpan.</p>
          ${info.length ? html`<dl>${info.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>` : html`<p class="note">Informasi kontak resmi belum ditambahkan.</p>`}
        </div>
        <div class="contact-form">
          <form id="contact" class="form-grid" novalidate>
            ${field('Nama', 'name', '', { autocomplete: 'name' })}
            ${field('Email', 'email', '', { type: 'email', autocomplete: 'email' })}
            ${field('Topik', 'topic', 'order', { type: 'select', wide: true, options: [['order', 'Pesanan'], ['product', 'Produk'], ['other', 'Lainnya']] })}
            ${field('Pesan', 'message', '', { type: 'textarea', rows: 5, wide: true })}
            <button class="btn wide" type="submit">Kirim (simulasi) ${icon('arrow', 16)}</button>
            <p class="notice wide" id="contact-done" role="status" hidden></p>
          </form>
        </div>
      </div>`,
      mount: () => {
        const form = $('#contact');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const d = formData(form);
          const errors = {};
          if (d.name.trim().length < 3) errors.name = 'Isi nama, minimal 3 karakter.';
          if (!S.isEmail(d.email.trim())) errors.email = 'Isi email yang valid.';
          if (d.message.trim().length < 10) errors.message = 'Tulis pesan minimal 10 karakter.';
          showErrors(form, errors);
          const done = $('#contact-done');
          done.hidden = true;
          if (Object.keys(errors).length) return;
          form.reset();
          done.textContent = 'Simulasi berhasil. Pesan tidak benar-benar dikirim.';
          done.hidden = false;
        });
      }
    };
  }

  function notFound() {
    return {
      title: 'Tidak ditemukan',
      body: html`<div class="success"><p class="eyebrow">404</p><h1 tabindex="-1">Halaman tidak<br><em>ditemukan.</em></h1><p class="lead-note">Alamatnya salah, atau kontennya sudah tidak dipublikasikan.</p><a class="btn" href="#/">Kembali ke Home ${icon('arrow', 16)}</a></div>`
    };
  }

  SA.views = {
    '': home, shop: catalog, women: catalog, men: catalog, accessories: catalog, product, bag, checkout,
    confirmation, wishlist, journal, about, contact
  };
  SA.pages = { notFound, published, posts, productUrl };
})();
