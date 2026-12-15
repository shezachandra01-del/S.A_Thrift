"""Uji end-to-end (opsional, tidak dibutuhkan untuk menjalankan situs).
Butuh: pip install playwright && playwright install chromium
Jalankan dari folder project: python tests/test_e2e.py
Variabel opsional: THREE_JS=/path/three.min.js (pengganti CDN saat offline)."""
import functools, http.server, json, os, re, sys, threading, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
HEADERS = json.loads((ROOT / 'vercel.json').read_text())['headers'][0]['headers']


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        for h in HEADERS:  # uji dengan CSP yang sama seperti produksi
            self.send_header(h['key'], h['value'])
        super().end_headers()

    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_port}/'
results, errors = [], []


def test(name):
    def wrap(fn):
        tests.append((name, fn))
        return fn
    return wrap


tests = []


def new_context(browser, **kw):
    ctx = browser.new_context(**kw)
    three = os.environ.get('THREE_JS')
    if three:
        ctx.route('https://cdnjs.cloudflare.com/**', lambda r: r.fulfill(path=three, content_type='application/javascript'))
    ctx.on('page', watch)
    return ctx


def watch(page):
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    page.on('console', lambda m: m.type == 'error' and errors.append(f'console: {m.text}'))
    page.on('dialog', lambda d: d.accept())


def go(page, path=''):
    page.goto(BASE + path)
    page.wait_for_selector('h1')


def state(page):
    return page.evaluate('SA.store.get()')


def stock(page, pid, color, size):
    p = next(p for p in state(page)['products'] if p['id'] == pid)
    return next(v['stock'] for v in p['variants'] if v['color'] == color and v['size'] == size)


def admin(page, route='overview'):
    page.goto(BASE + 'admin.html#/' + route)
    if page.locator('#login').count():
        page.fill('#f-user', 'admin')
        page.fill('#f-pass', 'demo123')
        page.click('#login button')
    page.wait_for_selector('#adm-nav:not([hidden])')


def fill_checkout(page):
    data = dict(name='Pembeli Contoh', email='pembeli@contoh.com', phone='0812 3456 7890',
                address='Jalan Contoh Nomor 10, Blok A', city='Jakarta', province='DKI Jakarta', postal='12345')
    for k, v in data.items():
        page.fill(f'#checkout [name={k}]', v)
    page.check('#checkout [name=agree]')


def add_to_bag(page, slug='seoul-wrap-dress', size='M', qty=1):
    go(page, '#/product/' + slug)
    page.click(f'[data-size="{size}"]')
    for _ in range(qty - 1):
        page.click('[data-step="1"]')
    page.click('[data-add]')


@test('data awal: 18 produk, 6 artikel (1 draft), logo asli dimuat')
def _(page):
    go(page)
    d = state(page)
    assert len(d['products']) == 18 and len(d['articles']) == 6
    assert sum(a['status'] == 'published' for a in d['articles']) == 5
    assert page.eval_on_selector('.brand img', 'i => i.complete && i.naturalWidth') == 408


@test('semua halaman publik terbuka tanpa error')
def _(page):
    for path in ['', '#/shop', '#/women', '#/men', '#/accessories', '#/product/penny-loafers', '#/bag', '#/checkout',
                 '#/wishlist', '#/journal', '#/journal/tas-kecil-isi-yang-cukup', '#/about', '#/contact']:
        go(page, path)
        assert 'tidak ditemukan' not in page.locator('#view h1').first.inner_text().lower(), path


@test('semua tautan internal menuju halaman yang ada')
def _(page):
    seen = set()
    for path in ['', '#/shop', '#/journal', '#/about', '#/product/seoul-wrap-dress']:
        go(page, path)
        seen |= set(page.eval_on_selector_all('a[href^="#/"]', 'a => a.map(x => x.getAttribute("href"))'))
    for href in seen:
        go(page, href)
        assert page.locator('text=Halaman tidak ditemukan').count() == 0, href


