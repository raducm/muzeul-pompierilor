// Viewer pentru tururile 360° (Photo Sphere Viewer). URL: tur.html?t=<tur>&s=<panorama>
import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import { GyroscopePlugin } from '@photo-sphere-viewer/gyroscope-plugin';

const PAGES = {
  'clio-istoria': ['expo.html', 'Expoziția Clio'], 'clio-tehnica': ['expo.html', 'Expoziția Clio'],
  'clio-eroi': ['expo.html', 'Expoziția Clio'], 'clio-slujba': ['expo.html', 'Expoziția Clio'],
  'turnul-de-apa': ['turnul-de-apa-arad.html', 'Turnul de Apă'], 'pancota': ['remiza-pancota.html', 'Pâncota'],
  'zabrani': ['remiza-zabrani.html', 'Zăbrani'], 'lipova': ['remiza-lipova.html', 'Lipova'],
  'vinga': ['remiza-vinga.html', 'Vinga'], 'vinga-utilaje': ['remiza-vinga.html', 'Vinga'],
};
const $ = s => document.querySelector(s);
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const wrap = a => ((a + 540) % 360) - 180;
const CHEVRON = '<svg viewBox="0 0 64 64"><path d="M14 40 L32 22 L50 40" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="#1a1408" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const q = new URLSearchParams(location.search);
const slug = q.get('t') in PAGES ? q.get('t') : Object.keys(PAGES)[0];
const tour = await fetch(`date/tururi/${slug}.json`).then(r => r.json());
let cur = q.has('s') ? Math.min(Math.max(+q.get('s') || 0, 0), tour.scenes.length - 1) : tour.start;
const route = tour.route || tour.scenes.map((_, k) => k);

const [page, place] = PAGES[slug];
$('#back').href = page; $('#back span').textContent = place;
$('#tourTitle').textContent = tour.title;
document.title = `${tour.title} · Tur virtual 360° · Muzeul Pompierilor`;

const scene = (k = cur) => tour.scenes[k];
// panorama vine în trepte: întâi 2048 px (rapid), apoi calitatea completă (4096 pe telefon, 6144 pe calculator)
const small = matchMedia('(max-width: 1000px), (pointer: coarse)').matches;
const img = (k, lvl) => { const u = scene(k).image; return lvl === 'full' && !small ? u : u.replace(/([^/]+)$/, `${lvl === 'full' ? '4k' : '2k'}/$1`); };
const viewer = new Viewer({
  container: '#viewer',
  panorama: img(cur, 'pre'),
  defaultYaw: rad(scene().view.yaw), defaultPitch: rad(scene().view.pitch),
  defaultZoomLvl: 15, minFov: 30, maxFov: 100,
  touchmoveTwoFingers: false, mousewheelCtrlKey: false,
  loadingTxt: '',
  navbar: ['zoom', 'gyroscope', 'caption', 'fullscreen'],
  caption: scene().name,
  lang: { zoom: 'Zoom', zoomOut: 'Micșorează', zoomIn: 'Mărește', fullscreen: 'Ecran complet', gyroscope: 'Mișcă telefonul', loadError: 'Panorama nu a putut fi încărcată', twoFingers: 'Folosește două degete', ctrlZoom: 'Ctrl + rotiță pentru zoom' },
  plugins: [[MarkersPlugin, {}], [GyroscopePlugin, {}]],
});
const markers = viewer.getPlugin(MarkersPlugin);

function centroid(poly) {
  let ys = poly.map(p => p[0]);
  if (Math.max(...ys) - Math.min(...ys) > 180) ys = ys.map(y => (y < 0 ? y + 360 : y));
  return [ys.reduce((a, b) => a + b) / ys.length, poly.reduce((a, p) => a + p[1], 0) / poly.length];
}

function build() {
  const list = [];
  scene().hotspots.forEach((h, i) => {
    const data = { i };
    if (h.type === 'label') {
      const [y, p] = h.polygon ? centroid(h.polygon) : [h.yaw, h.pitch];
      list.push({ id: 'l' + i, position: { yaw: rad(y), pitch: rad(p) }, anchor: 'center center', html: `<div class="hs-label">${esc(h.text)}</div>` });
      return;
    }
    if (h.type === 'nav') {
      // zona Panoee (ușa/pasajul) rămâne clicabilă, invizibilă
      if (h.polygon) list.push({ id: 'p' + i, data, polygon: h.polygon.map(([a, b]) => [rad(a), rad(b)]), svgStyle: { fill: 'rgba(255,255,255,0)', cursor: 'pointer' } });
      if (h.hidden) return;
      const t = scene(h.target);
      list.push({
        id: 'h' + i, data, position: { yaw: rad(h.yaw), pitch: rad(h.pitch) }, anchor: 'center center',
        html: `<div class="hs-walk" style="--tilt:${Math.round(Math.min(64, 34 + Math.abs(h.pitch) * 0.7))}deg"><div class="disc">${CHEVRON}</div></div>`,
        tooltip: { content: `<div class="tip"><img src="${t.thumb}" alt=""><span>${esc(t.name)}</span></div>`, position: 'top center', className: 'tip-wrap' },
      });
      return;
    }
    const [y, p] = h.polygon ? centroid(h.polygon) : [h.yaw, h.pitch];
    if (h.polygon) list.push({
      id: 'p' + i, data, polygon: h.polygon.map(([a, b]) => [rad(a), rad(b)]),
      svgStyle: { fill: 'rgba(255,255,255,.05)', stroke: 'rgba(227,197,135,.55)', strokeWidth: '1.5px', cursor: 'pointer' },
    });
    list.push({
      id: 'h' + i, data, position: { yaw: rad(y), pitch: rad(p) }, anchor: 'center center',
      html: `<div class="hs-info">${h.images ? CAM : 'i'}</div>`,
      tooltip: { content: esc(h.title || 'Detalii exponat'), position: 'top center' },
    });
  });
  markers.setMarkers(list);
}

