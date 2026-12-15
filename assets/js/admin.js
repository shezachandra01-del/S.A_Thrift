/* Admin Dashboard demonstrasi. Login di sini BUKAN pengamanan:
   semua berjalan di browser dan siapa pun bisa melewatinya. */
(function () {
  'use strict';
  const SA = window.SA;
  const { html, raw, render, $, $$, money, date, icon, toast, showErrors, formData, field } = SA.ui;
  const S = SA.store;
  const view = $('#view');
  const SESSION = 'sa_admin_session';
  const USER = 'admin', PASS = 'demo123';

  const session = {
    get on() { try { return sessionStorage.getItem(SESSION) === '1'; } catch (e) { return this.mem; } },
    set on(v) { this.mem = v; try { v ? sessionStorage.setItem(SESSION, '1') : sessionStorage.removeItem(SESSION); } catch (e) { /* memori */ } },
    mem: false
  };

  const db = () => S.get();
  const chk = (b) => (b ? raw('checked') : '');
  const stockOf = (p) => p.variants.reduce((n, v) => n + v.stock, 0);
  const nameOf = (list, id) => list.find((x) => x.id === id)?.name || '—';
  const head = (title, action, eyebrow) => html`<header class="adm-head"><div><p class="eyebrow">${eyebrow || 'WORKSPACE'}</p><h1 tabindex="-1">${title}</h1></div>${action || ''}</header>`;
  const table = (heads, rows, emptyText) => (rows.length
    ? html`<div class="table-wrap"><table><thead><tr>${heads.map((h) => html`<th scope="col">${h}</th>`)}</tr></thead><tbody>${rows}</tbody></table></div>`
    : html`<p class="panel">${emptyText}</p>`);
  const pill = (status) => html`<span class="pill ${status}">${status === 'published' ? 'Published' : status === 'draft' ? 'Draft' : S.STATUS[status]}</span>`;

  /* Jalankan aksi, tampilkan hasil atau kesalahan. */
  async function run(action, success, form) {
    try {
      const result = await action();
      if (success) toast(success);
      return { ok: true, result };
    } catch (err) {
      if (form) {
        showErrors(form, err.fields || {});
        const box = $('#form-error', form);
        if (box) { box.textContent = err.message; box.hidden = false; }
      }
      toast(err.message);
      return { ok: false };
    }
  }
  const formError = raw('<p class="field-error wide" id="form-error" role="alert" hidden></p>');

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('File tidak bisa dibaca.'));
      r.readAsDataURL(file);
    });
  }
  /* Foto produk/artikel diperkecil agar muat di localStorage. */
  async function shrink(file) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Gunakan gambar PNG, JPG, atau WebP.');
    if (file.size > 8 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 8 MB.');
    const url = await readFile(file);
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Gambar rusak.')); img.src = url; });
    const k = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#E8DDCC'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  }

  /* ---------- Login ---------- */
  function login() {
    return {
      title: 'Login',
      body: html`<div class="admin-login">
        <div class="login-editorial">
          <div class="login-brand"><span>S.A.</span><small>BEYOND THE ORDINARY</small></div>
          <div>
            <p class="eyebrow">S.A. STUDIO ADMIN</p>
            <h1 tabindex="-1">Beyond the<br><em>ordinary.</em></h1>
            <p>Ruang kerja terukur untuk mengelola produk, artikel editorial, dan setiap pengalaman pelanggan.</p>
          </div>
          <span>Atelier No. 04 · Jakarta</span>
        </div>
        <div class="login-form-pane">
          <div class="login">
            <p class="eyebrow">WELCOME BACK</p>
            <h2>Masuk ke studio</h2>
            <p class="note">Akun demonstrasi: <strong>${USER}</strong> / <strong>${PASS}</strong>. Login ini hanya simulasi, bukan pengamanan.</p>
            <form id="login" novalidate>
              ${field('Username', 'user', '', { autocomplete: 'username' })}
              ${field('Password', 'pass', '', { type: 'password', autocomplete: 'current-password' })}
              ${formError}
              <button class="btn block" type="submit">Masuk ke dashboard ${icon('arrow', 16)}</button>
            </form>
            <a class="back-link" href="index.html">← Kembali ke toko</a>
          </div>
        </div>
      </div>`,
      mount: () => $('#login').addEventListener('submit', (e) => {
        e.preventDefault();
        const d = formData(e.target);
        if (d.user.trim() === USER && d.pass === PASS) { session.on = true; route(true); }
        else { const box = $('#form-error'); box.textContent = 'Username atau password salah.'; box.hidden = false; }
      })
    };
  }

  /* ---------- Overview ---------- */
  function overview() {
    const d = db();
    const valid = d.orders.filter((o) => o.status !== 'cancelled');
    const low = d.products.flatMap((p) => p.variants.filter((v) => v.stock <= d.settings.lowStock).map((v) => ({ p, v }))).sort((a, b) => a.v.stock - b.v.stock);
    const stats = [
      ['Nilai pesanan (simulasi)', money(valid.reduce((n, o) => n + o.total, 0))],
      ['Total pesanan', d.orders.length],
      ['Perlu diproses', d.orders.filter((o) => o.status === 'new').length],
      ['Produk tayang', d.products.filter((p) => p.status === 'published').length]
    ];
    return {
      title: 'Overview',
      body: html`${head('Overview', html`<a class="btn small" href="#/products/new">${icon('plus', 14)} Tambah produk</a>`, 'RINGKASAN STUDIO')}
        <dl class="stats">${stats.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
        <h2>Pesanan terbaru</h2>${orderTable(d.orders.slice().reverse().slice(0, 5))}
        <h2>Stok menipis (${low.length} varian)</h2>
        ${table(['Produk', 'Varian', 'Stok', ''], low.slice(0, 12).map(({ p, v }) => html`<tr><td>${p.name}</td><td>${v.color}, ${v.size}</td><td>${v.stock}</td><td><a class="link" href="${'#/products/edit/' + p.id}">Ubah stok</a></td></tr>`), 'Semua stok aman.')}`
    };
  }

  /* ---------- Produk ---------- */
  let productFilter = { q: '', status: '' };
  function products(parts) {
    if (parts[1] === 'new') return productForm(null);
    if (parts[1] === 'edit') {
      const p = db().products.find((x) => x.id === parts[2]);
      return p ? productForm(p) : missing();
    }
    const rows = () => {
      const q = productFilter.q.toLowerCase();
      const list = db().products.filter((p) => p.name.toLowerCase().includes(q) && (!productFilter.status || p.status === productFilter.status));
      return table(['Produk', 'Kategori', 'Harga', 'Stok', 'Status', 'Aksi'], list.map((p) => html`<tr>
        <td><span class="with-img"><img src="${SA.productImages(p)[0]}" alt="">${p.name}</span></td>
        <td>${nameOf(db().categories, p.categoryId)}</td><td>${money(p.price)}</td><td>${stockOf(p)}</td><td>${pill(p.status)}</td>
        <td class="row-actions"><a class="btn ghost small" href="${'#/products/edit/' + p.id}">Edit</a>
          <button class="btn ghost small" data-toggle="${p.id}" data-focus="t-${p.id}">${p.status === 'published' ? 'Jadikan draft' : 'Publikasikan'}</button>
          <button class="btn danger small" data-delete="${p.id}" aria-label="${'Hapus ' + p.name}">Hapus</button></td></tr>`), 'Tidak ada produk.');
    };
    return {
      title: 'Products',
      body: html`${head('Products', html`<a class="btn small" href="#/products/new">${icon('plus', 14)} Tambah produk</a>`, 'KATALOG')}
        <div class="toolbar">${field('Cari nama', 'q', productFilter.q, { type: 'search', placeholder: 'Cari produk…' })}
          ${field('Status', 'status', productFilter.status, { type: 'select', options: [['', 'Semua'], ['published', 'Published'], ['draft', 'Draft']] })}</div>
        <div id="list">${rows()}</div>`,
      mount: () => {
        $('.toolbar').addEventListener('input', (e) => { productFilter[e.target.name] = e.target.value; render($('#list'), rows()); });
        $('#list').addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          const p = db().products.find((x) => x.id === (b.dataset.toggle || b.dataset.delete));
          if (!p) return;
          if (b.dataset.toggle) run(() => S.setStatus('products', p.id, p.status === 'published' ? 'draft' : 'published'), 'Status produk diperbarui.');
          else if (confirm(`Hapus "${p.name}"? Riwayat pesanan tetap tersimpan.`)) run(() => S.deleteProduct(p.id), 'Produk dihapus.');
        });
      }
    };
  }

  function productForm(base) {
    const d = db();
    const p = base || { name: '', categoryId: d.categories[0]?.id, collectionId: '', gender: 'women', price: '', compareAt: 0, art: 'dress', colors: [{ name: 'Navy', hex: '#172332' }], sizes: ['S', 'M', 'L'], variants: [], status: 'draft', featured: false, images: [], description: '', material: '', care: '' };
    let colors = p.colors.map((c) => ({ ...c }));
    let sizesText = p.sizes.join(', ');
    let images = p.images.slice();
    const stocks = new Map(p.variants.map((v) => [v.color + '|' + v.size, String(v.stock)]));
    const sizes = () => sizesText.split(',').map((s) => s.trim()).filter(Boolean);

    const colorRows = () => colors.map((c, i) => html`<div class="color-row">
      <input type="text" value="${c.name}" data-cname="${i}" aria-label="${'Nama warna ' + (i + 1)}">
      <input type="color" value="${c.hex}" data-chex="${i}" aria-label="${'Kode warna ' + (i + 1)}">
      <button type="button" class="btn ghost small" data-cdel="${i}" ${colors.length < 2 ? raw('disabled') : ''}>Hapus</button></div>`);
    const matrix = () => {
      const cs = colors.map((c) => c.name.trim()).filter(Boolean), ss = sizes();
      if (!cs.length || !ss.length) return html`<p class="note">Isi warna dan ukuran untuk mengatur stok.</p>`;
      return html`<div class="table-wrap"><table class="matrix"><thead><tr><th scope="col">Warna / Ukuran</th>${ss.map((s) => html`<th scope="col">${s}</th>`)}</tr></thead>
        <tbody>${cs.map((c) => html`<tr><th scope="row">${c}</th>${ss.map((s) => html`<td><input type="number" min="0" step="1" data-stock="${c + '|' + s}" value="${stocks.get(c + '|' + s) ?? '0'}" aria-label="${`Stok ${c} ${s}`}"></td>`)}</tr>`)}</tbody></table></div>`;
    };
    const imageList = () => (images.length
      ? html`<div class="thumb-list">${images.map((src, i) => html`<figure><img src="${S.safeImage(src)}" alt="${'Gambar ' + (i + 1)}"><button type="button" class="btn ghost small" data-imgdel="${i}">Hapus</button></figure>`)}</div>`
      : html`<p class="note">Belum ada foto. Toko memakai ilustrasi sesuai bentuk yang dipilih.</p>`);

    return {
      title: base ? 'Edit product' : 'Add product',
      body: html`${head(base ? 'Edit product' : 'Add product', html`<a class="btn ghost small" href="#/products">Kembali</a>`, 'KATALOG')}
        <form id="product" class="form-grid panel" novalidate>
          ${field('Nama produk', 'name', p.name, { wide: true })}
          ${field('Harga (Rp)', 'price', p.price, { type: 'number', min: 1 })}
          ${field('Harga sebelum diskon (opsional)', 'compareAt', p.compareAt || '', { type: 'number', min: 0 })}
          ${field('Kategori', 'categoryId', p.categoryId, { type: 'select', options: d.categories.map((c) => [c.id, c.name]) })}
          ${field('Koleksi', 'collectionId', p.collectionId, { type: 'select', options: [['', 'Tanpa koleksi'], ...d.collections.map((c) => [c.id, c.name])] })}
          ${field('Untuk', 'gender', p.gender, { type: 'select', options: [['women', 'Women'], ['men', 'Men'], ['unisex', 'Unisex']] })}
          ${field('Status', 'status', p.status, { type: 'select', options: [['draft', 'Draft (tidak tampil)'], ['published', 'Published']] })}
          ${field('Deskripsi', 'description', p.description, { type: 'textarea', wide: true })}
          ${field('Material', 'material', p.material)}
          ${field('Perawatan', 'care', p.care)}
          <label class="check wide"><input type="checkbox" name="featured" value="1" ${chk(p.featured)}> Tampilkan sebagai unggulan di Home</label>
          <fieldset class="wide"><legend>Warna</legend><div id="colors">${colorRows()}</div><button type="button" class="btn ghost small" data-cadd>Tambah warna</button></fieldset>
          ${field('Ukuran (pisahkan dengan koma)', 'sizes', sizesText, { wide: true })}
          <fieldset class="wide"><legend>Stok per varian</legend><div id="matrix">${matrix()}</div></fieldset>
          <fieldset class="wide"><legend>Foto (maksimal 4)</legend><div id="images">${imageList()}</div>
            <div class="form-grid">
              <div class="field"><label for="img-file">Unggah gambar</label><input id="img-file" type="file" accept="image/png,image/jpeg,image/webp" multiple></div>
              <div class="field"><label for="img-url">Atau URL https://</label><input id="img-url" type="url"><button type="button" class="btn ghost small" data-imgurl>Tambah URL</button></div>
            </div></fieldset>
          ${field('Bentuk ilustrasi (bila tanpa foto)', 'art', p.art, { type: 'select', options: SA.artShapes.map((s) => [s, s]) })}
          ${formError}
          <div class="wide actions"><button class="btn" type="submit">Simpan produk</button><a class="btn ghost" href="#/products">Batal</a></div>
        </form>`,
      mount: () => {
        const form = $('#product');
        const redrawMatrix = () => render($('#matrix'), matrix());
        form.addEventListener('input', (e) => {
          const t = e.target;
          if (t.dataset.stock !== undefined) stocks.set(t.dataset.stock, t.value);
          else if (t.dataset.cname !== undefined) {
            const i = Number(t.dataset.cname);
            const old = colors[i].name.trim(), next = t.value.trim();
            sizes().forEach((s) => { const v = stocks.get(old + '|' + s); if (v !== undefined && next) stocks.set(next + '|' + s, v); });
            colors[i].name = t.value; redrawMatrix();
          } else if (t.dataset.chex !== undefined) colors[Number(t.dataset.chex)].hex = t.value;
          else if (t.name === 'sizes') { sizesText = t.value; redrawMatrix(); }
        });
        $('#img-file').addEventListener('change', async (e) => {
          try {
            for (const file of Array.from(e.target.files)) {
              if (images.length >= 4) { toast('Maksimal 4 gambar.'); break; }
              images.push(await shrink(file));
              render($('#images'), imageList());
            }
          } catch (err) { toast(err.message); }
          e.target.value = '';
        });
        form.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.hasAttribute('data-cadd')) { colors.push({ name: '', hex: '#8B865C' }); render($('#colors'), colorRows()); $(`[data-cname="${colors.length - 1}"]`).focus(); }
          else if (b.dataset.cdel !== undefined) { colors.splice(Number(b.dataset.cdel), 1); render($('#colors'), colorRows()); redrawMatrix(); }
          else if (b.dataset.imgdel !== undefined) { images.splice(Number(b.dataset.imgdel), 1); render($('#images'), imageList()); }
          else if (b.hasAttribute('data-imgurl')) {
            const input = $('#img-url');
            const url = input.value.trim();
            if (!/^https:\/\//i.test(url) || !S.safeImage(url)) return toast('Masukkan URL gambar yang diawali https://');
            if (images.length >= 4) return toast('Maksimal 4 gambar.');
            images.push(url); input.value = ''; render($('#images'), imageList());
          }
        });
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const data = formData(form);
          const variants = [];
          colors.forEach((c) => sizes().forEach((s) => variants.push({ color: c.name.trim(), size: s, stock: stocks.get(c.name.trim() + '|' + s) ?? '0' })));
          const button = $('button[type=submit]', form);
          button.disabled = true;
          const res = await run(() => S.saveProduct({ ...data, featured: !!data.featured, colors, sizes: sizes(), variants, images }, base), 'Produk disimpan.', form);
          button.disabled = false;
          if (res.ok) location.hash = '#/products';
        });
      }
    };
  }

  /* ---------- Kategori & koleksi ---------- */
  function taxonomy(kind, editId) {
    const isCat = kind === 'categories';
    const label = isCat ? 'Category' : 'Collection';
    const item = db()[kind].find((x) => x.id === editId);
    const base = item || { name: '', group: 'apparel', description: '', hex: '#5F6650' };
    const count = (id) => db().products.filter((p) => p[isCat ? 'categoryId' : 'collectionId'] === id).length;
    return {
      title: isCat ? 'Categories' : 'Collections',
      body: html`${head(isCat ? 'Categories' : 'Collections', '', 'MERCHANDISING')}
        <form id="tax" class="form-grid panel" novalidate>
          <h2 class="wide">${item ? `Edit ${label.toLowerCase()}` : `Tambah ${label.toLowerCase()}`}</h2>
          ${field('Nama', 'name', base.name, { wide: !isCat })}
          ${isCat ? field('Kelompok', 'group', base.group, { type: 'select', options: [['apparel', 'Pakaian (Women/Men)'], ['accessories', 'Accessories']] })
            : html`${field('Deskripsi', 'description', base.description, { wide: true })}${field('Warna sampul', 'hex', base.hex, { type: 'color' })}`}
          ${formError}
          <div class="wide actions"><button class="btn small" type="submit">Simpan</button>${item ? html`<a class="btn ghost small" href="${'#/' + kind}">Batal edit</a>` : ''}</div>
        </form>
        ${table(['Nama', isCat ? 'Kelompok' : 'Deskripsi', 'Produk', 'Aksi'], db()[kind].map((x) => html`<tr><td>${x.name}</td>
          <td>${isCat ? (x.group === 'accessories' ? 'Accessories' : 'Pakaian') : x.description}</td><td>${count(x.id)}</td>
          <td class="row-actions"><a class="btn ghost small" href="${`#/${kind}/${x.id}`}">Edit</a><button class="btn danger small" data-delete="${x.id}" aria-label="${'Hapus ' + x.name}">Hapus</button></td></tr>`), 'Belum ada data.')}`,
      mount: () => {
        const form = $('#tax');
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const res = await run(() => S.saveTaxonomy(kind, { ...formData(form), id: item?.id }), `${label} disimpan.`, form);
          if (res.ok) { if (item) location.hash = '#/' + kind; else route(); }
        });
        view.querySelectorAll('[data-delete]').forEach((b) => b.addEventListener('click', async () => {
          const target = db()[kind].find((x) => x.id === b.dataset.delete);
          const note = isCat ? '' : ' Produk di dalamnya menjadi tanpa koleksi.';
          if (target && confirm(`Hapus "${target.name}"?${note}`)) {
            const res = await run(() => S.deleteTaxonomy(kind, target.id), `${label} dihapus.`);
            if (res.ok) route();
          }
        }));
      }
    };
  }

  /* ---------- Journal ---------- */
  function journal(parts) {
    if (parts[1] === 'new') return articleForm(null);
    if (parts[1] === 'edit') {
      const a = db().articles.find((x) => x.id === parts[2]);
      return a ? articleForm(a) : missing();
    }
    const list = db().articles.slice().sort((a, b) => b.date.localeCompare(a.date));
    return {
      title: 'Journal',
      body: html`${head('Journal', html`<a class="btn small" href="#/journal/new">${icon('plus', 14)} Tulis artikel</a>`, 'EDITORIAL')}
        ${table(['Judul', 'Topik', 'Tanggal', 'Status', 'Aksi'], list.map((a) => html`<tr><td>${a.title}</td><td>${a.category}</td><td>${date(a.date)}</td><td>${pill(a.status)}</td>
          <td class="row-actions"><a class="btn ghost small" href="${'#/journal/edit/' + a.id}">Edit</a>
          <button class="btn ghost small" data-toggle="${a.id}" data-focus="t-${a.id}">${a.status === 'published' ? 'Jadikan draft' : 'Publikasikan'}</button>
          <button class="btn danger small" data-delete="${a.id}" aria-label="${'Hapus ' + a.title}">Hapus</button></td></tr>`), 'Belum ada artikel.')}`,
      mount: () => view.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        const a = db().articles.find((x) => x.id === (b.dataset.toggle || b.dataset.delete));
        if (!a) return;
        if (b.dataset.toggle) run(() => S.setStatus('articles', a.id, a.status === 'published' ? 'draft' : 'published'), 'Status artikel diperbarui.');
        else if (confirm(`Hapus artikel "${a.title}"?`)) run(() => S.deleteArticle(a.id), 'Artikel dihapus.');
      }))
    };
  }

  function articleForm(base) {
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const a = base || { title: '', category: 'Styling', date: today, status: 'draft', excerpt: '', body: '', image: '' };
    let image = a.image;
    const preview = () => (image ? html`<img class="preview" src="${S.safeImage(image)}" alt="Pratinjau sampul"><button type="button" class="btn ghost small" data-imgdel>Hapus gambar</button>` : html`<p class="note">Tanpa gambar, sampul memakai ilustrasi.</p>`);
    return {
      title: base ? 'Edit artikel' : 'Tulis artikel',
      body: html`${head(base ? 'Edit artikel' : 'Tulis artikel', html`<a class="btn ghost small" href="#/journal">Kembali</a>`, 'EDITORIAL')}
        <form id="article" class="form-grid panel" novalidate>
          ${field('Judul', 'title', a.title, { wide: true })}
          ${field('Topik', 'category', a.category)}
          ${field('Tanggal', 'date', a.date, { type: 'date' })}
          ${field('Status', 'status', a.status, { type: 'select', options: [['draft', 'Draft (tidak tampil)'], ['published', 'Published']] })}
          ${field('Ringkasan', 'excerpt', a.excerpt, { type: 'textarea', rows: 2, wide: true })}
          ${field('Isi', 'body', a.body, { type: 'textarea', rows: 14, wide: true, hint: 'Teks biasa. Awali baris dengan "## " untuk subjudul.' })}
          <div class="field wide"><label for="cover">Gambar sampul (opsional)</label><div id="cover-preview">${preview()}</div><input id="cover" type="file" accept="image/png,image/jpeg,image/webp"></div>
          ${formError}
          <div class="wide actions"><button class="btn" type="submit">Simpan artikel</button><a class="btn ghost" href="#/journal">Batal</a></div>
        </form>`,
      mount: () => {
        const form = $('#article');
        $('#cover').addEventListener('change', async (e) => {
          if (!e.target.files[0]) return;
          try { image = await shrink(e.target.files[0]); render($('#cover-preview'), preview()); } catch (err) { toast(err.message); }
        });
        form.addEventListener('click', (e) => { if (e.target.closest('[data-imgdel]')) { image = ''; render($('#cover-preview'), preview()); $('#cover').value = ''; } });
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const res = await run(() => S.saveArticle({ ...formData(form), image }, base), 'Artikel disimpan.', form);
          if (res.ok) location.hash = '#/journal';
        });
      }
    };
  }

  /* ---------- Pesanan ---------- */
  function orderTable(list) {
    return table(['Nomor', 'Tanggal', 'Pembeli', 'Total', 'Status'], list.map((o) => html`<tr><td><a class="link" href="${'#/orders/' + o.id}">${o.number}</a></td>
      <td>${date(o.createdAt)}</td><td>${o.customer.name}</td><td>${money(o.total)}</td><td>${pill(o.status)}</td></tr>`), 'Belum ada pesanan. Buat satu lewat checkout di toko.');
  }
  let orderFilter = '';
  function orders(parts) {
    if (parts[1]) return orderDetail(parts[1]);
    const rows = () => orderTable(db().orders.slice().reverse().filter((o) => !orderFilter || o.status === orderFilter));
    return {
      title: 'Orders',
      body: html`${head('Orders', '', 'PENJUALAN')}<div class="toolbar">${field('Status', 'status', orderFilter, { type: 'select', options: [['', 'Semua'], ...Object.entries(S.STATUS)] })}</div><div id="list">${rows()}</div>`,
      mount: () => $('#f-status').addEventListener('change', (e) => { orderFilter = e.target.value; render($('#list'), rows()); })
    };
  }
  function orderDetail(id) {
    const o = db().orders.find((x) => x.id === id);
    if (!o) return missing();
    const c = o.customer;
    return {
      title: o.number,
      body: html`${head('Pesanan ' + o.number, html`<a class="btn ghost small" href="#/orders">Kembali</a>`, 'DETAIL PESANAN')}
        <div class="panel"><p>${pill(o.status)} ${date(o.createdAt)}</p>
          <h2>Pembeli</h2><p>${c.name}<br>${c.email}<br>${c.phone}<br>${c.address}, ${c.city}, ${c.province} ${c.postal}${c.note ? html`<br>Catatan: ${c.note}` : ''}</p>
          <h2>Item</h2>${table(['Produk', 'Varian', 'Jumlah', 'Subtotal'], o.items.map((i) => html`<tr><td>${i.name}</td><td>${i.color}, ${i.size}</td><td>${i.qty}</td><td>${money(i.qty * i.price)}</td></tr>`), '')}
          <p>Ongkir ${o.shippingMethod === 'express' ? 'ekspres' : 'standar'}: ${money(o.shipping)}<br><strong>Total: ${money(o.total)}</strong><br>Pembayaran: ${({ transfer: 'Transfer bank', ewallet: 'E-Wallet', cod: 'Bayar di tempat (COD)' }[o.payment] || o.payment)} (simulasi)</p>
          <h2>Ubah status</h2>
          ${S.NEXT[o.status].length ? html`<div class="actions">${S.NEXT[o.status].map((s) => html`<button type="button" class="btn small ${s === 'cancelled' ? 'danger' : ''}" data-status="${s}">${s === 'cancelled' ? 'Batalkan pesanan' : 'Tandai ' + S.STATUS[s]}</button>`)}</div>`
            : html`<p class="note">Status ${S.STATUS[o.status]} sudah final.${o.stockRestored ? ' Stok sudah dikembalikan.' : ''}</p>`}
        </div>`,
      mount: () => view.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', async () => {
        const s = b.dataset.status;
        if (s === 'cancelled' && !confirm('Batalkan pesanan dan kembalikan stoknya? Tindakan ini tidak bisa diurungkan.')) return;
        b.disabled = true;
        const res = await run(() => S.setOrderStatus(o.id, s), s === 'cancelled' ? 'Pesanan dibatalkan, stok dikembalikan.' : 'Status diperbarui.');
        if (res.ok && res.result.skipped) toast(`${res.result.skipped} item tidak bisa dikembalikan karena variannya sudah dihapus.`);
      }))
    };
  }

  /* ---------- Pengaturan ---------- */
  function settings() {
    const s = db().settings;
    let newLogo = null;
    const preview = () => html`<img class="preview logo-preview" src="${S.safeImage(newLogo === null ? s.logo : newLogo) || S.DEFAULT_LOGO}" alt="Logo saat ini">`;
    return {
      title: 'Store Settings',
      body: html`${head('Store Settings', '', 'PENGATURAN')}
        <form id="settings" class="form-grid panel" novalidate>
          <h2 class="wide">Identitas</h2>
          ${field('Nama toko', 'storeName', s.storeName)}${field('Tagline', 'tagline', s.tagline)}
          <div class="field wide"><label for="logo-file">Logo kustom (PNG, JPG, atau WebP maksimal 1 MB)</label><div id="logo-preview">${preview()}</div>
            <input id="logo-file" type="file" accept="image/png,image/jpeg,image/webp">
            <button type="button" class="btn ghost small" data-logo-reset>Pakai tampilan wordmark bawaan</button></div>
          ${field('Pengumuman di atas header', 'announcement', s.announcement, { wide: true })}
          ${field('Judul utama Home', 'heroTitle', s.heroTitle)}${field('Teks Home', 'heroText', s.heroText)}
          ${field('Teks halaman About', 'aboutText', s.aboutText, { type: 'textarea', rows: 7, wide: true })}
          <label class="check wide"><input type="checkbox" name="enable3d" value="1" ${chk(s.enable3d)}> Animasi kain 3D halus di Home</label>
          <h2 class="wide">Pengiriman dan stok</h2>
          ${field('Ongkir standar (Rp)', 'shippingStandard', s.shippingStandard, { type: 'number', min: 0 })}
          ${field('Ongkir ekspres (Rp)', 'shippingExpress', s.shippingExpress, { type: 'number', min: 0 })}
          ${field('Minimal gratis ongkir (0 = nonaktif)', 'freeShippingMin', s.freeShippingMin, { type: 'number', min: 0 })}
          ${field('Batas stok menipis', 'lowStock', s.lowStock, { type: 'number', min: 0 })}
          <h2 class="wide">Kontak resmi</h2><p class="note wide">Kosongkan bila belum ada. Hanya yang diisi akan tampil di halaman Contact.</p>
          ${field('Email', 'contactEmail', s.contactEmail, { type: 'email' })}${field('Telepon', 'contactPhone', s.contactPhone)}
          ${field('Alamat', 'contactAddress', s.contactAddress)}${field('Instagram', 'instagram', s.instagram)}
          ${formError}
          <div class="wide actions"><button class="btn" type="submit">Simpan pengaturan</button></div>
        </form>
        <div class="panel"><h2>Data demonstrasi</h2><p class="note">Data tersimpan hanya di browser ini.</p>
          <div class="actions"><button type="button" class="btn ghost small" id="export">Unduh cadangan JSON</button><button type="button" class="btn danger small" id="reset">Kembalikan data awal</button></div></div>`,
      mount: () => {
        const form = $('#settings');
        $('#logo-file').addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 1024 * 1024) { e.target.value = ''; return toast('Gunakan PNG, JPG, atau WebP maksimal 1 MB.'); }
          try { newLogo = await readFile(file); render($('#logo-preview'), preview()); } catch (err) { toast(err.message); }
        });
        $('[data-logo-reset]').addEventListener('click', () => { newLogo = ''; $('#logo-file').value = ''; render($('#logo-preview'), preview()); toast('Tekan Simpan pengaturan untuk menerapkan.'); });
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const data = { ...formData(form) };
          data.enable3d = !!data.enable3d;
          if (newLogo !== null) data.logo = newLogo;
          const res = await run(() => S.saveSettings(data), 'Pengaturan disimpan.', form);
          if (res.ok) route();
        });
        $('#export').addEventListener('click', () => {
          const url = URL.createObjectURL(new Blob([JSON.stringify(db(), null, 2)], { type: 'application/json' }));
          const a = document.createElement('a');
          a.href = url; a.download = 'sa-data.json'; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          toast('Cadangan diunduh.');
        });
        $('#reset').addEventListener('click', async () => {
          if (!confirm('Kembalikan semua produk, artikel, pesanan, dan pengaturan ke data awal?')) return;
          const res = await run(() => S.reset(), 'Data awal dipulihkan.');
          if (res.ok) route();
        });
      }
    };
  }

  function missing() { return { title: 'Tidak ditemukan', body: html`${head('Data tidak ditemukan')}<p><a class="link" href="#/overview">Kembali ke Overview</a></p>` }; }

  /* ---------- Router ---------- */
  const ROUTES = {
    overview, products, journal, orders, settings,
    categories: (p) => taxonomy('categories', p[1]),
    collections: (p) => taxonomy('collections', p[1])
  };
  let lastHash = null;
  const parts = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const isForm = (p) => p[1] === 'new' || p[1] === 'edit' || ['settings', 'categories', 'collections'].includes(p[0]);

  function route(focus) {
    const p = parts();
    const authed = session.on;
    const key = p[0] || 'overview';
    const page = !authed ? login() : (Object.prototype.hasOwnProperty.call(ROUTES, key) ? ROUTES[key](p) : missing());
    const navigated = lastHash !== location.hash;
    const focusKey = document.activeElement?.dataset?.focus;
    lastHash = location.hash;
    $('#adm-nav').hidden = !authed;
    $('#adm-topbar').hidden = !authed;
    $('#adm-nav').classList.remove('open');
    $('.adm').classList.toggle('guest', !authed);
    const newCount = db().orders.filter((o) => o.status === 'new').length;
    const badge = $('#nav-orders-badge');
    if (badge) { badge.textContent = newCount; badge.hidden = !newCount; }
    render(view, page.body);
    if (page.mount) page.mount();
    document.title = `${page.title} | ${db().settings.storeName} Admin`;
    $$('#adm-nav a[href^="#/"]').forEach((a) => a.setAttribute('aria-current', a.getAttribute('href') === '#/' + key ? 'page' : 'false'));
    if (navigated || focus) { window.scrollTo(0, 0); $('h1', view)?.focus({ preventScroll: true }); }
    else if (focusKey) $(`[data-focus="${CSS.escape(focusKey)}"]`, view)?.focus({ preventScroll: true });
  }

  $('#adm-menu')?.addEventListener('click', () => $('#adm-nav').classList.toggle('open'));
  $('#logout').addEventListener('click', () => { session.on = false; location.hash = ''; route(true); });
  $('.skip').addEventListener('click', (e) => { e.preventDefault(); view.focus(); });

  S.onChange((key, external) => {
    if (key !== S.KEY || !session.on) return;
    const p = parts();
    if (isForm(p)) { if (external) toast('Data toko berubah di tab lain. Muat ulang untuk melihat versi terbaru.'); return; }
    route();
  });
  window.addEventListener('hashchange', () => route());
  route();
})();
