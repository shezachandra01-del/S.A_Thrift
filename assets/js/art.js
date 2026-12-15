/* Ilustrasi flat-lay SVG untuk produk demonstrasi (bukan foto produk).
   Warna mengikuti varian yang dipilih. Unggahan foto di Admin menggantikan ilustrasi. */
(function () {
  'use strict';
  const SA = window.SA;

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const ch = (s) => {
      const v = (n >> s) & 255;
      return Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
    };
    return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('');
  }
  const luma = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  };

  // f = warna kain, d = garis lipatan, l = sorotan
  const SHAPES = {
    dress: (f, d, l) => `<path fill="${f}" d="M165 92q35 24 70 0l30 12 34 96-32 12-20-52-9 58 58 214q-96 30-192 0l58-214-9-58-20 52-32-12 34-96z"/><path fill="none" stroke="${d}" stroke-width="3" d="M170 100l62 118M230 100l-62 118M164 220q36 10 72 0M178 228l-30 180M208 228l14 196M234 232l30 165"/><path fill="${l}" d="M222 216q14 28 4 66l12-4q10-34-4-64z"/>`,
    slip: (f, d, l) => `<path fill="none" stroke="${d}" stroke-width="5" d="M170 136V72M230 136V72"/><path fill="${f}" d="M164 134q36 26 72 0l4 76q-8 26 4 52l36 164q-80 26-160 0l36-164q12-26 4-52z"/><path fill="none" stroke="${d}" stroke-width="3" d="M160 212q40 12 80 0M182 268l-26 160M218 268l24 156"/>`,
    blouse: (f, d, l) => `<path fill="${f}" d="M174 108h52l42 18q52 70 40 168l-12 44h-36l6-48q-6-44-24-76l6 148q-48 18-96 0l6-148q-18 32-24 76l6 48h-36l-12-44q-12-98 40-168z"/><path fill="${l}" d="M174 92h52v22q-26 14-52 0z"/><path fill="none" stroke="${d}" stroke-width="3" d="M200 118v240M104 318h38M258 318h38M132 190q-14 40-8 90M268 190q14 40 8 90"/><g fill="${d}"><circle cx="208" cy="152" r="4"/><circle cx="208" cy="196" r="4"/><circle cx="208" cy="240" r="4"/><circle cx="208" cy="284" r="4"/></g>`,
    shirt: (f, d, l) => `<path fill="${f}" d="M168 100l32 14 32-14 46 20 40 190-36 10-32-130 4 210q-54 14-108 0l4-210-32 130-36-10 40-190z"/><path fill="${l}" d="M168 98l32 20-22 28-26-36zM232 98l-32 20 22 28 26-36z"/><path fill="none" stroke="${d}" stroke-width="3" d="M200 120v282M220 184h30v34l-15 8-15-8zM88 292l36 10M312 292l-36 10"/><g fill="${d}"><circle cx="208" cy="162" r="4"/><circle cx="208" cy="208" r="4"/><circle cx="208" cy="254" r="4"/><circle cx="208" cy="300" r="4"/><circle cx="208" cy="346" r="4"/></g>`,
    mandarin: (f, d, l) => `<path fill="${f}" d="M174 104h52l52 20 40 190-36 10-32-128 4 206q-54 14-108 0l4-206-32 128-36-10 40-190z"/><path fill="${l}" d="M172 88h56v24q-28 10-56 0z"/><path fill="none" stroke="${d}" stroke-width="3" d="M200 112v290M88 296l36 10M312 296l-36 10"/><g fill="${d}"><circle cx="208" cy="140" r="4"/><circle cx="208" cy="188" r="4"/><circle cx="208" cy="236" r="4"/><circle cx="208" cy="284" r="4"/></g>`,
    sweater: (f, d, l) => `<path fill="${f}" d="M166 106q34 22 68 0l50 20 36 212-40 8-28-150 4 176q-56 14-112 0l4-176-28 150-40-8 36-212z"/><path fill="none" stroke="${d}" stroke-width="7" d="M166 108q34 34 68 0M146 362q54 12 108 0M84 326l38 8M316 326l-38 8"/><path fill="none" stroke="${l}" stroke-width="2" d="M172 160v190M200 168v188M228 160v190"/>`,
    cardigan: (f, d, l) => `<path fill="${f}" d="M168 104l32 92 32-92 46 18q64 90 42 220l-38 6-14-120q22 100-4 152-64 18-128 0-26-52-4-152l-14 120-38-6q-22-130 42-220z"/><path fill="none" stroke="${d}" stroke-width="6" d="M168 104l32 92 32-92M200 196v194M138 368q62 16 124 0"/><g fill="${l}" stroke="${d}" stroke-width="2"><circle cx="212" cy="226" r="9"/><circle cx="212" cy="276" r="9"/><circle cx="212" cy="326" r="9"/></g>`,
    blazer: (f, d, l) => `<path fill="${f}" d="M164 98l36 18 36-18 50 24 34 222-38 8-26-156 8 214q-64 16-128 0l8-214-26 156-38-8 34-222z"/><path fill="${l}" d="M164 98l36 138-46-60 14-14-24-16zM236 98l-36 138 46-60-14-14 24-16z"/><path fill="none" stroke="${d}" stroke-width="3" d="M200 236v174M148 306h36M216 306h36"/><g fill="${d}"><circle cx="200" cy="258" r="6"/><circle cx="200" cy="298" r="6"/></g>`,
    coat: (f, d, l) => `<path fill="${f}" d="M164 72l36 16 36-16 50 26 38 248-40 8-26-170 22 270q-80 22-160 0l22-270-26 170-40-8 38-248z"/><path fill="${l}" d="M164 72l36 140-54-64 18-14-30-20zM236 72l-36 140 54-64-18-14 30-20z"/><path fill="none" stroke="${d}" stroke-width="3" d="M200 212v248M140 312l34-8M260 312l-34-8"/><g fill="${d}"><circle cx="186" cy="234" r="6"/><circle cx="214" cy="234" r="6"/><circle cx="186" cy="286" r="6"/><circle cx="214" cy="286" r="6"/></g>`,
    trousers: (f, d, l) => `<path fill="${f}" d="M140 82h120l28 366-66 6-22-244-22 244-66-6z"/><path fill="${l}" d="M140 82h120l2 24H138z"/><path fill="none" stroke="${d}" stroke-width="3" d="M138 106h124M200 106v104M168 112l-14 330M232 112l14 330M200 164q-18 4-18-20"/><circle cx="200" cy="94" r="5" fill="${d}"/>`,
    skirt: (f, d, l) => `<path fill="${f}" d="M150 130h100l62 284q-112 34-224 0z"/><path fill="${l}" d="M150 130h100l5 24H145z"/><path fill="none" stroke="${d}" stroke-width="3" d="M145 154h110M162 154l-50 268M182 154l-24 278M200 154v282M218 154l24 278M238 154l50 268"/>`,
    tote: (f, d, l) => `<path fill="none" stroke="${d}" stroke-width="13" d="M152 218q0-102 48-102t48 102"/><path fill="${f}" d="M108 208h184l24 194H84z"/><path fill="${l}" d="M108 208h184l4 30H104z"/><path fill="none" stroke="${d}" stroke-width="3" stroke-dasharray="7 7" d="M112 250h176l16 138H96z"/><rect x="186" y="232" width="28" height="18" rx="3" fill="#C9A86A"/>`,
    crescent: (f, d, l) => `<path fill="none" stroke="${d}" stroke-width="12" d="M92 258q14-168 108-168t108 168"/><path fill="${f}" d="M72 250q128 84 256 0 8 148-128 150T72 250z"/><path fill="none" stroke="${l}" stroke-width="5" d="M84 270q116 70 232 0"/><circle cx="286" cy="300" r="9" fill="#C9A86A"/>`,
    loafer: (f, d, l) => [0, 1].map((i) => `<g transform="translate(${i * 112} ${i * 24})"><path fill="${d}" d="M144 110c38 0 56 40 52 110l-6 118c-2 40-22 62-46 62s-44-22-46-62l-6-118c-4-70 14-110 52-110z"/><path fill="${f}" d="M144 120c32 0 45 36 42 100l-6 116c-2 34-17 52-36 52s-34-18-36-52l-6-116c-3-64 10-100 42-100z"/><path fill="${d}" d="M144 264c24 0 30 30 26 74-3 28-12 42-26 42s-23-14-26-42c-4-44 2-74 26-74z"/><path fill="${l}" d="M104 228q40-18 80 0l-2 26q-38-16-76 0z"/><path stroke="${d}" stroke-width="5" d="M132 236h24"/></g>`).join(''),
    scarf: (f, d, l) => `<path fill="${f}" d="M96 134q104-28 210-4 24 112-2 216-110 30-212-4 24-104 4-208z"/><path fill="none" stroke="${l}" stroke-width="9" d="M118 154q82-20 168-4 18 90 0 176-88 22-168-2 18-84 0-170z"/><circle cx="200" cy="240" r="46" fill="none" stroke="${d}" stroke-width="10"/><path fill="${d}" d="M200 214l26 26-26 26-26-26z"/><path fill="${l}" d="M304 346l-62 6q40-24 62-70z"/>`,
    belt: (f, d, l) => `<g transform="rotate(-24 200 250)"><ellipse cx="200" cy="250" rx="124" ry="98" fill="none" stroke="${f}" stroke-width="30"/><ellipse cx="200" cy="250" rx="124" ry="98" fill="none" stroke="${l}" stroke-width="2" stroke-dasharray="6 7"/><rect x="52" y="220" width="52" height="62" rx="8" fill="none" stroke="#C9A86A" stroke-width="10"/><path stroke="#C9A86A" stroke-width="6" d="M52 251h44"/></g>`,
    cap: (f, d, l) => `<path fill="${f}" d="M108 278q0-130 100-130t96 130q-98-28-196 0z"/><path fill="${d}" d="M108 278q98-30 196 0 46 22 34 56-86-54-244-20-6-22 14-36z"/><path fill="none" stroke="${l}" stroke-width="3" d="M208 150q-48 40-48 114M208 150q48 40 46 114"/><circle cx="208" cy="148" r="8" fill="${d}"/>`,
    earring: (f) => `<circle cx="200" cy="240" r="90" fill="none" stroke="${f}" stroke-width="24"/>`
  };

  const HANGER = ['dress', 'slip', 'blouse', 'shirt', 'mandarin', 'sweater', 'cardigan', 'blazer'];
  const cache = new Map();

  /* view: 0 tampak depan, 1 detail, 2 latar alternatif */
  function art(shape, hex, view) {
    const key = shape + hex + view;
    if (cache.has(key)) return cache.get(key);
    const light = luma(hex) > 0.68;
    const bgs = light ? ['#B9AE93', '#B9AE93', '#3A4655'] : ['#E3D5BF', '#D3C3A8', '#C9C4A6'];
    const bg = bgs[view] || bgs[0];
    const d = shade(hex, luma(hex) < 0.2 ? 0.22 : -0.28);
    const l = shade(hex, luma(hex) > 0.8 ? -0.07 : 0.12);
    const body = (SHAPES[shape] || SHAPES.dress)(hex, d, l);
    const hanger = view !== 1 && HANGER.includes(shape)
      ? '<path fill="none" stroke="#6E6252" stroke-width="3" d="M200 92V66q18-4 12-20t-24-4M128 122l72-30 72 30"/>' : '';
    const box = view === 1 ? '100 90 200 250' : '0 0 400 500';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="xMidYMid slice" width="400" height="500"><rect width="400" height="500" fill="${bg}"/><circle cx="330" cy="60" r="220" fill="#fff" opacity=".09"/><ellipse cx="212" cy="462" rx="120" ry="12" fill="#000" opacity=".12"/>${hanger}${body}</svg>`;
    const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    cache.set(key, uri);
    return uri;
  }

  SA.art = art;
  SA.artShapes = Object.keys(SHAPES).filter((s) => s !== 'earring');
  SA.productImages = function (p, colorName) {
    const uploaded = (p.images || []).map(SA.store.safeImage).filter(Boolean);
    if (uploaded.length) return uploaded;
    const c = p.colors.find((x) => x.name === colorName) || p.colors[0];
    return [0, 1, 2].map((v) => art(p.art, c.hex, v));
  };
})();
