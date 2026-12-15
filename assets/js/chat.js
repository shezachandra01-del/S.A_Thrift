/* Floating AI Chat Assistant (lokal, tanpa API key eksternal, aman dari XSS). */
(function () {
  'use strict';
  const SA = window.SA;
  const { html, render, money } = SA.ui;
  const S = SA.store;

  const isAdmin = /admin\.html$/i.test(location.pathname);
  const storeHref = (hash) => (isAdmin ? 'index.html' + hash : hash);

  function reply(rawInput) {
    const q = rawInput.trim();
    const t = q.toLowerCase();
    const db = S.get();
    const s = db.settings;
    const products = db.products.filter((p) => p.status === 'published');
    const stockOf = (p) => p.variants.reduce((n, v) => n + v.stock, 0);

    // 1. Cek nomor pesanan (mis. SA-1001)
    const ordMatch = q.match(/\bSA-\d+\b/i);
    if (ordMatch) {
      const num = ordMatch[0].toUpperCase();
      const o = db.orders.find((x) => x.number.toUpperCase() === num);
      if (!o) return { text: `Pesanan ${num} tidak ditemukan di penyimpanan browser ini. Pastikan Anda membuka di browser yang sama saat checkout.` };
      return {
        text: `Pesanan ${o.number} berstatus "${S.STATUS[o.status] || o.status}".\nTotal: ${money(o.total)} (${o.items.length} jenis item).`,
        links: [{ label: `Lihat detail ${o.number}`, href: isAdmin ? `admin.html#/orders/${o.id}` : `#/confirmation/${o.id}` }]
      };
    }

    if (/\b(hai|halo|hi|hello|pagi|siang|sore|malam|mulai|help|bantuan)\b/.test(t) && t.length < 25) {
      return {
        text: `Halo! Saya asisten virtual ${s.storeName}. Anda bisa menanyakan rekomendasi produk, stok, panduan ukuran, ongkir, cara checkout, atau cek nomor pesanan (mis. SA-1001).`,
        links: [{ label: 'Jelajahi koleksi Shop', href: storeHref('#/shop') }]
      };
    }

    if (/ongkir|kirim|pengiriman|ekspres|standar|gratis|estimasi/.test(t)) {
      const free = s.freeShippingMin > 0 ? `\nGratis ongkir standar untuk belanja minimal ${money(s.freeShippingMin)}.` : '';
      return {
        text: `Pilihan pengiriman di ${s.storeName}:\n• Standar (2–4 hari kerja): ${money(s.shippingStandard)}\n• Ekspres (1–2 hari kerja): ${money(s.shippingExpress)}${free}`,
        links: [{ label: 'Buka Shopping Bag', href: storeHref('#/bag') }]
      };
    }

    if (/bayar|pembayaran|transfer|ewallet|e-wallet|qris|gopay|ovo|cod|checkout|beli|pesan/.test(t)) {
      return {
        text: 'Alur checkout terdiri dari 4 langkah: Informasi Penerima → Metode Pengiriman → Pembayaran Demo (Transfer Bank, E-Wallet, atau COD) → Tinjau & Konfirmasi Pesanan.\nSemua transaksi bersifat simulasi demonstrasi.',
        links: [
          { label: 'Lihat Shopping Bag', href: storeHref('#/bag') },
          { label: 'Mulai Checkout', href: storeHref('#/checkout') }
        ]
      };
    }

    if (/ukuran|size|dada|pinggang|pinggul|fit|muat/.test(t)) {
      return {
        text: 'Panduan ukuran standar (cm):\n• S: Dada 88 / Pinggang 70 / Pinggul 94\n• M: Dada 94 / Pinggang 76 / Pinggul 100\n• L: Dada 100 / Pinggang 82 / Pinggul 106\n• XL: Dada 108 / Pinggang 90 / Pinggul 114\nSepatu memakai ukuran EU (37–42).',
        links: [{ label: 'Lihat produk Women', href: storeHref('#/women') }]
      };
    }

    if (/kontak|hubungi|email|wa|whatsapp|telepon|alamat|toko|jam|admin/.test(t)) {
      const lines = [
        s.contactEmail ? `Email: ${s.contactEmail}` : '',
        s.contactPhone ? `Telepon/WA: ${s.contactPhone}` : '',
        s.contactAddress ? `Alamat: ${s.contactAddress}` : '',
        s.instagram ? `Instagram: ${s.instagram}` : ''
      ].filter(Boolean);
      return {
        text: lines.length ? `Informasi toko ${s.storeName}:\n${lines.join('\n')}` : `Anda dapat mengirim pesan simulasi melalui halaman Contact.`,
        links: [{ label: 'Buka halaman Contact', href: storeHref('#/contact') }]
      };
    }

    if (/diskon|promo|sale|murah|rekomendasi|unggulan|bagus|produk/.test(t)) {
      const saleList = /diskon|promo|sale/.test(t) ? products.filter((p) => p.compareAt > p.price) : [];
      const picks = (saleList.length ? saleList : products.filter((p) => p.featured).length ? products.filter((p) => p.featured) : products).slice(0, 4);
      return {
        text: saleList.length
          ? `Ada ${saleList.length} produk yang sedang diskon saat ini:`
          : `Berikut beberapa pilihan populer dari koleksi ${s.storeName}:`,
        links: picks.map((p) => ({ label: `${p.name} — ${money(p.price)}`, href: storeHref(`#/product/${p.slug}`) }))
      };
    }

    if (/pesanan|order|lacak|status/.test(t)) {
      const latest = db.orders[db.orders.length - 1];
      if (!latest) return { text: 'Belum ada pesanan tersimpan di browser ini. Tambahkan produk ke bag lalu selesaikan checkout untuk mencoba.' };
      return {
        text: `Pesanan terbaru Anda: ${latest.number} (${S.STATUS[latest.status] || latest.status}) senilai ${money(latest.total)}. Ketik nomor pesanan (mis. ${latest.number}) untuk detail.`,
        links: [{ label: `Buka ${latest.number}`, href: isAdmin ? `admin.html#/orders/${latest.id}` : `#/confirmation/${latest.id}` }]
      };
    }

    // 2. Pencarian produk berdasarkan kata kunci
    const stop = new Set(['apa', 'ada', 'yang', 'untuk', 'dan', 'atau', 'ini', 'itu', 'berapa', 'harga', 'stok', 'cari', 'mau', 'beli', 'punya', 'nya', 'di', 'ke']);
    const words = t.split(/\s+/).filter((w) => w.length > 1 && !stop.has(w));
    if (words.length) {
      const catName = (id) => db.categories.find((c) => c.id === id)?.name || '';
      const matched = products.filter((p) => {
        const hay = [p.name, p.description, p.material, p.gender, catName(p.categoryId), ...p.colors.map((c) => c.name)].join(' ').toLowerCase();
        return words.some((w) => hay.includes(w));
      }).slice(0, 4);
      if (matched.length) {
        return {
          text: `Saya menemukan ${matched.length} produk yang cocok dengan pertanyaan Anda:`,
          links: matched.map((p) => ({
            label: `${p.name} (${money(p.price)} · stok ${stockOf(p)})`,
            href: storeHref(`#/product/${p.slug}`)
          }))
        };
      }
    }

    return {
      text: 'Maaf, saya belum menemukan jawaban spesifik untuk itu. Coba tanyakan tentang nama produk (mis. "dress", "blazer", "tas"), ukuran, ongkir, pembayaran, atau nomor pesanan (SA-1001).',
      links: [{ label: 'Buka seluruh katalog', href: storeHref('#/shop') }]
    };
  }

  /* ---------- UI Widget ---------- */
  const root = document.createElement('div');
  root.id = 'sa-chat-widget';

  const fab = document.createElement('button');
  fab.type = 'button';
  fab.id = 'sa-chat-fab';
  fab.className = 'sa-chat-fab';
  fab.setAttribute('aria-label', 'Buka asisten chat AI');
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-controls', 'sa-chat-panel');
  render(fab, html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-2.9-.4-4.1-1L3 21l1.5-5.1A8.5 8.5 0 1 1 21 12Z"/></svg>`);

  const panel = document.createElement('section');
  panel.id = 'sa-chat-panel';
  panel.className = 'sa-chat-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Asisten Chat S.A.');
  render(panel, html`
    <header class="sa-chat-head">
      <div><h2>S.A. Assistant</h2><small>Asisten toko · Mode lokal</small></div>
      <button type="button" class="sa-chat-close" id="sa-chat-close" aria-label="Tutup chat">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
      </button>
    </header>
    <div class="sa-chat-msgs" id="sa-chat-msgs" aria-live="polite"></div>
    <div class="sa-chat-chips" id="sa-chat-chips">
      <button type="button" data-q="Rekomendasi produk">Rekomendasi</button>
      <button type="button" data-q="Info ongkir">Ongkir</button>
      <button type="button" data-q="Panduan ukuran">Ukuran</button>
      <button type="button" data-q="Cara checkout & bayar">Checkout</button>
    </div>
    <form class="sa-chat-form" id="sa-chat-form">
      <label for="sa-chat-input" class="sr">Tulis pertanyaan</label>
      <input id="sa-chat-input" type="text" placeholder="Tanya produk, ukuran, ongkir…" autocomplete="off" maxlength="200">
      <button type="submit">Kirim</button>
    </form>
  `);

  root.appendChild(fab);
  root.appendChild(panel);
  document.body.appendChild(root);

  const msgs = panel.querySelector('#sa-chat-msgs');
  const input = panel.querySelector('#sa-chat-input');

  function appendMsg(role, text, links) {
    const item = document.createElement('div');
    item.className = 'sa-chat-msg ' + (role === 'user' ? 'user' : 'bot');
    const p = document.createElement('div');
    p.textContent = text;
    item.appendChild(p);
    if (Array.isArray(links) && links.length) {
      const box = document.createElement('div');
      box.className = 'sa-chat-links';
      links.forEach((l) => {
        const a = document.createElement('a');
        a.href = l.href;
        a.textContent = l.label;
        const arrow = document.createElement('span');
        arrow.textContent = '→';
        a.appendChild(arrow);
        box.appendChild(a);
      });
      item.appendChild(box);
    }
    msgs.appendChild(item);
    msgs.scrollTop = msgs.scrollHeight;
  }

  appendMsg('bot', 'Halo! Ada yang bisa saya bantu? Silakan tanya soal produk, stok, ukuran, ongkir, atau pesanan Anda.');

  function toggle(open) {
    const next = open !== undefined ? open : panel.hidden;
    panel.hidden = !next;
    fab.setAttribute('aria-expanded', String(next));
    if (next) input.focus();
  }

  function ask(question) {
    const text = String(question || '').trim();
    if (!text) return;
    appendMsg('user', text);
    const res = reply(text);
    appendMsg('bot', res.text, res.links);
  }

  fab.addEventListener('click', () => toggle());
  panel.querySelector('#sa-chat-close').addEventListener('click', () => toggle(false));
  panel.querySelector('#sa-chat-chips').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-q]');
    if (b) ask(b.dataset.q);
  });
  panel.querySelector('#sa-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = input.value;
    input.value = '';
    ask(val);
  });
  msgs.addEventListener('click', (e) => {
    if (e.target.closest('a') && window.innerWidth <= 640) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) toggle(false);
  });
})();