@test('pencarian, filter, urutkan, reset')
def _(page):
    go(page, '#/shop')
    count = page.locator('.count')
    expect(count).to_have_text('18 produk')
    page.fill('#f-q', 'linen')
    expect(count).to_have_text('1 produk')
    page.fill('#f-q', '')
    page.select_option('#f-cat', 'cat-bags')
    expect(count).to_have_text('2 produk')
    page.select_option('#f-cat', '')
    page.check('[name=sale]')
    expect(count).to_have_text('2 produk')
    page.uncheck('[name=sale]')
    page.select_option('#f-sort', 'low')
    expect(page.locator('#results .card h3').first).to_have_text('Washed Cotton Cap')
    page.select_option('#f-sort', 'high')
    expect(page.locator('#results .card h3').first).to_have_text('Long Wool Overcoat')
    page.fill('#f-min', '2000000')
    expect(count).to_have_text('1 produk')
    page.fill('#f-q', 'zzzz')
    expect(count).to_have_text('0 produk')
    page.locator('#results [data-reset]').click()
    expect(count).to_have_text('18 produk')
    page.click('#open-search')
    page.fill('#search-input', 'blazer')
    expect(page.locator('#search-results li').first).to_contain_text('Soft Line Blazer')
    page.press('#search-input', 'Enter')
    expect(page.locator('.count')).to_have_text('1 produk')


@test('wishlist tersimpan setelah muat ulang')
def _(page):
    go(page, '#/shop')
    heart = page.locator('[data-action=wish][data-id=prd-01]')
    heart.click()
    expect(heart).to_have_attribute('aria-pressed', 'true')
    page.reload()
    go(page, '#/wishlist')
    expect(page.locator('#view .card')).to_have_count(1)
    page.click('#view [data-action=wish]')
    expect(page.locator('#view .card')).to_have_count(0)


@test('bag: batas stok per varian, ubah jumlah, hapus, persisten')
def _(page):
    go(page, '#/product/seoul-wrap-dress')
    have = stock(page, 'prd-01', 'Terracotta', 'M')
    page.click('[data-size="M"]')
    for _i in range(have - 1):
        page.click('[data-step="1"]')
    expect(page.locator('[data-step="1"]')).to_be_disabled()
    page.click('[data-add]')
    expect(page.locator('[data-count=bag]')).to_have_text(str(have))
    expect(page.locator('[data-add]')).to_be_disabled()
    msg = page.evaluate("""() => { const v = SA.store.get().products[0].variants.find(x => x.color==='Terracotta' && x.size==='M');
        try { SA.cart.add('prd-01', v.id, 1); return 'lolos'; } catch (e) { return e.message; } }""")
    assert 'Stok tersedia' in msg, msg
    page.reload()
    go(page, '#/bag')
    expect(page.locator('.lines li')).to_have_count(1)
    page.locator('.lines [aria-label=Kurangi]').click()
    expect(page.locator('.lines output')).to_have_text(str(have - 1))
    page.click('[data-remove]')
    expect(page.locator('text=Bag Anda kosong')).to_be_visible()


@test('checkout: validasi, pesanan, stok berkurang tepat sekali, klik ganda aman')
def _(page):
    go(page)
    before = stock(page, 'prd-01', 'Terracotta', 'M')
    add_to_bag(page, qty=2)
    go(page, '#/checkout')
    page.click('#checkout button[type=submit]')
    expect(page.locator('#checkout .field-error:visible')).not_to_have_count(0)
    assert len(state(page)['orders']) == 0 and stock(page, 'prd-01', 'Terracotta', 'M') == before
    fill_checkout(page)
    page.evaluate("() => { const f = document.querySelector('#checkout'); f.requestSubmit(); f.requestSubmit(); }")
    expect(page.locator('h1')).to_contain_text('SA-1001')
    d = state(page)
    assert len(d['orders']) == 1 and d['orders'][0]['total'] == 2 * 1289000
    assert stock(page, 'prd-01', 'Terracotta', 'M') == before - 2
    expect(page.locator('[data-count=bag]')).to_be_hidden()
    page.reload()
    expect(page.locator('h1')).to_contain_text('SA-1001')
    assert len(state(page)['orders']) == 1


