/* Data demonstrasi awal. Semua produk, harga, stok, dan artikel di sini fiktif. */
(function () {
  'use strict';
  const SA = (window.SA = window.SA || {});

  const color = (name, hex) => ({ name, hex });
  const C = {
    ivory: color('Ivory', '#F1EBDD'), navy: color('Navy', '#172332'), olive: color('Olive', '#5F6650'),
    terra: color('Terracotta', '#A85F46'), sand: color('Sand', '#C2AA86'), charcoal: color('Charcoal', '#3B3A37'),
    camel: color('Camel', '#A8774A'), black: color('Black', '#1F1D1B')
  };

  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const APPAREL = ['S', 'M', 'L', 'XL'];
  const ONE = ['One Size'];
  const DAY = 86400000;
  const BASE = Date.UTC(2026, 10, 30);

  // nama, kategori, koleksi, gender, harga, hargaCoret, ilustrasi, warna, ukuran, unggulan, deskripsi, material, foto
  const P = [
    ['Seoul Wrap Dress', 'dresses', 'seoul', 'women', 1289000, 0, 'dress', [C.navy, C.terra], APPAREL, true, 'Dress lilit berpotongan midi dengan tali samping yang bisa diatur dan lengan jatuh.', 'Viscose crepe', ['assets/images/look-slip.png']],
    ['Linen Slip Dress', 'dresses', 'archive', 'women', 949000, 1190000, 'slip', [C.ivory, C.olive], APPAREL, false, 'Slip dress linen yang ringan, dikenakan sendiri atau dilapis di atas kaus.', 'Linen blend', ['assets/images/look-slip.png']],
    ['Poet Sleeve Blouse', 'tops', 'seoul', 'women', 689000, 0, 'blouse', [C.ivory, C.terra], APPAREL, true, 'Blus berkerah tegak dengan lengan bervolume dan manset berkancing.', 'Cotton voile', ['assets/images/hero-blouse.png']],
    ['Pleated Midi Skirt', 'bottoms', 'seoul', 'women', 799000, 0, 'skirt', [C.olive, C.sand], APPAREL, false, 'Rok lipit dengan pinggang rata dan gerak yang lembut saat berjalan.', 'Polyester pleat', ['assets/images/look-knit.png']],
    ['Soft Line Blazer', 'outerwear', 'tailoring', 'women', 1590000, 0, 'blazer', [C.olive, C.navy], APPAREL, true, 'Blazer tanpa bantalan bahu yang keras, rapi namun tetap santai.', 'Wool blend', ['assets/images/look-blazer.png']],
    ['Wide Leg Trousers', 'bottoms', 'tailoring', 'women', 879000, 0, 'trousers', [C.navy, C.ivory], APPAREL, false, 'Celana lebar berpinggang tinggi dengan lipit depan tunggal.', 'Twill', ['assets/images/hero-trousers.png']],
    ['Cocoon Knit Cardigan', 'knitwear', 'archive', 'women', 1099000, 0, 'cardigan', [C.ivory, C.sand], ['S', 'M', 'L'], false, 'Kardigan rajut berbentuk membulat dengan kancing besar.', 'Cotton wool knit', ['assets/images/still-knit.png']],
    ['Relaxed Oxford Shirt', 'tops', 'archive', 'men', 649000, 0, 'shirt', [C.ivory, C.navy], APPAREL, true, 'Kemeja oxford berpotongan longgar dengan satu saku dada.', 'Cotton oxford', ['assets/images/hero.png']],
    ['Stand Collar Shirt', 'tops', 'seoul', 'men', 699000, 0, 'mandarin', [C.olive, C.black], APPAREL, false, 'Kemeja kerah tegak dengan bukaan depan yang bersih.', 'Cotton poplin', ['assets/images/hero-blouse.png']],
    ['Single Pleat Trousers', 'bottoms', 'tailoring', 'men', 899000, 0, 'trousers', [C.navy, C.olive], APPAREL, false, 'Celana berlipit tunggal dengan kaki lurus yang sedikit meruncing.', 'Wool blend', ['assets/images/hero-trousers.png']],
    ['Long Wool Overcoat', 'outerwear', 'tailoring', 'men', 2490000, 2890000, 'coat', [C.olive, C.charcoal], APPAREL, false, 'Mantel panjang berpotongan lurus untuk perjalanan ke kota bersuhu dingin.', 'Wool blend', ['assets/images/look-blazer.png']],
    ['Fine Gauge Crew Knit', 'knitwear', 'archive', 'unisex', 779000, 0, 'sweater', [C.ivory, C.charcoal, C.terra], APPAREL, false, 'Sweter rajut halus yang nyaman dipakai pria maupun wanita.', 'Cotton knit', ['assets/images/look-knit.png']],
    ['Structured Mini Tote', 'bags', 'tailoring', 'women', 1190000, 0, 'tote', [C.camel, C.black], ONE, false, 'Tas jinjing kecil berstruktur dengan tali bahu lepas pasang.', 'Kulit sintetis', ['assets/images/look-tote.png']],
    ['Crescent Shoulder Bag', 'bags', 'seoul', 'women', 989000, 0, 'crescent', [C.olive, C.terra], ONE, false, 'Tas bahu melengkung dengan penutup ritsleting.', 'Kulit sintetis', ['assets/images/still-bag.png']],
    ['Penny Loafers', 'shoes', 'archive', 'unisex', 1350000, 0, 'loafer', [C.terra, C.black], ['37', '38', '39', '40', '41', '42'], false, 'Loafer klasik bersol rendah dengan strap bercelah.', 'Kulit sintetis', ['assets/images/still-shoe.png']],
    ['Printed Square Scarf', 'accents', 'seoul', 'women', 329000, 0, 'scarf', [C.navy, C.olive], ONE, false, 'Scarf persegi untuk leher, rambut, atau pegangan tas.', 'Satin', ['assets/images/still-life.png']],
    ['Slim Leather Belt', 'accents', 'tailoring', 'unisex', 389000, 0, 'belt', [C.olive, C.camel], ['S', 'M', 'L'], false, 'Ikat pinggang ramping dengan gesper logam sederhana.', 'Kulit sintetis', ['assets/images/look-blazer.png']],
    ['Washed Cotton Cap', 'accents', 'archive', 'unisex', 279000, 0, 'cap', [C.olive, C.navy, C.sand], ONE, false, 'Topi katun dengan lidah melengkung dan penyetel di belakang.', 'Cotton twill', ['assets/images/still-life.png']]
  ];

  const products = P.map((r, i) => {
    const [name, cat, col, gender, price, compareAt, art, colors, sizes, featured, description, material, images] = r;
    const id = 'prd-' + String(i + 1).padStart(2, '0');
    const variants = [];
    colors.forEach((c, ci) => sizes.forEach((s, si) => {
      let stock = 3 + ((i * 7 + ci * 5 + si * 3) % 9);
      if ((i + ci + si) % 11 === 5) stock = 0;
      if ((i + ci * 2 + si) % 13 === 4) stock = 2;
      variants.push({ id: `${id}-v${ci}-${si}`, color: c.name, size: s, stock });
    }));
    return {
      id, slug: slug(name), name, categoryId: 'cat-' + cat, collectionId: 'col-' + col, gender, price, compareAt, art,
      colors: colors.map((c) => ({ ...c })), sizes: sizes.slice(), variants, featured,
      description, material, care: 'Cuci lembut dengan air dingin, jemur di tempat teduh, setrika suhu rendah.',
      images: images.slice(), status: 'published', createdAt: BASE - (18 - i) * DAY, editedAt: BASE
    };
  });

  const categories = [
    ['Dresses', 'apparel'], ['Tops', 'apparel'], ['Bottoms', 'apparel'], ['Outerwear', 'apparel'],
    ['Knitwear', 'apparel'], ['Bags', 'accessories'], ['Shoes', 'accessories'], ['Accents', 'accessories']
  ].map(([name, group]) => ({ id: 'cat-' + slug(name), name, slug: slug(name), group }));

  const collections = [
    { id: 'col-seoul', name: 'Soft Seoul', slug: 'soft-seoul', art: 'blouse', hex: '#A85F46', description: 'Garis lembut, volume ringan, dan warna hangat.' },
    { id: 'col-tailoring', name: 'Quiet Tailoring', slug: 'quiet-tailoring', art: 'blazer', hex: '#18263A', description: 'Potongan rapi yang tidak terasa kaku.' },
    { id: 'col-archive', name: 'Everyday Archive', slug: 'everyday-archive', art: 'shirt', hex: '#5F6650', description: 'Dasar lemari yang dipakai berulang kali.' }
  ];

  const A = [
    ['Seni berpakaian berlapis di iklim tropis', 'Styling', 'blazer', '#18263A', 'published',
      'Lapisan tetap mungkin di udara lembap, asalkan bahannya tepat.',
      'Berlapis bukan berarti berat. Mulai dari dasar yang menyerap keringat, lalu tambahkan satu lapisan terbuka yang mudah dilepas.\n\n## Pilih serat yang bernapas\nKatun tipis, linen, dan viscose memberi ruang bagi udara. Hindari menumpuk dua bahan tebal sekaligus.\n\n## Mainkan panjang\nBlazer yang berakhir di pinggul bertemu celana lebar membuat siluet terlihat seimbang.',
      'assets/images/look-blazer.png'],
    ['Lima warna untuk lemari yang saling cocok', 'Styling', 'skirt', '#5F6650', 'published',
      'Palet terbatas membuat memilih pakaian di pagi hari jauh lebih cepat.',
      'Beige, navy, olive, terracotta, dan putih gading dapat dipasangkan hampir tanpa berpikir.\n\n## Dua dasar, dua pendukung, satu aksen\nJadikan navy dan beige sebagai dasar. Olive dan ivory mendukung, sedangkan terracotta memberi satu titik perhatian.\n\n## Uji sebelum membeli\nSebelum menambah satu item, pastikan ia bisa dipadukan dengan tiga pakaian yang sudah Anda miliki.',
      'assets/images/still-life.png'],
    ['Merawat rajutan agar tidak melar', 'Care', 'sweater', '#A85F46', 'published',
      'Lipat, jangan gantung. Kebiasaan kecil memperpanjang usia rajutan.',
      'Rajutan bereaksi terhadap panas, gesekan, dan berat airnya sendiri.\n\n## Cuci seperlunya\nAngin-anginkan setelah dipakai. Cuci dengan air dingin hanya ketika perlu.\n\n## Keringkan mendatar\nTekan air dengan handuk, lalu bentangkan di permukaan datar.',
      'assets/images/still-knit.png'],
    ['Membaca tabel ukuran dengan tenang', 'Guide', 'trousers', '#3B3A37', 'published',
      'Ukur pakaian favorit Anda, lalu bandingkan angkanya.',
      'Huruf ukuran berbeda antar merek. Sentimeter lebih dapat dipercaya.\n\n## Ukur yang sudah pas\nBentangkan kemeja atau celana favorit, ukur lebar dada, pinggang, dan panjangnya.\n\n## Bandingkan\nPilih ukuran dengan selisih paling kecil dari angka tersebut.',
      'assets/images/hero.png'],
    ['Tas kecil, isi yang cukup', 'Guide', 'tote', '#A8774A', 'published',
      'Membawa lebih sedikit dimulai dari memilih bentuk tas yang tepat.',
      'Tas berstruktur menjaga isinya tetap tertata dan bentuknya tetap rapi.\n\n## Tiga hal utama\nPonsel, dompet ramping, dan kunci biasanya sudah cukup untuk sehari.\n\n## Simpan dengan isian\nIsi tas dengan kain lembut saat tidak dipakai agar bentuknya terjaga.',
      'assets/images/still-bag.png'],
    ['Catatan koleksi berikutnya', 'Collection', 'coat', '#5F6650', 'draft',
      'Draf internal yang tidak tampil di halaman publik.',
      'Artikel ini masih berupa draf demonstrasi.',
      'assets/images/look-slip.png']
  ];
  const articles = A.map(([title, category, art, hex, status, excerpt, body, image], i) => ({
    id: 'art-' + (i + 1), slug: slug(title), title, category, art, hex, status, excerpt, body, image,
    date: new Date(BASE - i * 6 * DAY).toISOString().slice(0, 10), editedAt: BASE
  }));

  const settings = {
    storeName: 'S.A.', tagline: 'Beyond the Ordinary',
    announcement: 'Toko demonstrasi · Pengiriman simulasi ke seluruh Indonesia',
    heroTitle: 'Beyond the ordinary',
    heroText: 'Siluet cair. Bentuk yang terarah. Studi tentang ketenangan dalam keseharian.',
    aboutText: 'S.A. menghadirkan busana di sekitar satu gagasan: hal sehari-hari bisa dibuat lebih dari biasa.\n\nKetenangan editorial mewah bertemu keringanan gaya kontemporer: siluet bersih, volume yang lembut, dan palet yang saling menyambung antar musim.',
    shippingStandard: 25000, shippingExpress: 60000, freeShippingMin: 1500000, lowStock: 3,
    contactEmail: 'care@sa-studio.com', contactPhone: '+62 811 2040 1908', contactAddress: 'Jl. Gunawarman No. 18, Jakarta Selatan', instagram: '@sa.studio',
    logo: '', enable3d: true
  };

  SA.seed = () => JSON.parse(JSON.stringify({
    schema: 1, products, categories, collections, articles, orders: [], orderSeq: 1000, settings
  }));
})();