function strip() {
  const box = $('#scenes');
  box.innerHTML = route.map(k => {
    const s = scene(k);
    return `<button data-k="${k}" class="${k === cur ? 'on' : ''}" aria-label="${esc(s.name)}"><img src="${s.thumb}" alt="" loading="lazy"><span>${esc(s.name)}</span></button>`;
  }).join('');
  box.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  const r = route.indexOf(cur);
  $('#count').textContent = `${r + 1} / ${route.length}`;
  $('#prev').disabled = r <= 0; $('#next').disabled = r >= route.length - 1;
}
$('#scenes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) jump(+b.dataset.k); });
$('#toggle').addEventListener('click', () => document.body.classList.toggle('strip-open'));
$('#prev').addEventListener('click', () => step(-1));
$('#next').addEventListener('click', () => step(1));
addEventListener('keydown', e => {
  if (e.target.closest?.('input,textarea') || document.querySelector('.lb.open')) return;
  if (e.key === 'PageDown' || e.key === '.') step(1);
  if (e.key === 'PageUp' || e.key === ',') step(-1);
});

// orientarea la sosire: privești în direcția în care ai mers
function headingFor(from, to, link) {
  if (link?.arrive) return link.arrive;
  const a = scene(from), b = scene(to), p = viewer.getPosition();
  if (a.off != null && b.off != null && a.comp === b.comp) return { yaw: wrap(deg(p.yaw) + a.off - b.off), pitch: deg(p.pitch) };
  return b.view;
}

let busy = false;
async function go(k, link) {
  if (busy || k === cur) return;
  busy = true;
  const pos = headingFor(cur, k, link);
  try {
    if (link) {
      // „pasul”: te întorci spre săgeată și te apropii, apoi intri în panorama următoare
      const z = viewer.getZoomLevel();
      await viewer.animate({ yaw: rad(link.yaw), pitch: rad(Math.max(link.pitch + 18, -12)), zoom: Math.min(z + 35, 85), speed: '6rpm' });
    }
    cur = k;
    history.replaceState(null, '', `?t=${slug}&s=${k}`);
    markers.clearMarkers(); strip();
    await viewer.setPanorama(img(k, 'pre'), {
      position: { yaw: rad(pos.yaw), pitch: rad(pos.pitch) },
      zoom: link ? 30 : viewer.getZoomLevel(), transition: link ? 650 : 900, caption: scene().name,
    });
    if (link) await viewer.animate({ zoom: 15, speed: 1100 });
    build(); prefetch(); sharpen(k);
  } finally { busy = false; }
}
const jump = k => go(k, null);
function step(d) {
  const r = route.indexOf(cur) + d;
  if (r < 0 || r >= route.length) return;
  const k = route[r];
  const link = scene().hotspots.find(h => h.type === 'nav' && h.target === k && !h.hidden);
  go(k, link || null);
}

// după ce imaginea mică e afișată, aduce varianta clară și o înlocuiește pe loc, fără să miște privirea
async function sharpen(k) {
  const url = img(k, 'full');
  try { await new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = url; }); } catch { return; }
  if (k !== cur || busy) return;
  const p = viewer.getPosition();
  await viewer.setPanorama(url, { position: p, zoom: viewer.getZoomLevel(), transition: false, showLoader: false });
  if (k === cur) build();
}

// încarcă din timp panoramele vecine, ca pasul următor să fie instant
const cache = new Set();
function prefetch() {
  const r = route.indexOf(cur);
  const next = [route[r + 1], ...scene().hotspots.filter(h => h.type === 'nav').map(h => h.target)];
  [...new Set(next)].filter(k => k != null && !cache.has(k)).slice(0, 4).forEach(k => { cache.add(k); new Image().src = img(k, 'pre'); });
}

markers.addEventListener('select-marker', ({ marker }) => {
  const i = marker.config.data?.i; if (i == null) return;
  const h = scene().hotspots[i];
  if (h.type === 'nav') return go(h.target, h);
  const imgs = h.images?.length ? h.images : [null];
  window.Lightbox.open(imgs.map(src => ({ src, title: h.title, html: h.html })), 0);
});

$('#share').addEventListener('click', async () => {
  const p = viewer.getPosition();
  const url = `${location.origin}${location.pathname}?t=${slug}&s=${cur}`;
  try {
    if (navigator.share) await navigator.share({ title: document.title, url });
    else { await navigator.clipboard.writeText(url); toast('Link copiat'); }
  } catch {}
});
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 1800); }

viewer.addEventListener('ready', () => {
  build(); prefetch(); sharpen(cur);
  $('#hint').classList.add('show'); setTimeout(() => $('#hint').classList.remove('show'), 4200);
}, { once: true });
viewer.addEventListener('click', () => $('#hint').classList.remove('show'));
strip();
if (matchMedia('(min-width: 761px)').matches) document.body.classList.add('strip-open');