@test('store: token sama tidak menggandakan; jumlah berlebih tidak mengubah stok')
def _(page):
    go(page)
    r = page.evaluate("""async () => {
      const p = SA.store.get().products[0], v = p.variants[0], w = p.variants[1];
      const c = {name:'Uji Coba', email:'a@b.co', phone:'08123456789', address:'Jalan Contoh 123', city:'Kota', province:'Prov', postal:'12345'};
      const make = (token, lines) => SA.store.placeOrder({token, lines, customer:c, shippingMethod:'express', payment:'cod',
        expectedTotal: lines.reduce((n,l)=>n+p.price*l.qty,0) + 60000});
      let err = '';
      try { await make('a', [{productId:p.id,variantId:v.id,qty:1},{productId:p.id,variantId:w.id,qty:999}]); } catch (e) { err = e.message; }
      const afterFail = SA.store.get().products[0].variants[0].stock;
      let split = '';
      try { await make('b', [{productId:p.id,variantId:v.id,qty:v.stock},{productId:p.id,variantId:v.id,qty:1}]); } catch (e) { split = e.message; }
      let price = '';
      try { await SA.store.placeOrder({token:'p', lines:[{productId:p.id,variantId:v.id,qty:1}], customer:c, shippingMethod:'express', payment:'cod', expectedTotal:1}); } catch (e) { price = e.message; }
      const l = [{productId:p.id,variantId:v.id,qty:1}];
      const [x, y] = await Promise.all([make('same', l), make('same', l)]);
      return {err, split, price, afterFail, start:v.stock, end:SA.store.get().products[0].variants[0].stock, same:x.id===y.id, orders:SA.store.get().orders.length};
    }""")
    assert r['err'] and r['split'] and r['price'], r
    assert r['afterFail'] == r['start'] and r['end'] == r['start'] - 1 and r['same'] and r['orders'] == 1, r


@test('dua tab berebut stok terakhir: hanya satu pesanan berhasil')
def _(page):
    go(page)
    page.evaluate("""() => SA.store.transaction(db => { db.products[0].variants[0].stock = 1; })""")
    other = page.context.new_page()
    go(other)
    js = """(token) => { const p = SA.store.get().products[0];
      window.result = SA.store.placeOrder({token, lines:[{productId:p.id,variantId:p.variants[0].id,qty:1}],
        customer:{name:'Uji Coba', email:'a@b.co', phone:'08123456789', address:'Jalan Contoh 123', city:'Kota', province:'Prov', postal:'12345'},
        shippingMethod:'express', payment:'cod', expectedTotal:p.price+60000}).then(()=>'ok', e=>e.message); }"""
    page.evaluate(js, 't1')
    other.evaluate(js, 't2')
    out = [page.evaluate('window.result'), other.evaluate('window.result')]
    assert out.count('ok') == 1, out
    assert state(page)['products'][0]['variants'][0]['stock'] == 0
    other.close()


@test('checkout diblokir bila stok habis setelah masuk bag (perubahan dari tab lain)')
def _(page):
    add_to_bag(page)
    go(page, '#/checkout')
    other = page.context.new_page()
    go(other)
    other.evaluate("""() => SA.store.transaction(db => { db.products[0].variants.forEach(v => v.stock = 0); })""")
    expect(page.locator('text=Periksa bag Anda')).to_be_visible()
    assert len(state(page)['orders']) == 0
    other.close()


@test('contact dan newsletter: validasi dan label simulasi')
def _(page):
    go(page, '#/contact')
    page.click('#contact button')
    expect(page.locator('#contact .field-error')).to_have_count(3)
    page.fill('#f-name', 'Nama Contoh')
    page.fill('#f-email', 'a@contoh.com')
    page.fill('#f-message', 'Ini pesan percobaan yang cukup panjang.')
    page.click('#contact button')
    expect(page.locator('#contact-done')).to_contain_text('Simulasi berhasil')
    page.fill('#news-email', 'salah')
    page.click('#newsletter button')
    expect(page.locator('#newsletter .field-error')).to_have_count(1)
    page.fill('#news-email', 'a@contoh.com')
    page.click('#newsletter button')
    expect(page.locator('#newsletter-done')).to_contain_text('tidak dikirim')


