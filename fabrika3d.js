/* =====================================================================
   SANAL FABRİKA — gerçekçi 3D görünüm (sadece görünüm katmanı)
   three.js r187 (vendor/three, MIT). index.html'deki fab* kodu veriyi,
   yerleşimi (fabLayout), seçimi ve etiketleri yönetir; bu modül yalnızca
   sahneyi, makine modellerini, zemini ve animasyonu çizer.
   Köprü: index.html → fabLoad() bu dosyayı import eder, fabBuild() →
   Fab3D.build(api), fabMakeMachine() → S.F3.machine(...), fabOps() →
   S.F3.worker(...), fabLoop() → S.tick(t,dt).
   Veri okuma/yazma YOKTUR.
   ===================================================================== */
import * as THREE from './vendor/three/three.module.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.js';
import { mergeGeometries } from './vendor/three/BufferGeometryUtils.js';

const T = THREE;

/* ---------------------------------------------------------------------
   AYARLAR — fotoğraflara göre renk/doku ayarı buradan yapılır.
   Sayfa yüklenmeden önce window.FAB_AYAR = {...} tanımlanırsa
   (ör. ayrı bir fabrika/ayar.js ile) buradaki değerlerin üzerine yazılır.
   Renkler '#rrggbb' (sRGB). Ölçüler metre (sahne birimi ≈ 0,95 m).
   --------------------------------------------------------------------- */
const VARSAYILAN = {
  kalite: {
    pikselOraniMasa: 2,        // masaüstü en fazla piksel oranı
    pikselOraniTel: 1.5,       // dokunmatik cihaz en fazla piksel oranı
    pikselOraniMin: 1,         // fps düşerse inilecek en alt değer
    hedefFps: 30,              // bunun altında piksel oranı kademeli düşer
    zeminPxMetre: { masa: 40, tel: 26 }   // hol zemin dokusu çözünürlüğü (piksel/metre)
  },
  // Yerleşim ölçeği: makinelerin sırası/yerleri aynen kalır, aralar ve binalar bu katsayıyla genişletilir
  // (gerçek fabrika dar; okunurluk için daha ferah çizilir). 1 = krokideki gerçek sıkışıklık.
  yerlesim: { olcek: 1.6 },
  sahne: {
    gokUst: '#8fa6bf', gokAlt: '#d9dde2', sis: '#c9d0d8', sisYakin: 140, sisUzak: 420,
    pozlama: 1.0, gokIsik: 1.35, gunes: 2.1, ortam: 0.75
  },
  zemin: {
    hol: '#8a938e',            // hol epoksi zemin (gri-yeşil epoksi)
    holDesen: 0.10,            // epoksi lekelenme / beton desen yoğunluğu (0-0,3)
    holParlaklik: 0.38,        // pürüzlülük (düşük = daha parlak epoksi)
    derzAraligi: 6,            // beton derz çizgi aralığı (m)
    diger: '#8c9296',          // diğer binaların zemini
    asfalt: '#4a4d52', cim: '#5d7448', kaide: '#5b5f63',
    serit: '#f2c200',          // makine alanı sarı şerit
    tehlike: ['#f2c200', '#1b1b1b'],   // sarı-siyah tehlike şeridi
    yaya: '#2f8f57',           // yaya yolu (yeşil)
    yayaKenar: '#f4f4f0',
    koridor: '#f2c200'         // forklift koridoru kenar çizgisi
  },
  duvar: {
    panel: '#c9cdd2',          // sandviç panel
    kaide: '#8d9196',          // alt beton duvar (1 m)
    kapi: '#9aa4b0', kapiKoyu: '#2a2f36', pencere: '#38536e',
    foto: null,                // ör. 'fabrika/hol.jpg' — varsa hol iç duvarlarına uygulanır
    fotoTekrar: [3, 1],        // fotoğraf dokusu tekrar (yatay, dikey) — duvar başına
    fotoParlaklik: 1.0
  },
  kolon: { renk: '#2f5f9e', aralik: 6.3, boyut: 0.34 },
  cati: { renk: '#b9bec4', alin: '#9da3ab', aydinlatma: '#fff5dc' },
  makine: {
    cnc: { govde: '#dfe2e5', koyu: '#3a3e45', vurgu: '#2a6fb0' },
    pres: { govde: '#3f7f86', koyu: '#2a3035', vurgu: '#e0a21b' },
    testere: { govde: '#d99a1e', koyu: '#33373d', vurgu: '#2b2f35' },
    transfer: { govde: '#e4e6e8', koyu: '#3a3e45', vurgu: '#c8442f' },
    polisaj: { govde: '#6f7b86', koyu: '#2c3138', vurgu: '#e8dcc2' },
    matkap: { govde: '#4b7a59', koyu: '#2f3336', vurgu: '#d8d8d8' },
    celik: '#b8bec6', kasa: '#2c63b5', palet: '#b48a57', calisan: '#2fbf6a', calisanYok: '#e0483e', yelekYaya: '#f0b21a'
  },
  modeller: {
    klasor: 'fabrika/modeller/',
    // GLB dosyası eklenen türleri buraya yaz (ör. ['cnc','pres']); boşsa prosedürel modeller kullanılır.
    // (Olmayan dosyayı denemek tarayıcı konsoluna 404 düşürdüğü için otomatik aranmaz.)
    mevcut: [],
    otomatikAra: false,        // true: beş türün hepsini dener (yoksa sessizce prosedürele döner, konsola 404 yazar)
    // hedef ölçü [uzunluk X, yükseklik Y, derinlik Z] — GLB bu kutuya sığdırılır
    olcu: { cnc: [1.6, 1.95, 1.25], pres: [1.3, 2.75, 1.25], testere: [7.6, 1.6, 1.2], transfer: [3.0, 2.2, 1.6], polisaj: [1.45, 2.2, 0.95] },
    donus: { cnc: 0, pres: 0, testere: 0, transfer: 0, polisaj: 0 }   // ön yüz yanlışsa derece cinsinden ek dönüş
  }
};
function birlestir(a, b) {
  if (!b || typeof b !== 'object') return a;
  for (const k of Object.keys(b)) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) birlestir(a[k], b[k]);
    else a[k] = b[k];
  }
  return a;
}
const AYAR = birlestir(JSON.parse(JSON.stringify(VARSAYILAN)), window.FAB_AYAR);
window.FAB_AYAR = AYAR;

/* ------------------------------ yardımcılar ------------------------------ */
const COARSE = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
let seed = 11;
function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
const _c = new T.Color();
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, rep, srgb = true) {
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; }
  t.anisotropy = 4;
  return t;
}
function noiseFill(g, w, h, base, amt, n, size) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = rnd(); g.fillStyle = v > .5 ? `rgba(255,255,255,${amt * rnd()})` : `rgba(0,0,0,${amt * rnd()})`;
    const s = size * (.4 + rnd()); g.fillRect(rnd() * w, rnd() * h, s, s);
  }
}

