/* Lapisan data: localStorage, validasi, stok, dan pesanan.
   Semua perubahan lewat transaction(): baca data terbaru, ubah salinan, tulis sekali.
   Jika ada validasi yang gagal, tidak ada apa pun yang tersimpan. */
(function () {
  'use strict';
  const SA = window.SA;
  const KEY = 'sa_store_v1';
  const CART = 'sa_cart_v1';
  const WISH = 'sa_wishlist_v1';
  const DEFAULT_LOGO = 'assets/logo/sa-logo.png';

  class StoreError extends Error {
    constructor(message, fields) { super(message); this.name = 'StoreError'; this.fields = fields || {}; }
  }

  const memory = {};
  let persistent = true;
  try { localStorage.setItem('sa_probe', '1'); localStorage.removeItem('sa_probe'); }
  catch (e) { persistent = false; }

  const readRaw = (k) => (persistent ? localStorage.getItem(k) : memory[k] ?? null);
  function writeRaw(k, v) {
    if (!persistent) { memory[k] = v; return; }
    try { localStorage.setItem(k, v); }
    catch (e) { throw new StoreError('Penyimpanan browser penuh. Kurangi ukuran atau jumlah gambar, lalu coba lagi.'); }
  }
  function readJSON(k, fallback) {
    try { const v = JSON.parse(readRaw(k)); return v ?? fallback; } catch (e) { return fallback; }
  }

  const listeners = [];
  const emit = (key, external) => listeners.forEach((fn) => fn(key, external));

  /* ---------- State utama ---------- */
  let cacheRaw = null;
  let cache = null;
  const isValid = (s) => s && s.schema === 1 && s.settings &&
    ['products', 'categories', 'collections', 'articles', 'orders'].every((k) => Array.isArray(s[k]));

  function get() {
    const raw = readRaw(KEY);
    if (raw !== null && raw === cacheRaw) return cache;
    let data = null;
    if (raw !== null) { try { data = JSON.parse(raw); } catch (e) { data = null; } }
    if (!isValid(data)) {
      if (raw !== null) { try { writeRaw(KEY + '_backup', raw); } catch (e) { /* abaikan */ } }
      data = SA.seed();
      const fresh = JSON.stringify(data);
      try { writeRaw(KEY, fresh); cacheRaw = fresh; } catch (e) { cacheRaw = null; }
    } else {
      if (data.settings.announcement === 'Toko demonstrasi · Pengiriman simulasi ke seluruh Indonesia') {
        data.settings.announcement = 'Toko Thrift · Pengiriman simulasi ke seluruh Indonesia';
        const migrated = JSON.stringify(data);
        try { writeRaw(KEY, migrated); cacheRaw = migrated; } catch (e) { cacheRaw = raw; }
      } else {
        cacheRaw = raw;
      }
    }
    cache = data;
    return cache;
  }

  const withLock = (fn) => (navigator.locks ? navigator.locks.request('sa-store', fn) : Promise.resolve().then(fn));

  function transaction(mutator) {
    return withLock(() => {
      const draft = JSON.parse(JSON.stringify(get()));
      const result = mutator(draft);
      const raw = JSON.stringify(draft);
      writeRaw(KEY, raw);
      cacheRaw = raw; cache = draft;
      return result;
    }).then((result) => { emit(KEY, false); return result; });
  }

  /* ---------- Utilitas ---------- */
  const uid = (p) => p + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
  function uniqueSlug(list, base, selfId) {
    let s = slugify(base), n = 2;
    while (list.some((x) => x.slug === s && x.id !== selfId)) s = slugify(base) + '-' + n++;
    return s;
  }
  const text = (v, max) => String(v ?? '').trim().slice(0, max || 200);
  const toInt = (v) => (String(v).trim() !== '' && Number.isInteger(Number(v)) ? Number(v) : NaN);
  const safeImage = (u) => (typeof u === 'string' &&
    /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpeg|webp|gif|svg\+xml)[;,][^\s"'<>]*|assets\/[\w\-./]+)$/i.test(u) ? u : '');
  const safeHex = (h) => (/^#[0-9a-f]{6}$/i.test(h) ? h : '#8B865C');
  function assert(ok, message, field) { if (!ok) throw new StoreError(message, field ? { [field]: message } : {}); }
  function fail(errors) {
    const keys = Object.keys(errors);
    if (keys.length) throw new StoreError(errors[keys[0]], errors);
  }

  /* ---------- Produk ---------- */
  /* base = salinan produk saat formulir dibuka (null untuk produk baru). Dipakai agar
     penyimpanan form lama tidak menimpa stok yang sudah berkurang karena pesanan. */
  function saveProduct(input, base) {
    return transaction((db) => {
      const current = base ? db.products.find((p) => p.id === base.id) : null;
      assert(!base || current, 'Produk ini sudah dihapus. Muat ulang daftar produk.');
      assert(!base || current.editedAt === base.editedAt, 'Produk ini diubah di tab lain. Muat ulang halaman sebelum menyimpan.');

      const e = {};
      const name = text(input.name, 80);
      const price = toInt(input.price);
      const compareAt = text(input.compareAt) === '' ? 0 : toInt(input.compareAt);
      if (name.length < 2) e.name = 'Isi nama produk, minimal 2 karakter.';
      if (!(price > 0)) e.price = 'Harga harus bilangan bulat lebih dari 0.';
      if (compareAt !== 0 && !(compareAt > price)) e.compareAt = 'Harga sebelum diskon harus lebih besar dari harga, atau dikosongkan.';
      if (!db.categories.some((c) => c.id === input.categoryId)) e.categoryId = 'Pilih kategori.';
      if (input.collectionId && !db.collections.some((c) => c.id === input.collectionId)) e.collectionId = 'Koleksi tidak ditemukan.';
      const colors = (input.colors || []).map((c) => ({ name: text(c.name, 30), hex: safeHex(c.hex) })).filter((c) => c.name);
      const sizes = (input.sizes || []).map((s) => text(s, 20)).filter(Boolean);
      const dup = (a) => new Set(a.map((x) => x.toLowerCase())).size !== a.length;
      if (!colors.length || dup(colors.map((c) => c.name))) e.colors = 'Isi minimal satu warna dengan nama yang berbeda.';
      if (!sizes.length || dup(sizes)) e.sizes = 'Isi minimal satu ukuran tanpa duplikat.';
      fail(e);

      const id = current ? current.id : uid('prd');
      const find = (list, c, s) => (list || []).find((v) => v.color === c && v.size === s);
      const variants = [];
      colors.forEach((c) => sizes.forEach((s) => {
        const given = find(input.variants, c.name, s);
        const stock = toInt(given ? given.stock : 0);
        assert(stock >= 0 && stock <= 99999, `Stok ${c.name} / ${s} harus bilangan bulat 0 atau lebih.`, 'variants');
        const now = current && find(current.variants, c.name, s);
        const then = base && find(base.variants, c.name, s);
        let finalStock = stock;
        if (now && then) {
          if (stock === then.stock) finalStock = now.stock;
          else assert(now.stock === then.stock, `Stok ${c.name} / ${s} berubah menjadi ${now.stock} sejak formulir dibuka. Muat ulang halaman.`, 'variants');
        }
        variants.push({ id: now ? now.id : uid('var'), color: c.name, size: s, stock: finalStock });
      }));

      const product = {
        id, slug: current ? current.slug : uniqueSlug(db.products, name), name,
        categoryId: input.categoryId, collectionId: input.collectionId || '',
        gender: ['women', 'men', 'unisex'].includes(input.gender) ? input.gender : 'unisex',
        price, compareAt, art: text(input.art, 20) || 'dress', colors, sizes, variants,
        featured: !!input.featured, description: text(input.description, 2000), material: text(input.material, 200),
        care: text(input.care, 500), images: (input.images || []).map(safeImage).filter(Boolean).slice(0, 4),
        status: input.status === 'published' ? 'published' : 'draft',
        createdAt: current ? current.createdAt : Date.now(), editedAt: Math.max(Date.now(), (current?.editedAt || 0) + 1)
      };
      if (current) db.products[db.products.indexOf(current)] = product; else db.products.push(product);
      return product;
    });
  }
  const setStatus = (kind, id, status) => transaction((db) => {
    const item = db[kind].find((x) => x.id === id);
    assert(item, 'Data tidak ditemukan.');
    item.status = status === 'published' ? 'published' : 'draft';
    item.editedAt = Math.max(Date.now(), (item.editedAt || 0) + 1);
  });
  const deleteProduct = (id) => transaction((db) => { db.products = db.products.filter((p) => p.id !== id); });

  /* ---------- Kategori & koleksi ---------- */
  function saveTaxonomy(kind, input) {
    return transaction((db) => {
      const list = db[kind];
      const current = input.id ? list.find((x) => x.id === input.id) : null;
      assert(!input.id || current, 'Data sudah dihapus.');
      const name = text(input.name, 50);
      assert(name.length >= 2, 'Isi nama, minimal 2 karakter.', 'name');
      assert(!list.some((x) => x.id !== input.id && x.name.toLowerCase() === name.toLowerCase()), 'Nama ini sudah dipakai.', 'name');
      const item = current || { id: uid(kind === 'categories' ? 'cat' : 'col') };
      item.name = name;
      item.slug = current ? current.slug : uniqueSlug(list, name);
      if (kind === 'categories') item.group = input.group === 'accessories' ? 'accessories' : 'apparel';
      else {
        item.description = text(input.description, 300);
        item.hex = safeHex(input.hex);
        item.art = current?.art || 'dress';
      }
      if (!current) list.push(item);
      return item;
    });
  }
  function deleteTaxonomy(kind, id) {
    return transaction((db) => {
      if (kind === 'categories') {
        const used = db.products.filter((p) => p.categoryId === id).length;
        assert(!used, `Kategori masih dipakai ${used} produk. Pindahkan produknya dulu.`);
      } else {
        db.products.forEach((p) => { if (p.collectionId === id) p.collectionId = ''; });
      }
      db[kind] = db[kind].filter((x) => x.id !== id);
    });
  }

  /* ---------- Artikel ---------- */
  function saveArticle(input, base) {
    return transaction((db) => {
      const current = base ? db.articles.find((a) => a.id === base.id) : null;
      assert(!base || current, 'Artikel sudah dihapus.');
      assert(!base || current.editedAt === base.editedAt, 'Artikel ini diubah di tab lain. Muat ulang halaman.');
      const e = {};
      const title = text(input.title, 120), excerpt = text(input.excerpt, 300), body = text(input.body, 20000);
      if (title.length < 3) e.title = 'Isi judul, minimal 3 karakter.';
      if (!excerpt) e.excerpt = 'Isi ringkasan.';
      if (!body) e.body = 'Isi tulisan artikel.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) e.date = 'Pilih tanggal.';
      const image = text(input.image, 3000000);
      if (image && !safeImage(image)) e.image = 'Gunakan URL https:// atau unggah gambar.';
      fail(e);
      const item = {
        id: current ? current.id : uid('art'), slug: current ? current.slug : uniqueSlug(db.articles, title),
        title, excerpt, body, date: input.date, category: text(input.category, 30) || 'Journal',
        status: input.status === 'published' ? 'published' : 'draft', image,
        art: current?.art || 'blouse', hex: current?.hex || '#8B865C',
        editedAt: Math.max(Date.now(), (current?.editedAt || 0) + 1)
      };
      if (current) db.articles[db.articles.indexOf(current)] = item; else db.articles.push(item);
      return item;
    });
  }
  const deleteArticle = (id) => transaction((db) => { db.articles = db.articles.filter((a) => a.id !== id); });

  /* ---------- Pengaturan ---------- */
  function saveSettings(input) {
    return transaction((db) => {
      const s = { ...db.settings };
      const e = {};
      ['storeName', 'tagline', 'announcement', 'heroTitle', 'heroText', 'contactPhone', 'contactAddress', 'instagram'].forEach((k) => {
        if (k in input) s[k] = text(input[k], 300);
      });
      if ('aboutText' in input) s.aboutText = text(input.aboutText, 5000);
      if (!s.storeName) e.storeName = 'Nama toko wajib diisi.';
      if ('contactEmail' in input) {
        s.contactEmail = text(input.contactEmail, 120);
        if (s.contactEmail && !isEmail(s.contactEmail)) e.contactEmail = 'Format email tidak valid.';
      }
      ['shippingStandard', 'shippingExpress', 'freeShippingMin', 'lowStock'].forEach((k) => {
        if (!(k in input)) return;
        const n = toInt(input[k]);
        if (!(n >= 0)) e[k] = 'Isi bilangan bulat 0 atau lebih.'; else s[k] = n;
      });
      if ('logo' in input) {
        if (input.logo && !safeImage(input.logo)) e.logo = 'File logo tidak didukung.'; else s.logo = input.logo;
      }
      if ('enable3d' in input) s.enable3d = !!input.enable3d;
      fail(e);
      db.settings = s;
    });
  }

  /* ---------- Harga & pesanan ---------- */
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  function shippingCost(settings, method, subtotal) {
    if (method === 'express') return settings.shippingExpress;
    return settings.freeShippingMin > 0 && subtotal >= settings.freeShippingMin ? 0 : settings.shippingStandard;
  }

  function validateCustomer(c) {
    const e = {};
    const out = {
      name: text(c.name, 80), email: text(c.email, 120), phone: text(c.phone, 25), address: text(c.address, 300),
      city: text(c.city, 60), province: text(c.province, 60), postal: text(c.postal, 10), note: text(c.note, 300)
    };
    if (out.name.length < 3) e.name = 'Isi nama lengkap, minimal 3 karakter.';
    if (!isEmail(out.email)) e.email = 'Isi email yang valid, misalnya nama@contoh.com.';
    const digits = out.phone.replace(/\D/g, '');
    if (!/^\+?[0-9\s-]+$/.test(out.phone) || digits.length < 8 || digits.length > 15) e.phone = 'Isi nomor telepon 8–15 digit.';
    if (out.address.length < 10) e.address = 'Isi alamat lengkap, minimal 10 karakter.';
    if (out.city.length < 2) e.city = 'Isi kota.';
    if (out.province.length < 2) e.province = 'Isi provinsi.';
    if (!/^\d{5,6}$/.test(out.postal)) e.postal = 'Kode pos berupa 5–6 angka.';
    return { data: out, errors: e };
  }

  function placeOrder({ token, lines, customer, shippingMethod, payment, expectedTotal }) {
    return transaction((db) => {
      assert(token, 'Sesi checkout tidak valid. Muat ulang halaman.');
      const existing = db.orders.find((o) => o.token === token);
      if (existing) return existing; // klik ganda tidak membuat pesanan kedua

      const checked = validateCustomer(customer);
      fail(checked.errors);
      assert(['standard', 'express'].includes(shippingMethod), 'Pilih metode pengiriman.');
      assert(['transfer', 'ewallet', 'cod'].includes(payment), 'Pilih metode pembayaran simulasi.');
      assert(Array.isArray(lines) && lines.length, 'Keranjang kosong.');

      const wanted = new Map();
      lines.forEach((l) => {
        const q = toInt(l.qty);
        assert(q > 0, 'Jumlah produk tidak valid.');
        const key = l.productId + '|' + l.variantId;
        wanted.set(key, (wanted.get(key) || 0) + q);
      });

      // Periksa semua baris dulu; stok baru dikurangi setelah semuanya lolos.
      const items = [], targets = [];
      for (const [key, qty] of wanted) {
        const [pid, vid] = key.split('|');
        const p = db.products.find((x) => x.id === pid && x.status === 'published');
        const v = p && p.variants.find((x) => x.id === vid);
        assert(v, 'Ada produk yang tidak lagi tersedia. Periksa Shopping Bag.');
        assert(v.stock >= qty, `Stok ${p.name} (${v.color}, ${v.size}) tinggal ${v.stock}. Ubah jumlah di Shopping Bag.`);
        targets.push([v, qty]);
        items.push({
          productId: p.id, variantId: v.id, name: p.name, color: v.color, size: v.size, price: p.price, qty,
          art: p.art, hex: (p.colors.find((c) => c.name === v.color) || {}).hex || '#8B865C'
        });
      }
      const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
      const shipping = shippingCost(db.settings, shippingMethod, subtotal);
      const total = subtotal + shipping;
      assert(total === expectedTotal, 'Harga atau ongkir baru saja berubah. Periksa total terbaru, lalu buat pesanan lagi.');

      targets.forEach(([v, qty]) => { v.stock -= qty; });
      db.orderSeq += 1;
      const now = Date.now();
      const order = {
        id: uid('ord'), number: 'SA-' + db.orderSeq, token, createdAt: now, customer: checked.data, items,
        subtotal, shipping, total, shippingMethod, payment, status: 'new', history: [{ status: 'new', at: now }],
        stockRestored: false
      };
      db.orders.push(order);
      return order;
    });
  }

  const STATUS = { new: 'Baru', processing: 'Diproses', shipped: 'Dikirim', done: 'Selesai', cancelled: 'Dibatalkan' };
  const NEXT = { new: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['done'], done: [], cancelled: [] };

  function setOrderStatus(id, status) {
    return transaction((db) => {
      const o = db.orders.find((x) => x.id === id);
      assert(o, 'Pesanan tidak ditemukan.');
      assert(NEXT[o.status].includes(status), `Status "${STATUS[o.status]}" tidak bisa diubah menjadi "${STATUS[status] || status}".`);
      let skipped = 0;
      if (status === 'cancelled' && !o.stockRestored) {
        o.items.forEach((i) => {
          const v = db.products.find((p) => p.id === i.productId)?.variants.find((x) => x.id === i.variantId);
          if (v) v.stock += i.qty; else skipped += i.qty;
        });
        o.stockRestored = true;
      }
      o.status = status;
      o.history.push({ status, at: Date.now() });
      return { skipped };
    });
  }

  const reset = () => transaction((db) => {
    Object.keys(db).forEach((k) => delete db[k]);
    Object.assign(db, SA.seed());
  });

  /* ---------- Keranjang & wishlist ---------- */
  function cartLines() {
    const raw = readJSON(CART, []);
    return Array.isArray(raw) ? raw.filter((l) => l && typeof l.productId === 'string' && Number.isInteger(l.qty) && l.qty > 0) : [];
  }
  function saveCart(lines) { writeRaw(CART, JSON.stringify(lines)); emit(CART, false); }

  function findVariant(productId, variantId) {
    const product = get().products.find((p) => p.id === productId && p.status === 'published');
    const variant = product?.variants.find((v) => v.id === variantId);
    return variant ? { product, variant } : null;
  }

  const cart = {
    lines: cartLines,
    count: () => cartLines().reduce((n, l) => n + (findVariant(l.productId, l.variantId) ? l.qty : 0), 0),
    qtyOf: (variantId) => cartLines().filter((l) => l.variantId === variantId).reduce((n, l) => n + l.qty, 0),
    add(productId, variantId, qty) {
      const found = findVariant(productId, variantId);
      assert(found, 'Produk ini tidak lagi tersedia.');
      const q = toInt(qty);
      assert(q > 0, 'Jumlah minimal 1.');
      const lines = cartLines();
      const line = lines.find((l) => l.variantId === variantId);
      const have = line ? line.qty : 0;
      assert(found.variant.stock > 0, 'Varian ini sedang habis.');
      assert(have + q <= found.variant.stock, `Stok tersedia ${found.variant.stock}, di bag Anda sudah ${have}.`);
      if (line) line.qty += q; else lines.push({ productId, variantId, qty: q });
      saveCart(lines);
    },
    setQty(variantId, qty) {
      const lines = cartLines();
      const line = lines.find((l) => l.variantId === variantId);
      if (!line) return;
      const found = findVariant(line.productId, variantId);
      assert(found, 'Produk ini tidak lagi tersedia.');
      const q = toInt(qty);
      assert(q > 0, 'Jumlah minimal 1.');
      assert(q <= found.variant.stock, `Stok tersedia hanya ${found.variant.stock}.`);
      line.qty = q;
      saveCart(lines);
    },
    remove(variantId) { saveCart(cartLines().filter((l) => l.variantId !== variantId)); },
    /* Kurangi hanya jumlah yang dipesan; item yang ditambahkan dari tab lain tetap ada. */
    subtract(items) {
      const lines = cartLines();
      items.forEach((i) => { const l = lines.find((x) => x.variantId === i.variantId); if (l) l.qty -= i.qty; });
      saveCart(lines.filter((l) => l.qty > 0));
    },
    /* Cocokkan keranjang dengan katalog terbaru. */
    resolve() {
      const lines = cartLines();
      const keep = lines.filter((l) => findVariant(l.productId, l.variantId));
      const removed = lines.length - keep.length;
      if (removed) writeRaw(CART, JSON.stringify(keep));
      const rows = keep.map((l) => {
        const { product, variant } = findVariant(l.productId, l.variantId);
        const problem = variant.stock === 0 ? 'Stok habis. Hapus item ini untuk melanjutkan.'
          : l.qty > variant.stock ? `Stok tinggal ${variant.stock}. Kurangi jumlahnya.` : '';
        return { ...l, product, variant, problem };
      });
      const subtotal = rows.reduce((n, r) => n + r.product.price * r.qty, 0);
      return { rows, removed, subtotal, ok: rows.length > 0 && rows.every((r) => !r.problem) };
    }
  };

  const wishlist = {
    ids() { const v = readJSON(WISH, []); return Array.isArray(v) ? v : []; },
    has(id) { return this.ids().includes(id); },
    toggle(id) {
      const ids = this.ids();
      const on = !ids.includes(id);
      writeRaw(WISH, JSON.stringify(on ? [...ids, id] : ids.filter((x) => x !== id)));
      emit(WISH, false);
      return on;
    },
    products() {
      const ids = this.ids();
      return get().products.filter((p) => p.status === 'published' && ids.includes(p.id));
    }
  };

  window.addEventListener('storage', (e) => {
    if (e.key === null || [KEY, CART, WISH].includes(e.key)) emit(e.key || KEY, true);
  });

  SA.store = {
    KEY, CART, WISH, DEFAULT_LOGO, StoreError, get, transaction, saveProduct, setStatus, deleteProduct,
    saveTaxonomy, deleteTaxonomy, saveArticle, deleteArticle, saveSettings, placeOrder, setOrderStatus, reset,
    validateCustomer, shippingCost, safeImage, safeHex, isEmail, uid, STATUS, NEXT,
    onChange: (fn) => listeners.push(fn),
    get persistent() { return persistent; }
  };
  SA.cart = cart;
  SA.wishlist = wishlist;
})();