@test('admin: login salah ditolak, benar diterima, logout')
def _(page):
    page.goto(BASE + 'admin.html#/products')
    page.fill('#f-user', 'admin')
    page.fill('#f-pass', 'salah')
    page.click('#login button')
    expect(page.locator('#form-error')).to_be_visible()
    admin(page, 'products')
    expect(page.locator('tbody tr')).to_have_count(18)
    page.click('#logout')
    expect(page.locator('#login')).to_be_visible()


@test('admin: tambah produk draft, publikasikan, edit, hapus; publik mengikuti')
def _(page):
    shop = page.context.new_page()
    go(shop, '#/shop')
    admin(page, 'products/new')
    page.click('#product button[type=submit]')
    expect(page.locator('#product .field-error:visible')).not_to_have_count(0)
    page.fill('#f-name', 'Produk Uji <img src=x onerror=alert(1)>')
    page.fill('#f-price', '500000')
    page.fill('[data-stock="Navy|M"]', '4')
    page.set_input_files('#img-file', str(ROOT / 'assets/logo/sa-logo.png'))
    expect(page.locator('.thumb-list img')).to_have_count(1)
    page.click('#product button[type=submit]')
    expect(page.locator('tbody tr')).to_have_count(19)
    p = state(page)['products'][-1]
    assert p['status'] == 'draft' and p['images'][0].startswith('data:image/jpeg')
    expect(shop.locator('.count')).to_have_text('18 produk')
    shop.goto(BASE + '#/product/' + p['slug'])
    expect(shop.locator('h1')).to_contain_text('tidak ditemukan')
    shop.goto(BASE + '#/shop')
    page.click(f'[data-toggle="{p["id"]}"]')
    expect(shop.locator('.count')).to_have_text('19 produk')
    assert shop.locator('img[src=x]').count() == 0
    page.click(f'a[href="#/products/edit/{p["id"]}"]')
    page.fill('#f-name', 'Produk Uji Baru')
    page.fill('#f-price', '600000')
    page.click('#product button[type=submit]')
    expect(shop.locator('#results')).to_contain_text('Rp600.000')
    page.click(f'[data-delete="{p["id"]}"]')
    expect(shop.locator('.count')).to_have_text('18 produk')
    shop.close()


@test('admin: form lama tidak menimpa stok yang berkurang karena pesanan')
def _(page):
    admin(page, 'products/edit/prd-01')
    before = stock(page, 'prd-01', 'Terracotta', 'M')
    shop = page.context.new_page()
    add_to_bag(shop)
    go(shop, '#/checkout')
    fill_checkout(shop)
    shop.click('#checkout button[type=submit]')
    expect(shop.locator('h1')).to_contain_text('SA-1001')
    page.fill('#f-description', 'Deskripsi baru')
    page.click('#product button[type=submit]')
    expect(page.locator('tbody tr')).to_have_count(18)
    assert stock(page, 'prd-01', 'Terracotta', 'M') == before - 1
    # bila stok yang sama diubah di form lama, simpan ditolak
    admin(page, 'products/edit/prd-01')
    shop.evaluate("""() => SA.store.transaction(db => { db.products[0].variants.find(v => v.color==='Terracotta' && v.size==='M').stock -= 1; })""")
    page.fill('[data-stock="Terracotta|M"]', '50')
    page.click('#product button[type=submit]')
    expect(page.locator('#form-error')).to_contain_text('sejak formulir dibuka')
    assert stock(page, 'prd-01', 'Terracotta', 'M') == before - 2
    shop.close()