/* ---------------------------- prosedürel dokular ---------------------------- */
function texRib(ribs, w = 256, h = 256, light = 236) {   // trapez sac / sandviç panel (gri tonlu, renkle çarpılır)
  const c = cvs(w, h), g = c.getContext('2d');
  noiseFill(g, w, h, `rgb(${light},${light},${light})`, .035, 900, 3);
  const p = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * p;
    const gr = g.createLinearGradient(x, 0, x + p, 0);
    gr.addColorStop(0, 'rgba(0,0,0,.20)'); gr.addColorStop(.18, 'rgba(255,255,255,.10)'); gr.addColorStop(.32, 'rgba(0,0,0,0)');
    gr.addColorStop(.75, 'rgba(0,0,0,.04)'); gr.addColorStop(1, 'rgba(0,0,0,.16)');
    g.fillStyle = gr; g.fillRect(x, 0, p, h);
  }
  g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, h - 2, w, 2);   // panel ek yeri
  return tex(c, true);
}
function texNoise(base, amt, n, size, w = 256) { const c = cvs(w, w), g = c.getContext('2d'); noiseFill(g, w, w, base, amt, n, size); return tex(c, true); }
function texGrass() {
  const w = 256, c = cvs(w, w), g = c.getContext('2d');
  noiseFill(g, w, w, AYAR.zemin.cim, .10, 5000, 2);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '90,80,50' : '40,70,30'},.10)`; g.beginPath(); g.arc(rnd() * w, rnd() * w, 8 + rnd() * 24, 0, 7); g.fill(); }
  return tex(c, true);
}
function texBlob() {
  const c = cvs(128, 128), g = c.getContext('2d');
  g.filter = 'blur(14px)'; g.fillStyle = '#000'; g.fillRect(26, 26, 76, 76);
  return tex(c, false, false);
}
function texSky() {
  const c = cvs(4, 256), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, AYAR.sahne.gokUst); gr.addColorStop(.72, AYAR.sahne.gokAlt); gr.addColorStop(1, AYAR.sahne.sis);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return tex(c, false);
}

/* ------------------- geometri birleştirici (vertex renk + AO) ------------------- */
// Her parça: renk (vertex color) + yere yakın kısımlarda ucuz ortam kapanması (AO)
function parts() { return { paint: [], metal: [], glass: [], lights: [] }; }
function put(P, kind, geo, col, x, y, z, rx, ry, rz, noAO) {
  if (rx) geo.rotateX(rx); if (ry) geo.rotateY(ry); if (rz) geo.rotateZ(rz);
  geo.translate(x, y, z);
  const pos = geo.attributes.position, n = pos.count, a = new Float32Array(n * 3);
  _c.set(col);
  for (let i = 0; i < n; i++) {
    const py = pos.getY(i), f = (noAO || kind === 'lights') ? 1 : .5 + .5 * Math.min(1, Math.max(0, py / .5));
    a[i * 3] = _c.r * f; a[i * 3 + 1] = _c.g * f; a[i * 3 + 2] = _c.b * f;
  }
  geo.setAttribute('color', new T.BufferAttribute(a, 3));
  (P[kind] || (P[kind] = [])).push(geo);
  return geo;
}
const Bx = (w, h, d) => new T.BoxGeometry(w, h, d);
const Cy = (rt, rb, h, s = 14) => new T.CylinderGeometry(rt, rb, h, s);
function merge(list) { return list && list.length ? mergeGeometries(list, false) : null; }
// duvar/çatı kutusu: UV'leri dünya ölçüsüne göre (doku tekrarı her yüzeyde eşit)
function boxW(w, h, d, tile = 2) {
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}

/* ============================ MALZEMELER ============================ */
function materials() {
  const M = {};
  M.paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .12 });
  M.metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .85 });
  M.glass = new T.MeshStandardMaterial({ color: 0xa9c8d6, roughness: .06, metalness: .2, transparent: true, opacity: .32, depthWrite: false });
  M.lights = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  M.glow = new T.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: .55, toneMapped: false, depthWrite: false });
  return M;
}
const twins = new WeakMap();
function dimOf(m) {
  let d = twins.get(m);
  if (!d) { d = m.clone(); d.transparent = true; d.opacity = Math.min(m.opacity, 1) * .14; d.depthWrite = false; twins.set(m, d); }
  return d;
}

/* ===================== MAKİNE MODELLERİ (prosedürel) ===================== */
// Işık kulesi: kırmızı (üst) / sarı / yeşil (alt). state: ok|idle|bad|off
const LIT = { r: '#ff2a2a', a: '#ffb000', g: '#22ff6e' }, UNLIT = { r: '#3a1616', a: '#3a2c10', g: '#123522' };
function tower(P, st, x, y, z) {
  put(P, 'lights', Cy(.012, .012, .22, 6), '#30343a', x, y + .11, z);
  const seg = [['g', y + .25], ['a', y + .33], ['r', y + .41]];
  for (const [k, yy] of seg) {
    const on = (st === 'ok' && k === 'g') || (st === 'idle' && k === 'a') || (st === 'bad' && k === 'r');
    put(P, 'lights', Cy(.045, .045, .075, 10), on ? LIT[k] : UNLIT[k], x, yy, z);
  }
  put(P, 'lights', Cy(.03, .045, .03, 10), '#22262b', x, y + .46, z);
}
function screen(P, st, w, h, x, y, z, ry) {
  put(P, 'lights', Bx(w, h, .01), st === 'off' || st === 'bad' ? '#3a1a1a' : '#5aa9ff', x, y, z, 0, ry || 0, 0);
  if (st !== 'off') put(P, 'lights', Bx(w * .35, h * .14, .012), st === 'bad' ? '#ff4040' : '#9fe0ff', x - w * .22, y + h * .3, z + .002, 0, ry || 0, 0);
}
function crate(P, x, y, z, col) {   // plastik parça kasası
  put(P, 'paint', Bx(.46, .26, .32), col || AYAR.makine.kasa, x, y + .13, z);
  put(P, 'paint', Bx(.42, .02, .28), '#7d848c', x, y + .2, z);
}

// Her tip için: govde (paint/metal/glass), durum varyantları (lights), hareketli parça şablonu
function cncModel(st, sub) {
  const C = sub === 'matkap' ? AYAR.makine.matkap : AYAR.makine.cnc, P = parts();
  if (sub === 'matkap') {           // sütunlu matkap
    put(P, 'paint', Bx(.7, .14, .6), C.koyu, 0, .07, -.05);
    put(P, 'metal', Cy(.07, .07, 1.7, 14), AYAR.makine.celik, 0, .95, -.25);
    put(P, 'paint', Bx(.5, .05, .45), C.koyu, 0, .78, .05);
    put(P, 'paint', Bx(.34, .42, .52), C.govde, 0, 1.6, -.1);
    put(P, 'paint', Bx(.3, .2, .3), C.govde, 0, 1.92, -.2);
    put(P, 'metal', Cy(.03, .03, .3, 8), '#9aa1aa', .22, 1.55, .1, 0, 0, Math.PI / 2);
    crate(P, .55, 0, .45);
    if (st !== 'skip') tower(P, st, .2, 2.02, -.3);
    return { P, top: 2.1, foot: [1.0, .9], mover: { kind: 'bob', geo: (() => { const q = parts(); put(q, 'metal', Cy(.025, .015, .32, 8), '#c9ced6', 0, -.16, 0); put(q, 'metal', Cy(.06, .06, .1, 12), '#8e959e', 0, 0, 0); return merge(q.metal); })(), at: [0, 1.36, .05], amp: .06 } };
  }
  const L = sub === 'vmc' ? 1.5 : 1.6, H = sub === 'vmc' ? 2.25 : 1.85, D = 1.2;
  put(P, 'paint', Bx(L, .12, D), C.koyu, 0, .06, 0);                           // kaide
  put(P, 'paint', Bx(L, H - .3, D - .06), C.govde, 0, .12 + (H - .3) / 2, -.03); // kabin
  put(P, 'paint', Bx(L, .18, D - .2), C.govde, 0, H - .09, -.1);               // üst kapak
  put(P, 'paint', Bx(L + .01, .07, .02), C.vurgu, 0, H - .32, D / 2 - .05);     // marka şeridi (logosuz)
  put(P, 'paint', Bx(L * .62, .95, .03), '#bfc4ca', -.2, .62 + .55, D / 2 - .03); // sürgülü kapı
  put(P, 'paint', Bx(L * .5, .58, .012), '#c9ced3', -.2, 1.25, D / 2 - .004);   // pencere çerçevesi
  put(P, 'metal', Bx(L * .46, .52, .012), '#2c3a44', -.2, 1.25, D / 2 + .002);   // kapı camı (koyu, yansıtıcı — şeffaf çizim maliyeti yok)
  put(P, 'metal', Bx(.03, .42, .04), '#9aa1aa', -.2 + L * .27, 1.15, D / 2 + .02); // kapı kolu
  put(P, 'paint', Bx(.1, .08, .02), '#f2c200', -.42, .8, D / 2 - .01);          // uyarı etiketi
  // kontrol paneli
  put(P, 'paint', Bx(.36, .6, .12), C.koyu, L / 2 - .22, 1.3, D / 2 + .02);
  screen(P, st, .24, .17, L / 2 - .22, 1.45, D / 2 + .085);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) put(P, 'paint', Bx(.04, .03, .02), j === 2 && i === 0 ? '#d33' : '#9aa1aa', L / 2 - .3 + i * .07, 1.22 - j * .06, D / 2 + .085);
  put(P, 'paint', Cy(.03, .03, .03, 10), '#e02020', L / 2 - .14, 1.06, D / 2 + .09, Math.PI / 2);
  // talaş konveyörü + talaş arabası (arka)
  put(P, 'paint', Bx(.36, .5, .3), C.koyu, -L / 2 + .3, .45, -D / 2 - .1);
  put(P, 'paint', Bx(.42, .34, .34), '#2d5f9e', -L / 2 + .3, .17, -D / 2 - .1);
  // soğutma sıvısı tankı
  put(P, 'paint', Bx(.5, .3, .22), '#4a5058', .25, .15, -D / 2 - .06);
  // iç ışık (çalışırken yanar) — lights'a eklenir
  put(P, 'lights', Bx(L * .42, .04, .01), st === 'ok' ? '#fff3cf' : st === 'off' ? '#2b2b2b' : '#7a756a', -.2, 1.47, D / 2 + .009);   // iç çalışma lambası (camın üst kenarında görünür)
  if (st === 'ok') put(P, 'lights', Cy(.05, .05, .01, 14), '#9fd8ff', -.38, 1.2, D / 2 + .009, Math.PI / 2);   // iş mili/ayna aydınlatması
  crate(P, -L / 2 + .28, 0, D / 2 + .32);
  if (st !== 'skip') tower(P, st, L / 2 - .1, H, -D / 2 + .15);
  return { P, top: H, foot: [L, D] };
}
function presModel(st) {
  const C = AYAR.makine.pres, P = parts();
  put(P, 'paint', Bx(1.15, .5, 1.1), C.koyu, 0, .25, 0);                     // temel
  put(P, 'paint', Bx(.13, 2.05, 1.0), C.govde, -.41, 1.5, -.05);            // yan gövde (C çerçeve)
  put(P, 'paint', Bx(.13, 2.05, 1.0), C.govde, .41, 1.5, -.05);
  put(P, 'paint', Bx(.7, 2.05, .3), C.govde, 0, 1.5, -.42);                  // arka kolon
  put(P, 'paint', Bx(1.02, .55, 1.08), C.govde, 0, 2.5, -.05);               // tepe
  put(P, 'paint', Bx(.9, .42, .82), C.govde, 0, .71, .06);                   // tabla gövdesi
  put(P, 'metal', Bx(.82, .1, .7), AYAR.makine.celik, 0, .97, .1);           // tabla
  put(P, 'metal', Bx(.36, .14, .3), '#8e959e', 0, 1.09, .14);                // alt kalıp
  put(P, 'paint', Bx(1.04, .06, 1.1), C.vurgu, 0, 2.2, -.05);                // tehlike şeridi
  put(P, 'paint', Bx(.36, .32, .42), '#3b4047', 0, 2.93, -.3);               // motor
  put(P, 'paint', new T.CylinderGeometry(.5, .5, .1, 18, 1, false, 0, Math.PI), '#e8c21a', .66, 2.28, -.08, 0, 0, Math.PI / 2);   // volan koruyucu (üst yarım, sarı)
  // ışık perdesi direkleri
  put(P, 'paint', Bx(.04, .9, .04), '#e8c21a', -.43, 1.45, .55); put(P, 'paint', Bx(.04, .9, .04), '#e8c21a', .43, 1.45, .55);
  put(P, 'lights', Bx(.012, .8, .012), st === 'ok' ? '#ff3b3b' : '#3a1a1a', -.405, 1.45, .55); put(P, 'lights', Bx(.012, .8, .012), st === 'ok' ? '#ff3b3b' : '#3a1a1a', .405, 1.45, .55);
  // çift el kumanda pultu
  put(P, 'metal', Cy(.03, .03, 1.0, 8), '#8e959e', .2, .5, .95); put(P, 'paint', Bx(.42, .14, .2), '#e8c21a', .2, 1.05, .95);
  put(P, 'lights', Cy(.035, .035, .03, 10), st === 'bad' ? '#331' : '#2bd45a', .07, 1.13, .95); put(P, 'lights', Cy(.035, .035, .03, 10), st === 'bad' ? '#331' : '#2bd45a', .33, 1.13, .95);
  put(P, 'lights', Cy(.04, .04, .04, 10), '#e01919', .2, 1.14, .95);
  crate(P, -.62, 0, .75, '#5d6670');
  if (st !== 'skip') tower(P, st, -.42, 2.78, -.42);
  const q = parts();   // koç (aşağı-yukarı)
  put(q, 'metal', Bx(.5, .42, .46), '#9aa1aa', 0, 0, 0); put(q, 'metal', Bx(.32, .12, .28), '#7d848c', 0, -.27, 0);
  const f = parts();   // volan (dönen)
  put(f, 'metal', new T.TorusGeometry(.42, .055, 6, 22), '#5f666e', 0, 0, 0, 0, Math.PI / 2, 0);
  for (let i = 0; i < 4; i++) put(f, 'metal', Bx(.04, .8, .05), '#5f666e', 0, 0, 0, i * .785, 0, 0);
  put(f, 'metal', Cy(.09, .09, .14, 12), '#4b5158', 0, 0, 0, 0, 0, Math.PI / 2);
  return { P, top: 2.9, foot: [1.3, 1.3], mover: { kind: 'ram', geo: merge(q.metal), at: [0, 1.48, .14] }, mover2: { kind: 'spinX', geo: merge(f.metal), at: [.52, 2.28, -.08], hideInside: true } };
}
function testereModel(st) {
  const C = AYAR.makine.testere, P = parts(), L = 7.6, hx = L / 2 - .8;
  // testere kafası
  put(P, 'paint', Bx(1.4, .78, 1.15), C.govde, hx, .39, 0);
  put(P, 'paint', Bx(1.46, .06, 1.2), C.koyu, hx, .8, 0);
  put(P, 'paint', Bx(1.5, .5, .32), C.govde, hx, 1.25, -.12, 0, 0, -.12);       // yay (şerit gövdesi)
  put(P, 'paint', Cy(.3, .3, .3, 18), C.govde, hx - .62, 1.32, -.12, Math.PI / 2); // kasnak muhafazaları
  put(P, 'paint', Cy(.3, .3, .3, 18), C.govde, hx + .62, 1.18, -.12, Math.PI / 2);
  put(P, 'metal', Bx(1.3, .03, .02), '#d8dde3', hx, 1.0, .05, 0, 0, -.12);      // şerit lama
  put(P, 'metal', Cy(.05, .05, .7, 10), AYAR.makine.celik, hx + .78, 1.2, .35); // hidrolik silindir
  put(P, 'metal', Bx(.12, .22, .5), '#8e959e', hx - .1, .93, .32); put(P, 'metal', Bx(.12, .22, .5), '#8e959e', hx + .3, .93, .32); // mengene
  put(P, 'paint', Bx(.34, .6, .16), C.vurgu, hx + .45, 1.1, .68);               // kontrol paneli
  screen(P, st, .22, .14, hx + .45, 1.24, .765);
  put(P, 'paint', Bx(.06, .7, .06), C.vurgu, hx + .45, .5, .68);
  // besleme makaralı konveyör
  const x0 = -L / 2, x1 = hx - .7, len = x1 - x0, xm = (x0 + x1) / 2;
  put(P, 'paint', Bx(len, .1, .06), C.koyu, xm, .8, .32); put(P, 'paint', Bx(len, .1, .06), C.koyu, xm, .8, -.32);
  for (let x = x0 + .15; x < x1; x += 1.15) { put(P, 'paint', Bx(.06, .75, .06), C.koyu, x, .38, .3); put(P, 'paint', Bx(.06, .75, .06), C.koyu, x, .38, -.3); put(P, 'paint', Bx(.06, .06, .62), C.koyu, x, .15, 0); }
  for (let x = x0 + .2; x < x1; x += .42) put(P, 'metal', Cy(.045, .045, .6, 10), '#a3a9b1', x, .86, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) put(P, 'metal', Cy(.035, .035, len * .92, 10), '#6e6a66', xm + .1, .935, -.1 + i * .1, 0, 0, Math.PI / 2);
  // çıkış oluğu + kasa
  put(P, 'metal', Bx(.5, .05, .4), '#8e959e', L / 2 - .05, .62, 0, 0, 0, .35);
  put(P, 'paint', Bx(.55, .45, .55), '#2d5f9e', L / 2 - .05, .23, .0);
  if (st !== 'skip') tower(P, st, hx - .55, .8, -.45);
  put(P, 'lights', Bx(.3, .02, .02), st === 'ok' ? '#fff3cf' : '#333', hx, 1.02, .2);
  return { P, top: 1.7, foot: [L, 1.2], mover: { kind: 'bobRel', geo: (() => { const q = parts(); put(q, 'metal', Bx(.9, .06, .3), '#9aa1aa', 0, 0, 0); return merge(q.metal); })(), at: [hx, 1.48, -.12], amp: .03 } };
}
function transferModel(st) {
  const C = AYAR.makine.transfer, P = parts(), L = 3.0, H = 2.1, D = 1.5;
  put(P, 'paint', Bx(L, .14, D), C.koyu, 0, .07, 0);
  put(P, 'paint', Bx(L, .75, D), C.govde, 0, .52, 0);                         // alt gövde
  put(P, 'paint', Bx(L, .06, D + .02), C.vurgu, 0, .92, 0);
  put(P, 'paint', Bx(.25, H - .9, D), C.govde, -L / 2 + .125, .9 + (H - .9) / 2, 0); // kabin yanları
  put(P, 'paint', Bx(.25, H - .9, D), C.govde, L / 2 - .125, .9 + (H - .9) / 2, 0);
  put(P, 'paint', Bx(L, .25, D), C.govde, 0, H - .12, 0);                     // tavan
  put(P, 'paint', Bx(L - .5, H - 1.15, .05), '#ced2d6', 0, .9 + (H - 1.15) / 2, -D / 2 + .03); // arka panel
  put(P, 'metal', Bx(L - .5, H - 1.17, .02), '#2c3a44', 0, .92 + (H - 1.17) / 2, D / 2 - .02);  // ön cam kapılar (koyu yansıtıcı)
  put(P, 'metal', Bx(.04, .9, .02), '#9aa1aa', 0, 1.4, D / 2 - .005);         // kapı orta kayıt
  put(P, 'paint', Bx(L - .55, .02, D - .2), '#2a2e33', 0, .93, 0);            // iç zemin
  // istasyon üniteleri (döner tabla etrafında)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, r = .52; put(P, 'paint', Bx(.2, .32, .2), '#5d6670', Math.cos(a) * r, 1.55, Math.sin(a) * r * .9, 0, -a, 0); put(P, 'metal', Cy(.025, .025, .2, 8), '#c9ced6', Math.cos(a) * r * .8, 1.3, Math.sin(a) * r * .72); }
  put(P, 'lights', Bx(L - .6, .04, .04), st === 'ok' ? '#fff3cf' : st === 'off' ? '#2b2b2b' : '#7a756a', 0, H - .27, D / 2 - .2);
  // kontrol paneli (kol üzerinde)
  put(P, 'metal', Bx(.05, .05, .5), '#8e959e', L / 2 + .05, 1.7, D / 2 - .1);
  put(P, 'paint', Bx(.42, .5, .1), C.koyu, L / 2 + .05, 1.5, D / 2 + .18);
  screen(P, st, .3, .2, L / 2 + .05, 1.6, D / 2 + .235);
  // talaş konveyörü + araba
  put(P, 'paint', Bx(.5, .55, .35), C.koyu, -L / 2 - .2, .5, -.3, 0, 0, .3);
  put(P, 'paint', Bx(.5, .38, .45), '#2d5f9e', -L / 2 - .2, .19, .25);
  crate(P, L / 2 - .35, 0, D / 2 + .3); crate(P, -L / 2 + .45, 0, D / 2 + .3, '#5d6670');
  if (st !== 'skip') tower(P, st, L / 2 - .12, H, -D / 2 + .15);
  return { P, top: H, foot: [L + .4, D] };
}
function polisajModel(st) {
  const C = AYAR.makine.polisaj, P = parts();
  put(P, 'metal', Bx(1.4, .06, .8), '#8e959e', 0, .86, 0);                   // tezgâh tablası
  for (const sx of [-.64, .64]) for (const sz of [-.34, .34]) put(P, 'paint', Bx(.06, .83, .06), C.koyu, sx, .415, sz);
  put(P, 'paint', Bx(1.3, .05, .7), C.koyu, 0, .2, 0);
  put(P, 'paint', Cy(.16, .16, .42, 16), C.govde, 0, 1.12, -.05, 0, 0, Math.PI / 2); // motor
  put(P, 'paint', Bx(.3, .22, .3), C.govde, 0, .97, -.05);
  put(P, 'metal', Cy(.025, .025, 1.1, 8), '#c9ced6', 0, 1.12, -.05, 0, 0, Math.PI / 2); // mil
  for (const sx of [-.5, .5]) {                                              // koruyucu + emiş ağzı
    put(P, 'paint', Bx(.2, .3, .4), C.govde, sx, 1.27, -.2);
    put(P, 'paint', Cy(.07, .07, .9, 10), C.koyu, sx, 1.75, -.32);
  }
  put(P, 'paint', Bx(1.2, .18, .18), C.koyu, 0, 2.2, -.32);                  // emiş kanalı
  put(P, 'paint', Cy(.12, .12, .8, 12), C.koyu, 0, 2.6, -.32);
  crate(P, -.35, .89, .25); crate(P, .35, .89, .25, '#5d6670');
  put(P, 'paint', Bx(.2, .3, .12), '#30353c', .15, 1.05, .35);               // anahtar kutusu
  put(P, 'lights', Cy(.025, .025, .02, 8), st === 'ok' ? '#22ff6e' : st === 'bad' ? '#ff2a2a' : '#ffb000', .15, 1.12, .415, Math.PI / 2);
  if (st !== 'skip') tower(P, st, .62, .89, -.36);
  const q = parts();   // keçe/bez polisaj taşları (dönen)
  for (const sx of [-.5, .5]) { put(q, 'paint', Cy(.18, .18, .09, 20), C.vurgu, sx, 0, 0, 0, 0, Math.PI / 2); put(q, 'paint', Cy(.07, .07, .1, 10), '#a89d86', sx, 0, 0, 0, 0, Math.PI / 2); }
  return { P, top: 2.2, foot: [1.45, .95], mover: { kind: 'spinX', geo: merge(q.paint), mat: 'paint', at: [0, 1.12, .02] } };
}
function subOf(type, name) {
  const n = String(name || '').toUpperCase();
  if (type === 'cnc') { if (/MATKAP/.test(n)) return 'matkap'; if (/FREZE|EREZYON|EROZYON|PO[LŁ][İI]GON/.test(n)) return 'vmc'; }
  return type;
}
const MODEL_FN = { cnc: cncModel, matkap: s => cncModel(s, 'matkap'), vmc: s => cncModel(s, 'vmc'), pres: presModel, testere: testereModel, transfer: transferModel, polisaj: polisajModel };
const TPL = {};
function template(sub) {
  if (TPL[sub]) return TPL[sub];
  const fn = MODEL_FN[sub] || cncModel;
  const base = fn('skip'), tp = { top: base.top, foot: base.foot, mover: base.mover, mover2: base.mover2 };
  tp.paint = merge(base.P.paint); tp.metal = merge(base.P.metal); tp.glass = merge(base.P.glass);
  tp.lights = {};
  for (const st of ['ok', 'idle', 'bad', 'off']) tp.lights[st] = merge(fn(st).P.lights);
  return (TPL[sub] = tp);
}

/* ============================ GLB DESTEĞİ ============================ */
const GLB = {};   // tür → Promise<Object3D|null>
function glbIste(type) {
  const md = AYAR.modeller;
  if (!(md.otomatikAra || (md.mevcut || []).indexOf(type) > -1)) return null;
  if (!GLB[type]) GLB[type] = new Promise(res => {
    new GLTFLoader().load(md.klasor + type + '.glb', g => { try { res(normalize(g.scene, type)); } catch (e) { res(null); } }, undefined, () => res(null));
  });
  return GLB[type];
}
// Sınır kutusuyla: uzun yatay ekseni hedefin uzun eksenine çevir, hedef kutuya sığacak şekilde
// tek tip ölçekle, tabanı y=0'a ve ortayı (0,0)'a getir.
function normalize(root, type) {
  const [L, H, D] = AYAR.modeller.olcu[type] || [1.6, 1.9, 1.2];
  const inner = new T.Group(); inner.add(root);
  const bb = new T.Box3().setFromObject(root), s = bb.getSize(new T.Vector3());
  if ((s.x >= s.z) !== (L >= D)) inner.rotation.y = Math.PI / 2;
  inner.rotation.y += ((AYAR.modeller.donus || {})[type] || 0) * Math.PI / 180;
  inner.updateMatrixWorld(true);
  const b2 = new T.Box3().setFromObject(inner), s2 = b2.getSize(new T.Vector3());
  const k = Math.min(L / (s2.x || 1), H / (s2.y || 1), D / (s2.z || 1));
  inner.scale.setScalar(k); inner.updateMatrixWorld(true);
  const b3 = new T.Box3().setFromObject(inner), c3 = b3.getCenter(new T.Vector3());
  const pivot = new T.Group(); pivot.add(inner);
  inner.position.set(-c3.x, -b3.min.y, -c3.z);
  pivot.userData.size = b3.getSize(new T.Vector3());
  pivot.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m && 'envMapIntensity' in m) m.envMapIntensity = 1; }); } });
  return pivot;
}

/* ============================ SAHNE ============================ */
function webglOk() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}

function build(api) {
  window.THREE = T;
  seed = 11;
  const cv = api.cv, lbEl = api.lb;
  const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const Q = AYAR.kalite, prMax = Math.min(window.devicePixelRatio || 1, COARSE ? Q.pikselOraniTel : Q.pikselOraniMasa);
  renderer.setPixelRatio(prMax);
  // sahne alanı sonradan büyür/küçülürse (üst başlık katlanması, tam ekran, tema) tuvali yeniden boyutlandır
  try { new ResizeObserver(() => { const st = cv.parentElement, w = st.clientWidth, h = st.clientHeight; if (w && h) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }).observe(cv.parentElement); } catch (e) { }
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = AYAR.sahne.pozlama;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .3, 700);
  scene.background = texSky();
  const K = Math.max(1, +AYAR.yerlesim.olcek || 1), k = v => v * K;
  scene.fog = new T.Fog(AYAR.sahne.sis, AYAR.sahne.sisYakin * K, AYAR.sahne.sisUzak * K);
  scene.add(new T.HemisphereLight(0xdfe8f5, 0x4d4a45, AYAR.sahne.gokIsik));
  const sun = new T.DirectionalLight(0xfff1dc, AYAR.sahne.gunes); sun.position.set(-30, 50, 24); scene.add(sun);
  // ortam yansıması: tavan aydınlatmalı basit bir "hol" sahnesinden PMREM (bir kez, açılışta)
  (function () {
    const es = new T.Scene(), room = new T.Mesh(new T.BoxGeometry(60, 18, 60), new T.MeshBasicMaterial({ color: 0x6f757c, side: T.BackSide }));
    room.position.y = 7; es.add(room);
    const fl = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: 0x3c403f })); fl.rotation.x = -Math.PI / 2; fl.position.y = -1.9; es.add(fl);
    const lm = new T.MeshBasicMaterial({ color: new T.Color(AYAR.cati.aydinlatma).multiplyScalar(6) });
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const l = new T.Mesh(new T.BoxGeometry(5, .2, 1.2), lm); l.position.set(i * 10, 15.5, j * 14); es.add(l); }
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(es, .04).texture; scene.environmentIntensity = AYAR.sahne.ortam;
    pm.dispose();
  })();
  const MAT = materials();
  function M(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .7, metalness: .05 }, o || {})); }
  function box(w, h, d, mat, x, y, z, par) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (par || scene).add(m); return m; }

  /* ---- malzemeler: bina ---- */
  const ribTex = texRib(8), roofTex = texRib(10, 256, 256, 228);
  const wallMat = new T.MeshStandardMaterial({ vertexColors: true, map: ribTex, roughness: .62, metalness: .25 });
  const roofMat = new T.MeshStandardMaterial({ color: AYAR.cati.renk, map: roofTex, roughness: .5, metalness: .4, transparent: true, side: T.DoubleSide });
  const gableMat = new T.MeshStandardMaterial({ color: AYAR.cati.alin, map: ribTex, roughness: .6, metalness: .3, transparent: true, side: T.DoubleSide });
  const floorTexS = texNoise(AYAR.zemin.diger, .06, 2500, 3); floorTexS.repeat.set(1, 1);
  const floorMatS = new T.MeshStandardMaterial({ map: floorTexS, roughness: .45, metalness: .05 });
  const asphaltTex = texNoise(AYAR.zemin.asfalt, .12, 9000, 2); const grassTex = texGrass();

  /* ===== DIŞ KABUK — CAD ön şablonu (index.html'deki eski fabBuild ile aynı ölçüler) ===== */
  const CS = .0105;
  const cx = X => K * (1.2 + (X + 2704) * CS), cz = Y => K * (-17.7 - (Y - 750) * CS);   // yatayda K ile ölçeklenir, yükseklikler değişmez
  const G = { x0: cx(-6704), x1: cx(3611), z0: cz(3028), z1: cz(-7000) };
  const PW = G.x1 - G.x0, PD = G.z1 - G.z0, PCX = (G.x0 + G.x1) / 2, PCZ = (G.z0 + G.z1) / 2;
  box(PW, 1.6, PD, M(AYAR.zemin.kaide, { roughness: .95 }), PCX, -.82, PCZ);
  function plane(x0, z0, x1, z1, mat, y, tile) {
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    if (tile) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / tile, uv.getY(i) * (z1 - z0) / tile); }
    const m = new T.Mesh(g, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); scene.add(m); return m;
  }
  plane(G.x0, G.z0, G.x1, G.z1, new T.MeshStandardMaterial({ map: grassTex, roughness: .95 }), .02, 6);
  plane(k(1.4), k(-11.2), k(41), k(36), new T.MeshStandardMaterial({ map: asphaltTex, roughness: .85 }), .05, 4);
  // otopark çizgileri
  (function () { const P = parts(); for (let i = 0; i < 6; i++) put(P, 'paint', Bx(.08, .01, 2.6), '#e9e9e2', k(-23.2), .06, k(-14 + i * 4), 0, 0, 0, true); const m = new T.Mesh(merge(P.paint), MAT.paint); scene.add(m); })();

  const roofs = [], walls = [], bld = [];
  const FAB_CAD = [
    { k: 'hall', t: api.BLD.hall, x0: -4704, x1: -2704, y0: -2250, y1: 750, wall: 442, ridge: 760, axis: 'z', floor: .07, gate: { side: 'e', y0: -750, y1: -150, h: 283, top: 383 }, cols: true },
    { k: 'b2', t: 'Yemekhane', x0: -2704, x1: -1504, y0: 150, y1: 750, wall: 270, ridge: 442, axis: 'x', doors: [['s', -1666, -1545, 270]], wins: [['s', -2500, -2200, 90, 200], ['s', -2100, -1800, 90, 200]] },
    { k: 'b3', t: 'Vibrasyon Odası', x0: -1504, x1: -750, y0: 150, y1: 750, wall: 210, ridge: 345, axis: 'x' },
    { k: 'b4', x0: -752, x1: 479, y0: 150, y1: 750, wall: 270, ridge: 442, axis: 'x', doors: [['s', -298, -150, 245], ['s', 100, 233, 245]] },
    { k: 'b5', x0: 250, x1: 750, y0: -755, y1: 753, wall: 270, ridge: 442, axis: 'z', rp: .458, doors: [['w', -217, -60, 170], ['w', -700, -450, 245]] },
    { k: 'b6', t: 'Yusuf Bey Ofis', x0: -2690, x1: -2125, y0: -150, y1: 150, wall: 270, ridge: 334, axis: 'x', wins: [['s', -2570, -2370, 59, 199]] },
    { k: 'b7', t: 'Sac Deposu', x0: -700, x1: 500, y0: -4108, y1: -2354, wall: 370, ridge: 619, axis: 'z' }
  ];
  function roofGeo(x0, x1, z0, z1, h, H, axis, rp) {
    const P = [], U = [], Gb = [], o = .12; h -= .04;
    function q(a, b, c, d, ul, vl) {   // u: mahya boyunca, v: eğim boyunca (dünya ölçüsü / 2 m)
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      U.push(0, 0, 0, vl, ul, vl, 0, 0, ul, vl, ul, 0);
    }
    function tr(a, b, c) { Gb.push(...a, ...b, ...c); }
    if (axis === 'z') {
      const xr = x0 + (x1 - x0) * (rp || .5), sl1 = Math.hypot(xr - x0, H - h) / 2, sl2 = Math.hypot(x1 - xr, H - h) / 2, ln = (z1 - z0 + 2 * o) / 2;
      q([x0 - o, h, z0 - o], [xr, H, z0 - o], [xr, H, z1 + o], [x0 - o, h, z1 + o], ln, sl1);
      q([x1 + o, h, z1 + o], [xr, H, z1 + o], [xr, H, z0 - o], [x1 + o, h, z0 - o], ln, sl2);
      tr([x0, h, z0], [x1, h, z0], [xr, H, z0]); tr([x0, h, z1], [x1, h, z1], [xr, H, z1]);
    } else {
      const zr = z0 + (z1 - z0) * (rp || .5), sl1 = Math.hypot(zr - z0, H - h) / 2, sl2 = Math.hypot(z1 - zr, H - h) / 2, ln = (x1 - x0 + 2 * o) / 2;
      q([x1 + o, h, z0 - o], [x1 + o, H, zr], [x0 - o, H, zr], [x0 - o, h, z0 - o], ln, sl1);
      q([x0 - o, h, z1 + o], [x0 - o, H, zr], [x1 + o, H, zr], [x1 + o, h, z1 + o], ln, sl2);
      tr([x0, h, z0], [x0, h, z1], [x0, H, zr]); tr([x1, h, z0], [x1, h, z1], [x1, H, zr]);
    }
    const g1 = new T.BufferGeometry(); g1.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g1.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g1.computeVertexNormals();
    const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(Gb, 3));
    const gu = []; for (let i = 0; i < Gb.length; i += 3) gu.push(Gb[i] / 2 + Gb[i + 2] / 2, Gb[i + 1] / 2); g2.setAttribute('uv', new T.Float32BufferAttribute(gu, 2)); g2.computeVertexNormals();
    return [g1, g2];
  }
  let photoMat = null;
  if (AYAR.duvar.foto) {
    const tl = new T.TextureLoader();
    photoMat = new T.MeshStandardMaterial({ color: new T.Color(1, 1, 1).multiplyScalar(AYAR.duvar.fotoParlaklik), roughness: .9, metalness: 0, side: T.FrontSide, visible: false });
    tl.load(AYAR.duvar.foto, t => { t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(AYAR.duvar.fotoTekrar[0], AYAR.duvar.fotoTekrar[1]); photoMat.map = t; photoMat.visible = true; photoMat.needsUpdate = true; }, undefined, () => { });
  }
  let HALL = null;
  function building(o) {
    const x0 = cx(o.x0), x1 = cx(o.x1), z0 = cz(o.y1), z1 = cz(o.y0), h = o.wall * CS, H = o.ridge * CS, t = .3, w = x1 - x0, d = z1 - z0, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
    const wg = new T.Group(); scene.add(wg);
    const P = parts(), ph = Math.min(1.0, h * .3);
    function wall(W, Hh, Dd, X, Y0, Z) {   // alt beton kaide + üst sandviç panel
      const y1 = Y0 + Hh, kb = Math.max(0, Math.min(ph, y1) - Y0);
      if (kb > 0) { const g = boxW(W, kb, Dd); put(P, 'paint', g, AYAR.duvar.kaide, X, Y0 + kb / 2, Z, 0, 0, 0, true); }
      if (Hh - kb > 0) { const g = boxW(W, Hh - kb, Dd); put(P, 'paint', g, AYAR.duvar.panel, X, Y0 + kb + (Hh - kb) / 2, Z, 0, 0, 0, true); }
    }
    wall(w, h, t, xm, 0, z0 + t / 2); wall(w, h, t, xm, 0, z1 - t / 2); wall(t, h, d, x0 + t / 2, 0, zm);
    const ga = o.gate;
    if (ga && ga.side === 'e') {
      const ga0 = cz(ga.y1), ga1 = cz(ga.y0), gh = ga.h * CS, gt = ga.top * CS, ex = x1 - t / 2;
      wall(t, h, ga0 - z0, ex, 0, (z0 + ga0) / 2); wall(t, h, z1 - ga1, ex, 0, (ga1 + z1) / 2);
      wall(t, h - gt, ga1 - ga0, ex, gt, (ga0 + ga1) / 2);
      // seksiyonel kapı (yukarı kalkık) + kasa + sarı-siyah dikmeler
      for (let i = 0; i < 5; i++) put(P, 'paint', boxW(.12, (gt - gh) / 5 - .02, ga1 - ga0), AYAR.duvar.kapi, x1 - .1, gh + (i + .5) * (gt - gh) / 5, (ga0 + ga1) / 2, 0, 0, 0, true);
      for (const zz of [ga0 + .08, ga1 - .08]) for (let i = 0; i < 6; i++) put(P, 'paint', Bx(.2, gh / 6, .18), i % 2 ? AYAR.zemin.tehlike[1] : AYAR.zemin.tehlike[0], x1 - .1, (i + .5) * gh / 6, zz, 0, 0, 0, true);
      HALL = { gate: [ga0, ga1] };
    } else wall(t, h, d, x1 - t / 2, 0, zm);
    (o.doors || []).forEach(a => {
      const dh = Math.min(a[3] * CS, h - .2);
      if (a[0] === 's') put(P, 'paint', Bx((a[2] - a[1]) * CS, dh, .12), AYAR.duvar.kapiKoyu, cx((a[1] + a[2]) / 2), dh / 2 + .02, cz(o.y0) + .04, 0, 0, 0, true);
      else if (a[0] === 'w') put(P, 'paint', Bx(.12, dh, (a[2] - a[1]) * CS), AYAR.duvar.kapiKoyu, cx(o.x0) - .04, dh / 2 + .02, cz((a[1] + a[2]) / 2), 0, 0, 0, true);
    });
    (o.wins || []).forEach(a => {
      const wh = (a[4] - a[3]) * CS, ww = (a[2] - a[1]) * CS, wy = (a[3] + a[4]) / 2 * CS;
      put(P, 'paint', Bx(ww + .16, wh + .16, .1), '#d8dde4', cx((a[1] + a[2]) / 2), wy, cz(o.y0) + .03, 0, 0, 0, true);
      put(P, 'paint', Bx(ww, wh, .12), AYAR.duvar.pencere, cx((a[1] + a[2]) / 2), wy, cz(o.y0) + .05, 0, 0, 0, true);
    });
    // çelik kolonlar (I profil) — uzun duvarlar boyunca, iç yüzde
    if (o.cols) {
      const cs = AYAR.kolon.boyut, n = Math.max(2, Math.round(d / AYAR.kolon.aralik));
      for (let i = 0; i <= n; i++) {
        const z = z0 + .3 + (d - .6) * i / n;
        for (const xx of [x0 + t + cs / 2, x1 - t - cs / 2]) {
          if (HALL && xx > xm && z > HALL.gate[0] - .3 && z < HALL.gate[1] + .3) continue;
          put(P, 'metal', Bx(cs, h, .03), AYAR.kolon.renk, xx, h / 2, z, 0, 0, 0, true);
          put(P, 'metal', Bx(.03, h, cs * .9), AYAR.kolon.renk, xx - cs / 2 + .015, h / 2, z, 0, 0, 0, true);
          put(P, 'metal', Bx(.03, h, cs * .9), AYAR.kolon.renk, xx + cs / 2 - .015, h / 2, z, 0, 0, 0, true);
          put(P, 'paint', Bx(cs + .1, .5, cs + .1), AYAR.zemin.tehlike[0], xx, .25, z, 0, 0, 0, true);   // çarpma koruması
        }
      }
      // yangın dolabı + elektrik panosu (duvarda)
      put(P, 'paint', Bx(.12, .9, .7), '#c62828', x0 + t + .06, 1.3, zm - 4, 0, 0, 0, true);
      put(P, 'paint', Bx(.25, 1.8, 1.2), '#9aa1a9', x0 + t + .12, 1.1, zm + 5, 0, 0, 0, true);
      HALL = Object.assign(HALL || {}, { x0: x0 + t, x1: x1 - t, z0: z0 + t, z1: z1 - t, h });
    }
    const wm = new T.Mesh(merge(P.paint), wallMat); wg.add(wm);
    if (P.metal.length) wg.add(new T.Mesh(merge(P.metal), new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .5 })));
    if (photoMat && o.k === 'hall') {    // fotoğraf dokusu (iç duvarlar)
      const pl = (W, X, Z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(W, h - ph), photoMat); m.position.set(X, ph + (h - ph) / 2, Z); m.rotation.y = ry; wg.add(m); };
      pl(w - 2 * t, xm, z0 + t + .02, 0); pl(w - 2 * t, xm, z1 - t - .02, Math.PI); pl(d - 2 * t, x0 + t + .02, zm, Math.PI / 2);
    }
    if (o.k !== 'hall') plane(x0 + t / 2, z0 + t / 2, x1 - t / 2, z1 - t / 2, floorMatS, (o.floor || .17) + .02, 3);
    const gs = roofGeo(x0, x1, z0, z1, h, H, o.axis, o.rp);
    const r1 = new T.Mesh(gs[0], roofMat), r2 = new T.Mesh(gs[1], gableMat); scene.add(r1); scene.add(r2);
    roofs.push({ o: r1, m: roofMat }, { o: r2, m: gableMat });
    walls.push(wg);
    if (o.t) bld.push({ t: o.t, x: xm, y: H + 1.2, z: zm });
  }
  FAB_CAD.forEach(building);
  // iç bölmeler (eski sahneyle aynı yerler)
  (function () {
    const P = parts(), h = 270 * CS, pg = new T.Group(); scene.add(pg);
    const seg = (W, D, X, Z) => { put(P, 'paint', boxW(W, .9, D), AYAR.duvar.kaide, X, .45, Z, 0, 0, 0, true); put(P, 'paint', boxW(W, h - .9, D), AYAR.duvar.panel, X, .9 + (h - .9) / 2, Z, 0, 0, 0, true); };
    seg(Math.abs(cx(750) - cx(250)), .2, (cx(250) + cx(750)) / 2, cz(150)); seg(Math.abs(cx(750) - cx(250)), .2, (cx(250) + cx(750)) / 2, cz(-250));
    seg(k(17.2), .2, k((-19.8 - 2.6) / 2), k(-14.95)); seg(k(1.2), .2, k(.6), k(-14.95));
    pg.add(new T.Mesh(merge(P.paint), wallMat)); walls.push(pg);
    const lab = (t, X, Y) => bld.push({ t, x: cx(X), y: 442 * CS + 1.2, z: cz(Y) });
    lab('Rozet Preshane', 0, 450); lab('Rotil-Rozet Boyahane', 500, -50); lab('Rotil Transfer', 500, -502);
    bld.push({ t: 'Rozet Polisaj', x: k(-10), y: 442 * CS + 1.2, z: k(-16.3) });
  })();
  bld.push({ t: api.BLD.yard, x: cx(-1500), y: 1.2, z: cz(-800) });

  /* ---- hol zemini: epoksi + derzler + ışık havuzları + şeritler (yerleşim değişince yeniden çizilir) ---- */
  const HX0 = HALL.x0, HX1 = HALL.x1, HZ0 = HALL.z0, HZ1 = HALL.z1, ppm = COARSE ? AYAR.kalite.zeminPxMetre.tel : AYAR.kalite.zeminPxMetre.masa;
  const fc = cvs(Math.round((HX1 - HX0) * ppm), Math.round((HZ1 - HZ0) * ppm)), fg = fc.getContext('2d');
  const base = cvs(fc.width, fc.height), bg = base.getContext('2d');
  (function () {   // sabit katman: epoksi, derz, ışık havuzu, lastik izi, yağ lekesi
    const W = base.width, Hh = base.height;
    bg.fillStyle = AYAR.zemin.hol; bg.fillRect(0, 0, W, Hh);
    const k = AYAR.zemin.holDesen;
    for (let i = 0; i < 90; i++) { const r = (1 + rnd() * 4) * ppm, x = rnd() * W, y = rnd() * Hh, g = bg.createRadialGradient(x, y, 0, x, y, r); const c = rnd() > .5 ? '255,255,255' : '0,0,0'; g.addColorStop(0, `rgba(${c},${k * .5})`); g.addColorStop(1, `rgba(${c},0)`); bg.fillStyle = g; bg.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < W * Hh / 60; i++) { bg.fillStyle = rnd() > .5 ? `rgba(255,255,255,${k * .5})` : `rgba(0,0,0,${k * .6})`; bg.fillRect(rnd() * W, rnd() * Hh, 1.2, 1.2); }
    // tavan lambalarının ışık havuzları
    for (let x = 3.5; x < HX1 - HX0; x += 7) for (let z = 3; z < HZ1 - HZ0; z += 6) { const px = x * ppm, py = z * ppm, r = 3.2 * ppm, g = bg.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,248,225,.16)'); g.addColorStop(1, 'rgba(255,248,225,0)'); bg.fillStyle = g; bg.fillRect(px - r, py - r, 2 * r, 2 * r); }
    // derz çizgileri
    bg.strokeStyle = 'rgba(0,0,0,.22)'; bg.lineWidth = Math.max(1, ppm * .012);
    const dz = AYAR.zemin.derzAraligi * ppm;
    for (let x = dz; x < W; x += dz) { bg.beginPath(); bg.moveTo(x, 0); bg.lineTo(x, Hh); bg.stroke(); }
    for (let y = dz; y < Hh; y += dz) { bg.beginPath(); bg.moveTo(0, y); bg.lineTo(W, y); bg.stroke(); }
    // yağ lekeleri
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * Hh, r = (.2 + rnd() * .6) * ppm, g = bg.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(30,28,20,.28)'); g.addColorStop(1, 'rgba(30,28,20,0)'); bg.fillStyle = g; bg.beginPath(); bg.ellipse(x, y, r, r * (.5 + rnd() * .5), rnd() * 3, 0, 7); bg.fill(); }
  })();
  const floorTex = tex(fc, false); floorTex.anisotropy = 8;
  const hallFloor = plane(HX0, HZ0, HX1, HZ1, new T.MeshStandardMaterial({ map: floorTex, roughness: AYAR.zemin.holParlaklik, metalness: .05, envMapIntensity: 1.2 }), .1);
  const W2P = (x, z) => [(x - HX0) * ppm, (z - HZ0) * ppm];
  function hazardBand(x0, z0, x1, z1) {   // sarı-siyah çapraz şerit dikdörtgen (dünya koordinatı)
    const [a, b] = W2P(x0, z0), [c, d] = W2P(x1, z1);
    fg.save(); fg.beginPath(); fg.rect(a, b, c - a, d - b); fg.clip();
    fg.fillStyle = AYAR.zemin.tehlike[0]; fg.fillRect(a, b, c - a, d - b);
    fg.strokeStyle = AYAR.zemin.tehlike[1]; fg.lineWidth = .1 * ppm;
    for (let s = -(d - b); s < (c - a) + (d - b); s += .25 * ppm) { fg.beginPath(); fg.moveTo(a + s, b); fg.lineTo(a + s + (d - b), d); fg.stroke(); }
    fg.restore();
  }
  function drawFloor(S) {
    fg.drawImage(base, 0, 0);
    // ana forklift koridoru (kapıdan holün boyunca) + yaya yolu
    const ax0 = k(-4.0), ax1 = k(-2.0), gz0 = HALL.gate[0], gz1 = HALL.gate[1];
    fg.fillStyle = 'rgba(0,0,0,.05)'; { const [a, b] = W2P(ax0, HZ0 + 3.4), [c, d] = W2P(ax1, HZ1 - .4); fg.fillRect(a, b, c - a, d - b); }
    fg.fillStyle = AYAR.zemin.koridor;
    for (const xx of [ax0, ax1]) { const [a, b] = W2P(xx - .05, HZ0 + 3.4), [, d] = W2P(xx, HZ1 - .4); fg.fillRect(a, b, .1 * ppm, d - b); }
    // lastik izleri
    fg.strokeStyle = 'rgba(20,20,20,.10)'; fg.lineWidth = .14 * ppm;
    for (const xx of [k(-3.35), k(-2.65)]) { const [a, b] = W2P(xx, HZ0 + 3.6), [, d] = W2P(xx, HZ1 - .6); fg.beginPath(); fg.moveTo(a, b); fg.bezierCurveTo(a + 4, (b + d) / 2, a - 4, (b + d) / 2, a, d); fg.stroke(); }
    // kapıdan koridora yaya yolu (yeşil, beyaz kenar) + zebra
    { const [a, b] = W2P(ax1, gz1 - 1.1), [c, d] = W2P(HX1, gz1 - .1); fg.fillStyle = AYAR.zemin.yaya; fg.fillRect(a, b, c - a, d - b); fg.fillStyle = AYAR.zemin.yayaKenar; fg.fillRect(a, b, c - a, .06 * ppm); fg.fillRect(a, d - .06 * ppm, c - a, .06 * ppm); }
    { const [a, b] = W2P(ax0, gz1 - 1.1), [, d] = W2P(ax0, gz1 - .1); fg.fillStyle = AYAR.zemin.yayaKenar; for (let i = 0; i < 4; i++) fg.fillRect(a + i * .5 * ppm, b, .25 * ppm, d - b); }
    // kapı eşiği tehlike şeridi + dur çizgisi
    hazardBand(HX1 - .45, gz0, HX1, gz1);
    // makine alanları
    Object.keys(S.mach).forEach(id => {
      const o = S.mach[id], p = o.g.position, rot = o.g.rotation.y;
      if (p.x < HX0 || p.x > HX1 || p.z < HZ0 || p.z > HZ1) return;
      const [px, pz] = W2P(p.x, p.z), m = o.type === 'pres' ? .55 : .22, Lw = (o.foot[0] + 2 * m) * ppm, Ld = (o.foot[1] + 2 * m) * ppm;
      fg.save(); fg.translate(px, pz); fg.transform(Math.cos(rot), -Math.sin(rot), Math.sin(rot), Math.cos(rot), 0, 0);
      if (o.type === 'pres') {
        fg.beginPath(); fg.rect(-Lw / 2, -Ld / 2, Lw, Ld); fg.rect(-Lw / 2 + .22 * ppm, -Ld / 2 + .22 * ppm, Lw - .44 * ppm, Ld - .44 * ppm); fg.clip('evenodd');
        fg.fillStyle = AYAR.zemin.tehlike[0]; fg.fillRect(-Lw / 2, -Ld / 2, Lw, Ld);
        fg.strokeStyle = AYAR.zemin.tehlike[1]; fg.lineWidth = .09 * ppm;
        for (let s = -Ld - Lw; s < Lw + Ld; s += .24 * ppm) { fg.beginPath(); fg.moveTo(-Lw / 2 + s, -Ld / 2); fg.lineTo(-Lw / 2 + s + Ld, Ld / 2); fg.stroke(); }
      } else {
        fg.strokeStyle = AYAR.zemin.serit; fg.lineWidth = .075 * ppm; fg.strokeRect(-Lw / 2, -Ld / 2, Lw, Ld);
      }
      fg.restore();
    });
    floorTex.needsUpdate = true;
  }

  /* ---- ortak dekor: paletler, tel sepetler, iş istasyonu (instancing) ---- */
  const props = { pal: [], box: [], bars: [], bench: [] };
  function prop(t, x, z, ry) { props[t].push([k(x), k(z), ry || 0]); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { prop('pal', -1.25 + j * 1.3, -12.4 + i * 1.35, 0); if ((i + j) % 2 === 0) prop('box', -1.25 + j * 1.3, -12.4 + i * 1.35, 0); }
  for (let i = 0; i < 3; i++) { prop('pal', -1.0, 9.4 + i * 1.3, Math.PI / 2); prop('bars', -1.0, 9.4 + i * 1.3, 0); }
  prop('bench', -2.8, -13.0, 0);
  for (let i = 0; i < 4; i++) { prop('pal', 14 + i * 1.4, -9.8, 0); if (i % 2) prop('box', 14 + i * 1.4, -9.8, 0); }
  const PROPG = {
    pal: () => { const P = parts(); for (let i = 0; i < 3; i++) put(P, 'paint', Bx(1.2, .1, .14), AYAR.makine.palet, 0, .05, -.4 + i * .4); for (let i = 0; i < 5; i++) put(P, 'paint', Bx(.1, .02, 1.0), AYAR.makine.palet, -.55 + i * .275, .11, 0); return merge(P.paint); },
    box: () => { const P = parts(); for (const [w, d, x, z] of [[1.2, .03, 0, -.48], [1.2, .03, 0, .48], [.03, .96, -.6, 0], [.03, .96, .6, 0]]) put(P, 'paint', Bx(w, .7, d), '#8b939b', x, .5, z); put(P, 'paint', Bx(1.1, .45, .9), '#5f6368', 0, .4, 0); return merge(P.paint); },
    bars: () => { const P = parts(); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) put(P, 'paint', Cy(.035, .035, 1.15, 8), '#6b625a', 0, .16 + r * .06, -.14 + i * .07 + r * .035, Math.PI / 2, 0, 0); put(P, 'paint', Bx(.05, .08, .5), '#c8442f', -.4, .2, 0); put(P, 'paint', Bx(.05, .08, .5), '#c8442f', .4, .2, 0); return merge(P.paint); },
    bench: () => { const P = parts(); put(P, 'paint', Bx(1.6, .05, .7), '#9c7b55', 0, .9, 0); for (const sx of [-.75, .75]) put(P, 'paint', Bx(.06, .88, .62), '#3f4a57', sx, .44, 0); put(P, 'paint', Bx(1.5, .5, .6), '#41607f', 0, .45, 0); put(P, 'metal', Bx(.2, .14, .16), '#5d6670', -.55, 1.0, 0); put(P, 'paint', Bx(1.6, .8, .03), '#7b8592', 0, 1.35, -.34); return merge(P.paint); }
  };
  for (const k of Object.keys(props)) {
    if (!props[k].length) continue;
    const im = new T.InstancedMesh(PROPG[k](), MAT.paint, props[k].length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    props[k].forEach((p, i) => { e.set(0, p[2], 0); q.setFromEuler(e); m4.compose(new T.Vector3(p[0], .1, p[1]), q, new T.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); });
    scene.add(im);
  }

  /* ---- ağaçlar (instancing) ---- */
  (function () {
    const pos = [];
    function grove(x0, z0, x1, z1, n) { for (let i = 0; i < n; i++) pos.push([k(x0 + rnd() * (x1 - x0)), k(z0 + rnd() * (z1 - z0)), .8 + rnd() * .7]); }
    grove(-38, -38, -28, 60, 14); grove(-26, -40, 60, -25, 14); grove(44, -38, 65, 60, 14); grove(-35, 42, 60, 62, 10); grove(-16, 19, 18, 40, 6); grove(-26, 16, -22, 40, 3);
    const tg = Cy(.12, .18, 1.6, 6); tg.translate(0, .8, 0);
    const lg = new T.IcosahedronGeometry(1.25, 1); lg.translate(0, 2.4, 0);
    const tm = new T.InstancedMesh(tg, M('#5a4632', { roughness: .9 }), pos.length), lm = new T.InstancedMesh(lg, M('#ffffff', { roughness: .85, flatShading: true }), pos.length);
    const m4 = new T.Matrix4(), cols = ['#3d6b45', '#4b7a4f', '#355a3c', '#56804a'];
    pos.forEach((p, i) => { m4.makeScale(p[2], p[2] * (.9 + rnd() * .3), p[2]); m4.setPosition(p[0], 0, p[1]); tm.setMatrixAt(i, m4); lm.setMatrixAt(i, m4); lm.setColorAt(i, _c.set(cols[i % 4])); });
    scene.add(tm); scene.add(lm);
  })();

  /* ---- araçlar ---- */
  const truck = new T.Group(); truck.position.set(k(9), 0, k(-5)); truck.rotation.y = Math.PI / 2; scene.add(truck);
  (function () {
    const P = parts();
    put(P, 'paint', boxW(5.6, 2.3, 2.2, 1), '#eef0f3', -.8, 1.75, 0); put(P, 'paint', Bx(8.2, .3, 1.9), '#3b3f46', 0, .62, 0);
    put(P, 'paint', Bx(1.9, 1.7, 2.1), '#d9d3c4', 2.6, 1.45, 0); put(P, 'paint', Bx(.05, .75, 1.9), '#22303f', 3.56, 1.85, 0);
    put(P, 'paint', Bx(.06, .3, 2.0), '#2a2d31', 3.56, .78, 0);
    for (const x of [-3, -2, 2.8]) for (const z of [-.95, .95]) put(P, 'paint', Cy(.45, .45, .3, 14), '#1d1f22', x, .45, z, Math.PI / 2);
    truck.add(new T.Mesh(merge(P.paint), MAT.paint));
  })();
  function car(x, z, c, rot) {
    const g = new T.Group(); g.position.set(k(x), 0, k(z)); g.rotation.y = rot || 0; scene.add(g);
    const P = parts();
    put(P, 'paint', Bx(1.75, .55, 4.1), c, 0, .55, 0); put(P, 'paint', Bx(1.6, .5, 2.1), c, 0, 1.05, -.2);
    put(P, 'paint', Bx(1.62, .4, 2.0), '#26313d', 0, 1.07, -.2);
    for (const zz of [-1.3, 1.3]) for (const xx of [-.82, .82]) put(P, 'paint', Cy(.33, .33, .22, 12), '#1b1c1f', xx, .33, zz, 0, 0, Math.PI / 2);
    const m = new T.Mesh(merge(P.paint), new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .5 })); g.add(m);
  }
  car(-24.5, -12, '#b0302a', 0); car(-24.5, -8, '#e6e9ee', 0); car(-24.5, -4, '#5d6670', 0); car(-24.5, 0, '#e6e9ee', .1); car(-24.5, 4, '#2b3e5c', 0);
  // forklift (yerel +z ileri)
  const fk = new T.Group(); scene.add(fk);
  (function () {
    const P = parts(), Y = '#f0a417';
    put(P, 'paint', Bx(1.1, .55, 1.9), Y, 0, .55, -.1); put(P, 'paint', Bx(1.1, .7, .45), '#2b2e33', 0, .75, -.95);
    put(P, 'paint', Bx(.5, .1, .45), '#1e2125', 0, .9, -.15); put(P, 'paint', Bx(.5, .5, .08), '#1e2125', 0, 1.15, -.38);
    for (const xx of [-.5, .5]) for (const zz of [-.55, .55]) put(P, 'paint', Bx(.05, 1.3, .05), '#2b2e33', xx, 1.45, zz - .1);
    put(P, 'paint', Bx(1.1, .05, 1.2), '#2b2e33', 0, 2.1, -.1);
    for (const xx of [-.35, .35]) put(P, 'paint', Bx(.08, 2.2, .1), '#3a3e44', xx, 1.2, .9);
    put(P, 'paint', Bx(.8, .08, .1), '#3a3e44', 0, .3, .95);
    for (const xx of [-.25, .25]) put(P, 'paint', Bx(.1, .05, 1.0), '#3a3e44', xx, .18, 1.45);
    for (const zz of [-.7, .55]) for (const xx of [-.55, .55]) put(P, 'paint', Cy(.26, .26, .2, 12), '#18191b', xx, .26, zz, 0, 0, Math.PI / 2);
    put(P, 'lights', Cy(.05, .05, .06, 8), '#ff9a00', 0, 2.17, -.4);
    fk.add(new T.Mesh(merge(P.paint), MAT.paint)); fk.add(new T.Mesh(merge(P.lights), MAT.lights));
  })();
  const fkPath = [[14, -8], [22, -8], [22, 0], [14, 0]].map(p => p.map(k));

  /* ---- insanlar (operatör / yaya) ---- */
  const WG = {};
  function workerGeo(vest) {
    if (WG[vest]) return WG[vest];
    const P = parts();
    put(P, 'paint', Bx(.13, .78, .16), '#2c3a52', -.09, .39, 0); put(P, 'paint', Bx(.13, .78, .16), '#2c3a52', .09, .39, 0);   // pantolon
    put(P, 'paint', Bx(.15, .08, .22), '#1b1c1f', -.09, .04, .03); put(P, 'paint', Bx(.15, .08, .22), '#1b1c1f', .09, .04, .03); // iş ayakkabısı
    put(P, 'paint', Bx(.4, .56, .22), '#39506e', 0, 1.06, 0);   // tulum üst
    put(P, 'paint', Bx(.42, .4, .235), vest, 0, 1.1, 0);         // yelek
    put(P, 'paint', Bx(.43, .04, .24), '#eef3f5', 0, 1.0, 0, 0, 0, 0, true);  // reflektör şerit
    put(P, 'paint', Bx(.1, .52, .12), '#39506e', -.26, 1.02, .02, 0, 0, .08); put(P, 'paint', Bx(.1, .52, .12), '#39506e', .26, 1.02, .02, 0, 0, -.08);
    put(P, 'paint', Bx(.09, .09, .09), '#d9b08c', -.28, .74, .03); put(P, 'paint', Bx(.09, .09, .09), '#d9b08c', .28, .74, .03);
    put(P, 'paint', Cy(.06, .07, .08, 8), '#d9b08c', 0, 1.38, 0);
    put(P, 'paint', new T.SphereGeometry(.12, 10, 8), '#d9b08c', 0, 1.5, 0);
    put(P, 'paint', new T.SphereGeometry(.135, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#f2f2ee', 0, 1.53, 0);   // baret
    put(P, 'paint', Bx(.3, .02, .32), '#f2f2ee', 0, 1.535, .02);
    const g = merge(P.paint);   // tek çizim çağrısı
    return (WG[vest] = g);
  }
  function workerMesh(vest) { return new T.Mesh(workerGeo(vest), MAT.paint); }
  const people = [];
  function person(path, spd) { const g = new T.Group(); g.add(workerMesh(AYAR.makine.yelekYaya)); scene.add(g); people.push({ g, path: path.map(p => p.map(k)), i: 0, t: 0, spd, ph: Math.random() * 6 }); }
  person([[4, 2], [14, 2]], 1.2); person([[17, -9], [17, 5]], 1); person([[25, 6], [30, 12], [22, 11]], 1);

  /* ---- gölge lekeleri (tek InstancedMesh) ---- */
  const blobG = new T.PlaneGeometry(1, 1); blobG.rotateX(-Math.PI / 2);
  const blob = new T.InstancedMesh(blobG, new T.MeshBasicMaterial({ color: 0x000000, alphaMap: texBlob(), transparent: true, opacity: .55, depthWrite: false }), 160);
  blob.count = 0; blob.renderOrder = 1; blob.frustumCulled = false; scene.add(blob);

  // varsayılan kamera: holün tamamını kadraja alır (ekran oranına göre uzaklık)
  const hcx = (HX0 + HX1) / 2, hcz = (HZ0 + HZ1) / 2, asp = (cv.clientWidth || 1) / (cv.clientHeight || 1);
  const HOME = { az: 1.5708, el: .62, dist: Math.min(130 * K, (HZ1 - HZ0) * (asp < 1 ? 2.3 / Math.max(asp, .45) * .5 : 1.75)), tx: hcx - 1, ty: 0, tz: hcz };
  const ROOF = { tx: hcx, tz: hcz, dist: Math.min(HOME.dist, (HZ1 - HZ0) * (asp < 1 ? 1.9 : 1.15)), el: .95 };
  const clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(), d = (n - this.last) / 1000; this.last = n; this.elapsedTime += d; return d; } };
  const S = {
    T, scene, cam, renderer, roofs, walls, bld, truck, fk, fkPath, people, M, box, mach: {}, pick: [],
    st: Object.assign({}, HOME, { dist: HOME.dist * 1.6 }), goal: Object.assign({}, HOME), HOME, ROOF, K,
    drag: COARSE ? 'pan' : 'rot', ops: [], interior: 0, igoal: 0, vo: 0, clock, lbl: {}, bl: [], touched: false, opPick: []
  };
  bld.forEach(b => { const e = document.createElement('div'); e.className = 'lb bld'; e.textContent = b.t; lbEl.appendChild(e); S.bl.push({ e, b }); });

  /* ---- makine örneği ---- */
  function machine(m, type) {
    const sub = subOf(type, m.name), tp = template(sub), g = new T.Group(); scene.add(g);
    const body = new T.Group(); g.add(body);
    const meshes = [];
    function add(geo, mat, par) { if (!geo) return null; const x = new T.Mesh(geo, mat); (par || body).add(x); meshes.push(x); return x; }
    add(tp.paint, MAT.paint); add(tp.metal, MAT.metal); add(tp.glass, MAT.glass);
    const lights = add(tp.lights.ok, MAT.lights, g);
    function mov(d) {
      if (!d) return null; const x = add(d.geo, d.mat === 'paint' ? MAT.paint : MAT.metal); x.position.set(...d.at); x.userData.k = d.kind; x.userData.amp = d.amp || 0; return x;
    }
    const mv = mov(tp.mover), mv2 = mov(tp.mover2);
    const [fx, fz] = tp.foot;
    const ringG = new T.ShapeGeometry((() => { const s = new T.Shape(), a = fx / 2 + .35, b = fz / 2 + .35, h = new T.Path(), a2 = a - .12, b2 = b - .12; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); h.moveTo(-a2, -b2); h.lineTo(-a2, b2); h.lineTo(a2, b2); h.lineTo(a2, -b2); h.closePath(); s.holes.push(h); return s; })());
    const ring = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: 0x2fd08a, transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .06; ring.visible = false; g.add(ring);
    const hit = new T.Mesh(new T.BoxGeometry(fx + .2, tp.top + .4, fz + .2), new T.MeshBasicMaterial({ visible: false }));
    hit.position.y = tp.top / 2; hit.userData.mid = m.id; g.add(hit); S.pick.push(hit);
    const e = document.createElement('div'); e.className = 'lb'; e.innerHTML = '<i></i><span></span>'; lbEl.appendChild(e);
    const o = {
      id: m.id, g, mats: [], lamp: { color: new T.Color() }, ring, mover: mv && mv.userData.k === 'ram' ? mv : null, moverY: mv ? mv.position.y : 0,
      top: Math.min(tp.top, 2.6), ph: Math.random() * 6, el: e, hit, bad: false, dim: false,
      fixed: true, type, sub, foot: tp.foot, body, meshes, lights, tp, mv, mv2, st: '', dimNow: false, name: m.name
    };
    const gp = glbIste(type);
    if (gp) gp.then(root => {
      if (!root || !S.mach[m.id]) return;
      body.clear();
      for (let i = meshes.length - 1; i >= 0; i--) if (meshes[i] === mv || meshes[i] === mv2) { body.remove(meshes[i]); meshes.splice(i, 1); }
      o.mv = o.mv2 = null; o.mover = null;
      const c = root.clone(); body.add(c);
      c.traverse(x => { if (x.isMesh) { x.userData.base = x.material; meshes.push(x); } });
      const sz = root.userData.size; o.top = Math.min(sz.y, 2.6);
      lights.position.set(0, sz.y - tp.top, 0);   // ışık kulesini model yüksekliğine taşı (yaklaşık)
      o.dimNow = !o.dim;   // bir sonraki karede soluk/normal yeniden uygulanır
    });
    meshes.forEach(x => x.userData.base = x.material);
    return o;
  }
  function worker(assigned) { const g = new T.Group(); g.add(workerMesh(assigned ? AYAR.makine.calisan : AYAR.makine.calisanYok)); return g; }

  /* ---- kare güncellemesi ---- */
  let lastLay = null, stT = 0, fpsN = 0, fpsT = 0, pr = prMax, macMap = null, macArr = null;
  const m4 = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), vv = new T.Vector3(), ss = new T.Vector3();
  function tick(t, dt) {
    // uyarlanır çözünürlük: ortalama fps hedefin altındaysa piksel oranını kademeli düşür
    fpsN++; fpsT += dt;
    if (fpsT > 2) { const f = fpsN / fpsT; fpsN = 0; fpsT = 0; if (f < AYAR.kalite.hedefFps - 2 && pr > AYAR.kalite.pikselOraniMin) { pr = Math.max(AYAR.kalite.pikselOraniMin, pr - .25); renderer.setPixelRatio(pr); } }
    const ids = Object.keys(S.mach);
    if (S.lay !== lastLay) {
      lastLay = S.lay; drawFloor(S);
      blob.count = 0;
      ids.forEach(id => { const o = S.mach[id]; if (blob.count >= 160) return; ee.set(0, o.g.rotation.y, 0); qq.setFromEuler(ee); vv.set(o.g.position.x, .115, o.g.position.z); ss.set(o.foot[0] + .9, 1, o.foot[1] + .9); m4.compose(vv, qq, ss); blob.setMatrixAt(blob.count++, m4); });
      blob.instanceMatrix.needsUpdate = true;
    }
    // durum: arızalı → kırmızı (yanıp söner), iş/operatör var → yeşil, ikisi de yok → sarı (boşta)
    stT -= dt;
    if (stT <= 0) {
      stT = .4; const arr = api.machines(); if (arr !== macArr) { macArr = arr; macMap = {}; arr.forEach(m => macMap[m.id] = m); }
      ids.forEach(id => { const o = S.mach[id], m = macMap[id]; o.st = o.bad ? 'bad' : (m && (m.job || api.assigned(m))) ? 'ok' : 'idle'; });
    }
    const blink = Math.sin(t * 7) > -.2;
    const ip = S.interior;
    ids.forEach(id => {
      const o = S.mach[id], st = o.st === 'bad' && !blink ? 'off' : (o.st || 'ok');
      const lg = o.tp.lights[st]; if (o.lights.geometry !== lg) o.lights.geometry = lg;
      if (o.dim !== o.dimNow) { o.dimNow = o.dim; o.meshes.forEach(x => { x.material = o.dim ? (Array.isArray(x.userData.base) ? x.userData.base.map(dimOf) : dimOf(x.userData.base)) : x.userData.base; }); o.lights.visible = !o.dim; }
      const run = o.st === 'ok';
      for (const mv of [o.mv, o.mv2]) {
        if (!mv) continue;
        const k = mv.userData.k;
        if (!run) continue;
        if (k === 'spinX') mv.rotation.x += dt * (o.type === 'pres' ? 3 : 14);
        else if (k === 'spinY') mv.rotation.y += dt * .9;
        else if (k === 'bob' || k === 'bobRel') mv.position.y = o.tp.mover.at[1] + Math.sin(t * 2.2 + o.ph) * mv.userData.amp;
      }
    });
    hallFloor.visible = true;
    void ip;
  }
  S.tick = tick;
  S.F3 = { machine, worker, ayar: AYAR };
  window.Fab3D.S = S;   // tanılama (konsoldan: Fab3D.S.renderer.info.render)
  return S;
}

window.Fab3D = { ok: webglOk, build, AYAR, THREE: T };
