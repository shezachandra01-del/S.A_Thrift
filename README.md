# S.A. — Beyond the Ordinary

Website e-commerce fashion B2C **demonstrasi**: toko publik dan Admin Dashboard.
HTML5, CSS3, dan Vanilla JavaScript. Tanpa framework, npm, atau build step.

## Menjalankan
1. Ekstrak `S.A-Fashion-Website.zip`, buka folder `S.A-Fashion-Website` di VS Code.
2. Disarankan: pasang ekstensi **Live Server**, klik kanan `index.html` > *Open with Live Server*.
   Alternatif: `python -m http.server 8000`, lalu buka `http://localhost:8000`.
3. `index.html` juga bisa dibuka langsung (diuji di Chromium). Di sebagian browser, data `file://`
   mungkin tidak terbagi antara toko dan admin, jadi server lokal lebih aman.

**Admin:** `admin.html`, username `admin`, password `demo123`.

## Halaman
Alamat memakai hash (`index.html#/shop`) agar berjalan di hosting statis mana pun.

| Publik | Alamat | Admin | Alamat |
|---|---|---|---|
| Home | `#/` | Overview | `#/overview` |
| Shop, Women, Men, Accessories | `#/shop` `#/women` `#/men` `#/accessories` | Products, Add/Edit | `#/products` `#/products/new` |
| Product Detail | `#/product/<slug>` | Categories | `#/categories` |
| Shopping Bag, Checkout | `#/bag` `#/checkout` | Collections | `#/collections` |
| Order Confirmation | `#/confirmation/<id>` | Journal | `#/journal` |
| Wishlist | `#/wishlist` | Orders | `#/orders` |
| Journal, Detail | `#/journal` `#/journal/<slug>` | Store Settings | `#/settings` |
| About, Contact | `#/about` `#/contact` | | |

## Struktur
```
index.html            toko publik
admin.html            dashboard
assets/css/           base, store, admin
assets/js/seed.js     18 produk, 6 artikel (5 tayang, 1 draft)
assets/js/store.js    data, validasi, stok, pesanan
assets/js/pages.js    halaman publik
assets/js/app.js      router, header, pencarian
assets/js/admin.js    dashboard
assets/js/art.js      ilustrasi produk (SVG)
assets/js/hero3d.js   animasi kain Three.js (opsional)
assets/fonts/         Cormorant Garamond & Inter (lisensi OFL)
assets/logo/          sa-logo.png (file asli, tidak diubah)
tests/test_e2e.py     uji otomatis (opsional)
```

## Aturan stok dan pesanan
- Stok dicatat per kombinasi warna dan ukuran.
- Memasukkan ke bag **tidak** mengurangi atau mencadangkan stok.
- Saat pesanan dibuat, semua item diperiksa dulu. Jika satu gagal, tidak ada stok yang berkurang.
- Klik ganda tidak membuat pesanan kedua.
- Pembatalan (dari status Baru atau Diproses) mengembalikan stok satu kali dan bersifat final.
- Form produk yang sudah lama terbuka tidak menimpa stok yang berkurang karena pesanan.

## Batasan penting
- **Data hanya ada di browser masing-masing (localStorage).** Perubahan admin terlihat di toko pada
  browser dan alamat yang sama, **tidak** oleh pengunjung di perangkat lain, termasuk setelah deploy.
- **Login admin bukan pengamanan.** Kredensial ada di kode dan bisa dilewati siapa pun.
- Harga, stok, dan pesanan bisa diubah lewat DevTools. Toko sungguhan memerlukan backend,
  database, autentikasi, dan payment gateway.
- Pembayaran, newsletter, dan formulir kontak hanya simulasi.
- Jangan memasukkan data pribadi asli ke checkout.
- Ruang localStorage sekitar 5 MB. Foto produk diperkecil otomatis, tetapi tetap terbatas.
- Produk memakai **ilustrasi demonstrasi**. Unggah foto asli lewat Admin > Products.
- Testimoni, harga, material, dan tabel ukuran adalah contoh. Periksa sebelum dipakai sungguhan.
- "Unduh cadangan JSON" hanya untuk cadangan; belum ada fitur impor.

## Logo
`assets/logo/sa-logo.png` adalah salinan persis file yang diberikan (408×421, dengan latar kertas
dan garis tipis di sisi kanan). Di header ukurannya kecil sehingga tagline sulit terbaca.
Untuk hasil lebih tajam, unggah file master (SVG atau PNG transparan) di Store Settings,
atau timpa file tersebut.

## Deploy
Tidak ada build. Unggah seluruh isi folder.
- **GitHub Pages:** push ke repository, lalu *Settings > Pages > Deploy from a branch* (`main`, `/root`).
  Alternatif: pilih sumber *GitHub Actions* untuk memakai `.github/workflows/pages.yml`.
- **Netlify:** *Add new site* dan hubungkan repository, atau seret folder ke Netlify Drop.
- **Vercel:** *Add New Project*, pilih preset *Other*, tanpa build command.

Header keamanan (CSP) diatur di `netlify.toml` dan `vercel.json`. GitHub Pages tidak mendukung header khusus.
Jika menambah layanan pihak ketiga, perbarui CSP.

Three.js r128 dimuat dari cdnjs. Jika gagal, atau pengguna mengurangi animasi, latar CSS dipakai.

## Pengujian
`python tests/test_e2e.py` (butuh Python dan Playwright, hanya untuk pengujian).
Diuji di Chromium desktop dan viewport 360 px. **Belum** diuji di Safari, Firefox, perangkat fisik,
pembaca layar, maupun deployment nyata di ketiga layanan.