@test('admin: status pesanan dan pembatalan mengembalikan stok satu kali')
def _(page):
    go(page)
    before = stock(page, 'prd-01', 'Terracotta', 'M')
    add_to_bag(page, qty=2)
    go(page, '#/checkout')
    fill_checkout(page)
    page.click('#checkout button[type=submit]')
    expect(page.locator('h1')).to_contain_text('SA-1001')
    oid = state(page)['orders'][0]['id']
    admin(page, 'orders/' + oid)
    page.click('[data-status=processing]')
    page.click('[data-status=cancelled]')
    expect(page.locator('.pill.cancelled')).to_be_visible()
    expect(page.locator('[data-status]')).to_have_count(0)
    assert stock(page, 'prd-01', 'Terracotta', 'M') == before
    err = page.evaluate(f"SA.store.setOrderStatus('{oid}','cancelled').then(()=>'', e=>e.message)")
    assert err and stock(page, 'prd-01', 'Terracotta', 'M') == before


@test('admin: kategori dan koleksi (tambah, edit, hapus, lindungi yang dipakai)')
def _(page):
    for kind, store_key in [('categories', 'categories'), ('collections', 'collections')]:
        admin(page, kind)
        n = len(state(page)[store_key])
        page.fill('#f-name', 'Uji Baru')
        page.click('#tax button[type=submit]')
        expect(page.locator('tbody tr')).to_have_count(n + 1)
        item = state(page)[store_key][-1]
        page.click(f'a[href="#/{kind}/{item["id"]}"]')
        expect(page.locator('#tax h2')).to_contain_text('Edit')
        page.fill('#f-name', 'Uji Diubah')
        page.click('#tax button[type=submit]')
        expect(page.locator('tbody')).to_contain_text('Uji Diubah')
        shop = page.context.new_page()
        go(shop, '')
        if kind == 'collections':
            expect(shop.locator('.collections')).to_contain_text('Uji Diubah')
        shop.close()
        page.click(f'[data-delete="{item["id"]}"]')
        expect(page.locator('tbody tr')).to_have_count(n)
    admin(page, 'categories')
    page.click('[data-delete="cat-dresses"]')
    expect(page.locator('#toast')).to_contain_text('masih dipakai')
    assert any(c['id'] == 'cat-dresses' for c in state(page)['categories'])


@test('admin: artikel draft tersembunyi, publikasi, edit, hapus')
def _(page):
    shop = page.context.new_page()
    go(shop, '#/journal')
    expect(shop.locator('.post')).to_have_count(5)
    shop.goto(BASE + '#/journal/catatan-koleksi-berikutnya')
    expect(shop.locator('h1')).to_contain_text('tidak ditemukan')
    shop.goto(BASE + '#/journal')
    admin(page, 'journal/new')
    page.fill('#f-title', 'Artikel Uji')
    page.fill('#f-excerpt', 'Ringkasan uji')
    page.fill('#f-body', 'Isi.\n## Subjudul\n<script>alert(1)</script>')
    page.click('#article button[type=submit]')
    expect(page.locator('tbody tr')).to_have_count(7)
    expect(shop.locator('.post')).to_have_count(5)
    a = state(page)['articles'][-1]
    page.click(f'[data-toggle="{a["id"]}"]')
    expect(shop.locator('.post')).to_have_count(6)
    shop.goto(BASE + '#/journal/' + a['slug'])
    expect(shop.locator('.article h2')).to_have_text('Subjudul')
    expect(shop.locator('.article')).to_contain_text('<script>')
    page.click(f'a[href="#/journal/edit/{a["id"]}"]')
    page.fill('#f-title', 'Artikel Diubah')
    page.click('#article button[type=submit]')
    expect(shop.locator('h1')).to_have_text('Artikel Diubah')
    page.click(f'[data-delete="{a["id"]}"]')
    expect(shop.locator('h1')).to_contain_text('tidak ditemukan')
    shop.close()


@test('admin: pengaturan, unggah logo tanpa diubah, ekspor, reset')
def _(page):
    shop = page.context.new_page()
    go(shop, '#/contact')
    admin(page, 'settings')
    page.fill('#f-announcement', 'Pengumuman uji')
    page.fill('#f-shippingStandard', '30000')
    page.set_input_files('#logo-file', str(ROOT / 'assets/logo/sa-logo.png'))
    page.click('#settings button[type=submit]')
    expect(shop.locator('#announce')).to_have_text('Pengumuman uji')
    import base64
    saved = state(page)['settings']['logo'].split(',', 1)[1]
    assert base64.b64decode(saved) == (ROOT / 'assets/logo/sa-logo.png').read_bytes()
    with page.expect_download() as dl:
        page.click('#export')
    assert len(json.loads(Path(dl.value.path()).read_text())['products']) == 18
    page.click('#reset')
    expect(shop.locator('#announce')).to_contain_text('Toko demonstrasi')
    shop.close()


@test('data localStorage rusak dipulihkan')
def _(page):
    go(page)
    page.evaluate("localStorage.setItem('sa_store_v1', '{rusak'); localStorage.setItem('sa_cart_v1','xx')")
    go(page, '#/shop')
    expect(page.locator('.count')).to_have_text('18 produk')


@test('mobile 360px: tanpa geser horizontal, menu berfungsi')
def _(page):
    page.set_viewport_size({'width': 360, 'height': 740})
    add_to_bag(page)
    for path in ['', '#/shop', '#/women', '#/product/penny-loafers', '#/bag', '#/checkout', '#/journal', '#/about', '#/contact', '#/wishlist']:
        go(page, path)
        over = page.evaluate('document.documentElement.scrollWidth - innerWidth')
        assert over <= 0, f'{path} melebar {over}px'
    page.click('#menu')
    page.locator('#nav').get_by_role('link', name='Men', exact=True).click()
    expect(page.locator('h1')).to_have_text('Men')
    expect(page.locator('#nav')).to_be_hidden()
    admin(page)
    for r in ['overview', 'products', 'products/edit/prd-15', 'categories', 'collections', 'journal', 'journal/new', 'orders', 'settings']:
        admin(page, r)
        over = page.evaluate('document.documentElement.scrollWidth - innerWidth')
        assert over <= 0, f'admin {r} melebar {over}px'


@test('animasi 3D aktif bila CDN ada, fallback CSS bila CDN diblokir')
def _(page):
    go(page)
    if os.environ.get('THREE_JS'):
        page.wait_for_selector('#drape canvas')
    page.context.unroute('https://cdnjs.cloudflare.com/**')
    page.context.route('https://cdnjs.cloudflare.com/**', lambda r: r.abort())
    before = len(errors)
    page.reload()
    page.wait_for_timeout(500)
    assert page.locator('#drape canvas').count() == 0 and page.locator('#drape').is_visible()
    del errors[before:]  # kesalahan jaringan yang disengaja


@test('dibuka langsung sebagai file:// (tanpa server)')
def _(page):
    page.goto((ROOT / 'index.html').as_uri())
    page.wait_for_selector('h1')
    page.click('#nav >> text=Shop')
    expect(page.locator('.count')).to_have_text('18 produk')
    page.goto((ROOT / 'admin.html').as_uri())
    expect(page.locator('#login')).to_be_visible()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    only = sys.argv[1] if len(sys.argv) > 1 else ''
    for name, fn in tests:
        if only not in name:
            continue
        ctx = new_context(browser, viewport={'width': 1280, 'height': 850})
        start = len(errors)
        try:
            fn(ctx.new_page())
            assert not errors[start:], errors[start:]
            results.append((True, name))
            print('LULUS ', name, flush=True)
        except Exception:
            results.append((False, name))
            print('GAGAL ', name, '\n', traceback.format_exc(limit=4), flush=True)
        ctx.close()
    browser.close()
server.shutdown()
failed = sum(not ok for ok, _ in results)
print(f'\n{len(results) - failed}/{len(results)} skenario lulus')
sys.exit(1 if failed else 0)
