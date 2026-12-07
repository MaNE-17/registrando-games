const $ = s => document.querySelector(s),
  D = $('#d'),
  C = $('#c');
const FB = {};
const PRE = {
  logo: ['#52c889', '#52c889'],
  azul: ['#2b4fd8', '#7f9bff'],
  roxo: ['#7c3aed', '#b794ff'],
  verde: ['#16875a', '#4fd69c'],
  laranja: ['#d9600b', '#ffa05a'],
  rosa: ['#d6336c', '#ff8fb3'],
  vermelho: ['#c8322b', '#ff7d75']
};
let TH = { mode: 'dark', acc: 'logo', custom: '#52c889' },
  DK = false;
try {
  Object.assign(TH, JSON.parse(localStorage.getItem('th')) || {});
} catch {}
if (TH.acc !== 'custom' && !PRE[TH.acc]) TH.acc = 'logo';
if (!/^#[0-9a-f]{6}$/i.test(TH.custom || '')) TH.custom = '#52c889';
if (!/^#[0-9a-f]{6}$/i.test(TH.bgc || '')) TH.bgc = '#1b2230';
// tema personalizado: fundo, painéis, linhas e textos calculados a partir de uma cor só
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const mixHex = (a, b, k) =>
  '#' +
  hexRgb(a)
    .map((v, i) => Math.round(v + (hexRgb(b)[i] - v) * k))
    .map(v => v.toString(16).padStart(2, '0'))
    .join('');
const THV = ['--bg', '--sf', '--ln', '--tx', '--mu'];
const BGP = ['#1b2230', '#241b33', '#14261f', '#2a1a1a', '#10222e', '#f1efea', '#e9eef7', '#f3ece4'];
const lum = h => {
  const c = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
function applyTheme() {
  const r = document.documentElement;
  THV.forEach(k => r.style.removeProperty(k));
  r.style.removeProperty('color-scheme');
  if (TH.mode === 'custom') {
    const b = TH.bgc,
      dk = lum(b) < 0.3,
      W = dk ? '#ffffff' : '#000000',
      tx = dk ? '#ecebe6' : '#1d2330';
    r.dataset.theme = dk ? 'dark' : 'light';
    r.style.setProperty('--bg', b);
    r.style.setProperty('--sf', mixHex(b, dk ? '#ffffff' : '#ffffff', dk ? 0.06 : 0.55));
    r.style.setProperty('--ln', mixHex(b, W, dk ? 0.13 : 0.1));
    r.style.setProperty('--tx', tx);
    r.style.setProperty('--mu', mixHex(tx, b, 0.42));
    r.style.setProperty('color-scheme', dk ? 'dark' : 'light');
    DK = dk;
  } else {
    if (TH.mode === 'auto') r.removeAttribute('data-theme');
    else r.dataset.theme = TH.mode;
    DK = TH.mode === 'dark' || (TH.mode === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  }
  const ac = TH.acc === 'custom' ? TH.custom : PRE[TH.acc][DK ? 1 : 0],
    fill = ac; // botoes coloridos usam exatamente a mesma cor de destaque
  r.style.setProperty('--ac', ac);
  r.style.setProperty('--acb', fill);
  r.style.setProperty('--on', lum(fill) > 0.5 ? '#10131a' : '#fff');
  tbSync();
}
// Cores dos botoes minimizar/maximizar/fechar acompanham o tema
// botões de janela do próprio app (ficam translúcidos junto com o cabeçalho)
$('#wctl').onclick = e => {
  const b = e.target.closest('[data-wc]');
  if (b) api('win_ctl', { a: b.dataset.wc });
};
$('#wctl').ondblclick = e => e.stopPropagation();
window.bridge &&
  bridge.onPad(m => {
    if (m && m.t === 'winst') {
      document.body.classList.toggle('wmax', !!m.max);
      $('#wctl').hidden = !!m.fs;
      $('[data-wc="max"]').title = m.max ? 'Restaurar' : 'Maximizar';
    }
  });
function tbSync() {
  try {
    const cs = getComputedStyle(document.body),
      hx = c => {
        const m = String(c).match(/\d+(\.\d+)?/g);
        return m
          ? '#' +
              m
                .slice(0, 3)
                .map(x => (+x | 0).toString(16).padStart(2, '0'))
                .join('')
          : '';
      };
    const h = document.querySelector('header');
    window.bridge &&
      window.bridge.invoke('tb', {
        color:
          hx(cs.backgroundColor) +
          (document.body.classList.contains('htr')
            ? Math.round((255 * (100 - (+$('#har')?.value || 0))) / 100)
                .toString(16)
                .padStart(2, '0')
            : ''),
        symbol: hx(cs.color),
        height: h ? Math.min(60, h.offsetHeight - 1) : 44
      });
  } catch {}
}
setTimeout(tbSync, 400);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => setTimeout(tbSync, 50));
// Cores recentes: a primeira bolinha e sempre a cor do launcher; as outras sao as ultimas cores usadas
const REC_DEF = ['#2b4fd8', '#7c3aed', '#16875a', '#d9600b', '#d6336c', '#c8322b'];
const recentCols = () =>
  (Array.isArray(TH.recent) && TH.recent.length ? TH.recent : REC_DEF)
    .filter(c => /^#[0-9a-f]{6}$/i.test(c) && c.toLowerCase() !== PRE.logo[0])
    .slice(0, 6);
let RECT = 0;
function recentPush(c) {
  c = String(c || '').toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(c) || c === PRE.logo[0]) return;
  TH.recent = [c, ...recentCols().filter(x => x !== c)].slice(0, 6);
  try {
    localStorage.setItem('th', JSON.stringify(TH));
  } catch {}
}
function swbOnly() {
  const w = $('#swa'),
    cc = $('#cc');
  if (!w || !cc) return;
  const t = document.createElement('div');
  t.innerHTML = (() => {
    const curHex = TH.custom.toLowerCase();
    return (
      `<button type="button" class="swb${TH.acc === 'logo' ? ' on' : ''}" data-acc="logo" style="background:${PRE.logo[0]}" title="Cor do Registrando Games"></button>` +
      recentCols()
        .map(
          c =>
            `<button type="button" class="swb${TH.acc === 'custom' && curHex === c ? ' on' : ''}" data-hex="${c}" style="background:${c}" title="${c}"></button>`
        )
        .join('')
    );
  })();
  w.replaceChildren(...t.children);
}
function paintSw() {
  $('#th_mode').value = TH.mode;
  $('#bgcw').hidden = TH.mode !== 'custom';
  $('#bgc').value = TH.bgc;
  if (document.activeElement !== $('#bgx')) $('#bgx').value = TH.bgc;
  $('#bgp').innerHTML = BGP.map(
    c =>
      `<button type="button" class="swb${TH.bgc.toLowerCase() === c ? ' on' : ''}" data-bg="${c}" style="background:${c}" title="${c}" aria-label="Cor do tema ${c}"></button>`
  ).join('');
  const curHex = (TH.acc === 'custom' ? TH.custom : (PRE[TH.acc] || PRE.logo)[DK ? 1 : 0]).toLowerCase();
  $('#swa').innerHTML =
    `<button type="button" class="swb${TH.acc === 'logo' ? ' on' : ''}" data-acc="logo" style="background:${PRE.logo[0]}" title="Cor do Registrando Games" aria-label="Cor do Registrando Games"></button>` +
    recentCols()
      .map(
        c =>
          `<button type="button" class="swb${TH.acc !== 'logo' && curHex === c ? ' on' : ''}" data-hex="${c}" style="background:${c}" title="${c}" aria-label="Cor ${c}"></button>`
      )
      .join('') +
    '';
  $('#cc').value = TH.custom;
  if (document.activeElement !== $('#hx')) $('#hx').value = TH.custom;
  $('#cc').classList.toggle('on', TH.acc === 'custom');
  $('#hx').classList.toggle('on', TH.acc === 'custom');
}
function saveTh() {
  try {
    localStorage.setItem('th', JSON.stringify(TH));
  } catch {}
  applyTheme();
  paintSw();
}
$('#th_mode').onchange = e => {
  TH.mode = e.target.value;
  saveTh();
};
const setBg = v => {
  TH.bgc = v.toLowerCase();
  TH.mode = 'custom';
  saveTh();
};
$('#bgc').oninput = e => setBg(e.target.value);
$('#bgx').oninput = e => {
  let v = e.target.value.trim();
  if (v && v[0] !== '#') v = '#' + v;
  if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + [...v.slice(1)].map(c => c + c).join('');
  if (/^#[0-9a-f]{6}$/i.test(v)) setBg(v);
};
$('#bgp').onclick = e => {
  e.stopPropagation();
  const b = e.target.closest('[data-bg]');
  if (b) setBg(b.dataset.bg);
};
$('#swa').onclick = e => {
  e.stopPropagation();
  const h = e.target.closest('[data-hex]');
  if (h) {
    TH.custom = h.dataset.hex;
    TH.acc = 'custom';
    saveTh();
    return;
  }
  const b = e.target.closest('[data-acc]');
  if (b) {
    TH.acc = b.dataset.acc;
    saveTh();
  }
};
const setCustom = (v, from) => {
  TH.custom = v;
  TH.acc = 'custom';
  clearTimeout(RECT);
  RECT = setTimeout(() => {
    recentPush(v);
    swbOnly();
  }, 1500);
  try {
    localStorage.setItem('th', JSON.stringify(TH));
  } catch {}
  applyTheme();
  document.querySelectorAll('.swb').forEach(x => x.classList.remove('on'));
  $('#cc').classList.add('on');
  $('#hx').classList.add('on');
  if (from !== 'cc') $('#cc').value = v;
  if (from !== 'hx') $('#hx').value = v;
};
$('#acw').oninput = e => {
  if (e.target.id === 'cc') setCustom(e.target.value, 'cc');
  else if (e.target.id === 'hx') {
    let v = e.target.value.trim();
    if (v && v[0] !== '#') v = '#' + v;
    if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + [...v.slice(1)].map(c => c + c).join('');
    if (/^#[0-9a-f]{6}$/i.test(v)) setCustom(v.toLowerCase(), 'hx');
  }
};
$('#acw').onfocusout = e => {
  if (e.target.id === 'hx') $('#hx').value = TH.custom;
};
matchMedia('(prefers-color-scheme:dark)').onchange = () => {
  applyTheme();
  paintSw();
};
applyTheme();
paintSw();
const ST = ['Backlog', 'Jogando', 'Zerado', 'Completado', 'Pausado', 'Abandonado'];
const FINS = s => s === 'Zerado' || s === 'Completado';
const STM = (g, f) => (f === 'Zerado' ? FINS(g.status) : (g.status || '') === f);
const STI = {
  Backlog: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>',
  Jogando:
    '<path d="M6 11h4M8 9v4"/><path d="M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15.6A3 3 0 0 0 5 19c1 0 1.9-.5 2.4-1.3L9 15h6l1.6 2.7A2.8 2.8 0 0 0 19 19a3 3 0 0 0 3-3.4l-.7-7A4 4 0 0 0 17.3 5z"/>',
  Zerado: '<path d="M4 22V4"/><path d="M4 4h13l-2.5 4L17 12H4"/>',
  Completado: '<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  Pausado: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  Abandonado: '<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/>'
};
const stIco = (k, sz = 14) =>
  STI[k]
    ? `<svg class="sti" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${COL[k]}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STI[k]}</svg>`
    : '';
const stN = k => ((S.config && S.config.stNames) || {})[k] || k;
const scF = v => (v == null || v === '' ? '' : String(Math.round(v * 10) / 10).replace('.', ','));
const scC = v => (v >= 7.5 ? '#52c889' : v >= 5 ? '#f5b301' : '#e5484d');
const scL = v => (v >= 7.5 ? 'g' : v >= 5 ? 'y' : 'r');
const COL = { Backlog: '#8a93a6', Jogando: '#3b6cf0', Zerado: '#2f9e6b', Completado: '#d4a72c', Pausado: '#d9962b', Abandonado: '#c4553f' };
let pendLogo = null,
  pendWall = null,
  pendLogoD = null,
  pendWallD = null;
let S = { games: [], lists: [], running: [], config: {}, coversDir: '' },
  F = { smart: 'all' },
  cur = null,
  G = {},
  status = '',
  rating = 0,
  orig = {},
  murl = null,
  hid = false,
  catv = false,
  INST = false,
  FAV = false,
  PROF = false,
  PROFSIG = null,
  favv = false,
  YR = 0,
  pendCover = null,
  pendCoverA = null;
const api = (p, b) => window.bridge.invoke(p, b || {});
const now = () => Date.now() / 1000;
// idle_s: tempo com a sobreposição aberta em jogo da Steam (a Steam conta, o launcher desconta)
const secs1 = g => Math.max(0, (g.steam_min || 0) * 60 + (g.tracked_s || 0) + (g.manual_s || 0) - (g.idle_s || 0));
// ---- Jogos agrupados (mesmo nome em varios launchers): GP = membro -> principal, GM = principal -> [membros] ----
let GP = {},
  GM = {};
function grpBuild() {
  GP = {};
  GM = {};
  const m = S.grp || {};
  for (const [p, ids] of Object.entries(m)) {
    const L = ids.map(i => S.games.find(x => x.id === i)).filter(Boolean);
    if (L.length < 2) continue;
    GM[p] = L;
    for (const g of L) GP[g.id] = p;
  }
}
const grpOf = g => (g && GM[g.id]) || null;
const secs = g => {
  const L = grpOf(g);
  return L ? L.reduce((a, x) => a + secs1(x), 0) : secs1(g);
};
const memInst = m => (S.inst || []).includes(m.id) || (!m.appid && !m.lkey && !!(m.exe || m.rom));
const anyRun = g => {
  const L = grpOf(g);
  return L ? L.some(x => S.running.includes(x.id)) : S.running.includes(g.id);
};
const fmt = s => (s < 60 ? '0 h' : s < 3600 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1).replace('.0', '') + ' h');
const esc = t => String(t ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
const nz = s =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const sk = g => g.sortname || g.name,
  NC = (a, b) => sk(a).localeCompare(sk(b), undefined, { numeric: true, sensitivity: 'base' });
const SORT = {
  bylist: (a, b) => NC(a, b),
  name: NC,
  hours: (a, b) => secs(b) - secs(a),
  played: (a, b) => (b.last_played || 0) - (a.last_played || 0),
  rating: (a, b) => (b.rating || 0) - (a.rating || 0),
  score: (a, b) => (b.score ?? -1) - (a.score ?? -1),
  added: (a, b) => b.added - a.added,
  fin: (a, b) => (b.finished || 0) - (a.finished || 0),
  namez: (a, b) => NC(b, a),
  rel: (a, b) => (b.released || 0) - (a.released || 0),
  relo: (a, b) => (a.released || 9e12) - (b.released || 9e12)
};
const coverSrc = g =>
  g.cover
    ? encodeURI('file:///' + S.coversDir.replace(/\\/g, '/') + '/' + g.cover)
    : g.capsule
      ? g.capsule
      : g.appid
        ? `https://cdn.akamai.steamstatic.com/steam/apps/${g.appid}/library_600x900.jpg`
        : '';
function imgErr(i) {
  const k = i.dataset.k;
  if (i.dataset.a && !i.src.includes('/header.jpg')) {
    FB[k] = `https://cdn.akamai.steamstatic.com/steam/apps/${i.dataset.a}/header.jpg`;
    i.src = FB[k];
  } else {
    FB[k] = 'none';
    i.parentNode.classList.add('noimg');
    i.remove();
  }
}
async function stopRefresh() {
  const b = $('#hps');
  b.disabled = true;
  b.textContent = 'Parando…';
  await api('refresh_stop');
  setTimeout(load, 800);
}
function hprog(on) {
  const w = $('#hprog');
  if (!w) return;
  w.hidden = !on;
  if (!on) {
    const b = $('#hps');
    b.disabled = false;
    b.textContent = 'Parar';
    return;
  }
  const m = String(S.msg || ''),
    x = m.match(/\((\d+)\/(\d+)\)/);
  let lab = m
    .replace(/\s*\(\d+\/\d+\).*$/, '')
    .replace(/\.\.\.$|…$/, '')
    .trim();
  if (S.pending && !x) lab = 'Buscando dados dos jogos na Steam';
  if (!lab || /^Atualizando/.test(lab)) lab = 'Sincronizando com a Steam';
  $('#hpl').textContent = lab;
  $('#hprog .hpt').title = lab;
  if (x) {
    const n = +x[1],
      t = +x[2];
    w.classList.remove('ind');
    $('#hpf').style.width = Math.max(2, Math.round((n / t) * 100)) + '%';
    $('#hpn').textContent = `${n}/${t}`;
  } else if (S.pending) {
    w.classList.add('ind');
    $('#hpn').textContent = `${S.pending} restantes`;
  } else {
    w.classList.add('ind');
    $('#hpn').textContent = '';
  }
}
let RFT = null;
function rfUi() {
  const b = $('#rfb'),
    on = !!(S.refreshing || S.pending);
  if (b) b.classList.toggle('spin', on);
  hprog(on);
}
async function load() {
  S = await api('state');
  window.S0 = true;
  if (typeof t5ColApply === 'function') t5ColApply();
  animMap();
  grpBuild();
  applyPlIco();
  {
    const c = $('#grpon');
    if (c) c.checked = !!S.grpOn;
  }
  rfUi();
  if (!document.body.classList.contains('bpon')) render();
  else render._dirty = 1;
  if (window.bpOnLoad) bpOnLoad();
  updBanner();
  requestAnimationFrame(() => animApply());
  if (LD.open && !DRAGGING) listUi();
  $('#c_msg').textContent = (S.msg || '') + (S.pending ? ` Buscando dados na Steam: ${S.pending} restantes.` : '');
  $('#st_msg').textContent = '';
}
function filt(g) {
  if (GP[g.id] && GP[g.id] !== g.id) return 0;
  const GL = GM[g.id] || [g];
  if (F.smart === 'hidden' ? !g.hidden : g.hidden) return 0;
  if (g.cat && !FAV && !F.list && (INST || F.sp || F.smart !== 'all' || !(F.status || YR || $('#q').value.trim()))) return 0;
  if (INST && !GL.some(x => (S.inst || []).includes(x.id))) return 0;
  if (FAV && !g.fav) return 0;
  if (YR && (YR < 0 ? g.released : !g.released || new Date(g.released * 1000).getFullYear() !== YR)) return 0;
  if (F.smart === 'playing' && !GL.some(x => S.running.includes(x.id))) return 0;
  if (F.smart === 'recent' && !(FINS(g.status) && g.finished && now() - g.finished < 30 * 864e2)) return 0;
  if (F.status && !STM(g, F.status)) return 0;
  if (F.platform && !GL.some(x => canonP(x.platform) === F.platform)) return 0;
  if (F.sp && !GL.some(x => canonP(x.platform) === F.sp)) return 0;
  if (F.genre && !(g.genres || []).includes(F.genre)) return 0;
  if (F.list) {
    const L = S.lists.find(l => l.id === F.list);
    if (!L || !GL.some(x => L.ids.includes(x.id))) return 0;
  }
  const n = nz(g.name) + ' ' + nz(g.sortname);
  return nz($('#q').value)
    .split(/\s+/)
    .filter(Boolean)
    .every(t => n.includes(t));
}
const dstr = ts => new Date(ts * 1000).toLocaleDateString('sv-SE');
const PLD = ['Emulador'];
const BRAND_D = {
  Steam:
    'M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z',
  'Epic Games':
    'M3.537 0C2.165 0 1.66.506 1.66 1.879V18.44a4.262 4.262 0 00.02.433c.031.3.037.59.316.92.027.033.311.245.311.245.153.075.258.13.43.2l8.335 3.491c.433.199.614.276.928.27h.002c.314.006.495-.071.928-.27l8.335-3.492c.172-.07.277-.124.43-.2 0 0 .284-.211.311-.243.28-.33.285-.621.316-.92a4.261 4.261 0 00.02-.434V1.879c0-1.373-.506-1.88-1.878-1.88zm13.366 3.11h.68c1.138 0 1.688.553 1.688 1.696v1.88h-1.374v-1.8c0-.369-.17-.54-.523-.54h-.235c-.367 0-.537.17-.537.539v5.81c0 .369.17.54.537.54h.262c.353 0 .523-.171.523-.54V8.619h1.373v2.143c0 1.144-.562 1.71-1.7 1.71h-.694c-1.138 0-1.7-.566-1.7-1.71V4.82c0-1.144.562-1.709 1.7-1.709zm-12.186.08h3.114v1.274H6.117v2.603h1.648v1.275H6.117v2.774h1.74v1.275h-3.14zm3.816 0h2.198c1.138 0 1.7.564 1.7 1.708v2.445c0 1.144-.562 1.71-1.7 1.71h-.799v3.338h-1.4zm4.53 0h1.4v9.201h-1.4zm-3.13 1.235v3.392h.575c.354 0 .523-.171.523-.54V4.965c0-.368-.17-.54-.523-.54zm-3.74 10.147a1.708 1.708 0 01.591.108 1.745 1.745 0 01.49.299l-.452.546a1.247 1.247 0 00-.308-.195.91.91 0 00-.363-.068.658.658 0 00-.28.06.703.703 0 00-.224.163.783.783 0 00-.151.243.799.799 0 00-.056.299v.008a.852.852 0 00.056.31.7.7 0 00.157.245.736.736 0 00.238.16.774.774 0 00.303.058.79.79 0 00.445-.116v-.339h-.548v-.565H7.37v1.255a2.019 2.019 0 01-.524.307 1.789 1.789 0 01-.683.123 1.642 1.642 0 01-.602-.107 1.46 1.46 0 01-.478-.3 1.371 1.371 0 01-.318-.455 1.438 1.438 0 01-.115-.58v-.008a1.426 1.426 0 01.113-.57 1.449 1.449 0 01.312-.46 1.418 1.418 0 01.474-.309 1.58 1.58 0 01.598-.111 1.708 1.708 0 01.045 0zm11.963.008a2.006 2.006 0 01.612.094 1.61 1.61 0 01.507.277l-.386.546a1.562 1.562 0 00-.39-.205 1.178 1.178 0 00-.388-.07.347.347 0 00-.208.052.154.154 0 00-.07.127v.008a.158.158 0 00.022.084.198.198 0 00.076.066.831.831 0 00.147.06c.062.02.14.04.236.061a3.389 3.389 0 01.43.122 1.292 1.292 0 01.328.17.678.678 0 01.207.24.739.739 0 01.071.337v.008a.865.865 0 01-.081.382.82.82 0 01-.229.285 1.032 1.032 0 01-.353.18 1.606 1.606 0 01-.46.061 2.16 2.16 0 01-.71-.116 1.718 1.718 0 01-.593-.346l.43-.514c.277.223.578.335.9.335a.457.457 0 00.236-.05.157.157 0 00.082-.142v-.008a.15.15 0 00-.02-.077.204.204 0 00-.073-.066.753.753 0 00-.143-.062 2.45 2.45 0 00-.233-.062 5.036 5.036 0 01-.413-.113 1.26 1.26 0 01-.331-.16.72.72 0 01-.222-.243.73.73 0 01-.082-.36v-.008a.863.863 0 01.074-.359.794.794 0 01.214-.283 1.007 1.007 0 01.34-.185 1.423 1.423 0 01.448-.066 2.006 2.006 0 01.025 0zm-9.358.025h.742l1.183 2.81h-.825l-.203-.499H8.623l-.198.498h-.81zm2.197.02h.814l.663 1.08.663-1.08h.814v2.79h-.766v-1.602l-.711 1.091h-.016l-.707-1.083v1.593h-.754zm3.469 0h2.235v.658h-1.473v.422h1.334v.61h-1.334v.442h1.493v.658h-2.255zm-5.3.897l-.315.793h.624zm-1.145 5.19h8.014l-4.09 1.348z',
  GOG: 'M7.15 15.24H4.36a.4.4 0 0 0-.4.4v2c0 .21.18.4.4.4h2.8v1.32h-3.5c-.56 0-1.02-.46-1.02-1.03v-3.39c0-.56.46-1.02 1.03-1.02h3.48v1.32zM8.16 11.54c0 .58-.47 1.05-1.05 1.05H2.63v-1.35h3.78a.4.4 0 0 0 .4-.4V6.39a.4.4 0 0 0-.4-.4H4.39a.4.4 0 0 0-.41.4v2.02c0 .23.18.4.4.4H6v1.35H3.68c-.58 0-1.05-.46-1.05-1.04V5.68c0-.57.47-1.04 1.05-1.04H7.1c.58 0 1.05.47 1.05 1.04v5.86zM21.36 19.36h-1.32v-4.12h-.93a.4.4 0 0 0-.4.4v3.72h-1.33v-4.12h-.93a.4.4 0 0 0-.4.4v3.72h-1.33v-4.42c0-.56.46-1.02 1.03-1.02h5.61v5.44zM21.37 11.54c0 .58-.47 1.05-1.05 1.05h-4.48v-1.35h3.78a.4.4 0 0 0 .4-.4V6.39a.4.4 0 0 0-.4-.4h-2.03a.4.4 0 0 0-.4.4v2.02c0 .23.18.4.4.4h1.62v1.35H16.9c-.58 0-1.05-.46-1.05-1.04V5.68c0-.57.47-1.04 1.05-1.04h3.43c.58 0 1.05.47 1.05 1.04v5.86zM13.72 4.64h-3.44c-.58 0-1.04.47-1.04 1.04v3.44c0 .58.46 1.04 1.04 1.04h3.44c.57 0 1.04-.46 1.04-1.04V5.68c0-.57-.47-1.04-1.04-1.04m-.3 1.75v2.02a.4.4 0 0 1-.4.4h-2.03a.4.4 0 0 1-.4-.4V6.4c0-.22.17-.4.4-.4H13c.23 0 .4.18.4.4zM12.63 13.92H9.24c-.57 0-1.03.46-1.03 1.02v3.39c0 .57.46 1.03 1.03 1.03h3.39c.57 0 1.03-.46 1.03-1.03v-3.39c0-.56-.46-1.02-1.03-1.02m-.3 1.72v2a.4.4 0 0 1-.4.4v-.01H9.94a.4.4 0 0 1-.4-.4v-1.99c0-.22.18-.4.4-.4h2c.22 0 .4.18.4.4zM23.49 1.1a1.74 1.74 0 0 0-1.24-.52H1.75A1.74 1.74 0 0 0 0 2.33v19.34a1.74 1.74 0 0 0 1.75 1.75h20.5A1.74 1.74 0 0 0 24 21.67V2.33c0-.48-.2-.92-.51-1.24m0 20.58a1.23 1.23 0 0 1-1.24 1.24H1.75A1.23 1.23 0 0 1 .5 21.67V2.33a1.23 1.23 0 0 1 1.24-1.24h20.5a1.24 1.24 0 0 1 1.24 1.24v19.34z',
  'Ubisoft Connect':
    'M23.561 11.988C23.301-.304 6.954-4.89.656 6.634c.282.206.661.477.943.672a11.747 11.747 0 00-.976 3.067 11.885 11.885 0 00-.184 2.071C.439 18.818 5.621 24 12.005 24c6.385 0 11.556-5.17 11.556-11.556v-.455zm-20.27 2.06c-.152 1.246-.054 1.636-.054 1.788l-.282.098c-.108-.206-.37-.932-.488-1.908C2.163 10.308 4.7 6.96 8.57 6.33c3.544-.52 6.937 1.68 7.728 4.758l-.282.098c-.087-.087-.228-.336-.77-.878-4.281-4.281-11.002-2.32-11.956 3.74zm11.002 2.081a3.145 3.145 0 01-2.59 1.355 3.15 3.15 0 01-3.155-3.155 3.159 3.159 0 012.927-3.144c1.018-.043 1.972.51 2.416 1.398a2.58 2.58 0 01-.455 2.95c.293.205.575.4.856.595zm6.58.12c-1.669 3.782-5.106 5.766-8.77 5.712-7.034-.347-9.083-8.466-4.38-11.393l.207.206c-.076.108-.358.325-.791 1.182-.51 1.041-.672 2.081-.607 2.732.369 5.67 8.314 6.83 11.045 1.214C21.057 8.217 11.822.401 3.626 6.374l-.184-.184C5.599 2.808 9.816 1.3 13.837 2.309c6.147 1.55 9.453 7.956 7.035 13.94z',
  'EA app':
    'M16.635 6.162l-5.928 9.377H4.24l1.508-2.3h4.024l1.474-2.335H2.264L.79 13.239h2.156L0 17.84h12.072l4.563-7.259 1.652 2.66h-1.401l-1.473 2.299h4.347l1.473 2.3H24zm-11.461.107L3.7 8.604l9.52-.035 1.474-2.3z',
  'Battle.net':
    'M18.94 8.296C15.9 6.892 11.534 6 7.426 6.332c.206-1.36.714-2.308 1.548-2.508 1.148-.275 2.4.48 3.594 1.854.782.102 1.71.28 2.355.429C12.747 2.013 9.828-.282 7.607.565c-1.688.644-2.553 2.97-2.448 6.094-2.2.468-3.915 1.3-5.013 2.495-.056.065-.181.227-.137.305.034.058.146-.008.194-.04 1.274-.89 2.904-1.373 5.027-1.676.303 3.333 1.713 7.56 4.055 10.952-1.28.502-2.356.536-2.946-.087-.812-.856-.784-2.318-.19-4.04a26.764 26.764 0 0 1-.807-2.254c-2.459 3.934-2.986 7.61-1.143 9.11 1.402 1.14 3.847.725 6.502-.926 1.505 1.672 3.083 2.74 4.667 3.094.084.015.287.043.332-.034.034-.06-.08-.124-.131-.149-1.408-.657-2.64-1.828-3.964-3.515 2.735-1.929 5.691-5.263 7.457-8.988 1.076.86 1.64 1.773 1.398 2.595-.336 1.131-1.615 1.84-3.403 2.185a27.697 27.697 0 0 1-1.548 1.826c4.634.16 8.08-1.22 8.458-3.565.286-1.786-1.295-3.696-4.053-5.17.696-2.139.832-4.04.346-5.588-.029-.08-.106-.27-.196-.27-.068 0-.067.13-.063.187.135 1.547-.263 3.2-1.062 5.19zm-8.533 9.869c-1.96-3.145-3.09-6.849-3.082-10.594 3.702-.124 7.474.748 10.714 2.627-1.743 3.269-4.385 6.1-7.633 7.966h.001z',
  'Game Pass':
    'M4.102 21.033C6.211 22.881 8.977 24 12 24c3.026 0 5.789-1.119 7.902-2.967 1.877-1.912-4.316-8.709-7.902-11.417-3.582 2.708-9.779 9.505-7.898 11.417zm11.16-14.406c2.5 2.961 7.484 10.313 6.076 12.912C23.002 17.48 24 14.861 24 12.004c0-3.34-1.365-6.362-3.57-8.536 0 0-.027-.022-.082-.042-.063-.022-.152-.045-.281-.045-.592 0-1.985.434-4.805 3.246zM3.654 3.426c-.057.02-.082.041-.086.042C1.365 5.642 0 8.664 0 12.004c0 2.854.998 5.473 2.661 7.533-1.401-2.605 3.579-9.951 6.08-12.91-2.82-2.813-4.216-3.245-4.806-3.245-.131 0-.223.021-.281.046v-.002zM12 3.551S9.055 1.828 6.755 1.746c-.903-.033-1.454.295-1.521.339C7.379.646 9.659 0 11.984 0H12c2.334 0 4.605.646 6.766 2.085-.068-.046-.615-.372-1.52-.339C14.946 1.828 12 3.545 12 3.545v.006z',
  'itch.io':
    'M3.13 1.338C2.08 1.96.02 4.328 0 4.95v1.03c0 1.303 1.22 2.45 2.325 2.45 1.33 0 2.436-1.102 2.436-2.41 0 1.308 1.07 2.41 2.4 2.41 1.328 0 2.362-1.102 2.362-2.41 0 1.308 1.137 2.41 2.466 2.41h.024c1.33 0 2.466-1.102 2.466-2.41 0 1.308 1.034 2.41 2.363 2.41 1.33 0 2.4-1.102 2.4-2.41 0 1.308 1.106 2.41 2.435 2.41C22.78 8.43 24 7.282 24 5.98V4.95c-.02-.62-2.082-2.99-3.13-3.612-3.253-.114-5.508-.134-8.87-.133-3.362 0-7.945.053-8.87.133zm6.376 6.477a2.74 2.74 0 0 1-.468.602c-.5.49-1.19.795-1.947.795a2.786 2.786 0 0 1-1.95-.795c-.182-.178-.32-.37-.446-.59-.127.222-.303.412-.486.59a2.788 2.788 0 0 1-1.95.795c-.092 0-.187-.025-.264-.052-.107 1.113-.152 2.176-.168 2.95v.005l-.006 1.167c.02 2.334-.23 7.564 1.03 8.85 1.952.454 5.545.662 9.15.663 3.605 0 7.198-.21 9.15-.664 1.26-1.284 1.01-6.514 1.03-8.848l-.006-1.167v-.004c-.016-.775-.06-1.838-.168-2.95-.077.026-.172.052-.263.052a2.788 2.788 0 0 1-1.95-.795c-.184-.178-.36-.368-.486-.59-.127.22-.265.412-.447.59a2.786 2.786 0 0 1-1.95.794c-.76 0-1.446-.303-1.948-.793a2.74 2.74 0 0 1-.468-.602 2.738 2.738 0 0 1-.463.602 2.787 2.787 0 0 1-1.95.794h-.16a2.787 2.787 0 0 1-1.95-.793 2.738 2.738 0 0 1-.464-.602zm-2.004 2.59v.002c.795.002 1.5 0 2.373.953.687-.072 1.406-.108 2.125-.107.72 0 1.438.035 2.125.107.873-.953 1.578-.95 2.372-.953.376 0 1.876 0 2.92 2.934l1.123 4.028c.832 2.995-.266 3.068-1.636 3.07-2.03-.075-3.156-1.55-3.156-3.025-1.124.184-2.436.276-3.748.277-1.312 0-2.624-.093-3.748-.277 0 1.475-1.125 2.95-3.156 3.026-1.37-.004-2.468-.077-1.636-3.072l1.122-4.027c1.045-2.934 2.545-2.934 2.92-2.934zM12 12.714c-.002.002-2.14 1.964-2.523 2.662l1.4-.056v1.22c0 .056.56.033 1.123.007.562.026 1.124.05 1.124-.008v-1.22l1.4.055C14.138 14.677 12 12.713 12 12.713z',
  'Amazon Games':
    'M3.8457 11.1425c.09-.303.082-.685.082-1.078V7.2513c0-.135.033-.52-.02-.6-.054-.08-.26-.062-.404-.062-.412 0-.595-.057-.632.336l-.016.01c-.323-.247-.63-.482-1.223-.47l-.197.015a1.875 1.875 0 0 0-.3361.082 1.622 1.622 0 0 0-.886.89 3.0171 3.0171 0 0 0-.171.607 1.967 1.967 0 0 0-.031.62c.03.195.012.365.05.535.145.609.43 1.083.955 1.31a1.665 1.665 0 0 0 .917.114 1.73 1.73 0 0 0 .59-.22l.223-.164h.005a1.857 1.857 0 0 1-.01.556c-.091.526-.246.704-.771.797a1.483 1.483 0 0 1-.446.011l-.435-.057-.638-.154a.14.14 0 0 0-.103.088 3.3121 3.3121 0 0 0 .02.6431c.073.122.31.17.457.218.494.157 1.292.233 1.828.047.613-.211 1-.624 1.192-1.261zm-1.09-3.0421v1.445a1.255 1.255 0 0 1-.356.176c-.872.274-1.2021-.34-1.2021-1.144a2.087 2.087 0 0 1 .093-.731c.077-.198.195-.371.39-.45.068-.03.152-.022.227-.053a1.745 1.745 0 0 1 .642.1l.193.09c.047.083.014.438.014.567zm3.509 2.756a2.114 2.114 0 0 0 .689-.265l.2741-.202c.07.092.043.231.134.301.092.07.798.096.865 0 .068-.095.037-.302.037-.446v-1.848c0-.36.027-.763-.057-1.046-.197-.667-.76-.896-1.632-.887l-.466.03a5.1102 5.1102 0 0 0-.788.172c-.112.039-.283.068-.33.17-.045.104-.036.647.026.69.093.063.536-.083.66-.11.357-.077 1.173-.156 1.372.1.144.184.12.544.116.876-.082.02-.224-.035-.31-.052l-.394-.041a1.483 1.483 0 0 0-.435.015c-.676.116-1.154.373-1.31 1-.243.963.592 1.746 1.549 1.544Zm-.197-1.786c.098-.058.22-.042.342-.09.276 0 .509.043.7401.053.043.093.013.563.01.705-.196.261-.988.521-1.257.15-.194-.275-.064-.684.165-.818Zm3.1752 1.318c0 .144-.018.287.072.342.05.03.172.016.247.016.173 0 .765.036.83-.047.082-.103.035-.645.035-.834v-2.261a1.594 1.594 0 0 1 .503-.187c.279-.065.648-.066.787.12.123.164.104.457.104.745v1.565c0 .213-.048.807.072.881.074.045.412.016.528.016.117 0 .457.028.53-.026.097-.074.056-.6.056-.788q0-1.164.005-2.331c.04-.065.202-.092.28-.12.3421-.12.8751-.2 1.0411.135.082.173.057.488.057.742v1.552c0 .185-.041.687.036.788.046.059.151.047.254.047.155 0 .77.027.84-.026.102-.078.061-.39.061-.565v-1.61c0-.68.053-1.298-.247-1.685-.537-.7-1.953-.325-2.472.12h-.02c-.199-.334-.54-.522-1.081-.514l-.218.016a2.49 2.49 0 0 0-.435.098 3.3441 3.3441 0 0 0-.5231.247l-.254.156c-.092-.111-.036-.292-.165-.368-.05-.03-.714-.038-.807-.015a.165.165 0 0 0-.088.057c-.055.082-.027.625-.027.782zm7.9362.175c.51.32 1.426.389 2.15.208.182-.045.5371-.11.6001-.259a3.9771 3.9771 0 0 0 .01-.622.15.15 0 0 0-.066-.077c-.065-.028-.165.02-.228.036l-.534.098a1.95 1.95 0 0 1-.59.022 3.2441 3.2441 0 0 1-.412-.058c-.406-.123-.675-.425-.68-.943.097-.043.413-.01.544-.01h1.32c.19 0 .493.04.61-.047.155-.116.144-.894.093-1.144-.17-.85-.682-1.318-1.71-1.3l-.124.005-.373.05c-.4.102-.746.287-.968.566a2.117 2.117 0 0 0-.3061.494c-.203.482-.259 1.353-.087 1.93.138.46.381.818.751 1.049zm.305-2.682c.093-.268.247-.463.518-.55l.232-.044c.615-.005.784.313.777.928-.083.038-.35.01-.467.01h-1.117c-.034-.086.03-.27.057-.347zm6.3982 1.087c-.247-.428-.784-.595-1.264-.792-.227-.094-.6-.172-.653-.435-.113-.564 1.045-.4 1.388-.316.096.023.317.11.378.03s.032-.27.032-.393c0-.101.013-.23-.027-.295-.059-.1-.215-.128-.336-.165a3.0161 3.0161 0 0 0-.964-.14l-.296.022a2.396 2.396 0 0 0-.538.144 1.223 1.223 0 0 0-.659.642c-.184.455-.01 1.058.265 1.28.33.266.777.417 1.2.59.215.088.458.138.504.394.122.697-1.196.444-1.59.342-.083-.022-.343-.11-.413-.072-.094.053-.057.317-.057.46 0 .083-.012.2.021.254.1.165.645.269.886.317.956.19 1.806-.134 2.113-.736.154-.291.182-.834.01-1.133zm-3.357 4.0871-.18.01a3.0931 3.0931 0 0 0-.5241.058 3.6181 3.6181 0 0 0-1.114.39c-.083.05-.412.211-.352.361.047.12.524.02.678.01.305-.02.454-.047.742-.046h.528a2.958 2.958 0 0 1 .472.03.702.702 0 0 1 .284.136c.12.103.098.452.057.616a11.4804 11.4804 0 0 1-.476 1.5541c-.034.082-.3.602-.005.54.133-.03.404-.33.487-.43.412-.528.672-1.134.865-1.896.045-.178.147-.874.046-1.036-.165-.269-1.037-.306-1.508-.297zm-.6431 1.483-.472.207-.78.2951c-.697.27-1.47.446-2.2451.638l-.907.17-1.067.14-.342.026c-.136.03-.297.012-.4501.036a6.8722 6.8722 0 0 1-1.02.042l-.772.005-.555-.02-.357-.02c-.082-.017-.18-.006-.27-.022l-1.0821-.119c-.32-.06-.665-.082-.97-.165l-.253-.042-.9411-.21c-.673-.21-1.341-.375-1.97-.617-.696-.27-1.4241-.564-2.0401-.928l-.61-.352c-.112-.066-.202-.164-.38-.164-.131.065-.171.15-.081.305a1.049 1.049 0 0 0 .238.233l.28.26c.404.32.81.65 1.248.937.38.247.783.457 1.18.69l.597.284c.34.15.694.305 1.05.445l.9181.305c.495.165 1.033.248 1.566.38l1.1241.163.362.027.612.046h.222a2.504 2.504 0 0 0 .653.006l.233-.006.285-.005.9741-.077c.437-.098.897-.083 1.31-.208l.954-.232a16.0985 16.0985 0 0 0 1.6731-.586 11.8764 11.8764 0 0 0 1.9471-1.036c.211-.142.51-.247.565-.544.047-.25-.21-.347-.427-.287z',
  'Riot Games':
    'M13.458.86 0 7.093l3.353 12.761 2.552-.313-.701-8.024.838-.373 1.447 8.202 4.361-.535-.775-8.857.83-.37 1.591 9.025 4.412-.542-.849-9.708.84-.374 1.74 9.87L24 17.318V3.5Zm.316 19.356.222 1.256L24 23.14v-4.18l-10.22 1.256Z',
  'Humble Bundle':
    'M17.895 19.341c-3.384 0 1.826-19.186 1.826-19.186L16.233.151s-1.427 4.515-2.37 9.533h-3.005c.078-1.032.116-2.076.099-3.114-.135-8.26-4.974-6.73-7.14-4.835C1.758 3.538.033 6.962 0 9.6c.328-.016 1.624-.022 1.624-.022S2.702 4.66 6.086 4.66c3.385 0-1.834 19.187-1.834 19.187l3.49.002s1.803-5.136 2.7-10.872l2.87-.017c-.167 1.485-.22 3.124-.196 4.646.136 8.26 4.956 6.488 7.122 4.593 2.166-1.896 3.782-5.9 3.762-7.822.002-.002-1.645.013-1.665.013.006.152-1.056 4.951-4.44 4.951z'
};
const CATALOG = Object.keys(BRAND_D),
  PSLUG = k => 'pl_' + k.toLowerCase().replace(/[^a-z0-9]/g, ''),
  BRAND = Object.fromEntries(CATALOG.map(n => [n, PSLUG(n)]));
const SIDE_DEF = ['Steam', 'Epic Games', 'Ubisoft Connect', 'EA app', 'Battle.net', 'Game Pass'];
const plIco1 = g => {
  const P = canonP(g.platform || '');
  if (!P) return '';
  const k = BRAND[P] || (CONSOLES.some(c => c.n === P) ? CSLUG(P) : null),
    ic = k && ICO[k];
  return ic ? `<span class="pli" title="${esc(dispP(P))}">${ic}</span>` : '';
};
const plIco = g => {
  const L = grpOf(g);
  if (!L) return plIco1(g);
  const seen = new Set(),
    h = L.filter(x => {
      const P = canonP(x.platform || '');
      if (!P || seen.has(P)) return false;
      seen.add(P);
      return true;
    })
      .map(plIco1)
      .join('');
  return `<span class="plis">${h}</span>`;
};
const IB = d =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="color:var(--ac);flex:none"><path d="${d}"/></svg>`;
const CONSOLES = [
  { n: 'PC', g: 'Computador', i: 'c:pc', a: ['Computador', 'Windows', 'Desktop'] },
  { n: 'PlayStation 1', g: 'Sony', i: 'b:ps1', a: ['PS1', 'PSX', 'PSOne', 'PS One', 'PlayStation One'] },
  { n: 'PlayStation 2', g: 'Sony', i: 'b:ps1', a: ['PS2'] },
  { n: 'PlayStation 3', g: 'Sony', i: 'b:ps1', a: ['PS3'] },
  { n: 'PlayStation 4', g: 'Sony', i: 'b:ps1', a: ['PS4'] },
  { n: 'PlayStation 5', g: 'Sony', i: 'b:ps1', a: ['PS5'] },
  { n: 'PSP', g: 'Sony', i: 'b:ps1', a: ['PlayStation Portable'] },
  { n: 'PS Vita', g: 'Sony', i: 'b:ps1', a: ['PlayStation Vita', 'Vita', 'PSVita'] },
  { n: 'Xbox', g: 'Microsoft', i: 'b:xbox', a: ['Xbox Original', 'Xbox Classic'] },
  { n: 'Xbox 360', g: 'Microsoft', i: 'b:xbox', a: ['X360'] },
  { n: 'Xbox One', g: 'Microsoft', i: 'b:xbox', a: ['XOne'] },
  { n: 'Xbox Series X|S', g: 'Microsoft', i: 'b:xbox', a: ['Xbox Series', 'Xbox Series X', 'Xbox Series S', 'XSX'] },
  { n: 'NES', g: 'Nintendo', i: 'c:nes', a: ['Famicom', 'Nintendo Entertainment System'] },
  { n: 'SNES', g: 'Nintendo', i: 'c:snes', a: ['Super Nintendo', 'Super Famicom', 'Super NES'] },
  { n: 'Nintendo 64', g: 'Nintendo', i: 'c:n64', a: ['N64'] },
  { n: 'GameCube', g: 'Nintendo', i: 'b:gcn', a: ['Game Cube', 'NGC', 'Nintendo GameCube'] },
  { n: 'Wii', g: 'Nintendo', i: 'b:wii', a: [] },
  { n: 'Wii U', g: 'Nintendo', i: 'b:wiiu', a: ['WiiU'] },
  { n: 'Switch', g: 'Nintendo', i: 'b:switch', a: ['Nintendo Switch'] },
  { n: 'Switch 2', g: 'Nintendo', i: 'b:switch', a: ['Nintendo Switch 2'] },
  { n: 'Game Boy', g: 'Nintendo', i: 'c:gb', a: ['GB', 'Gameboy'] },
  { n: 'Game Boy Color', g: 'Nintendo', i: 'c:gb', a: ['GBC', 'Gameboy Color'] },
  { n: 'Game Boy Advance', g: 'Nintendo', i: 'c:gba', a: ['GBA', 'Gameboy Advance'] },
  { n: 'Nintendo DS', g: 'Nintendo', i: 'b:ds', a: ['DS', 'NDS'] },
  { n: 'Nintendo 3DS', g: 'Nintendo', i: 'b:n3ds', a: ['3DS'] },
  { n: 'Master System', g: 'Sega', i: 'c:box', a: ['Sega Master System', 'SMS'] },
  { n: 'Mega Drive', g: 'Sega', i: 'c:cart', a: ['Genesis', 'Sega Genesis', 'Sega Mega Drive'] },
  { n: 'Sega Saturn', g: 'Sega', i: 'c:disc', a: ['Saturn'] },
  { n: 'Dreamcast', g: 'Sega', i: 'c:disc', a: ['Sega Dreamcast'] },
  { n: 'Game Gear', g: 'Sega', i: 'c:handheld', a: ['Sega Game Gear'] },
  { n: 'Atari 2600', g: 'Atari', i: 'b:atari', a: ['Atari2600'] },
  { n: 'Atari 7800', g: 'Atari', i: 'b:atari', a: [] },
  { n: 'Atari Jaguar', g: 'Atari', i: 'b:atari', a: ['Jaguar'] },
  { n: 'Atari Lynx', g: 'Atari', i: 'b:atari', a: ['Lynx'] },
  { n: 'Neo Geo', g: 'Outros', i: 'c:disc', a: ['NeoGeo', 'SNK Neo Geo'] },
  { n: 'TurboGrafx-16', g: 'Outros', i: 'c:card', a: ['PC Engine', 'TurboGrafx', 'TG16'] },
  { n: '3DO', g: 'Outros', i: 'c:disc', a: ['Panasonic 3DO'] },
  { n: 'MSX', g: 'Outros', i: 'c:comp', a: [] },
  { n: 'Amiga', g: 'Outros', i: 'c:comp', a: ['Commodore Amiga'] },
  { n: 'Commodore 64', g: 'Outros', i: 'b:commodore', a: ['C64'] },
  { n: 'Arcade', g: 'Outros', i: 'c:arcade', a: ['Fliperama', 'MAME'] }
];
const CON_BR = {
    ps1: 'M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z',
    ps2: 'M7.46 13.779v.292h4.142v-3.85h3.796V9.93h-4.115v3.85zm16.248-3.558v1.62h-7.195v2.23H24v-.292h-7.168v-1.646H24V9.929h-7.487v.292zm-16.513 0v1.62H0v2.23h.292v-1.938H7.46V9.929H0v.292Z',
    ps3: 'M15.362 9.433h-3.148c-.97 0-1.446.6-1.446 1.38v2.365c0 .483-.228.83-.71.83H7.304a.035.035 0 00-.035.035v.47c0 .02.01.032.03.032h3.11c.97 0 1.45-.597 1.45-1.377v-2.363c0-.484.224-.832.71-.832h2.781c.02 0 .04-.014.04-.033v-.475c0-.02-.02-.035-.04-.035zm-9.266 0H.038c-.022 0-.038.017-.038.035v.477c0 .02.016.036.038.036h5.694c.48 0 .71.347.71.83s-.228.83-.71.83H1.228c-.7 0-1.227.586-1.227 1.365v1.513c0 .02.02.037.04.037h1.03c.02 0 .04-.016.04-.037v-1.513c0-.48.28-.82.68-.82H6.1c.97 0 1.444-.594 1.444-1.374 0-.778-.473-1.38-1.442-1.38zm17.453 2.498a.04.04 0 010-.056c.3-.25.45-.627.45-1.062 0-.778-.474-1.38-1.446-1.38h-6.057c-.02 0-.036.018-.036.038v.475c0 .02.02.04.04.04h5.7c.48 0 .715.35.715.83s-.23.83-.712.83h-5.7c-.02 0-.036.02-.036.04v.48c0 .02.016.033.037.033h5.7c.63.007.71.62.71.93v.06c0 .485-.23.833-.71.833h-5.7c-.02 0-.036.015-.036.034v.477c0 .02.015.037.036.037h6.05c.973 0 1.446-.645 1.446-1.38v-.057c0-.47-.15-.916-.45-1.19z',
    ps4: 'M12.302 13.18v-2.387c0-.486.227-.834.712-.834h2.99c.017 0 .035-.018.035-.036v-.475c0-.004 0-.008-.003-.012h-3.66c-.792.1-1.18.653-1.18 1.357v2.386c0 .482-.233.831-.71.831H7.332c-.018 0-.036.012-.036.036v.475c0 .02.01.035.023.04h3.584c.933-.025 1.393-.62 1.393-1.385zM.024 14.564h1.05a.042.042 0 00.025-.04v-1.52c0-.487.275-.823.676-.823h4.323c.974 0 1.445-.6 1.445-1.384 0-.705-.386-1.257-1.18-1.357H.006c0 .003-.006.005-.006.01v.475c0 .024.013.036.037.036h5.697c.484 0 .712.35.712.833 0 .484-.227.836-.712.836H1.226c-.7 0-1.226.592-1.226 1.373v1.519c0 .02.01.036.028.04zm15.998-.55h5.738c.017 0 .03.012.03.024v.483c0 .024.017.036.035.036h1.035c.018 0 .036-.01.036-.036v-.475c0-.018.02-.036.04-.036h1.028c.024 0 .036-.018.036-.036v-.484c0-.018-.01-.036-.035-.036h-1.03c-.02 0-.037-.017-.037-.035V9.96c0-.283-.104-.463-.28-.523h-.3a1.153 1.153 0 00-.303.132l-6.18 3.815c-.24.15-.323.318-.263.445.048.104.185.182.454.182zm.895-.637l4.79-2.961c.03-.024.09-.018.09.048v2.961c0 .018-.016.036-.034.036h-4.817c-.04 0-.06-.012-.065-.024-.006-.024.005-.042.036-.06z',
    ps5: 'M10.4499 14.56905a1.38287 1.38287 0 001.38287-1.38287v-2.37841a.83315.83315 0 01.83416-.83315h2.68403a.03732.03732 0 00.03631-.03732V9.4612a.03631.03631 0 00-.0363-.0363H12.1172a1.38287 1.38287 0 00-1.38388 1.38286v2.38043a.83416.83416 0 01-.83315.83415H7.25347a.03631.03631 0 00-.03631.03632v.47608a.03631.03631 0 00.03631.03631zm6.04488-3.21156V9.4612a.03631.03631 0 01.0363-.0363h7.30772a.03732.03732 0 01.03732.0363v.47609a.03833.03833 0 01-.03732.03732h-6.20929a.03631.03631 0 00-.0363.03631v1.2356a.3954.3954 0 00.3964.39741h4.62267a1.46457 1.46457 0 010 2.9251h-6.0812a.03631.03631 0 01-.0363-.0363v-.47407a.03631.03631 0 01.0363-.03632h5.53047a.91586.91586 0 10-.00706-1.8307h-4.72656a.83315.83315 0 01-.83315-.83416m-10.84608.28645a.83466.83466 0 000-1.66932H.03654a.03732.03732 0 01-.03632-.03732V9.4612a.03631.03631 0 01.03632-.0363h6.1528a1.38388 1.38388 0 010 2.76673H1.9328a.83315.83315 0 00-.83315.83416v1.51299a.03631.03631 0 01-.03631.0363H.03654a.03631.03631 0 01-.03632-.04034v-1.51298a1.38287 1.38287 0 011.38388-1.37783Z',
    psp: 'M0 9.93v.296h7.182v1.626H.001v2.217h.295v-1.921h7.182V9.93zm11.29 0v3.844H7.478v.296h4.124v-3.844h3.813V9.93zm5.233 0v.296h7.182v1.626h-7.182v2.217h.296v-1.921H24V9.93z',
    vita: 'M3.176 12.216H1.274c-.26 0-.453.198-.453.538v1.235H0v-1.19c0-.668.42-1.119 1.014-1.119h1.924c.471-.018.584-.252.584-.592 0-.26-.13-.616-.584-.58H0v-.49h3.176c.832 0 1.16.481 1.16 1.07 0 .669-.328 1.128-1.16 1.128zm3.488-1.122v1.813c0 .663-.299 1.076-1.126 1.076H3.761v-.49h1.55c.318 0 .507-.258.507-.586v-1.813c0-.578.28-1.077 1.102-1.077h1.765v.49H7.158c-.412-.017-.494.32-.494.587zm4.84 2.904c-.331-.018-.47-.27-.532-.377-.063-.107-1.92-3.609-1.92-3.609h.924l1.538 2.855c.08.16.262.2.36.012l1.53-2.867h.577s-1.798 3.404-1.87 3.52c-.071.117-.276.484-.607.466zm3.005-3.972h.84v3.96h-.84zm3.77.46l.003 3.477h-.826V10.49l-1.57-.002v-.483L19.859 10l-.002.489zm3.235-.481c-.314.005-.51.354-.579.467-.071.116-1.873 3.527-1.873 3.527h.578l.44-.84h2.541l.454.84H24s-1.86-3.508-1.923-3.616c-.062-.107-.201-.36-.533-.378h-.03zm-.18.996c.078-.005.155.047.2.138l.825 1.525h-2.004l.818-1.538c.043-.082.102-.12.162-.125Z',
    xbox: 'M4.102 21.033C6.211 22.881 8.977 24 12 24c3.026 0 5.789-1.119 7.902-2.967 1.877-1.912-4.316-8.709-7.902-11.417-3.582 2.708-9.779 9.505-7.898 11.417zm11.16-14.406c2.5 2.961 7.484 10.313 6.076 12.912C23.002 17.48 24 14.861 24 12.004c0-3.34-1.365-6.362-3.57-8.536 0 0-.027-.022-.082-.042-.063-.022-.152-.045-.281-.045-.592 0-1.985.434-4.805 3.246zM3.654 3.426c-.057.02-.082.041-.086.042C1.365 5.642 0 8.664 0 12.004c0 2.854.998 5.473 2.661 7.533-1.401-2.605 3.579-9.951 6.08-12.91-2.82-2.813-4.216-3.245-4.806-3.245-.131 0-.223.021-.281.046v-.002zM12 3.551S9.055 1.828 6.755 1.746c-.903-.033-1.454.295-1.521.339C7.379.646 9.659 0 11.984 0H12c2.334 0 4.605.646 6.766 2.085-.068-.046-.615-.372-1.52-.339C14.946 1.828 12 3.545 12 3.545v.006z',
    ds: 'M.286 10.773v1.142H0v-1.541h.244l1.155 1.123v-1.123h.282v1.541h-.223zm2.86 0v1.142h-.285v-1.541h.244l1.155 1.123v-1.123h.282v1.541h-.223zm5.93 0v1.142h-.285v-1.541h.243l1.156 1.123v-1.123h.282v1.541h-.223zm-6.948-.399h.286v1.541h-.286zm2.738 0h1.672v.265H5.85v1.276h-.297v-1.276h-.687zm1.996 0h1.505v.265H7.144v.346h.946v.265h-.946v.4h1.223v.265H6.862zm5.665.225c.104.137.159.326.159.545 0 .221-.055.409-.159.546-.112.147-.277.225-.477.225h-1.143v-1.541h1.143c.2 0 .365.078.477.225m-.469 1.051c.275 0 .372-.273.372-.506 0-.232-.097-.505-.372-.505h-.876v1.011zm2.494-1.276c.18 0 .327.147.327.327v.887c0 .18-.147.327-.327.327h-1.244a.327.327 0 0 1-.326-.327v-.887c0-.18.146-.327.326-.327zm.053 1.213v-.884c0-.035-.029-.064-.064-.064h-1.222c-.035 0-.064.029-.064.064v.884c0 .034.029.063.064.063h1.222c.035 0 .064-.029.064-.063m-.053.514c.18 0 .327.148.327.327v.888c0 .179-.147.326-.327.326h-1.244c-.18 0-.326-.147-.326-.326v-.888c0-.179.146-.327.326-.327zm.053 1.213v-.884c0-.035-.029-.064-.064-.064h-1.222c-.035 0-.064.029-.064.064v.884c0 .035.029.063.064.063h1.222c.035 0 .064-.028.064-.063m5.128-.322c.296.117.921.212 1.408.212.534 0 .755-.183.755-.413 0-.207-.205-.328-.795-.544-.787-.292-1.365-.521-1.365-1.038 0-.536.695-.851 1.755-.851.569 0 .765.036 1.126.102l.003.508c-.355-.067-.67-.183-1.159-.183-.523 0-.747.166-.747.337 0 .25.344.369.947.583.84.301 1.307.533 1.307 1.04 0 .521-.585.897-1.904.897-.542 0-.916-.036-1.331-.102zm-1.123.414c-.311.14-.898.229-1.412.229h-1.962v-3.27h1.962c.514 0 1.101.09 1.413.231.755.341 1.002.887 1.002 1.405 0 .517-.245 1.063-1.003 1.405m-1.685-2.599h-.629v2.377h.629c.963 0 1.571-.412 1.571-1.183 0-.772-.608-1.194-1.571-1.194m6.4 2.806h-.096v-.378h-.139v-.081h.374v.081h-.139zm.675 0h-.089v-.384h-.001l-.086.384h-.094l-.084-.384h-.001v.384h-.089v-.459h.139l.083.361h.001l.082-.361H24z',
    n3ds: 'M17.653 16.63a.712.712 0 1 0 1.424 0 .712.712 0 1 0-1.424 0m-9.45 4.238h7.575c.3 0 .524-.225.544-.524v-5.175c-.02-.282-.263-.525-.544-.507H8.203a.54.54 0 0 0-.544.525v5.156c0 .301.244.525.544.525zm13.051-3.525a.729.729 0 0 0 .73-.729.73.73 0 1 0-.73.729zm-1.443-.019a.714.714 0 1 0 .001 1.427.714.714 0 0 0-.001-1.427zm-.713-2.137a.712.712 0 1 0 1.424 0 .712.712 0 1 0-1.424 0M2.54 16.612a1.65 1.65 0 1 0 3.3 0 1.65 1.65 0 1 0-3.3 0M21.272 0H2.728A2.73 2.73 0 0 0-.01 2.72v18.542C.009 22.781 1.228 24 2.728 24h18.526a2.753 2.753 0 0 0 2.756-2.719V2.737C23.991 1.219 22.772 0 21.272 0zm1.913 21.281a1.92 1.92 0 0 1-1.912 1.912H2.728a1.92 1.92 0 0 1-1.913-1.912v-8.456h22.369v8.456zm0-9.694H.815v-8.85A1.92 1.92 0 0 1 2.728.824h18.544c1.049 0 1.912.863 1.912 1.913v8.85 M17.409 3.112H6.534c-.3 0-.544.263-.544.563V9.15c0 .3.226.563.544.563h10.875a.548.548 0 0 0 .544-.563V3.656a.543.543 0 0 0-.544-.544z',
    gcn: 'M6.816 15.126l4.703 2.715v-5.433L6.814 9.695v5.432zm-2.025 1.168l6.73 3.882v3.82L1.481 18.206V6.616l3.31 1.91v7.769zM12 6.145L7.298 8.863 12 11.579l4.704-2.717L12 6.146zm0-2.332l5.659 3.274 3.31-1.91L12 0 1.975 5.79 5.28 7.695zm7.207 12.48v-3.947l-2.023 1.167v1.614l-4.703 2.715v.005-5.436L22.518 6.62v11.587L12.48 24v-3.817l6.727-3.887z',
    switch:
      'M14.176 24h3.674c3.376 0 6.15-2.774 6.15-6.15V6.15C24 2.775 21.226 0 17.85 0H14.1c-.074 0-.15.074-.15.15v23.7c-.001.076.075.15.226.15zm4.574-13.199c1.351 0 2.399 1.125 2.399 2.398 0 1.352-1.125 2.4-2.399 2.4-1.35 0-2.4-1.049-2.4-2.4-.075-1.349 1.05-2.398 2.4-2.398zM11.4 0H6.15C2.775 0 0 2.775 0 6.15v11.7C0 21.226 2.775 24 6.15 24h5.25c.074 0 .15-.074.15-.149V.15c.001-.076-.075-.15-.15-.15zM9.676 22.051H6.15c-2.326 0-4.201-1.875-4.201-4.201V6.15c0-2.326 1.875-4.201 4.201-4.201H9.6l.076 20.102zM3.75 7.199c0 1.275.975 2.25 2.25 2.25s2.25-.975 2.25-2.25c0-1.273-.975-2.25-2.25-2.25s-2.25.977-2.25 2.25z',
    wii: 'M17.904 6.261c-.729-.014-1.33.565-1.344 1.293v.018c.012.732.612 1.315 1.344 1.305.783 0 1.404-.579 1.404-1.305.001-.732-.62-1.311-1.404-1.311zm4.71 0c-.747 0-1.36.58-1.36 1.311 0 .711.613 1.305 1.361 1.305.767 0 1.385-.579 1.385-1.305 0-.732-.618-1.311-1.386-1.311zm-14.84.543c-.748 0-1.252.374-1.514 1.215-.242.857-1.794 6.822-1.794 6.822L2.43 6.897H0s2.334 8.464 2.652 9.456c.241.765.84 1.386 1.7 1.386 1.009 0 1.479-.732 1.684-1.386.225-.676 1.738-6.261 1.738-6.261s1.515 5.589 1.719 6.261c.225.653.69 1.386 1.682 1.386.879 0 1.456-.621 1.72-1.386.315-.99 2.657-9.456 2.657-9.456h-2.45l-2.021 7.944s-1.55-5.965-1.812-6.822c-.242-.844-.77-1.215-1.495-1.215zm9.008 3.363v7.495h2.322v-7.495h-2.322zm4.693 0v7.495h2.317v-7.495h-2.317z',
    wiiu: 'M11.133 8.432c-.465 0-.835.359-.835.814.007.454.381.817.835.812.488 0 .873-.358.873-.81 0-.455-.385-.816-.873-.816zm2.93 0c-.465 0-.848.359-.848.814 0 .442.383.812.848.812.477 0 .861-.358.861-.81 0-.455-.385-.816-.861-.816zm3.655.011c-.53 0-.99.335-.99.858v3.315c0 .809.56 1.289 1.377 1.289h4.647c.689 0 1.248-.477 1.248-1.162V9.345c0-.412-.308-.86-.688-.86h-1.075v2.799c0 2.122-3.701 2.104-3.701.04v-2.88h-.818zm1.679 0v2.453c0 1.636 1.934 1.402 1.934.256V8.445h-1.934v-.002zM4.833 8.77c-.465 0-.776.232-.938.756-.152.533-1.116 4.242-1.116 4.242l-1.267-4.94H0s1.451 5.264 1.65 5.881c.15.476.521.86 1.058.86.627 0 .917-.454 1.045-.86.14-.421 1.08-3.895 1.08-3.895s.942 3.476 1.069 3.895c.14.406.431.86 1.047.86.547 0 .906-.385 1.07-.86.196-.617 1.65-5.881 1.65-5.881H8.148l-1.258 4.94s-.963-3.709-1.125-4.242c-.15-.526-.479-.756-.93-.756h-.002zm5.605 2.09v4.662h1.441V10.86h-1.441zm2.916 0v4.662h1.442V10.86h-1.442z',
    atari:
      'M0 21.653s3.154-.355 5.612-2.384c2.339-1.93 3.185-3.592 3.77-5.476.584-1.885.671-6.419.671-7.764V2.346H8.598v1.365c-.024 2.041-.2 5.918-1.135 8.444C5.203 18.242 0 18.775 0 18.775zm24 0s-3.154-.355-5.61-2.384c-2.342-1.93-3.187-3.592-3.772-5.476-.583-1.885-.671-6.419-.671-7.764V2.346H15.4l.001 1.365c.024 2.041.202 5.918 1.138 8.444 2.258 6.087 7.46 6.62 7.46 6.62zM10.659 2.348h2.685v19.306H10.66Z',
    commodore:
      'M11.202.798C5.016.798 0 5.814 0 12s5.016 11.202 11.202 11.202c1.094 0 2.153-.157 3.154-.45v-5.335a6.27 6.27 0 1 1 0-10.839v-5.33c-1-.293-2.057-.45-3.154-.45Zm3.375 6.343v4.304h5.27L24 7.14Zm-.037 5.377v4.304h9.423l-4.156-4.304z'
  },
  CON_CU = {
    pc: '<rect x="2.5" y="4" width="19" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    pad: '<path d="M7 7h10a4 4 0 0 1 4 4v1a4 4 0 0 1-4 4l-2-2H9l-2 2a4 4 0 0 1-4-4v-1a4 4 0 0 1 4-4z"/><path d="M8 10v3M6.5 11.5h3"/><path d="M15.5 10.5h.01M17.5 12.5h.01"/>',
    nes: '<rect x="2.5" y="8" width="19" height="9" rx="1.5"/><path d="M7 10.5v4M5 12.5h4"/><path d="M15 13.5h.01M18 13.5h.01"/><path d="M11 14.5h2"/>',
    snes: '<path d="M5 8h14a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-2a3 3 0 0 1 3-3z"/><path d="M7 10.5v3M5.5 12h3"/><path d="M16 10.5h.01M18 12h.01M16 13.5h.01M14 12h.01"/>',
    n64: '<path d="M3.5 18c-.8-3 .2-8 2-10.5C6.5 6 8 6.5 8.8 8L10 13l2-1 2 1 1.2-5c.8-1.5 2.300-2 3.300-.5 1.800 2.500 2.800 7.500 2 10.500-.4 1.500-2 1.800-3 .8L14 15h-4l-3.500 3.800c-1 1-2.600.7-3-.8z"/><path d="M12 13v2"/>',
    gb: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><rect x="8.5" y="5" width="7" height="6" rx=".6"/><path d="M9 15v3M7.500 16.500h3"/><path d="M15 16h.01M16.500 14.500h.01"/>',
    gba: '<rect x="2" y="7" width="20" height="10" rx="3"/><rect x="9" y="9" width="6" height="5" rx=".5"/><path d="M5.500 10v3M4 11.500h3"/><path d="M18 11h.01M19.500 12.500h.01"/>',
    box: '<rect x="3" y="11" width="18" height="7" rx="1.5"/><path d="M6 14.500h6M16 14.500h2"/><path d="M5 11V8.500h14V11"/>',
    cart: '<path d="M7 3h10v7H7zM4 10h16v9H4z"/><path d="M8 14h8"/>',
    disc: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3.500"/><circle cx="12" cy="12" r=".6"/>',
    stick:
      '<path d="M12 3v9"/><circle cx="12" cy="3.500" r="1.800"/><rect x="5" y="12" width="14" height="8" rx="1.500"/><path d="M8 16h.01M11 16h.01"/>',
    arcade: '<path d="M7 3h10v8H7zM6 11h12l1 10H5z"/><path d="M9 15h.01M12 15h.01M15 15h.01"/>',
    card: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9h8M8 12h5"/>',
    comp: '<rect x="3" y="7" width="18" height="11" rx="1.500"/><path d="M6 11h.01M9 11h.01M12 11h.01M15 11h.01M6 14.500h12"/>',
    handheld:
      '<rect x="2" y="6" width="20" height="12" rx="3"/><rect x="8" y="8" width="8" height="8" rx=".6"/><path d="M5 10.500v3M3.500 12h3"/><path d="M18.500 11h.01M18.500 13.500h.01"/>'
  };
const dispP = n => (S.plNames && S.plNames[n]) || n;
const nzp = s =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const PALIAS = {};
for (const c of [...CONSOLES.map(x => ({ n: x.n, a: x.a })), ...Object.keys(BRAND_D).map(n => ({ n, a: [] }))])
  for (const a of [c.n, ...c.a]) PALIAS[nzp(a)] = c.n;
const canonP = p => PALIAS[nzp(p)] || p;
const CSLUG = k => 'co_' + k.toLowerCase().replace(/[^a-z0-9]/g, '');
const conIcon = c =>
  c.i[0] === 'b'
    ? IB(CON_BR[c.i.slice(2)])
    : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--ac);flex:none">${CON_CU[c.i.slice(2)]}</svg>`;
const plList = () => {
  const hd = new Set(S.plHidden || []);
  return [
    ...new Set([
      ...PLD,
      ...(S.sidePlats || SIDE_DEF),
      ...(S.sideCons || []),
      ...(S.platforms || []).map(canonP),
      ...S.games.map(g => canonP(g.platform)).filter(Boolean)
    ])
  ]
    .filter(p => !hd.has(p))
    .sort((a, b) => a.localeCompare(b));
};
const genList = () => {
  const hd = new Set(S.gHidden || []);
  return [...new Set([...GDEF, ...(S.gExtra || []), ...S.games.flatMap(g => g.genres || [])])]
    .filter(x => !hd.has(x))
    .sort((a, b) => a.localeCompare(b));
};
function fillPl(sel) {
  $('#f_platform').value = sel || '';
  $('#f_pv').textContent = sel ? dispP(sel) : 'Escolher';
  $('#f_pl').hidden = true;
}
function plAll() {
  const s = $('#f_platform').value,
    all = plList();
  if (s && !all.includes(s)) all.unshift(s);
  return all;
}
const XS =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function plUi() {
  const s = $('#f_platform').value;
  $('#f_pl').innerHTML =
    `<div class="pdi${!s ? ' on' : ''}" role="option" tabindex="0" data-p=""><span class="mu">Sem plataforma</span></div>` +
    plAll()
      .map(p => `<div class="pdi${p === s ? ' on' : ''}" role="option" tabindex="0" data-p="${esc(p)}"><span>${esc(dispP(p))}</span></div>`)
      .join('');
}
function plOpen() {
  const l = $('#f_pl'),
    b = $('#f_pbtn').getBoundingClientRect(),
    d = D.getBoundingClientRect();
  plUi();
  l.style.left = b.left - d.left + 'px';
  l.style.top = b.bottom - d.top + 4 + 'px';
  l.style.width = b.width + 'px';
  l.hidden = false;
  const on = l.querySelector('.on');
  on && on.scrollIntoView({ block: 'nearest' });
}
const IC = p =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--ac);flex:none">${p}</svg>`;
const ICO = {
  all: IC(
    '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'
  ),
  inst: IC(
    '<path d="M22 12H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><path d="M6 16h.01"/><path d="M10 16h.01"/>'
  ),
  lists: IC('<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>'),
  fav: IC('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
  prof: IC('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')
};
for (const [n, k] of Object.entries(BRAND)) ICO[k] = IB(BRAND_D[n]);
for (const c of CONSOLES) ICO[CSLUG(c.n)] = conIcon(c);
const ICO_BASE = { ...ICO },
  PKEY = p => BRAND[p] || (CONSOLES.some(c => c.n === p) ? CSLUG(p) : null);
let PICO_SIG = '';
function applyPlIco() {
  const o = S.plIcons || {},
    sig = JSON.stringify(o);
  if (sig === PICO_SIG) return false;
  PICO_SIG = sig;
  for (const k in ICO_BASE) ICO[k] = ICO_BASE[k];
  for (const [p, v] of Object.entries(o)) {
    const k = PKEY(p);
    if (!k) continue;
    ICO[k] = v.startsWith('data:') ? `<img class="pico" src="${v}" alt="">` : ICO_BASE[v] || ICO_BASE[k];
  }
  side._h = null;
  CC && CC.clear && CC.clear();
  return true;
}
// abas fixas da barra lateral que podem ser ocultadas com o botão direito (e voltam em Configurações › Geral)
const SBT = { prof: 'Perfil', all: 'Biblioteca', inst: 'Instalados', lists: 'Listas', fav: 'Favoritos' };
const sbHid = () => {
  try {
    return new Set((JSON.parse(localStorage.getItem('sbHide')) || []).filter(k => SBT[k]));
  } catch {
    return new Set();
  }
};
function sbHidSet(set) {
  try {
    localStorage.setItem('sbHide', JSON.stringify([...set]));
  } catch {}
  // se a tela aberta foi ocultada, vai para a primeira aba que ainda aparece
  const cur = PROF ? 'prof' : FAV ? 'fav' : INST ? 'inst' : F.smart === 'lists' ? 'lists' : !F.sp ? 'all' : '';
  if (cur && set.has(cur)) {
    const nx = Object.keys(SBT).find(k => !set.has(k));
    PROF = INST = FAV = false;
    DET = null;
    F = { smart: nx === 'lists' ? 'lists' : 'all' };
    if (nx === 'prof') return ((side._h = null), profGo());
    if (nx === 'inst') INST = true;
    if (nx === 'fav') FAV = true;
  }
  side._h = null;
  side();
  render();
  sbHidUi();
}
function sbHidUi() {
  const h = sbHid();
  $('#g_hid').hidden = !h.size;
  $('#g_hidl').innerHTML = [...h]
    .map(k => `<button type="button" data-sbr="${k}"><i class="lb">${ICO[k]}</i>Mostrar ${SBT[k]}</button>`)
    .join('');
}
$('#g_hidl').onclick = e => {
  const b = e.target.closest('[data-sbr]');
  if (!b) return;
  const h = sbHid();
  h.delete(b.dataset.sbr);
  sbHidSet(h);
};
function side() {
  if (DRAGGING) return;
  const HID = sbHid();
  const vis = S.games.filter(g => !g.hidden && !g.cat),
    ni = vis.filter(g => (S.inst || []).includes(g.id)).length,
    nf = S.games.filter(g => !g.hidden && g.fav).length;
  const it = (l, n, on, k, v, o) =>
    HID.has(o)
      ? ''
      : `<div class="it ${on && (k === 'prof') === PROF ? 'on' : ''}" tabindex="0" data-k="${k}" data-v="${esc(v)}" data-o="${o}" title="${l}"><i class="lb">${ICO[o]}<em class="tx">${l}</em></i><span>${n}</span></div>`;
  const rows = {
    all: it('Biblioteca', vis.length, F.smart === 'all' && !F.sp && !INST && !FAV, 'smart', 'all', 'all'),
    inst: it('Instalados', ni, INST, 'inst', '1', 'inst'),
    lists: it('Listas', (S.lists || []).length, F.smart === 'lists' && !INST && !FAV, 'lists', '1', 'lists'),
    fav: it('Favoritos', nf, FAV, 'fav', '1', 'fav')
  };
  for (const n of S.sidePlats || SIDE_DEF) {
    if (!BRAND[n]) continue;
    const c = vis.filter(g => canonP(g.platform) === n).length;
    if (!c && F.sp !== n) continue;
    rows[BRAND[n]] = it(esc(dispP(n)), c, F.sp === n && !INST && !FAV, 'plat', n, BRAND[n]);
  } // launcher so aparece se tiver jogo
  for (const c of CONSOLES)
    if ((S.sideCons || []).includes(c.n))
      rows[CSLUG(c.n)] = it(
        esc(dispP(c.n)),
        vis.filter(g => canonP(g.platform) === c.n).length,
        F.sp === c.n && !INST && !FAV,
        'plat',
        c.n,
        CSLUG(c.n)
      );
  let sb = [];
  try {
    sb = JSON.parse(localStorage.getItem('sbo')) || [];
  } catch {}
  const keys = Object.keys(rows),
    ord = [...new Set(sb)].filter(k => keys.includes(k));
  keys.forEach(k => {
    if (!ord.includes(k)) ord.push(k);
  });
  if (!ord.includes('lists') || !sb.includes('lists')) {
    const a = ord.indexOf('lists');
    if (a >= 0) ord.splice(a, 1);
    const i = ord.indexOf('inst');
    ord.splice(i >= 0 ? i + 1 : ord.length, 0, 'lists');
  }
  const PK = new Set(Object.values(BRAND)),
    isC = k => k.startsWith('co_'),
    rail = document.body.classList.contains('nosb'),
    col = secCol();
  const sec = (id, title, list) => {
    if (!list.length) return '';
    const c = !rail && col[id];
    return (
      `<div class="sg" data-sg="${id}"><div class="sh" role="button" tabindex="0" data-sec="${id}" aria-expanded="${!c}" title="${c ? 'Expandir' : 'Recolher'} ${title} (arraste para mover)"><svg class="chv${c ? ' c' : ''}" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><span class="tx">${title}</span></div>` +
      (c ? '' : list.map(k => rows[k]).join('')) +
      '</div>'
    );
  };
  let so = [];
  try {
    so = JSON.parse(localStorage.getItem('sbs')) || [];
  } catch {}
  const secs = {
    l: sec(
      'l',
      'Launchers',
      ord.filter(k => PK.has(k))
    ),
    p: sec('p', 'Plataformas', ord.filter(isC))
  };
  const out =
    it('Perfil', '', PROF, 'prof', '1', 'prof') +
    ord
      .filter(k => !PK.has(k) && !isC(k))
      .map(k => rows[k])
      .join('') +
    [...new Set([...so, 'l', 'p'])]
      .filter(k => secs[k])
      .map(k => secs[k])
      .join('');
  $('#ver').textContent = 'v' + (S.version || '');
  if (out !== side._h) {
    side._h = out;
    $('#side').innerHTML = out;
    $('#side')
      .querySelectorAll('.sg')
      .forEach(w => sortable(w, '.it', sbSave, { axis: 'y' }));
  }
}
const secCol = () => {
  try {
    return JSON.parse(localStorage.getItem('sbc')) || {};
  } catch {
    return {};
  }
};
$('#side').addEventListener('click', e => {
  const s = e.target.closest('[data-sec]');
  if (!s) return;
  const c = secCol();
  c[s.dataset.sec] = !c[s.dataset.sec];
  try {
    localStorage.setItem('sbc', JSON.stringify(c));
  } catch {}
  side._h = null;
  side();
});

// ---- Botao direito num jogo (capa ou modo lista): favoritar, ocultar, listas, excluir ----
{
  const cm = document.createElement('div');
  cm.id = 'gcm';
  cm.hidden = true;
  cm.setAttribute('role', 'menu');
  document.body.appendChild(cm);
  let GID = null,
    LOPEN = false;
  const SV = d =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
    fav: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    hid: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lst: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    del: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>'
  };
  const hide = () => {
    cm.hidden = true;
    GID = null;
    LOPEN = false;
    REC = false;
  };
  let REC = false;
  const paint = () => {
    const g = S.games.find(x => x.id === GID);
    if (!g) return hide();
    const ls = S.lists || [];
    cm.innerHTML =
      (REC
        ? `<button type="button" data-a="rec">${SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/><path d="M4 4l16 16"/>')}Remover dos recentes</button><hr>`
        : '') +
      `<button type="button" data-a="edit">${SV(I.edit)}Editar</button><button type="button" data-a="fav">${SV(I.fav)}${g.fav ? 'Remover dos favoritos' : 'Favoritar'}</button><button type="button" data-a="hid">${SV(g.hidden ? I.eye : I.hid)}${g.hidden ? 'Reexibir' : 'Ocultar'}</button><button type="button" data-a="lst" class="${LOPEN ? 'open' : ''}" aria-expanded="${LOPEN}">${SV(I.lst)}Adicionar à lista<span class="arr">›</span></button>` +
      (S.grpOn
        ? `<button type="button" data-a="glk">${SV(I.lst)}Agrupar com</button>` +
          (GM[g.id] ? `<button type="button" data-a="gsp">${SV(I.lst)}Separar o grupo</button>` : '')
        : '') +
      (LOPEN
        ? `<div class="gls">${ls.map(l => `<button type="button" data-l="${esc(l.id)}"><span class="ck2">${(l.ids || []).includes(g.id) ? '✓' : ''}</span>${esc(l.name)}</button>`).join('')}<button type="button" data-a="nl"><span class="ck2">+</span>Nova lista</button></div>`
        : '') +
      `<hr><button type="button" data-a="del" class="dl">${SV(I.del)}Excluir</button>`;
  };
  const place = (x, y) => {
    cm.style.left = Math.max(8, Math.min(x, innerWidth - cm.offsetWidth - 8)) + 'px';
    cm.style.top = Math.max(8, Math.min(y, innerHeight - cm.offsetHeight - 8)) + 'px';
    const gl = cm.querySelector('.gls'),
      lb = cm.querySelector('[data-a="lst"]');
    if (gl && lb) {
      const r = cm.getBoundingClientRect();
      gl.classList.toggle('fl', r.right + gl.offsetWidth + 12 > innerWidth);
      gl.style.top = Math.max(-r.top + 8, Math.min(lb.offsetTop - 5, innerHeight - r.top - gl.offsetHeight - 8)) + 'px';
    }
  };
  document.addEventListener('contextmenu', e => {
    const c = e.target.closest('#grid .card[data-id],#grid .lr[data-lid],#ld_g .li[data-id],#grid.detw #rp');
    if (!c) {
      hide();
      return;
    }
    e.preventDefault();
    GID = c.dataset.id || c.dataset.lid || DET;
    LOPEN = false;
    REC = !!c.closest('.shelf.shf-sm');
    paint();
    cm.hidden = false;
    place(e.clientX, e.clientY);
    cm._x = e.clientX;
    cm._y = e.clientY;
  });
  document.addEventListener('mousedown', e => {
    if (!cm.hidden && !e.target.closest('#gcm')) hide();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !cm.hidden) hide();
  });
  window.addEventListener('blur', hide);
  $('#grid').addEventListener('scroll', hide, { passive: true });
  cm.onclick = async e => {
    const b = e.target.closest('button');
    if (!b || !GID) return;
    const id = GID,
      g = S.games.find(x => x.id === id) || {};
    if (b.dataset.l) {
      await api('list_toggle', { list: b.dataset.l, game: id });
      await load();
      paint();
      place(cm._x, cm._y);
      return;
    }
    const a = b.dataset.a;
    if (a === 'lst') {
      LOPEN = !LOPEN;
      paint();
      place(cm._x, cm._y);
      return;
    }
    if (a === 'nl') {
      hide();
      const n = await ask('Nova lista', 'Nome da lista', 'Ex.: Zerei em 2026');
      if (!n) return;
      const before = new Set((S.lists || []).map(l => l.id));
      await api('list_save', { name: n, ids: [id] });
      await load();
      return;
    }
    hide();
    if (a === 'rec') {
      await recHide(id);
      return;
    }
    if (a === 'edit') {
      openG(id);
      return;
    }
    if (a === 'glk') {
      const n = await ask('Agrupar com outro jogo', 'Nome do outro jogo (como está na biblioteca)', g.name);
      if (!n) return;
      const t = nz(n),
        o = S.games
          .filter(x => x.id !== id && !(GM[id] || []).some(m => m.id === x.id))
          .sort((a, b) => (nz(a.name) === t ? 0 : 1) - (nz(b.name) === t ? 0 : 1))
          .find(x => nz(x.name).includes(t));
      if (!o) return note('Não achei nenhum jogo com esse nome.');
      if (!(await confirmX(`Agrupar "${g.name}" com "${o.name}" (${dispP(canonP(o.platform)) || 'sem plataforma'})?`, 'Agrupar'))) return;
      await api('grp_link', { id, with: o.id });
      CC.clear();
      await load();
      return;
    }
    if (a === 'gsp') {
      for (const m of GM[id] || []) await api('grp_split', { id: m.id });
      CC.clear();
      await load();
      return;
    }
    if (a === 'fav') {
      await api('save', { id, fav: !g.fav });
      return load();
    }
    if (a === 'hid') {
      await api('save', { id, hidden: !g.hidden });
      return load();
    }
    if (a === 'del') {
      if (!(await confirmX(`Excluir "${g.name}" da biblioteca? Ele sai também das listas.`, 'Excluir'))) return;
      const p = canonP(g.platform);
      await api('delete', { id });
      await sidePrune(p, id);
      return load();
    }
  };
}

// ---- Botao direito numa plataforma da barra lateral: excluir plataforma e jogos ----
{
  const cm = document.createElement('div');
  cm.id = 'cm';
  cm.hidden = true;
  cm.setAttribute('role', 'menu');
  document.body.appendChild(cm);
  let CMP = null,
    CMH = null,
    CML = false;
  const hide = () => {
    cm.hidden = true;
    CMP = null;
  };
  $('#side').addEventListener('contextmenu', e => {
    const t = e.target.closest('.it[data-o]');
    if (t && SBT[t.dataset.o]) {
      e.preventDefault();
      const o = t.dataset.o,
        h = sbHid(),
        last = Object.keys(SBT).filter(k => !h.has(k)).length <= 1;
      CMP = null;
      CMH = o;
      cm.innerHTML = `<button type="button" data-a="hidetab"${last ? ' disabled title="Pelo menos uma aba precisa continuar aparecendo"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.1A10.4 10.4 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-2.4 3.4M6.6 6.6A13.4 13.4 0 0 0 2 12c1 2.5 5 7 10 7a10 10 0 0 0 4.4-1"/></svg>Ocultar ${SBT[o]} da barra lateral</button>`;
      cm.hidden = false;
      cm.style.left = Math.max(8, Math.min(e.clientX, innerWidth - cm.offsetWidth - 8)) + 'px';
      cm.style.top = Math.max(8, Math.min(e.clientY, innerHeight - cm.offsetHeight - 8)) + 'px';
      return;
    }
    const r = e.target.closest('.it[data-k="plat"]');
    if (!r) {
      hide();
      return;
    }
    e.preventDefault();
    CMP = r.dataset.v;
    CML = !!BRAND[CMP];
    const w = CML ? 'launcher' : 'plataforma';
    cm.innerHTML = `<button type="button" data-a="meta" class="nm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>Atualizar metadados</button><hr><button type="button" data-a="del"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>Apagar ${w} e todos os jogos</button>`;
    cm.hidden = false;
    cm.style.left = Math.max(8, Math.min(e.clientX, innerWidth - cm.offsetWidth - 8)) + 'px';
    cm.style.top = Math.max(8, Math.min(e.clientY, innerHeight - cm.offsetHeight - 8)) + 'px';
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#cm')) hide();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') hide();
  });
  window.addEventListener('blur', hide);
  cm.onclick = async e => {
    const b = e.target.closest('button[data-a]');
    if (b && b.dataset.a === 'hidetab' && CMH) {
      const h = sbHid();
      h.add(CMH);
      CMH = null;
      hide();
      return sbHidSet(h);
    }
    const p = CMP,
      isL = CML;
    hide();
    if (!b || !p) return;
    const gs = S.games.filter(g => canonP(g.platform) === p),
      n = gs.length,
      w = isL ? 'o launcher' : 'a plataforma';
    if (b.dataset.a === 'meta') {
      if (!n) return note(`Nenhum jogo em "${dispP(p)}".`);
      const r = await api('meta_refresh', { ids: gs.map(g => g.id), name: p });
      if (r && r.error) return note(r.error);
      return load();
    }
    if (
      !(await confirmX(
        `Apagar ${w} "${dispP(p)}" e ${n === 1 ? 'o 1 jogo' : `os ${n} jogos`} dele${isL ? '' : 'a'}? Os jogos saem da biblioteca e das listas, e ${w} vai para a Lista de exclusão: não volta a ser importad${isL ? 'o' : 'a'} nem atualizad${isL ? 'o' : 'a'} até você desmarcar em Configurações › Exclusões.`,
        'Apagar tudo'
      ))
    )
      return;
    const r = await api('platform_purge', { name: p, ids: gs.map(g => g.id) });
    if (r && r.error) return note(r.error);
    if (F.sp === p) F = { smart: 'all' };
    side._h = null;
    await load();
  };
}
$('#side').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('[data-sec]')) e.target.click();
});

// ---- Launchers e plataformas na barra lateral (marcar = aparece, desmarcar = some) ----
let PD_K = 'l';
function pdItems() {
  return PD_K === 'l' ? CATALOG.map(n => ({ n, g: '', ic: ICO[BRAND[n]] })) : CONSOLES.map(c => ({ n: c.n, g: c.g, ic: ICO[CSLUG(c.n)] }));
}
const pdHave = () => new Set(PD_K === 'l' ? S.sidePlats || SIDE_DEF : S.sideCons || []);
let PD_G = false;
function platOpen(k, fromGame) {
  PD_K = k;
  PD_G = !!fromGame;
  $('#pd_t').textContent = k === 'l' ? 'Adicionar launcher' : 'Adicionar plataforma';
  $('#pd_p').textContent = fromGame
    ? 'Marque a plataforma deste jogo: ela entra na barra lateral e já fica selecionada. Se ela já estiver lá, escolha na lista de plataformas.'
    : k === 'l'
      ? 'Marque os launchers de PC que você usa. Marcado, ele aparece na barra lateral e filtra os jogos dele. Desmarcado, some da barra lateral (os jogos continuam na biblioteca).'
      : 'Marque as plataformas que quer na barra lateral, em "Plataformas". Desmarcado, some da barra lateral (os jogos continuam na biblioteca).';
  platUi();
  $('#pd').showModal();
}
function pgHtml(items, have) {
  let g = null,
    html = '';
  for (const x of items) {
    if (x.g !== g && x.g) {
      g = x.g;
      html += `<div class="pgh">${esc(g)}</div>`;
    }
    html += `<button type="button" class="pc${have.has(x.n) ? ' sel' : ''}" role="checkbox" aria-checked="${have.has(x.n)}" data-pn="${esc(x.n)}">${x.ic}<em>${esc(dispP(x.n))}</em><span class="ren" role="button" tabindex="0" data-ren="${esc(x.n)}" title="Renomear e trocar ícone" aria-label="Editar ${esc(x.n)}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></span><span class="ck2">${have.has(x.n) ? '✓' : ''}</span></button>`;
  }
  return html;
}
function platUi() {
  const have = pdHave();
  $('#pd_l').innerHTML = pgHtml(pdItems(), have);
  $('#pd_n').textContent = have.size ? have.size + ' na barra lateral' : 'Nenhuma na barra lateral';
  lchGrid();
}
function lchGrid() {
  const e = $('#lch_l');
  if (!e) return;
  e.innerHTML = pgHtml(
    CATALOG.map(n => ({ n, g: '', ic: ICO[BRAND[n]] })),
    new Set(S.sidePlats || SIDE_DEF)
  );
}
let PIE = { n: '', ic: '' };
function plEdit(n) {
  PIE = { n, ic: (S.plIcons || {})[n] || '' };
  $('#pie_t').textContent = 'Editar ' + n;
  $('#pie_n').value = dispP(n);
  $('#pie_h').textContent = dispP(n) !== n ? 'Nome original: ' + n : '';
  pieUi();
  $('#pie').showModal();
  $('#pie_n').focus();
}
function pieUi() {
  const opts = [...CATALOG.map(x => [BRAND[x], x]), ...CONSOLES.map(c => [CSLUG(c.n), c.n])].filter(([k]) => ICO_BASE[k]);
  const dk = PKEY(PIE.n);
  const pc = PIE.ic.startsWith('data:');
  $('#pie_g').innerHTML =
    `<button type="button" class="pio${!PIE.ic ? ' on' : ''}" data-pi="" title="Padrão">${(dk && ICO_BASE[dk]) || ICO_BASE.all}<span>Padrão</span></button>` +
    opts
      .map(
        ([k, n]) =>
          `<button type="button" class="pio${PIE.ic === k ? ' on' : ''}" data-pi="${k}" title="${esc(n)}">${ICO_BASE[k]}<span>${esc(n)}</span></button>`
      )
      .join('') +
    `<button type="button" class="pio${pc ? ' on' : ''}" data-pi="__pc" title="Imagem do PC">${pc ? `<img class="pico" src="${PIE.ic}" alt="">` : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>'}<span>Imagem do PC</span></button>`;
}
$('#pie_g').onclick = async e => {
  const b = e.target.closest('[data-pi]');
  if (!b) return;
  const k = b.dataset.pi;
  if (k === '__pc') {
    const r = await api('pick_img');
    if (!r || !r.data) return;
    try {
      PIE.ic = await new Promise((ok, no) => {
        const im = new Image();
        im.onload = () => {
          const c = document.createElement('canvas'),
            m = 96,
            z = Math.min(1, m / Math.max(im.width, im.height));
          c.width = Math.max(1, Math.round(im.width * z));
          c.height = Math.max(1, Math.round(im.height * z));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/png'));
        };
        im.onerror = no;
        im.src = r.data;
      });
    } catch {
      return note('Não consegui usar essa imagem.');
    }
  } else PIE.ic = k;
  pieUi();
};
$('#pie_ok').onclick = async () => {
  const n = PIE.n,
    v = $('#pie_n').value.trim() || n;
  if (v !== dispP(n)) {
    await api('pl_rename', { name: n, label: v });
  }
  await api('pl_icon', { name: n, icon: PIE.ic });
  $('#pie').close();
  await load();
  if ($('#pd').open) platUi();
  lchGrid();
};
$('#pie_n').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('#pie_ok').click();
  }
};

$('#pd_l').onkeydown = $('#lch_l').onkeydown = e => {
  if (e.key === 'Enter' && e.target.matches('[data-ren]')) {
    e.preventDefault();
    e.stopPropagation();
    plEdit(e.target.dataset.ren);
  }
};
const plClick = async e => {
  const rn = e.target.closest('[data-ren]');
  if (rn) {
    e.stopPropagation();
    plEdit(rn.dataset.ren);
    return;
  }
  const b = e.target.closest('[data-pn]');
  if (!b) return;
  const n = b.dataset.pn,
    k = PD_K,
    have = pdHave();
  if (PD_G) {
    if (have.has(n)) {
      note('Essa plataforma já existe, selecione ela na lista de plataformas.');
      return;
    }
    have.add(n);
    S.sideCons = [...have];
    side._h = null;
    side();
    $('#pd').close();
    fillPl(n);
    await api('side_set2', { list: [...have] });
    await load();
    return;
  }
  const on = !have.has(n);
  on ? have.add(n) : have.delete(n);
  if (k === 'l') S.sidePlats = [...have];
  else S.sideCons = [...have];
  platUi();
  side._h = null;
  side();
  if (!on && F.sp === n) {
    F = { smart: 'all' };
    render();
  }
  await api(k === 'l' ? 'side_set' : 'side_set2', { list: [...have] });
  if (on && k === 'l') api('launch_scan', { force: true, only: n }).then(() => load());
  await load();
  if (PD_K === k) platUi();
  lchGrid();
};
$('#pd_l').onclick = plClick;
$('#lch_l').onclick = e => {
  PD_K = 'l';
  PD_G = false;
  return plClick(e);
};
$('#pd_x').onclick = () => $('#pd').close();
movable($('#pd'), $('#pd_h'));
function togFav() {
  FAV = !FAV;
  if (FAV) {
    INST = false;
    try {
      localStorage.setItem('inst', '0');
    } catch {}
  }
  if (F.smart === 'lists') F.smart = 'all';
  render();
}
$('#side').onclick = e => {
  const t = e.target.closest('[data-k]');
  if (t && DET) {
    DET = null;
    CC.clear();
    $('#grid').replaceChildren();
  }
  if (!t) return;
  const k = t.dataset.k,
    v = t.dataset.v;
  if (k === 'prof') {
    profGo();
    return;
  }
  // saindo do perfil: o item clicado abre direto (sem alternar o que estava ligado antes)
  if (PROF) {
    PROF = false;
    INST = FAV = false;
    if (k === 'plat') F = { smart: 'all' };
    if (k === 'lists') F = { smart: 'all' };
  }
  if (k === 'lists') {
    INST = false;
    FAV = false;
    try {
      localStorage.setItem('inst', '0');
    } catch {}
    YR = 0;
    F = F.smart === 'lists' ? { smart: 'all' } : { smart: 'lists' };
    render();
    return;
  }
  if (k === 'inst') {
    delete F.sp;
    togInst();
    return;
  }
  if (k === 'fav') {
    delete F.sp;
    togFav();
    return;
  }
  if (k === 'plat') {
    const on = F.sp === v && !INST && !FAV;
    INST = false;
    FAV = false;
    try {
      localStorage.setItem('inst', '0');
    } catch {}
    YR = 0;
    F = on ? { smart: 'all' } : { smart: 'all', sp: v };
    render();
    return;
  }
  if (v === 'all') {
    INST = false;
    FAV = false;
    try {
      localStorage.setItem('inst', '0');
    } catch {}
    YR = 0;
  }
  F = { smart: v };
  render();
};
$('#side').onkeydown = e => {
  if (e.key === 'Enter' && e.target.matches('[data-k]')) e.target.click();
};

// ordenado por "Mais horas": tempo total no rodapé da capa (como na Steam)
const hrsTag = g => {
  if ($('#sort').value !== 'hours') return '';
  const s = secs(g);
  if (!s) return '';
  const h = (s / 3600).toFixed(1).replace(/\.0$/, '').replace('.', ','),
    t = s < 3600 ? Math.max(1, Math.round(s / 60)) + ' min' : h + (h === '1' ? ' hora' : ' horas');
  return `<span class="hrs">${t}</span>`;
};
function card(g) {
  const base = coverSrc(g),
    fb = FB[base],
    src = fb === 'none' ? '' : fb || base,
    run = anyRun(g),
    sc = SEL ? (SEL.has(g.id) ? ' sel' : ' dim') : '';
  return `<div class="card${sc}" tabindex="0" data-id="${g.id}" data-tip="${esc(g.name)}"><div class="cv${src ? '' : ' noimg'}" data-i="${esc(g.name || '?')}">${src ? `<img src="${esc(src)}" loading="lazy" data-a="${g.appid || ''}" data-k="${esc(base)}" onerror="imgErr(this)" alt="">` : ''}${g.score != null ? `<span class="mc ${scL(g.score)}" title="Sua nota">${scF(g.score)}</span>` : ''}${sc === ' sel' ? '<span class="chk">✓</span>' : ''}${run ? '<span class="run">● Rodando</span>' : hrsTag(g)}<button class="play" data-play="${g.id}" title="Jogar" aria-label="Jogar"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8.5 5.6v12.8a1 1 0 0 0 1.53.85l10.2-6.4a1 1 0 0 0 0-1.7l-10.2-6.4a1 1 0 0 0-1.53.85z"/></svg></button>${plIco(g)}</div><div class="n">${esc(g.name)}</div><div class="m"><span class="st">${g.status ? stIco(g.status, 12) + esc(stN(g.status)) : ''}</span><span class="ti">${fmt(secs(g))}</span></div></div>`;
}
const CC = new Map();

// ---- Modo lista (wallpaper + informacoes) ----
let VIEW = 'grid',
  LSEL = null;
try {
  VIEW = localStorage.getItem('view') === 'list' ? 'list' : 'grid';
} catch {}
const VI = {
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'
};
function viewUi() {
  const b = $('#fb_view');
  b.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--ac)">${VIEW === 'list' ? VI.grid : VI.list}</svg>`;
  b.title = VIEW === 'list' ? 'Ver em grade' : 'Ver em lista';
  b.setAttribute('aria-label', b.title);
  document.body.classList.toggle('vlist', VIEW === 'list');
}
function togView() {
  VIEW = VIEW === 'list' ? 'grid' : 'list';
  try {
    localStorage.setItem('view', VIEW);
  } catch {}
  viewUi();
  CC.clear();
  $('#grid').replaceChildren();
  render();
}
const vidSrc = g =>
  g && g.wallv ? encodeURI('file:///' + ((g.wallv.includes('/') && S.videoDir) || S.coversDir).replace(/\\/g, '/') + '/' + g.wallv) : '';
// Video em loop "infinito": dois players; perto do fim o segundo comeca do inicio por cima, com transicao suave.
// Leve: sem loop por quadro (usa timeupdate), pausa quando o app esta oculto/minimizado ou com jogo rodando.
const LVS = new Set();
function lvShouldRun(h) {
  if (document.hidden) return false;
  if (S && S.running && S.running.length) return false;
  if (h.classList.contains('bp-bgv')) {
    const bp = document.getElementById('bp');
    if (!bp || typeof BP_ON !== 'function' || !BP_ON()) return false;
    if (!/scr-(home|det)/.test(bp.className)) return false;
  } else if (!document.body.contains(h) || (typeof BP_ON === 'function' && BP_ON())) return false;
  return true;
}
function lvSync() {
  if (window.bgmSync)
    try {
      bgmSync();
    } catch {}
  for (const h of LVS) {
    const lv = h._lv;
    if (!lv) {
      LVS.delete(h);
      continue;
    }
    if (lvShouldRun(h)) lv.resume();
    else lv.pause();
  }
  document.body.classList.toggle(
    'bp-lv',
    [...LVS].some(h => h._lv && h.classList.contains('bp-bgv') && h.classList.contains('on') && lvShouldRun(h))
  );
  document.body.classList.toggle(
    'has-lv',
    [...LVS].some(h => h._lv && !h.classList.contains('bp-bgv') && document.body.contains(h))
  );
  const bp = document.getElementById('bp');
  if (bp)
    bp.classList.toggle(
      'has-lv',
      [...LVS].some(h => h._lv && h.classList.contains('bp-bgv'))
    );
}
document.addEventListener('visibilitychange', lvSync);
setInterval(lvSync, 2000);
// limite de quadros do wallpaper animado: o vídeo é desenhado num canvas no máximo N vezes por segundo (0 = sem limite)
const lvCap = () => {
  let c = 30;
  try {
    const x = localStorage.getItem('wvCap');
    if (x != null && x !== '') c = +x;
  } catch {}
  return [0, 15, 24, 30, 60].includes(c) ? c : 30;
};
function lvCapSet(c) {
  try {
    localStorage.setItem('wvCap', c);
  } catch {}
  for (const h of [...LVS]) {
    const l = h._lv;
    if (!l) continue;
    const src = l.src;
    l.stop();
    loopVid(h, src);
  }
}
function loopVid(host, src) {
  if (host._lv && host._lv.src === src) {
    lvSync();
    return;
  }
  if (host._lv) host._lv.stop();
  if (!src) return;
  const mk = () => {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.disablePictureInPicture = true;
    v.src = src;
    v.className = 'lvv';
    return v;
  };
  const A = mk(),
    B = mk();
  host.append(A, B);
  let cur = A,
    nxt = B,
    stopped = false,
    busy = false,
    tmr = 0,
    paused = false;
  A.style.opacity = 1;
  A.style.zIndex = 1;
  B.style.opacity = 0;
  B.style.zIndex = 2;
  A.onerror = () => {
    if (!stopped) {
      lv.stop();
      host.classList.add('lvfail');
    }
  };
  A.addEventListener('playing', () => host.classList.add('on'), { once: true });
  const swap = () => {
    if (stopped || paused || busy) return;
    const d = cur.duration;
    if (!d || !isFinite(d)) return;
    const X = Math.min(1.2, d / 3);
    busy = true;
    const old = cur,
      nw = nxt;
    nw.currentTime = 0;
    nw.style.transition = 'none';
    nw.style.opacity = 0;
    nw.style.zIndex = 2;
    old.style.zIndex = 1;
    nw.play()
      .then(() => {
        nw.style.transition = `opacity ${X}s linear`;
        nw.style.opacity = 1;
        setTimeout(
          () => {
            if (stopped) return;
            old.pause();
            old.style.opacity = 0;
            cur = nw;
            nxt = old;
            busy = false;
            arm();
          },
          X * 1000 + 60
        );
      })
      .catch(() => {
        busy = false;
      });
  };
  const arm = () => {
    clearTimeout(tmr);
    if (stopped || paused) return;
    const d = cur.duration;
    if (!d || !isFinite(d) || d <= 0.5) return;
    const X = Math.min(1.2, d / 3),
      left = d - cur.currentTime - X;
    tmr = setTimeout(swap, Math.max(0, left * 1000));
  };
  for (const v of [A, B])
    v.addEventListener('loadedmetadata', () => {
      if (v === cur) arm();
    });
  const cap = lvCap();
  let cv = null,
    dt = 0;
  if (cap) {
    host.classList.add('lvcap');
    cv = document.createElement('canvas');
    cv.className = 'lvc';
    host.append(cv);
    const ctx = cv.getContext('2d', { alpha: false });
    const draw = () => {
      if (stopped) return;
      dt = setTimeout(draw, 1000 / cap);
      if (paused) return;
      const W0 = host.clientWidth,
        H0 = host.clientHeight;
      if (!W0 || !H0) return;
      const k = Math.min(1, 1920 / W0),
        W = Math.round(W0 * k),
        H = Math.round(H0 * k);
      if (cv.width !== W || cv.height !== H) {
        cv.width = W;
        cv.height = H;
      }
      for (const v of [A, B].sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0))) {
        const al = +getComputedStyle(v).opacity;
        if (al <= 0 || v.readyState < 2 || !v.videoWidth) continue;
        const s = Math.max(W / v.videoWidth, H / v.videoHeight),
          dw = v.videoWidth * s,
          dh = v.videoHeight * s;
        ctx.globalAlpha = al;
        ctx.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
      ctx.globalAlpha = 1;
    };
    draw();
  }
  const lv = {
    src,
    stop() {
      stopped = true;
      clearTimeout(tmr);
      clearTimeout(dt);
      A.remove();
      B.remove();
      if (cv) cv.remove();
      host.classList.remove('on', 'lvcap');
      host._lv = null;
      LVS.delete(host);
    },
    pause() {
      if (paused) return;
      paused = true;
      clearTimeout(tmr);
      A.pause();
      B.pause();
    },
    resume() {
      if (stopped || (!paused && !cur.paused)) return;
      paused = false;
      cur
        .play()
        .then(arm)
        .catch(() => {});
    }
  };
  host._lv = lv;
  LVS.add(host);
  paused = true;
  lv.resume();
  lvSync();
}
const wallSrc = g =>
  g.wall
    ? encodeURI('file:///' + S.coversDir.replace(/\\/g, '/') + '/' + g.wall)
    : g.appid
      ? `https://cdn.akamai.steamstatic.com/steam/apps/${g.appid}/library_hero.jpg`
      : '';
const dpt = ts => new Date(ts * 1000).toLocaleDateString('pt-BR');
const BYL = () => $('#sort').value === 'bylist' && F.smart !== 'lists';
function groupsByList(l) {
  const ok = new Set(l.map(g => g.id)),
    by = new Map(l.map(g => [g.id, g])),
    used = new Set(),
    out = [];
  for (const L of [...S.lists].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt'))) {
    const gs = L.ids.filter(id => ok.has(id)).map(id => by.get(id));
    if (gs.length) {
      out.push({ id: L.id, name: L.name || 'Sem nome', games: gs });
      gs.forEach(g => used.add(g.id));
    }
  }
  return out;
}
function groupsByYear(l) {
  const by = new Map(),
    ad = (y, g) => {
      if (!by.has(y)) by.set(y, []);
      if (!by.get(y).includes(g)) by.get(y).push(g);
    };
  for (const g of l) {
    ad(g.finished ? String(new Date(g.finished * 1000).getFullYear()) : '', g);
    for (const r of g.replays || []) if (r) ad(String(new Date(r * 1000).getFullYear()), g);
  }
  return [...by.keys()]
    .sort((a, b) => (a === '' ? 1 : b === '' ? -1 : b - a))
    .map(y => ({ key: 'y' + (y || '0'), name: y ? `Finalizados em ${y}` : 'Finalizados sem data', games: by.get(y) }));
}
const BYY = () => FINS(F.status) && !BYL();
const lghH = x =>
  `<div class="lgh${x.id ? ' k' : ''}" ${x.id ? `data-lgf="${esc(x.id)}" role="button" tabindex="0" title="${F.list === x.id ? 'Mostrar todas as listas' : 'Mostrar só esta lista'}"` : ''}><b>${esc(x.name)}</b><em>${x.games.length}</em></div>`;
function lvHtml(l) {
  return BYL()
    ? groupsByList(l)
        .map(x => lghH(x) + x.games.map(lvRow).join(''))
        .join('')
    : l.map(lvRow).join('');
}
function lvRow(g) {
  const base = coverSrc(g),
    fb = FB[base],
    src = fb === 'none' ? '' : fb || base;
  return `<div class="lr${g.id === LSEL ? ' on' : ''}${SEL && SEL.has(g.id) ? ' sel' : ''}" tabindex="0" data-lid="${g.id}" title="${esc(g.name)}"><div class="lt${src ? '' : ' noimg'}">${src ? `<img src="${esc(src)}" loading="lazy" onerror="this.remove()" alt="">` : ''}</div><div class="ln"><b>${esc(g.name)}</b></div>${g.fav ? '<span class="lf">♥</span>' : ''}</div>`;
}
function rpHtml(g) {
  if (!g) return '<div class="rpe">Nenhum jogo nesse filtro.</div>';
  const ws = wallSrc(g),
    cv = coverSrc(g),
    run = anyRun(g),
    ins = grpOf(g) ? grpOf(g).some(memInst) : (S.inst || []).includes(g.id);
  const RI = p =>
    `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const RIC = {
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    mc: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.7V17c0 .6-.5 1-1.1 1.2C7.9 18.8 7 20.2 7 22"/><path d="M14 14.7V17c0 .6.5 1 1.1 1.2 1 .6 1.9 2 1.9 3.8"/><path d="M18 2H6v7a6 6 0 0 0 12 0z"/>',
    st: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
    rep: '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    fin: '<path d="M20 6 9 17l-5-5"/>'
  };

  const row = (k, v, ic) =>
    v
      ? `<div class="ri${ic === 'star' ? ' sc' : ''}" title="${k}"><i class="rii">${RI(RIC[ic]).replace('width="17" height="17"', 'width="22" height="22"')}</i><div class="rit">${ic === 'star' ? '' : `<span>${k}</span>`}<b>${v}</b></div></div>`
      : '';
  const t = secs(g),
    lg = logoSrc(g),
    ls = g.logoSize || 120,
    lx = g.logoX ?? 0,
    ly = g.logoY ?? 100,
    lh = !!g.logoHide,
    lgv = lg && !lh;
  return `<div class="wp">${vidSrc(g) ? '' : ws ? `<img class="wpi${g.wallFlip ? ' flip' : ''}" src="${esc(ws)}" alt="" onerror="rpFb(this)" data-cv="${esc(cv)}">` : cv ? `<img class="wpi blur" src="${esc(cv)}" alt="">` : ''}<div class="wpg"></div></div>
 <div class="rpc"><div class="rpt">${lgv ? `<h2 class="hl"><img class="rlogo" id="rlogo" src="${esc(lg)}" alt="${esc(g.name)}" style="${logoStyle(ls, lx, ly)}" onerror="this.parentElement.innerHTML=this.alt"></h2>` : `<h2>${esc(g.name)}</h2>`}<div class="rps">${g.score != null ? `<span class="pill rnt">Nota: <b style="color:${scC(g.score)}">${scF(g.score)}</b></span>` : ''}${g.platform ? `<span class="pill">${esc(dispP(canonP(g.platform)))}</span>` : ''}${g.released ? `<span class="pill">${dpt(g.released)}</span>` : ''}${(g.genres || []).map(x => `<span class="pill">${esc(x)}</span>`).join('')}</div></div>
 <div class="rpg">${row('Status', g.status ? `${esc(stN(g.status))}${stIco(g.status, 16)}` : '', 'st')}${row('Finalizado em', g.finished ? dpt(g.finished) : '', 'fin')}${row('Replays', (g.replays || []).length ? `<span title="${esc((g.replays || []).map(x => (x ? dpt(x) : 'sem data')).join(' · '))}">${g.replays.length}×</span>` : '', 'rep')}${row('Tempo de jogo', t ? fmt(t) : '', 'clock')}${row('Último jogo', g.last_played ? dpt(g.last_played) : '', 'hist')}</div>
 ${g.review ? `<p class="rpr">${esc(g.review)}</p>` : ''}
 <div class="rpb">${(() => {
   const lnch = (grpOf(g) || [g]).some(x => LAUNCH[x.id] > Date.now() - 60000),
     ok = grpOf(g) ? ins : g.appid || g.lkey ? ins : !!(g.exe || g.rom),
     rm = (grpOf(g) || [g]).find(x => S.running.includes(x.id));
   if (run && rm && (rm.exe || rm.proc))
     return `<button class="p stop" data-rp="stop"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>Parar</button>`;
   if (run || lnch) return `<button class="p playing" data-rp="play"><i class="rdot"></i>Jogando</button>`;
   if (!ok)
     return `<button class="p inst" data-rp="install"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>Instalar</button>`;
   return `<button class="p" data-rp="play"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>Jogar</button>`;
 })()}<button data-rp="edit">${RI('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>')}Editar</button>${(g.review || '').trim() ? `<button data-rp="rev"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/></svg>Ler review</button>` : ''}<button data-rp="fav" class="${g.fav ? 'on' : ''}"><svg width="17" height="17" viewBox="0 0 24 24" fill="${g.fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>${g.fav ? 'Favorito' : 'Favoritar'}</button><button data-rp="shots" title="Capturas de tela deste jogo"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>Capturas</button></div></div>${
   lg
     ? `<button type="button" class="lmb" id="lmb" title="Ajustes da logo" aria-label="Ajustes da logo" aria-expanded="${LMO}"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button><div class="lmn" id="lmn"${LMO ? '' : ' hidden'}><b>Logo</b>
<label>Tamanho<input type="range" id="lsz" min="40" max="260" step="5" value="${ls}"><em id="lszv">${ls}%</em></label>
<label>Altura<input type="range" id="lyz" min="-40" max="420" step="5" value="${ly}"><em id="lyzv">${ly}</em></label>
<label>Posição lateral<input type="range" id="lxz" min="0" max="100" step="1" value="${lx}"><em id="lxzv">${lx}%</em></label>
<label class="lck"><input type="checkbox" id="lhd"${lh ? ' checked' : ''}>Ocultar a logo (mostrar o nome)</label>
<label class="lck"><input type="checkbox" id="lfl"${g.wallFlip ? ' checked' : ''}>Inverter o papel de parede (espelhar)</label>
<button type="button" id="lrs">Restaurar padrão</button></div>`
     : ''
 }`;
}
const logoSrc = g => (g.logo ? encodeURI('file:///' + S.coversDir.replace(/\\/g, '/') + '/' + g.logo) : '');
const logoStyle = (s, x, y) =>
  `max-height:${Math.round((220 * s) / 100)}px;max-width:min(${Math.round((560 * s) / 100)}px,92%);position:relative;left:${x}%;transform:translateX(-${x}%);top:${-y}px`;
let LSZT = null,
  LMO = false;
function logoSave(g) {
  clearTimeout(LSZT);
  LSZT = setTimeout(() => api('save', { id: g.id, logoSize: g.logoSize, logoX: g.logoX, logoY: g.logoY, logoHide: !!g.logoHide }), 400);
}
function logoLive(g) {
  const im = $('#rlogo');
  if (im) im.style.cssText = logoStyle(g.logoSize || 120, g.logoX ?? 0, g.logoY ?? 100);
  $('#lszv').textContent = (g.logoSize || 120) + '%';
  $('#lyzv').textContent = g.logoY ?? 100;
  $('#lxzv').textContent = (g.logoX ?? 0) + '%';
}
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id !== 'lsz' && id !== 'lxz' && id !== 'lyz') return;
  const g = S.games.find(x => x.id === LSEL);
  if (!g) return;
  const v = +e.target.value;
  if (id === 'lsz') g.logoSize = v;
  else if (id === 'lxz') g.logoX = v;
  else g.logoY = v;
  logoLive(g);
  logoSave(g);
});
document.addEventListener('change', e => {
  if (e.target.id === 'lfl') {
    const g = S.games.find(x => x.id === LSEL);
    if (!g) return;
    g.wallFlip = e.target.checked;
    api('save', { id: g.id, wallFlip: g.wallFlip });
    document.querySelectorAll('#rp .wpi,#rp .lvh').forEach(x => x.classList.toggle('flip', g.wallFlip));
    RPH = rpHtml(g);
    return;
  }
  if (e.target.id !== 'lhd') return;
  const g = S.games.find(x => x.id === LSEL);
  if (!g) return;
  g.logoHide = e.target.checked;
  logoSave(g);
  LMO = true;
  lvPick(g.id);
});
document.addEventListener('click', e => {
  const g = S.games.find(x => x.id === LSEL);
  if (e.target.closest('#lmb')) {
    LMO = !LMO;
    $('#lmn').hidden = !LMO;
    $('#lmb').setAttribute('aria-expanded', LMO);
    return;
  }
  if (e.target.closest('#lrs') && g) {
    g.logoSize = 120;
    g.logoX = 0;
    g.logoY = 100;
    g.logoHide = false;
    logoSave(g);
    LMO = true;
    lvPick(g.id);
    return;
  }
  if (LMO && !e.target.closest('#lmn')) {
    LMO = false;
    const m = $('#lmn');
    if (m) m.hidden = true;
  }
});
function rpFb(i) {
  const c = i.dataset.cv;
  i.onerror = null;
  if (c) {
    i.src = c;
    i.classList.add('blur');
  } else i.remove();
}
let LVH = null,
  RPH = null,
  LVL = [];
function renderLv(l, grid) {
  if (!l.length) {
    grid.innerHTML = `<div class="empty">${S.games.length ? 'Nenhum jogo nesse filtro.' : 'Nada por aqui ainda. Importe da Steam em Configurações ou adicione um jogo.'}</div>`;
    return;
  }
  if (!l.some(g => g.id === LSEL)) LSEL = l[0].id;
  const html = lvHtml(l),
    ph = rpHtml(l.find(g => g.id === LSEL));
  LVL = l;
  let fresh = 0,
    lv = grid.querySelector('.lv'),
    rp = grid.querySelector('#rp');
  if (!lv || !rp) {
    grid.innerHTML = `<div class="lv" role="listbox" aria-label="Jogos"></div><div class="rp" id="rp"></div>`;
    lv = grid.querySelector('.lv');
    rp = $('#rp');
    LVH = RPH = null;
    fresh = 1;
  }
  const st = lv.scrollTop;
  if (html !== LVH) {
    lv.innerHTML = html;
    LVH = html;
    lv.scrollTop = st;
  }
  if (ph !== RPH) {
    rp.innerHTML = ph;
    RPH = ph;
  }
  if (fresh) {
    const on = lv.querySelector('.lr.on');
    if (on) on.scrollIntoView({ block: 'nearest' });
  }
}
function lvPick(id, kb) {
  LSEL = id;
  document.querySelectorAll('.lr').forEach(x => x.classList.toggle('on', x.dataset.lid === id));
  LVH = lvHtml(LVL);
  RPH = rpHtml(S.games.find(g => g.id === id));
  $('#rp').innerHTML = RPH;
  if (kb) {
    const e = document.querySelector(`.lr[data-lid="${id}"]`);
    if (e) {
      e.focus();
      e.scrollIntoView({ block: 'nearest' });
    }
  }
}
let DET = null,
  DETSIG = '',
  DETST = 0;
function openDet(id) {
  if (!S.games.some(g => g.id === id)) return;
  const g0 = $('#grid');
  if (!DET) DETST = g0.scrollTop;
  DET = id;
  LSEL = id;
  DETSIG = JSON.stringify([F.smart, F.sp, F.status, F.platform, F.genre, F.list, $('#q').value, INST, YR, FAV, VIEW]);
  CC.clear();
  g0.replaceChildren();
  render();
}
function closeDet() {
  if (!DET) return;
  const id = DET;
  DET = null;
  CC.clear();
  const g0 = $('#grid');
  g0.replaceChildren();
  g0.classList.remove('detw');
  renderIn();
  g0.scrollTop = DETST;
  const c = g0.querySelector(`.card[data-id="${id}"]`);
  if (c) c.focus({ preventScroll: true });
}
function renderDet(grid) {
  const g = S.games.find(x => x.id === DET);
  LSEL = DET;
  const ph = rpHtml(g);
  let rp = grid.querySelector('#rp');
  if (!rp || !grid.querySelector('.dback')) {
    grid.innerHTML = `<button type="button" class="dback" onclick="closeDet()" title="Voltar (Esc)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Voltar</button><div class="rp" id="rp"></div>`;
    rp = $('#rp');
    RPH = null;
  }
  if (ph !== RPH) {
    const keep = rp.querySelector('.lvh');
    rp.innerHTML = ph;
    RPH = ph;
    const wp = rp.querySelector('.wp'),
      vs = vidSrc(g);
    if (wp && vs) {
      const h = keep && keep._lv && keep._lv.src === vs ? keep : document.createElement('div');
      h.className = 'lvh' + (h.classList.contains('on') ? ' on' : '') + (g.wallFlip ? ' flip' : '');
      const gr = wp.querySelector('.wpg');
      wp.insertBefore(h, gr);
      loopVid(h, vs);
    } else if (keep && keep._lv) keep._lv.stop();
  }
}
function render() {
  const g0 = $('#grid'),
    st0 = g0.scrollTop;
  try {
    renderIn();
  } finally {
    if (g0.scrollTop !== st0) g0.scrollTop = st0;
  }
}
function renderIn() {
  if (window.SHDRAG) return;
  const sig = JSON.stringify([F.smart, F.sp, F.status, F.platform, F.genre, F.list, $('#q').value, INST, YR, FAV]);
  if (sig !== SELSIG) {
    SEL = null;
    SELSIG = sig;
  }
  side();
  const grid = $('#grid');
  if (DET) {
    const ds = JSON.stringify([F.smart, F.sp, F.status, F.platform, F.genre, F.list, $('#q').value, INST, YR, FAV, VIEW]);
    if (ds !== DETSIG || !S.games.some(g => g.id === DET)) {
      DET = null;
      CC.clear();
      grid.replaceChildren();
    }
  }
  grid.classList.toggle('detw', !!DET);
  if (DET) {
    grid.classList.remove('groups', 'bylist', 'lvw', 'prof');
    renderDet(grid);
    fbUi();
    return;
  }
  // perfil: qualquer busca ou filtro mexido na barra de cima volta para a biblioteca
  if (PROF && PROFSIG === null) PROFSIG = profSig();
  if (PROF && profSig() !== PROFSIG) {
    PROF = false;
    side();
  }
  grid.classList.toggle('prof', PROF);
  if (PROF) {
    grid.classList.remove('groups', 'bylist', 'lvw');
    renderProf(grid);
    fbUi();
    return;
  }
  const l = S.games.filter(filt).sort(SORT[$('#sort').value]);
  const ids = new Set(S.games.map(g => g.id));
  for (const k of CC.keys()) if (!k.startsWith('h:') && !ids.has(k.split('@')[0])) CC.delete(k);
  grid.classList.toggle('groups', F.smart === 'lists');
  grid.classList.toggle('bylist', BYL() || BYY());
  grid.classList.toggle('lvw', VIEW === 'list' && F.smart !== 'lists');
  if (F.smart === 'lists') renderGroups(grid);
  else if (VIEW === 'list') renderLv(l, grid);
  else if (!l.length && !t5on() && !shelfOn())
    grid.innerHTML = `<div class="empty">${S.games.length ? 'Nenhum jogo nesse filtro.' : 'Nada por aqui ainda. Importe da Steam em Configurações ou adicione um jogo.'}</div>`;
  else {
    // Favoritos: o Top 5 aparece em cima (o mesmo do perfil: mudar em um muda no outro)
    const T5 = t5on() ? top5() : [],
      lo = T5.length ? l.filter(g => !T5.includes(g.id)) : l;
    const gp = BYL() ? groupsByList(lo) : BYY() ? groupsByYear(lo) : null,
      seq = gp
        ? gp.flatMap(x => [{ hd: x }, ...x.games.map(g => ({ g, k: g.id + '@' + (x.id || x.key) }))])
        : lo.map(g => ({ g, k: g.id }));
    const els = seq.map(it => {
      if (it.hd) {
        const hk = 'h:' + (it.hd.id || it.hd.key),
          h = lghH(it.hd),
          o = CC.get(hk);
        if (o && o.h === h) return o.el;
        const t = document.createElement('template');
        t.innerHTML = h;
        const el = t.content.firstElementChild;
        el.classList.add('gh');
        CC.set(hk, { el, h });
        return el;
      }
      const g = it.g,
        h = card(g),
        o = CC.get(it.k);
      if (o && o.h === h) return o.el;
      const t = document.createElement('template');
      t.innerHTML = h;
      const el = t.content.firstElementChild;
      if (o) {
        const a = o.el.querySelector('.cv img'),
          b = el.querySelector('.cv img');
        if (a && b && a.getAttribute('src') === b.getAttribute('src')) b.replaceWith(a);
      }
      CC.set(it.k, { el, h });
      return el;
    });
    if (t5on()) {
      grid.style.setProperty('--t5w', cardW(grid.clientWidth - 44) + 'px');
      els.unshift(...t5Els(T5, lo.length));
    }
    if (shelfOn()) {
      const sh = shelfEls(lo.length, els.splice(0));
      els.push(...sh);
    }
    const cur = [...grid.children];
    if (cur.length !== els.length || cur.some((c, i) => c !== els[i])) {
      const st = grid.scrollTop;
      grid.replaceChildren(...els);
      grid.scrollTop = st;
    }
  }
  fbUi();
  if (!$('#fp').hidden) fpUi();
  yrBtn();
  if (!$('#yp').hidden) yrUi();
  qlUi(l);
  const n = $('#nl');
  if (n) n.focus();
}
// ---- Prateleiras (tela Instalados): fileiras de favoritos, recentes, por plataforma ou de uma lista ----
let SHV = [];
try {
  SHV = JSON.parse(localStorage.getItem('shelves')) || [];
} catch {}
SHV.forEach(x => {
  if (!x.id) x.id = x.t === 'inst' ? 'inst' : Math.random().toString(36).slice(2, 9);
});
const shelfOn = () => INST && !F.sp && !F.list && !FAV && F.smart === 'all';
const shelfSave = keep => {
  try {
    localStorage.setItem('shelves', JSON.stringify(SHV));
  } catch {}
  if (!keep)
    CC.forEach((v, k) => {
      if (k.startsWith('sh:')) CC.delete(k);
    });
  render();
};
const topOnly = g => !(GP[g.id] && GP[g.id] !== g.id) && !g.hidden && !g.cat;
// "Remover dos recentes": esconde até o jogo ser jogado de novo (last_played maior que a marca)
const recLP = g => Math.max(0, ...(grpOf(g) || [g]).map(x => x.last_played || 0));
const recOk = g => {
  const lp = recLP(g);
  return lp > 0 && lp > Math.max(0, ...(grpOf(g) || [g]).map(x => x.recHide || 0));
};
async function recHide(id) {
  const g = S.games.find(x => x.id === id);
  if (!g) return;
  const lp = recLP(g);
  for (const m of grpOf(g) || [g]) await api('save', { id: m.id, recHide: lp });
  await load();
}
window.recOk = recOk;
window.recHide = recHide;
function shelfData(sh) {
  let gs = [],
    t = '';
  if (sh.t === 'fav') {
    t = 'Favoritos';
    gs = S.games.filter(g => topOnly(g) && g.fav).sort(NC);
  } else if (sh.t === 'recent') {
    t = 'Jogados recentemente';
    gs = S.games
      .filter(g => topOnly(g) && recOk(g))
      .sort(
        (a, b) => Math.max(...(grpOf(b) || [b]).map(x => x.last_played || 0)) - Math.max(...(grpOf(a) || [a]).map(x => x.last_played || 0))
      )
      .slice(0, 30);
  } else if (sh.t === 'plat') {
    t = dispP(sh.v) || sh.v;
    gs = S.games.filter(g => topOnly(g) && (grpOf(g) || [g]).some(x => canonP(x.platform) === sh.v)).sort(NC);
  } else if (sh.t === 'list') {
    const L = (S.lists || []).find(l => l.id === sh.v);
    t = L ? L.name : 'Lista apagada';
    const ids = L ? L.ids : [];
    const seen = new Set();
    gs = ids
      .map(i => S.games.find(g => g.id === i))
      .filter(Boolean)
      .map(g => S.games.find(x => x.id === (GP[g.id] || g.id)) || g)
      .filter(g => !seen.has(g.id) && seen.add(g.id));
  }
  return { t, gs };
}
function shelfEls(nInst, instEls) {
  const out = [];
  const mk = (k, h) => {
    const o = CC.get(k);
    if (o && o.h === h) return o.el;
    const t = document.createElement('template');
    t.innerHTML = h;
    const el = t.content.firstElementChild;
    CC.set(k, { el, h });
    return el;
  };
  out.push(
    mk(
      'sh:add',
      '<div class="shadd"><button type="button" id="sh_add"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Adicionar prateleira</button></div>'
    )
  );
  const order = SHV.some(x => x.t === 'inst') ? SHV : [...SHV, { t: 'inst', id: 'inst' }];
  const grip =
    '<svg class="shf-g" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
  for (const sh of order) {
    if (sh.t === 'inst') {
      const sec = mk(
          'sh:inst',
          `<section class="shelf shf-inst" data-shid="inst"><div class="shf-h" title="Segure e arraste para mudar de lugar">${grip}<b>Instalados</b><span class="mu">${nInst}</span></div><div class="instg"></div></section>`
        ),
        ig = sec.querySelector('.instg'),
        cur = [...ig.children];
      if (cur.length !== instEls.length || cur.some((c, k) => c !== instEls[k])) ig.replaceChildren(...instEls);
      out.push(sec);
      continue;
    }
    const d = shelfData(sh),
      i = SHV.indexOf(sh);
    out.push(
      mk(
        'sh:' + sh.id,
        `<section class="shelf${sh.t === 'recent' ? ' shf-sm' : ''}" data-shid="${sh.id}"><div class="shf-h" title="Segure e arraste para mudar de lugar">${grip}<b>${esc(d.t)}</b><span class="mu">${d.gs.length}</span><span class="sp"></span><button type="button" class="shf-b" data-shs="-1" title="Voltar" aria-label="Rolar para a esquerda"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><button type="button" class="shf-b" data-shs="1" title="Avançar" aria-label="Rolar para a direita"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button><button type="button" class="shf-b" data-shx="${sh.id}" title="Remover prateleira" aria-label="Remover prateleira"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="shf-r">${d.gs.length ? d.gs.map(card).join('') : '<div class="mu shf-e">Nenhum jogo aqui ainda.</div>'}</div></section>`
      )
    );
  }
  return out;
}
// Arrastar para reordenar (prateleiras e o bloco Instalados): o bloco "levanta", segue o mouse e os outros deslizam
{
  let st = null;
  const G = () => $('#grid'),
    blocks = () => [...G().children].filter(c => c.dataset && c.dataset.shid);
  const flip = fn => {
    const its = blocks().filter(b => b !== st.blk),
      f = new Map(its.map(i => [i, i.getBoundingClientRect().top]));
    fn();
    its.forEach(i => {
      const dy = f.get(i) - i.getBoundingClientRect().top;
      if (dy)
        i.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  };
  const begin = (x, y) => {
    const b = st.blk,
      r = b.getBoundingClientRect(),
      g = b.cloneNode(true);
    g.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    Object.assign(g.style, {
      position: 'fixed',
      left: r.left + 'px',
      top: r.top + 'px',
      width: r.width + 'px',
      height: Math.min(r.height, 320) + 'px',
      overflow: 'hidden',
      margin: '0',
      zIndex: '300',
      pointerEvents: 'none',
      borderRadius: '14px',
      background: 'var(--bg)',
      boxShadow: '0 18px 50px #000a',
      transform: 'scale(1.015)',
      transition: 'transform .18s ease',
      WebkitMaskImage: r.height > 320 ? 'linear-gradient(#000 70%,transparent)' : ''
    });
    document.body.appendChild(g);
    window.SHDRAG = true;
    st.g = g;
    st.ox = x - r.left;
    st.oy = y - r.top;
    st.on = true;
    b.style.transition = 'opacity .18s';
    b.style.opacity = '.25';
    document.body.classList.add('shf-drag');
  };
  const move = e => {
    if (!st) return;
    if (!st.on) {
      if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < 6) return;
      begin(e.clientX, e.clientY);
    }
    st.g.style.left = e.clientX - st.ox + 'px';
    st.g.style.top = e.clientY - st.oy + 'px';
    const gr = G().getBoundingClientRect();
    cancelAnimationFrame(st.sc);
    const sp = e.clientY < gr.top + 60 ? -12 : e.clientY > gr.bottom - 60 ? 12 : 0;
    if (sp) {
      const loop = () => {
        G().scrollTop += sp;
        st && (st.sc = requestAnimationFrame(loop));
      };
      st.sc = requestAnimationFrame(loop);
    }
    const others = blocks().filter(b => b !== st.blk),
      pos = others.filter(b => {
        const r = b.getBoundingClientRect();
        return e.clientY > r.top + Math.min(r.height / 2, 140);
      }).length,
      ref = others[pos] || null;
    if (ref === st.blk.nextElementSibling && (ref || !st.blk.nextElementSibling)) return;
    if (!ref && st.blk === blocks()[blocks().length - 1]) return;
    flip(() => G().insertBefore(st.blk, ref));
  };
  const up = () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    if (!st) return;
    const s2 = st;
    st = null;
    cancelAnimationFrame(s2.sc);
    if (!s2.on) return;
    const r = s2.blk.getBoundingClientRect(),
      g = s2.g;
    g.style.transition = 'left .22s ease,top .22s ease,transform .22s ease,box-shadow .22s ease';
    g.style.left = r.left + 'px';
    g.style.top = r.top + 'px';
    g.style.transform = 'scale(1)';
    g.style.boxShadow = 'none';
    setTimeout(() => {
      g.remove();
      window.SHDRAG = false;
      s2.blk.style.opacity = '';
      document.body.classList.remove('shf-drag');
      const ids = blocks().map(b => b.dataset.shid);
      if (!SHV.some(x => x.t === 'inst')) SHV.push({ t: 'inst', id: 'inst' });
      SHV.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      shelfSave(true);
    }, 230);
  };
  $('#grid').addEventListener('pointerdown', e => {
    const h = e.target.closest('.shf-h');
    if (!h || e.button || st || e.target.closest('button')) return;
    const blk = h.closest('[data-shid]');
    if (!blk) return;
    st = { blk, x: e.clientX, y: e.clientY, on: false };
    e.preventDefault();
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
}
function shelfAdd() {
  const d = $('#shd2'),
    pls = [
      ...new Set(
        S.games
          .filter(g => !g.hidden && !g.cat)
          .map(g => canonP(g.platform))
          .filter(Boolean)
      )
    ].sort((a, b) => dispP(a).localeCompare(dispP(b)));
  $('#sh2_p').innerHTML = pls.map(p => `<option value="${esc(p)}">${esc(dispP(p))}</option>`).join('');
  $('#sh2_l').innerHTML =
    (S.lists || []).map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('') ||
    '<option value="">Nenhuma lista criada</option>';
  let T = 'fav';
  const ui = () => {
    d.querySelectorAll('[data-st2]').forEach(b => b.classList.toggle('on', b.dataset.st2 === T));
    $('#sh2_pw').hidden = T !== 'plat';
    $('#sh2_lw').hidden = T !== 'list';
  };
  ui();
  d.querySelector('.exo').onclick = e => {
    const b = e.target.closest('[data-st2]');
    if (b) {
      T = b.dataset.st2;
      ui();
    }
  };
  $('#sh2_ok').onclick = () => {
    const v = T === 'plat' ? $('#sh2_p').value : T === 'list' ? $('#sh2_l').value : '';
    if ((T === 'plat' || T === 'list') && !v) return;
    const ii = SHV.findIndex(x => x.t === 'inst');
    const n = { t: T, v, id: Math.random().toString(36).slice(2, 9) };
    if (ii >= 0) SHV.splice(ii, 0, n);
    else SHV.push(n);
    d.close();
    shelfSave();
  };
  d.showModal();
}
$('#grid').addEventListener(
  'click',
  e => {
    const a = e.target.closest('#sh_add');
    if (a) {
      shelfAdd();
      return;
    }
    const x = e.target.closest('[data-shx]');
    if (x) {
      SHV = SHV.filter(v => v.id !== x.dataset.shx);
      shelfSave();
      return;
    }
    const sc = e.target.closest('[data-shs]');
    if (sc) {
      const r = sc.closest('.shelf').querySelector('.shf-r');
      r.scrollBy({ left: +sc.dataset.shs * r.clientWidth * 0.85, behavior: 'smooth' });
    }
  },
  true
);
let SEL = null,
  SELSIG = '';

function qlUi(l) {
  const n = SEL ? SEL.size : l.length,
    show = !!SEL && F.smart !== 'lists' && n > 0;
  $('#ql').hidden = !show;
  if (show) $('#ql').textContent = SEL ? `+ Criar lista rápida (${SEL.size})` : '+ Criar lista rápida';
}
function selToggle(id, kb) {
  if (!SEL) SEL = new Set([id]);
  else {
    SEL.has(id) ? SEL.delete(id) : SEL.add(id);
    if (!SEL.size) SEL = null;
  }
  render();
  if (kb) {
    const el = document.querySelector(`.card[data-id="${id}"]`);
    el && el.focus();
  }
}
$('#ql').onclick = () => {
  const ids = SEL ? [...SEL] : S.games.filter(filt).map(g => g.id);
  if (ids.length) openListDraft(ids);
};
$('#grid').addEventListener('click', e => {
  const r = e.target.closest('.lr');
  if (r) {
    if (e.ctrlKey || e.metaKey) {
      selToggle(r.dataset.lid);
      return;
    }
    lvPick(r.dataset.lid);
    return;
  }
  const b = e.target.closest('[data-rp]');
  if (!b) return;
  const g = S.games.find(x => x.id === LSEL);
  if (!g) return;
  const a = b.dataset.rp;
  if (a === 'play') play(g.id);
  else if (a === 'install') {
    if (GM[g.id]) play(g.id);
    else installGame(g);
  } else if (a === 'stop') stopGame((grpOf(g) || [g]).find(x => S.running.includes(x.id)) || g);
  else if (a === 'edit') openG(g.id);
  else if (a === 'fav') api('save', { id: g.id, fav: !g.fav }).then(load);
  else if (a === 'shots') shotsOpen(g);
  else if (a === 'rev') {
    $('#rv_t').textContent = g.review || '';
    $('#rvd').showModal();
    $('#rv_t').scrollTop = 0;
  }
});
$('#grid').addEventListener('dblclick', e => {
  const r = e.target.closest('.lr');
  if (r) openG(r.dataset.lid);
});
$('#grid').addEventListener('keydown', e => {
  const r = e.target.closest('.lr');
  if (!r) return;
  if (e.key === 'Enter') {
    openG(r.dataset.lid);
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const s = e.key === 'ArrowDown' ? r.nextElementSibling : r.previousElementSibling;
    if (s && s.dataset.lid) lvPick(s.dataset.lid, 1);
  }
});
$('#grid').onclick = e => {
  const lf = e.target.closest('[data-lgf]');
  if (lf) {
    F.list = F.list === lf.dataset.lgf ? undefined : lf.dataset.lgf;
    render();
    return;
  }
  if (e.target.closest('.lv,.rp,.dback')) return;
  const gl = e.target.closest('[data-list]');
  if (gl) {
    openList(gl.dataset.list);
    return;
  }
  if (e.target.closest('#newg')) {
    openListDraft([]);
    return;
  }
  const fv = e.target.closest('[data-fav]');
  if (fv) {
    const g = S.games.find(x => x.id === fv.dataset.fav) || {};
    api('save', { id: g.id, fav: !g.fav }).then(load);
    return;
  }
  const hb = e.target.closest('[data-hide]');
  if (hb) {
    const g = S.games.find(x => x.id === hb.dataset.hide) || {};
    api('save', { id: g.id, hidden: !g.hidden }).then(load);
    return;
  }
  const p = e.target.closest('[data-play]');
  if (p) {
    play(p.dataset.play);
    return;
  }
  const c = e.target.closest('.card');
  if (!c) return;
  if (e.ctrlKey || e.metaKey) {
    selToggle(c.dataset.id);
    return;
  }
  openDet(c.dataset.id);
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && DET && !document.querySelector('dialog[open]') && $('#gcm').hidden && document.activeElement !== $('#q')) {
    e.preventDefault();
    closeDet();
  }
});
document.addEventListener('mouseup', e => {
  if (e.button === 3 && DET) {
    e.preventDefault();
    closeDet();
  }
});
$('#grid').onkeydown = e => {
  if (!e.target.matches('.card,.gcard')) return;
  const L = e.target.dataset.list,
    N = e.target.id === 'newg';
  if (e.key === 'Enter') {
    if (N) openListDraft([]);
    else L ? openList(L) : openDet(e.target.dataset.id);
  }
  if (e.key === ' ' && !L && !N) {
    e.preventDefault();
    selToggle(e.target.dataset.id, 1);
  }
};
function installGame(g) {
  if (g.appid || g.lkey || g.uri) {
    api('play', { id: g.id, install: 1 }).then(r => {
      if (r && r.error) note(r.error);
    });
    return;
  }
  openG(g.id);
  setTimeout(() => {
    if (typeof pickExe === 'function') pickExe();
  }, 250);
}
async function stopGame(g) {
  if (!(await confirmX(`Fechar "${g.name}"? O progresso que não foi salvo no jogo será perdido.`, 'Fechar o jogo'))) return;
  const b = document.querySelector('[data-rp=stop]');
  if (b) {
    b.disabled = true;
    b.lastChild.textContent = 'Fechando…';
  }
  const r = await api('stop', { id: g.id });
  if (r.error) note(r.error);
  delete LAUNCH[g.id];
  setTimeout(load, 800);
}
function grpPick(g, mode) {
  return new Promise(res => {
    const L = grpOf(g).filter(m => (mode === 'play' ? memInst(m) : true)),
      d = $('#gpd');
    $('#gp_t').textContent = mode === 'play' ? 'Jogar por qual plataforma?' : 'Instalar por qual plataforma?';
    $('#gp_s').textContent = g.name;
    $('#gp_rm').hidden = mode !== 'play';
    $('#gp_rmc').checked = false;
    $('#gp_l').innerHTML = L.map(m => {
      const P = canonP(m.platform || ''),
        k = BRAND[P] || (CONSOLES.some(c => c.n === P) ? CSLUG(P) : null);
      return `<button type="button" data-gp="${esc(m.id)}"><span class="gpi">${(k && ICO[k]) || ''}</span><span class="gpn"><b>${esc(dispP(P) || 'Sem plataforma')}</b><small>${memInst(m) ? 'Instalado' : 'Não instalado'}${secs1(m) ? ' · ' + fmt(secs1(m)) : ''}</small></span></button>`;
    }).join('');
    const done = v => {
      d.onclose = null;
      d.close();
      res(v);
    };
    $('#gp_l').onclick = e => {
      const b = e.target.closest('[data-gp]');
      if (b) done({ id: b.dataset.gp, remember: $('#gp_rmc').checked });
    };
    d.onclose = () => res(null);
    d.showModal();
  });
}
async function grpPlay(g) {
  const L = grpOf(g);
  if (!L) return null;
  const ins = L.filter(memInst);
  if (!ins.length) {
    const c = await grpPick(g, 'install');
    if (!c) return 'x';
    const m = L.find(x => x.id === c.id);
    installGame(m);
    return 'x';
  }
  if (ins.length === 1) return ins[0].id;
  let pref = '';
  try {
    pref = (JSON.parse(localStorage.getItem('grpPref')) || {})[g.id] || '';
  } catch {}
  if (pref && ins.some(x => x.id === pref)) return pref;
  const c = await grpPick(g, 'play');
  if (!c) return 'x';
  if (c.remember) {
    try {
      const m = JSON.parse(localStorage.getItem('grpPref')) || {};
      m[g.id] = c.id;
      localStorage.setItem('grpPref', JSON.stringify(m));
    } catch {}
  }
  return c.id;
}
const LAUNCH = {};
async function play(id, direct) {
  if (!direct && GM[id]) {
    const r = await grpPlay(S.games.find(x => x.id === id));
    if (!r || r === 'x') return;
    id = r;
  }
  const g = S.games.find(x => x.id === id),
    ok = g && ((S.inst || []).includes(id) || g.exe || g.appid || g.rom);
  if (ok && !S.running.includes(id)) {
    LAUNCH[id] = Date.now();
    render();
  }
  const r = await api('play', { id });
  if (r.error) {
    delete LAUNCH[id];
    note(r.error);
  }
  load();
  setTimeout(load, 62000);
}

const curG = () => S.games.find(x => x.id === cur) || G;
function setHM(p, s) {
  $('#' + p + '_h').value = Math.floor(s / 3600);
  $('#' + p + '_m').value = Math.floor((s % 3600) / 60);
}
const getHM = p => (+$('#' + p + '_h').value || 0) * 3600 + (+$('#' + p + '_m').value || 0) * 60;
function total() {
  const L = grpOf(G) || [];
  $('#tt').textContent = fmt(
    Math.max(0, (G.steam_min || 0) * 60 - (G.idle_s || 0)) + getHM('tk') + L.filter(m => m.id !== G.id).reduce((a, m) => a + secs1(m), 0)
  );
}
function tkGrp() {
  const L = (grpOf(G) || []).filter(m => m.id !== G.id);
  $('#tk_grp').innerHTML = L.map(m => {
    const t = secs1(m);
    return `<div class="tblk"><span class="tl">${esc(dispP(canonP(m.platform)) || 'Outro')}</span><div class="hm"><span class="hmb ro" title="Tempo jogado por este launcher"><b>${Math.floor(t / 3600)}</b><i>h</i></span><span class="hmb ro" title="Tempo jogado por este launcher"><b>${Math.floor((t % 3600) / 60)}</b><i>m</i></span></div></div>`;
  }).join('');
}
['tk_h', 'tk_m'].forEach(i => ($('#' + i).oninput = total));
document.querySelector('#d .tgrid').addEventListener('click', e => {
  const b = e.target.closest('[data-stp]');
  if (!b) return;
  e.preventDefault();
  const inp = b.closest('.hmb').querySelector('input'),
    mx = inp.max ? +inp.max : Infinity;
  inp.value = Math.max(0, Math.min(mx, (+inp.value || 0) + +b.dataset.stp));
  inp.dispatchEvent(new Event('input', { bubbles: true }));
});
function paintD() {
  const g = curG(),
    base = cur ? coverSrc(g) : '',
    fb = FB[base],
    src = fb === 'none' ? '' : fb || base;
  $('#d_cv').className = 'cv big' + (src || pendCover ? '' : ' noimg');
  $('#d_cv').dataset.i = (g.name || '?')[0];
  $('#d_cv').innerHTML = pendCover
    ? `<img src="${pendCover}" alt="">`
    : src
      ? `<img src="${esc(src)}" data-a="${g.appid || ''}" data-k="${esc(base)}" onerror="imgErr(this)" alt="">`
      : '';
  $('#f_sv').innerHTML = status ? `${stIco(status, 15)}${esc(stN(status))}` : '<span class="mu">Escolher</span>';
  rpUi();
  $('#f_hid').innerHTML = hid
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Reexibir jogo</span>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg><span>Ocultar</span>';
  $('#f_hid').classList.toggle('on', hid);
  $('#f_fav').innerHTML = favv
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg><span>Favorito</span>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg><span>Favoritar</span>';
  $('#f_fav').classList.toggle('on', favv);
  $('#f_lst').parentElement.hidden = !cur;
  $('#f_lsp').hidden = true;
  $('#f_fin').disabled = false;
  $('#del').hidden = !cur;
  exeUi();
  genreUi();
  dropHint();
}
function lspUi() {
  const ls = S.lists || [];
  $('#f_lsp').innerHTML =
    ls
      .map(
        l =>
          `<button type="button" data-flt="${esc(l.id)}"><span class="ck2">${(l.ids || []).includes(cur) ? '✓' : ''}</span>${esc(l.name)}</button>`
      )
      .join('') + `<button type="button" id="f_lnew"><span class="ck2">+</span>Nova lista</button>`;
}
function openG(id, pre) {
  const g = S.games.find(x => x.id === id) || pre || {};
  cur = g.id || null;
  G = g;
  status = g.status || '';
  REP = (g.replays || []).map(x => (x ? dstr(x) : ''));
  hid = !!g.hidden;
  catv = false;
  favv = !!g.fav;
  $('#d_title').textContent = cur ? 'Editar jogo' : 'Adicionar jogo';
  $('#f_name').value = g.name || '';
  $('#f_review').value = g.review ?? g.notes ?? '';
  $('#f_fin').value = g.finished ? dstr(g.finished) : '';
  $('#f_lp').value = g.last_played
    ? new Date(g.last_played * 1000)
        .toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        .replace(',', '')
    : '';
  $('#f_rel').value = g.released ? dstr(g.released) : '';
  $('#f_sn').value = g.sortname || '';
  $('#rel_why').textContent = g.released ? '' : g.rel_why || '';
  pendCover = pendCoverA = null;
  pendLogo = null;
  pendWall = null;
  pendLogoD = null;
  pendWallD = null;
  $('#look_msg').textContent = '';
  fillPl(g.platform ? canonP(g.platform) : '');
  $('#d_fam').hidden = !g.family;
  $('#f_genres').value = (g.genres || []).join(', ');
  $('#f_exe').value = g.exe || '';
  $('#f_proc').value = g.proc || '';
  $('#f_cwd').value = g.cwd || '';
  $('#f_rom').value = g.rom || '';
  $('#f_emu').value = g.emu || '';
  $('#f_args').value = g.args || '';
  $('#f_score').value = g.score ?? '';
  scPaint();
  $('#st_h').textContent = Math.floor((g.steam_min || 0) / 60);
  $('#st_m').textContent = (g.steam_min || 0) % 60;
  setHM('tk', (g.tracked_s || 0) + (g.manual_s || 0));
  orig = { tk: getHM('tk'), rel: $('#f_rel').value };
  tkGrp();
  paintWv();
  total();
  paintD();
  D.showModal();
}
D.onclick = async e => {
  const t = e.target;
  let b;
  if (t.closest('#f_hid')) {
    hid = !hid;
    return paintD();
  }
  if (t.closest('#f_fav')) {
    favv = !favv;
    return paintD();
  }
  if (t.closest('#f_lst')) {
    const P = $('#f_lsp');
    if (!P.hidden) {
      P.hidden = true;
      return;
    }
    lspUi();
    P.hidden = false;
    return;
  }
  const lt = t.closest('[data-flt]');
  if (lt) {
    await api('list_toggle', { list: lt.dataset.flt, game: cur });
    await load();
    lspUi();
    return;
  }
  if (t.closest('#f_lnew')) {
    $('#f_lsp').hidden = true;
    const n = await ask('Nova lista', 'Nome da lista', 'Ex.: Zerei em 2026');
    if (!n) return;
    await api('list_save', { name: n, ids: [cur] });
    await load();
    return;
  }
  if (!t.closest('#f_lsp')) $('#f_lsp').hidden = true;
  if ((b = t.closest('[data-s]'))) {
    status = b.dataset.s;
    if (FINS(status) && !$('#f_fin').value) $('#f_fin').value = new Date().toLocaleDateString('sv-SE');
    return paintD();
  }
  if ((b = t.closest('[data-l]'))) {
    await api('list_toggle', { list: b.dataset.l, game: cur });
    await load();
    return paintD();
  }
};
const linkedG = g => !!(g && (g.appid || g.lkey || g.exe));
async function sidePrune(p, exceptId) {
  if (!p || S.games.some(x => x.id !== exceptId && linkedG(x) && canonP(x.platform) === p)) return;
  if ((S.sidePlats || SIDE_DEF).includes(p)) {
    S.sidePlats = (S.sidePlats || SIDE_DEF).filter(x => x !== p);
    await api('side_set', { list: S.sidePlats });
  }
  if ((S.sideCons || []).includes(p)) {
    S.sideCons = S.sideCons.filter(x => x !== p);
    await api('side_set2', { list: S.sideCons });
  }
  if (F.sp === p) F = { smart: 'all' };
}
// Catalogado: tira a plataforma da barra lateral quando nao sobra nenhum jogo visivel dela
async function catPrune(p) {
  if ((S.sideCons || []).includes(p)) {
    S.sideCons = S.sideCons.filter(x => x !== p);
    await api('side_set2', { list: S.sideCons });
  }
  if (CATALOG.includes(p) && (S.sidePlats || SIDE_DEF).includes(p)) {
    S.sidePlats = (S.sidePlats || SIDE_DEF).filter(x => x !== p);
    await api('side_set', { list: S.sidePlats });
  }
  if (F.sp === p) F = { smart: 'all' };
}
async function sideEnsure(p, changed) {
  if (!p || !changed) return;
  if (CATALOG.includes(p)) {
    const l = S.sidePlats || SIDE_DEF;
    if (!l.includes(p)) {
      S.sidePlats = [...l, p];
      await api('side_set', { list: S.sidePlats });
    }
  } else if (CONSOLES.some(c => c.n === p)) {
    const l = S.sideCons || [];
    if (!l.includes(p)) {
      S.sideCons = [...l, p];
      await api('side_set2', { list: S.sideCons });
    }
  }
}
async function saveG() {
  const name = $('#f_name').value.trim();
  if (!name) return $('#f_name').focus();
  const sc = scParse();
  if (sc === false) {
    $('#f_score').focus();
    return note('A nota vai de 0 a 10 (ex.: 8 ou 9,5).');
  }
  const b = {
    id: cur,
    name,
    status,
    score: sc,
    replays: REP.filter(Boolean)
      .map(v => Math.floor(new Date(v + 'T12:00:00').getTime() / 1000))
      .sort((a, b) => a - b)
      .concat(REP.filter(x => !x).map(() => 0)),
    review: $('#f_review').value,
    platform: $('#f_platform').value.trim(),
    exe: $('#f_exe').value.trim(),
    genres: $('#f_genres')
      .value.split(',')
      .map(x => x.trim())
      .filter(Boolean),
    hidden: hid,
    cat: catv,
    fav: favv,
    proc: $('#f_proc').value.trim(),
    cwd: $('#f_cwd').value.trim(),
    rom: $('#f_rom').value.trim(),
    emu: $('#f_emu').value.trim(),
    args: $('#f_args').value.trim(),
    sortname: $('#f_sn').value.trim()
  };
  if ($('#f_rel').value !== orig.rel)
    b.released = $('#f_rel').value ? Math.floor(new Date($('#f_rel').value + 'T12:00:00').getTime() / 1000) : null;
  {
    const v = $('#f_fin').value;
    b.finished = v ? Math.floor(new Date(v + 'T12:00:00').getTime() / 1000) : null;
  }
  if (getHM('tk') !== orig.tk) {
    b.tracked_s = getHM('tk');
    b.manual_s = 0;
  }
  const prev = S.games.find(g => g.id === cur),
    pn = canonP(b.platform);
  const r = await api('save', b);
  if (b.cat && pn && !S.games.some(x => x.id !== (cur || r.id) && !x.cat && !x.hidden && canonP(x.platform) === pn)) await catPrune(pn);
  const lk = !!(b.exe || (prev && (prev.appid || prev.lkey)));
  if (lk && !b.cat) await sideEnsure(pn, true);
  else if (prev && linkedG(prev) && canonP(prev.platform) === pn) await sidePrune(pn, prev.id);
  if (prev && canonP(prev.platform) !== pn) await sidePrune(canonP(prev.platform), prev.id);
  if (pendCover) await api('cover_data', { id: r.id, data: pendCover, anim: pendCoverA });
  if (pendLogo) await api('logo_set', { id: r.id, url: pendLogo });
  if (pendWall) await api('wall_attach', { id: r.id, file: pendWall });
  if (pendLogoD) await api('img_local', { id: r.id, kind: 'logo', data: pendLogoD });
  if (pendWallD) await api('img_local', { id: r.id, kind: 'wall', data: pendWallD });
  pendWall = null;
  pendLogoD = null;
  pendWallD = null;
  pendLogo = null;
  pendCover = pendCoverA = null;
  const nl = NEWFORLIST && LDL && !cur,
    n5 = NEWFORT5 && !cur;
  NEWFORLIST = false;
  NEWFORT5 = false;
  D.close();
  if (n5) await api('top5_set', { ids: [...top5(), r.id].slice(0, 5) });
  if (nl) {
    if (LDL.id) await api('list_add', { id: LDL.id, ids: [r.id] });
    else if (!LDL.ids.includes(r.id)) LDL.ids.push(r.id);
  }
  await load();
  if (nl) listUi();
}

function paintWv() {
  const g = S.games.find(x => x.id === cur),
    b = $('#d_wvbtn');
  if (b) b.textContent = g && g.wallv ? 'Wallpaper animado ✓' : 'Wallpaper animado';
}
async function delG() {
  if (!(await confirmX('Excluir este jogo?', 'Excluir'))) return;
  const g = S.games.find(x => x.id === cur),
    p = g && canonP(g.platform);
  await api('delete', { id: cur });
  D.close();
  await sidePrune(p, cur);
  load();
}
function exeUi() {
  const v = $('#f_exe').value;
  $('#f_exeb').textContent = v ? 'Alterar .exe' : 'Adicionar .exe';
  $('#f_exeb').title = v
    ? 'Atual: ' + v + ($('#f_proc').value ? ' · processo: ' + $('#f_proc').value : '')
    : 'Escolha o .exe (ou .bat) do jogo para abrir e contar o tempo de jogo';
}
// Nome do jogo = pasta onde ele esta (pula pastas tecnicas como bin, Win64, Release)
function nameFromPath(p) {
  const parts = p.split(/[\\/]/).filter(Boolean),
    file = parts.pop() || '',
    skip =
      /^(bin|bin32|bin64|binaries|win32|win64|windows|windowsnoeditor|x64|x86|x86_64|release|debug|shipping|game|games|app|application|program|launcher|client|retail|final|build|data|content|main|exe)$/i;
  while (parts.length && (skip.test(parts[parts.length - 1]) || /^[a-z]:$/i.test(parts[parts.length - 1]))) parts.pop();
  const dir = parts[parts.length - 1];
  return (dir && !/^[a-z]:$/i.test(dir) ? dir : file.replace(/\.(exe|bat|cmd)$/i, '')).trim();
}

function introUi() {
  const c = S.config || {},
    m = c.intro || 'def';
  $('#g_intro').value = m;
  $('#g_irm').hidden = !c.introUrl;
  $('#g_ipk').textContent = c.introUrl ? 'Trocar vídeo…' : 'Escolher vídeo…';
  $('#g_imsg').textContent = c.introUrl
    ? 'Vídeo escolhido: ' + (c.introName || 'vídeo') + '. Toca inteiro; pula com A ou qualquer tecla.'
    : 'Pula com o botão A do controle ou qualquer tecla. O vídeo do PC toca inteiro, sem limite de tempo.';
}
$('#g_intro').onchange = async () => {
  const v = $('#g_intro').value;
  if (v === 'custom' && !(S.config || {}).introUrl) {
    const r = await api('intro_pick');
    if (r.error) note(r.error);
    await load();
    introUi();
    return;
  }
  const r = await api('intro_set', { mode: v });
  if (r.error) note(r.error);
  await load();
  introUi();
};
$('#g_ipk').onclick = async () => {
  const r = await api('intro_pick');
  if (r.error) note(r.error);
  await load();
  introUi();
};
$('#g_irm').onclick = async () => {
  await api('intro_clear');
  await load();
  introUi();
};
$('#g_ipv').onclick = () => {
  const m = $('#g_intro').value;
  window.rgIntro && rgIntro(m === 'off' ? 'def' : m);
};
const bpStart = () => {
  try {
    return localStorage.getItem('bpStart') === '1';
  } catch {
    return false;
  }
};
$('#g_bp').onchange = () => {
  try {
    localStorage.setItem('bpStart', $('#g_bp').checked ? '1' : '0');
  } catch {}
};
$('#g_auto').onchange = () => api('auto_refresh_set', { on: $('#g_auto').checked }).then(load);
$('#u_notif').onchange = () => api('upd_notify_set', { on: $('#u_notif').checked }).then(load);
$('#g_start').onchange = $('#g_min').onchange = () => api('startup_set', { on: $('#g_start').checked, min: $('#g_min').checked });

// ---- Emuladores (lista de emuladores, cada um com suas opcoes) ----
let EMUS = [],
  EMU_OPEN = null,
  EMT = null;
const EDI =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
const emuSync = () => {
  EMUS = JSON.parse(JSON.stringify(S.config.emus || []));
};
const emuOk = e => !!(e.exe && e.roms);
function emuRender() {
  const L = $('#emu_list');
  if (!EMUS.length) {
    L.innerHTML = '<div class="note">Nenhum emulador ainda. Clique em <b>+ Adicionar emulador</b> para começar.</div>';
    return;
  }
  L.innerHTML = EMUS.map(e => {
    const open = e.id === EMU_OPEN,
      chips = k =>
        (e[k] || [])
          .map(
            (v, i) =>
              `<span class="chp"><b>${esc(v)}</b><button type="button" data-ed="${k}:${i}" title="Editar" aria-label="Editar ${esc(v)}">${EDI}</button><button type="button" class="rm" data-rm="${k}:${i}" title="Remover" aria-label="Remover ${esc(v)}">×</button></span>`
          )
          .join('') + `<button type="button" class="chp add" data-add="${k}">+ Adicionar</button>`;
    return (
      `<div class="ec2${open ? ' open' : ''}" data-id="${esc(e.id)}"><div class="ech" role="button" tabindex="0" data-tg aria-expanded="${open}"><svg class="chv${open ? '' : ' c'}" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg><b>${esc(e.name)}</b><span class="mu"> · ${esc(dispP(e.platform))}</span><span class="sp"></span><span class="bdg${emuOk(e) ? ' ok' : ''}">${emuOk(e) ? 'Configurado' : 'Falta configurar'}</span></div>` +
      (open
        ? `<div class="ecb">
<div class="g2"><div><label>Nome</label><input data-f="name" value="${esc(e.name)}" spellcheck="false"></div><div><label>Plataforma</label><select data-f="platform">${CONSOLES.map(c => `<option value="${esc(c.n)}"${c.n === e.platform ? ' selected' : ''}>${esc(dispP(c.n))}</option>`).join('')}</select></div></div>
<label>Executável</label><div class="row"><input data-f="exe" value="${esc(e.exe)}" placeholder="Ex.: ...\\Emulador\\emulador.exe" spellcheck="false"><button type="button" data-pick="exe">Procurar</button></div>
<label>Pasta das ROMs</label><div class="row"><input data-f="roms" value="${esc(e.roms)}" placeholder="Ex.: ...\\Roms\\Console" spellcheck="false"><button type="button" data-pick="roms">Procurar</button></div>
<div class="g2 chg"><div><label>Comandos de inicialização</label><div class="row"><input data-f="flags" value="${esc((e.flags || []).join(' '))}" placeholder="Ex.: -batch -fullscreen" spellcheck="false"><select data-f="pos" title="Posição dos comandos"><option value="after"${e.pos !== 'before' ? ' selected' : ''}>Depois da ROM</option><option value="before"${e.pos === 'before' ? ' selected' : ''}>Antes da ROM</option></select></div></div><div><label>Formatos de ROM</label><div class="chips">${chips('exts')}</div></div></div>
<div class="acts"><button type="button" class="p" data-imp>Importar jogos</button><button type="button" class="dng" data-del>Remover emulador</button></div></div>`
        : '') +
      '</div>'
    );
  }).join('');
}
const emuPut = (e, f) => api('emu_save', { id: e.id, ...f });
$('#emu_new').onclick = async () => {
  const n = await ask('Novo emulador', 'Nome do emulador', 'Ex.: PCSX2', '');
  if (!n) return;
  const r = await api('emu_save', { name: n });
  await load();
  emuSync();
  EMU_OPEN = r.id;
  emuRender();
};
$('#emu_list').addEventListener('change', async ev => {
  const t = ev.target.closest('[data-f]');
  if (!t) return;
  const card = t.closest('.ec2'),
    e = EMUS.find(x => x.id === card.dataset.id);
  if (!e) return;
  const f = t.dataset.f;
  if (f === 'flags') {
    e.flags = t.value.match(/"[^"]*"|\S+/g) || [];
  } else if (f === 'pos') e.pos = t.value;
  else e[f] = t.value.trim() || (f === 'name' ? e.name : '');
  await emuPut(e, { [f]: f === 'flags' ? e.flags : t.value });
  await load();
  emuSync();
  emuRender();
});
$('#emu_list').addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.matches('[data-tg]')) ev.target.click();
});
$('#emu_list').addEventListener('click', async ev => {
  const card = ev.target.closest('.ec2');
  if (!card) return;
  const e = EMUS.find(x => x.id === card.dataset.id);
  if (!e) return;
  const b = ev.target.closest('button,[data-tg]');
  if (!b) return;
  if (b.matches('[data-tg]')) {
    EMU_OPEN = EMU_OPEN === e.id ? null : e.id;
    emuRender();
    const o = $('#emu_list .ec2.open');
    if (o) o.scrollIntoView({ block: 'nearest' });
    return;
  }
  if (b.dataset.pick) {
    const k = b.dataset.pick,
      r = k === 'exe' ? await api('pick') : await api('pick_dir', { start: e.roms });
    if (!r.path) return;
    e[k] = r.path;
    await emuPut(e, { [k]: r.path });
    await load();
    emuSync();
    emuRender();
    return;
  }
  if (b.dataset.del !== undefined) {
    if (!(await confirmX(`Remover o emulador "${e.name}"? Os jogos já importados continuam na biblioteca.`, 'Remover'))) return;
    await api('emu_del', { id: e.id });
    if (EMU_OPEN === e.id) EMU_OPEN = null;
    await load();
    emuSync();
    emuRender();
    return;
  }
  if (b.dataset.imp !== undefined) {
    $('#emu_msg').textContent = 'Procurando ROMs...';
    await api('emu_import', { id: e.id });
    clearInterval(EMT);
    let n = 0;
    EMT = setInterval(async () => {
      n++;
      await load();
      $('#emu_msg').textContent = S.msg || '';
      if (n > 2 && !S.config.emuBusy) {
        clearInterval(EMT);
        emuSync();
        emuRender();
      }
    }, 1500);
    return;
  }
  const chip = k =>
    k === 'exts'
      ? v =>
          '.' +
          v
            .trim()
            .toLowerCase()
            .replace(/^\.+/, '')
            .replace(/[^a-z0-9]/g, '')
      : v => v.trim();
  let k,
    i = null,
    mode;
  if (b.dataset.rm) {
    [k, i] = b.dataset.rm.split(':');
    mode = 'rm';
  } else if (b.dataset.ed) {
    [k, i] = b.dataset.ed.split(':');
    mode = 'ed';
  } else if (b.dataset.add) {
    k = b.dataset.add;
    mode = 'add';
  } else return;
  e[k] = e[k] || [];
  if (mode === 'rm') e[k].splice(+i, 1);
  else {
    const cur = mode === 'ed' ? e[k][+i] : '',
      v = await ask(
        k === 'exts' ? (mode === 'ed' ? 'Editar formato' : 'Adicionar formato') : mode === 'ed' ? 'Editar comando' : 'Adicionar comando',
        k === 'exts' ? 'Extensão do arquivo da ROM' : 'Comando de inicialização',
        k === 'exts' ? 'Ex.: .bin' : 'Ex.: -fullscreen',
        cur,
        k === 'exts' ? 'Só letras e números depois do ponto.' : 'Vai depois do caminho da ROM, na ordem da lista.'
      );
    if (v === null) return;
    const n = chip(k)(v);
    if (!n || n === '.') return;
    if (mode === 'ed') e[k][+i] = n;
    else e[k].push(n);
    e[k] = [...new Set(e[k])];
  }
  await emuPut(e, { [k]: e[k] });
  await load();
  emuSync();
  emuRender();
});
// ---- Executavel do jogo (Destino / Iniciar em / Opcoes) ----
const XD = $('#xd'),
  unq = v =>
    String(v || '')
      .trim()
      .replace(/^"+|"+$/g, '')
      .trim(),
  dirOf = p => {
    const i = Math.max(p.lastIndexOf('\\'), p.lastIndexOf('/'));
    return i > 0 ? p.slice(0, i + 1) : '';
  };
let XAUTO = '',
  XROM = '',
  XEMU = '';
const emuFor = () => {
  const L = S.config.emus || [],
    id = $('#f_emu').value,
    pl = canonP($('#f_platform').value);
  return L.find(e => e.id === id) || L.find(e => e.platform === pl && e.exe) || null;
};
const romName = p =>
  (p.split(/[\\/]/).pop() || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[\[(][^\])]*[\])]/g, ' ')
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
function xdUi() {
  $('#xd_pw').hidden = !/\.(bat|cmd)$/i.test(unq($('#xd_t').value));
}
function xdSet(p) {
  const prev = XAUTO;
  p = unq(p);
  $('#xd_t').value = p;
  const d = dirOf(p);
  if (!$('#xd_c').value.trim() || unq($('#xd_c').value) === prev) $('#xd_c').value = d;
  XAUTO = d;
  xdUi();
}
async function pickExe() {
  $('#xd_t').value = $('#f_exe').value;
  $('#xd_c').value = $('#f_cwd').value || dirOf($('#f_exe').value);
  XAUTO = dirOf($('#f_exe').value);
  $('#xd_a').value = $('#f_args').value;
  $('#xd_p').value = $('#f_proc').value;
  XROM = $('#f_rom').value;
  const EM = emuFor();
  XEMU = EM ? EM.id : '';
  $('#xd_rom').hidden = !EM;
  xdUi();
  $('#xd_rm').hidden = !$('#f_exe').value;
  XD.showModal();
  $('#xd_t').focus();
}
$('#xd_tb').onclick = async () => {
  const r = await api('pick');
  if (r.path) xdSet(r.path);
};
$('#xd_cb').onclick = async () => {
  const r = await api('pick_dir', { start: unq($('#xd_c').value) });
  if (r.path) {
    $('#xd_c').value = r.path.replace(/[\\/]*$/, '\\');
    XAUTO = '';
  }
};
$('#xd_rom').onclick = async () => {
  const r = await api('pick_rom', { id: XEMU });
  if (!r.path) return;
  XROM = r.path;
  const EM = (S.config.emus || []).find(e => e.id === XEMU) || {},
    fl = EM.flags || [];
  $('#xd_a').value =
    fl.length && EM.pos === 'before' ? fl.join(' ') + ` "${r.path}"` : `"${r.path}"` + (fl.length ? ' ' + fl.join(' ') : '');
  if (!$('#f_name').value.trim()) $('#f_name').value = romName(r.path);
};
$('#xd_t').oninput = xdUi;
$('#xd_t').onchange = () => xdSet($('#xd_t').value);
$('#xd_x').onclick = $('#xd_cancel').onclick = () => XD.close();
$('#xd_rm').onclick = () => {
  $('#f_rom').value = '';
  $('#f_emu').value = '';
  $('#f_exe').value = '';
  $('#f_cwd').value = '';
  $('#f_args').value = '';
  $('#f_proc').value = '';
  exeUi();
  XD.close();
};
$('#xd_ok').onclick = () => {
  const t = unq($('#xd_t').value);
  if (!t) return $('#xd_t').focus();
  $('#f_exe').value = t;
  $('#f_rom').value = XROM;
  $('#f_emu').value = XROM ? XEMU : $('#f_emu').value;
  $('#f_cwd').value = unq($('#xd_c').value);
  $('#f_args').value = $('#xd_a').value.trim();
  $('#f_proc').value = /\.(bat|cmd)$/i.test(t) ? $('#xd_p').value.trim() : '';
  if (!$('#f_name').value.trim()) $('#f_name').value = nameFromPath(t);
  exeUi();
  XD.close();
};
movable(XD, $('#xd_h'));

function toCover(src) {
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => {
      const c = document.createElement('canvas');
      c.width = 600;
      c.height = 900;
      const r = 2 / 3;
      let w = i.width,
        h = i.height,
        sx = 0,
        sy = 0;
      if (w / h > r) {
        const nw = h * r;
        sx = (w - nw) / 2;
        w = nw;
      } else {
        const nh = w / r;
        sy = (h - nh) / 2;
        h = nh;
      }
      c.getContext('2d').drawImage(i, sx, sy, w, h, 0, 0, 600, 900);
      ok(c.toDataURL('image/jpeg', 0.92));
    };
    i.onerror = no;
    i.src = src;
  });
}
async function setCover(d) {
  pendCover = pendCoverA = null;
  try {
    await api('cover_data', { id: cur, data: await toCover(d), anim: animOf(d) });
    await load();
    paintD();
  } catch {
    note('Não consegui usar essa imagem.');
  }
}
// ---- Wallpaper animado: tela dedicada (YouTube, vídeos salvos por jogo, do PC) ----
const wvHave = L => {
  const m = new Map();
  for (const x of L) if (x.vid && !m.has(x.vid)) m.set(x.vid, x);
  return m;
};
const wvResN = h => (h >= 4320 ? '8K' : h >= 2160 ? '4K' : h + 'p');
// menu de resoluções do vídeo (aparece ao clicar em Baixar)
const WVRM = document.createElement('div');
WVRM.id = 'wvrm';
WVRM.className = 'gcmx';
WVRM.hidden = true;
const WVD = $('#wvd');
WVD.appendChild(WVRM);
let WVS = { gen: 0, items: [], mine: [], dl: {}, pct: {} };
const fmtSz = b =>
  b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const vidOk = url =>
  new Promise(res => {
    const v = document.createElement('video');
    v.muted = true;
    v.preload = 'auto';
    const t = setTimeout(() => {
      v.removeAttribute('src');
      res(false);
    }, 9000);
    v.oncanplay = () => {
      clearTimeout(t);
      v.removeAttribute('src');
      res(true);
    };
    v.onerror = () => {
      clearTimeout(t);
      res(false);
    };
    v.src = url;
  });
const WVBAD =
  'Esse vídeo não pode ser reproduzido pelo app. Use MP4 (H.264), WebM ou MKV (VP9/H.264). Vídeos AVI, WMV, FLV ou em H.265/HEVC precisam ser convertidos antes (ex.: com o HandBrake).';
async function wvUse(file, url, quiet) {
  if (url && !(await vidOk(url))) {
    note(WVBAD);
    return false;
  }
  const r = await api('wv_use', { id: cur, file });
  if (r.error) {
    note(r.error);
    return false;
  }
  await load();
  paintWv();
  if (WVD.open) await wvMine();
  if (!quiet) $('#wv_i').textContent = 'Wallpaper animado definido.';
  return true;
}
async function wvOpen() {
  if (!cur) return note('Salve o jogo primeiro.');
  const g = S.games.find(x => x.id === cur);
  if (!g) return;
  WVS.gen++;
  $('#wv_q').value = g.wvQ || (g.sgname || g.name) + ' live wallpaper';
  $('#wv_i').textContent = '';
  $('#wv_cap').value = lvCap();
  if (!WVD.open) WVD.showModal();
  await wvMine();
  if (WVS.items.length && WVS.for === cur) wvList();
  else {
    WVS.items = [];
    $('#wv_res').innerHTML = '<div class="mue mu">Aperte Buscar para ver vídeos do YouTube.</div>';
    wvSearch();
  }
}
async function wvMine() {
  const r = await api('wv_list', { id: cur });
  WVS.mine = r.items || [];
  WVS.cur = r.cur || '';
  const M = $('#wv_mine');
  $('#wv_n').textContent = WVS.mine.length ? WVS.mine.length + (WVS.mine.length === 1 ? ' vídeo' : ' vídeos') : '';
  $('#wv_off').hidden = !WVS.cur;
  M.innerHTML = WVS.mine.length
    ? WVS.mine
        .map(
          x =>
            `<div class="wvc${x.file === WVS.cur ? ' on' : ''}" data-f="${esc(x.file)}"><video muted loop preload="metadata" src="${esc(x.url)}#t=1"></video>${x.file === WVS.cur ? '<span class="wvb">Em uso</span>' : ''}<div class="wvn" title="${esc(x.name)}">${esc(x.name)}</div><div class="wvs">${fmtSz(x.size)}</div><div class="wva"><button type="button" data-a="use"${x.file === WVS.cur ? ' disabled' : ''}>${x.file === WVS.cur ? 'Em uso' : 'Usar'}</button><button type="button" class="dl" data-a="del" title="Apagar o vídeo">Apagar</button></div></div>`
        )
        .join('')
    : '<div class="mu">Nenhum vídeo salvo ainda. Baixe do YouTube abaixo ou escolha do PC.</div>';
  if (WVS.items.length) wvList();
}
async function wvSearch() {
  const q = $('#wv_q').value.trim();
  if (!q) return;
  const gen = ++WVS.gen,
    g = S.games.find(x => x.id === cur);
  if (g) g.wvQ = q;
  $('#wv_i').textContent = 'Buscando no YouTube…';
  $('#wv_res').innerHTML = '<div class="mue mu">Buscando…</div>';
  const r = await api('bgm_search', { q });
  if (gen !== WVS.gen) return;
  $('#wv_i').textContent = '';
  if (r.error) {
    $('#wv_res').innerHTML = `<div class="mue mu">${esc(r.error)}</div>`;
    return;
  }
  WVS.items = r.items || [];
  WVS.for = cur;
  wvList();
}
function wvList() {
  const R = WVS.items;
  if (!R.length) {
    $('#wv_res').innerHTML = '<div class="mue mu">Nada encontrado. Tente outro nome.</div>';
    return;
  }
  const have = wvHave(WVS.mine);
  $('#wv_res').innerHTML = R.map(x => {
    const h = have.get(x.id),
      use = h && h.file === WVS.cur,
      dl = WVS.dl[x.id];
    return `<div class="mur" data-v="${esc(x.id)}"><img src="https://i.ytimg.com/vi/${esc(x.id)}/mqdefault.jpg" alt="" loading="lazy"><div class="mt"><b title="${esc(x.t)}">${esc(x.t)}</b><span>${esc(x.ch)}${x.d ? ' · ' + fmtDur(x.d) : ''}</span></div><div class="ma"><span class="pg">${dl ? (WVS.pct[x.id] != null && WVS.pct[x.id] >= 0 ? WVS.pct[x.id] + '%' : '…') : ''}</span>${dl ? `<button type="button" class="dlb" data-a="cancel" title="Clique para cancelar o download"><span class="t1">Baixando</span><span class="t2">Cancelar</span></button>` : use ? '<button type="button" class="mut" disabled>Em uso</button>' : h ? '<button type="button" data-a="use">Usar</button>' : '<button type="button" class="p" data-a="res">Baixar</button>'}</div></div>`;
  }).join('');
}
$('#wv_go').onclick = wvSearch;
$('#wv_q').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    wvSearch();
  }
};
$('#wv_res').onclick = async e => {
  const b = e.target.closest('button[data-a]');
  if (!b) return;
  const id = b.closest('.mur').dataset.v,
    x = WVS.items.find(i => i.id === id);
  if (!x) return;
  if (b.dataset.a === 'cancel') {
    api('yt_cancel', { key: 'wv:' + id });
    $('#wv_i').textContent = 'Download cancelado.';
    return;
  }
  if (b.dataset.a === 'res') {
    const t0 = b.textContent;
    b.disabled = true;
    b.textContent = 'Carregando…';
    const r = await api('wv_formats', { vid: id });
    b.disabled = false;
    b.textContent = t0;
    if (r.error) return note(r.error);
    if (!(r.items || []).length) return note('Esse vídeo não tem resoluções disponíveis.');
    WVRM.innerHTML =
      '<div class="mu" style="padding:6px 12px 4px;font-size:12px">Escolha a resolução</div>' +
      r.items
        .map(
          f =>
            `<button type="button" data-h="${f.h}" data-v="${esc(id)}"><b>${wvResN(f.h)}</b><span class="mu">${f.fps ? f.fps + ' fps' : ''}${f.codec ? ' · ' + esc(f.codec) : ''}${f.size ? ' · ~' + fmtSz(f.size) : ''}</span></button>`
        )
        .join('');
    WVRM.hidden = false;
    const rb = b.getBoundingClientRect(),
      dr = WVD.getBoundingClientRect();
    WVRM.style.left = Math.max(8, rb.right - dr.left - WVRM.offsetWidth) + 'px';
    WVRM.style.top = Math.min(rb.bottom - dr.top + 4, dr.height - WVRM.offsetHeight - 8) + 'px';
    return;
  }
  if (b.dataset.a === 'use') {
    const h = wvHave(WVS.mine).get(id);
    if (h) wvUse(h.file, h.url);
    return;
  }
  if (b.dataset.a === 'dl') {
    WVRM.hidden = true;
    const gid = cur;
    WVS.dl[id] = 1;
    WVS.pct[id] = null;
    wvList();
    const r = await api('wv_get', { id: gid, vid: id, name: x.t, h: b.dataset.h });
    delete WVS.dl[id];
    delete WVS.pct[id];
    if (r.canceled) {
      if (WVD.open) wvList();
      return;
    }
    if (r.error) {
      note(r.error);
      if (WVD.open) wvList();
      return;
    }
    if (cur !== gid || !WVD.open) return;
    await wvMine();
    const g = S.games.find(y => y.id === gid);
    const h = WVS.mine.find(m => m.file === r.file);
    if (g && !g.wallv && h) await wvUse(h.file, h.url, true);
    const g2 = S.games.find(y => y.id === gid);
    $('#wv_i').textContent =
      g2 && g2.wallv === r.file ? 'Vídeo baixado e definido como wallpaper.' : 'Vídeo baixado: está em "Seus vídeos".';
  }
};
$('#wv_mine').onclick = async e => {
  const b = e.target.closest('button[data-a]');
  if (!b) return;
  const f = b.closest('.wvc').dataset.f,
    x = WVS.mine.find(m => m.file === f);
  if (!x) return;
  if (b.dataset.a === 'use') return wvUse(x.file, x.url);
  if (b.dataset.a === 'del') {
    if (!(await confirmX(`Apagar o vídeo "${x.name}"? Ele sai da pasta do jogo.`, 'Apagar'))) return;
    const r = await api('wv_del', { id: cur, file: f });
    if (r.error) return note(r.error);
    await load();
    paintWv();
    await wvMine();
  }
};
$('#wv_mine').addEventListener('mouseover', e => {
  const c = e.target.closest('.wvc');
  if (!c) return;
  const v = c.querySelector('video');
  if (v && v.paused) v.play().catch(() => {});
});
$('#wv_mine').addEventListener('mouseout', e => {
  const c = e.target.closest('.wvc');
  if (!c || c.contains(e.relatedTarget)) return;
  const v = c.querySelector('video');
  if (v) v.pause();
});
$('#wv_off').onclick = async () => {
  await api('wv_off', { id: cur });
  await load();
  paintWv();
  await wvMine();
  $('#wv_i').textContent = 'Wallpaper animado desligado (o vídeo continua salvo).';
};
$('#wv_pc').onclick = async () => {
  const r = await api('wv_pick', { id: cur });
  if (r.error) return note(r.error);
  if (!r.ok) return;
  await wvMine();
  const h = WVS.mine.find(m => m.file === r.file);
  if (h) await wvUse(h.file, h.url);
};
$('#wv_cap').onchange = () => {
  lvCapSet(+$('#wv_cap').value);
};
WVRM.onclick = e => {
  const b = e.target.closest('button[data-h]');
  if (!b) return;
  WVRM.hidden = true;
  const fake = { closest: () => ({ dataset: { v: b.dataset.v } }), dataset: { a: 'dl', h: b.dataset.h } };
  $('#wv_res').onclick({ target: { closest: () => fake } });
};
WVD.addEventListener('mousedown', e => {
  if (!WVRM.hidden && !e.target.closest('#wvrm,[data-a=res]')) WVRM.hidden = true;
});
$('#wv_res').addEventListener(
  'scroll',
  () => {
    WVRM.hidden = true;
  },
  { passive: true }
);
$('#wv_dir').onclick = () => api('wv_folder', { id: cur });
WVD.addEventListener('close', () => {
  WVS.gen++;
  $('#wv_mine')
    .querySelectorAll('video')
    .forEach(v => {
      v.pause();
      v.removeAttribute('src');
      v.load();
    });
});
window.bridge &&
  bridge.onPad &&
  bridge.onPad(m => {
    if (m.t !== 'wv_prog') return;
    if (window.wvProgBP) wvProgBP(m);
    if (!WVD.open || !m.vid) return;
    WVS.pct[m.vid] = m.pct;
    const e = $('#wv_res').querySelector(`.mur[data-v="${CSS.escape(m.vid)}"] .pg`);
    if (e && m.pct != null && m.pct >= 0) e.textContent = m.pct + '%';
  });
// ---- Música de fundo (Big Picture) ----
const bgmSrc = g => (g && g.bgm ? encodeURI('file:///' + (S.musicDir || S.coversDir).replace(/\\/g, '/') + '/' + g.bgm) : '');
const bgmMaster = () => {
  let v = 50;
  try {
    const x = localStorage.getItem('bgmVol');
    if (x != null && x !== '') v = +x;
  } catch {}
  return Math.max(0, Math.min(100, isNaN(v) ? 50 : v));
};
const fmtDur = d =>
  d
    ? (d >= 3600 ? Math.floor(d / 3600) + ':' + String(Math.floor((d % 3600) / 60)).padStart(2, '0') : Math.floor(d / 60)) +
      ':' +
      String(d % 60).padStart(2, '0')
    : '';
// Player com loop natural: dois áudios; perto do fim o segundo começa do início com crossfade.
const BGM = (() => {
  const XF = 3;
  let T = null,
    W = null,
    WT = 0;
  // volume pelo Web Audio (GainNode): a rampa é calculada a cada amostra, sem os "degraus" de mudar el.volume
  // de 40 em 40 ms, que davam o estalo/crackle no início da música
  let AX = null;
  const ax = () => {
    if (!AX) AX = new AudioContext({ latencyHint: 'playback' });
    if (AX.state === 'suspended') AX.resume().catch(() => {});
    return AX;
  };
  const ramp = (el, to, ms, done) => {
    clearTimeout(el._rt);
    to = Math.max(0, Math.min(1, to));
    const g = el._g && el._g.gain;
    if (!g) {
      el.volume = to;
      if (done) el._rt = setTimeout(done, Math.max(0, ms));
      return;
    }
    const t = AX.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    if (ms <= 0) g.setValueAtTime(to, t);
    // curva suave (exponencial) para subir; descida linear até o zero
    else if (to > g.value) g.setTargetAtTime(to, t, ms / 1000 / 4);
    else g.linearRampToValueAtTime(to, t + ms / 1000);
    if (done) el._rt = setTimeout(done, Math.max(0, ms) + 30);
  };
  const lvl = tr => Math.pow((bgmMaster() / 100) * tr.v, 1.6);
  const mk = src => {
    const a = new Audio();
    a.preload = 'auto';
    a.src = src;
    try {
      const c = ax(),
        g = c.createGain();
      g.gain.value = 0;
      a._s = c.createMediaElementSource(a);
      a._s.connect(g);
      g.connect(c.destination);
      a._g = g;
      a.volume = 1;
    } catch {
      a.volume = 0;
    }
    return a;
  };
  function tick(tr) {
    if (T !== tr || tr.paused || tr.x) return;
    const a = tr.els[tr.i];
    if (!a.duration || !isFinite(a.duration)) return;
    const xf = Math.min(XF, a.duration / 4);
    if (a.duration - a.currentTime <= xf) {
      tr.x = 1;
      const n = tr.els[tr.i ^ 1];
      n.currentTime = 0;
      ramp(n, 0, 0);
      n.play().catch(() => {});
      ramp(n, lvl(tr), xf * 1000);
      ramp(a, 0, xf * 1000, () => {
        a.pause();
        tr.x = 0;
      });
      tr.i ^= 1;
    }
  }
  function start(src, v) {
    const tr = { src, v, i: 0, x: 0, paused: false, els: [mk(src), mk(src)] };
    tr.els.forEach(e => {
      e.addEventListener('timeupdate', () => tick(tr));
      e.addEventListener('ended', () => {
        if (T === tr && !tr.x) {
          e.currentTime = 0;
          e.play().catch(() => {});
        }
      });
    });
    T = tr;
    const a = tr.els[0];
    a.play()
      .then(() => {
        if (T === tr && !tr.paused) ramp(a, lvl(tr), 1500);
      })
      .catch(() => {});
  }
  function kill(tr, ms) {
    tr.els.forEach(e => {
      const end = () => {
        e.pause();
        e.removeAttribute('src');
        try {
          e.load();
        } catch {}
        try {
          e._s && e._s.disconnect();
          e._g && e._g.disconnect();
        } catch {}
      };
      if (!e.paused) ramp(e, 0, ms, end);
      else end();
    });
  }
  function stop(ms = 700) {
    if (!T) return;
    const tr = T;
    T = null;
    kill(tr, ms);
  }
  function setVol(v) {
    if (!T) return;
    if (v != null) T.v = v;
    if (!T.paused && !T.x) ramp(T.els[T.i], lvl(T), 250);
  }
  function pause() {
    if (!T || T.paused) return;
    const tr = T;
    tr.paused = true;
    tr.els.forEach(e => {
      if (!e.paused)
        ramp(e, 0, 400, () => {
          if (tr.paused) e.pause();
        });
    });
  }
  function resume() {
    if (!T || !T.paused) return;
    T.paused = false;
    T.x = 0;
    const a = T.els[T.i];
    a.play()
      .then(() => ramp(a, lvl(T), 800))
      .catch(() => {});
  }
  // want: muda de música com atraso (navegação rápida não fica trocando) — mesma música só ajusta volume
  function want(src, v, run) {
    clearTimeout(WT);
    W = src;
    if (!src) {
      WT = setTimeout(() => stop(), 250);
      return;
    }
    if (T && T.src === src) {
      setVol(v);
      run ? resume() : pause();
      return;
    }
    if (!run) {
      stop();
      return;
    }
    if (T) stop(500);
    WT = setTimeout(
      () => {
        if (W === src) start(src, v);
      },
      T ? 450 : 350
    );
  }
  return {
    want,
    stop,
    setVol,
    pause,
    resume,
    cur: () => T && T.src,
    playing: () => (T && !T.paused && T.els.some(e => !e.paused && e.currentTime > 0) ? T.src : null),
    dbg: () => T
  };
})();
window.BGM = BGM;
const MUD = $('#mud');
let MUS = { gen: 0, items: [], pv: null, pvA: null, dl: {} };
function muGame() {
  return S.games.find(x => x.id === cur);
}
function muPaint() {
  const g = muGame();
  if (!g) return;
  $('#mu_cur').textContent = g.bgm ? g.bgmName || 'Música escolhida' : 'Nenhuma música';
  $('#mu_rm').hidden = !g.bgm;
  $('#mu_play').hidden = !g.bgm;
  const vg = g.bgmVol ?? 100;
  $('#mu_vg').value = vg;
  $('#mu_vgt').textContent = vg + '%';
  $('#mu_vg').disabled = !g.bgm;
  const vm = bgmMaster();
  $('#mu_vm').value = vm;
  $('#mu_vmt').textContent = vm + '%';
  $('#mu_play').textContent = MUS.pv === 'cur' ? '■ Parar' : '▶ Ouvir';
  $('#d_mubtn') && ($('#d_mubtn').textContent = g.bgm ? 'Música de fundo ✓' : 'Música de fundo');
  $('#mu_res')
    .querySelectorAll('.mur')
    .forEach(r => {
      const id = r.dataset.v,
        b = r.querySelector('[data-a=pv]');
      if (b) {
        b.classList.toggle('dlb', !!MUS.dl[id]);
        if (MUS.dl[id]) b.innerHTML = '<span class="t1">Baixando</span><span class="t2">Cancelar</span>';
        else b.textContent = MUS.pv === id ? '■ Parar' : '▶ Ouvir';
        b.title = MUS.dl[id] ? 'Clique para cancelar o download' : '';
      }
      const u = r.querySelector('[data-a=use]');
      if (u) {
        u.textContent = g.bgmVid === id ? 'Em uso' : 'Usar';
        u.disabled = g.bgmVid === id || !!MUS.dl[id];
        u.classList.toggle('mut', g.bgmVid === id);
      }
    });
}
function muVol() {
  const g = muGame();
  return Math.pow((bgmMaster() / 100) * ((g && g.bgm ? (g.bgmVol ?? 100) : +$('#mu_vg').value || 100) / 100), 1.6);
}
function muStop() {
  if (MUS.pvA) {
    const a = MUS.pvA;
    MUS.pvA = null;
    a.pause();
    a.removeAttribute('src');
  }
  MUS.pv = null;
}
function muPlay(key, url) {
  muStop();
  BGM.stop(200);
  const a = new Audio(url);
  a.loop = true;
  a.volume = muVol();
  a.play().catch(() => note('Não consegui tocar esse áudio.'));
  MUS.pvA = a;
  MUS.pv = key;
}
function bgmOpen() {
  if (!cur) return note('Salve o jogo primeiro.');
  const g = muGame();
  if (!g) return;
  MUS.gen++;
  muStop();
  $('#mu_q').value = g.bgmQ || (g.sgname || g.name) + ' OST';
  $('#mu_i').textContent = '';
  muPaint();
  if (!MUD.open) MUD.showModal();
  $('#mu_q').focus();
  $('#mu_q').select();
  if (MUS.items.length && MUS.for === g.id) muList();
  else {
    MUS.items = [];
    $('#mu_res').innerHTML =
      '<div class="mue mu">Pesquise o nome do jogo + "OST" ou "soundtrack" e escolha uma música. Ela toca em loop no Big Picture quando o jogo estiver selecionado.</div>';
  }
}
async function muSearch() {
  const q = $('#mu_q').value.trim();
  if (!q) return;
  const gen = ++MUS.gen,
    g = muGame();
  if (g) g.bgmQ = q;
  $('#mu_i').textContent = 'Buscando no YouTube…';
  $('#mu_res').innerHTML = '<div class="mue mu">Buscando…</div>';
  const r = await api('bgm_search', { q });
  if (gen !== MUS.gen) return;
  if (r.error) {
    $('#mu_i').textContent = '';
    $('#mu_res').innerHTML = `<div class="mue mu">${esc(r.error)}</div>`;
    return;
  }
  MUS.items = r.items || [];
  MUS.for = cur;
  $('#mu_i').textContent = MUS.items.length + ' resultados';
  muList();
}
function muList() {
  const R = MUS.items;
  if (!R.length) {
    $('#mu_res').innerHTML = '<div class="mue mu">Nada encontrado. Tente outro nome.</div>';
    return;
  }
  $('#mu_res').innerHTML = R.map(
    x =>
      `<div class="mur" data-v="${esc(x.id)}"><img src="https://i.ytimg.com/vi/${esc(x.id)}/mqdefault.jpg" alt="" loading="lazy"><div class="mt"><b title="${esc(x.t)}">${esc(x.t)}</b><span>${esc(x.ch)}${x.d ? ' · ' + fmtDur(x.d) : ''}</span></div><div class="ma"><span class="pg"></span><button type="button" data-a="pv">▶ Ouvir</button><button type="button" class="p" data-a="use">Usar</button></div></div>`
  ).join('');
  muPaint();
}
async function muGet(id) {
  if (MUS.dl[id]) return MUS.dl[id];
  const row = () => $('#mu_res').querySelector(`.mur[data-v="${CSS.escape(id)}"]`);
  const p = api('bgm_get', { vid: id }).then(r => {
    delete MUS.dl[id];
    const e = row();
    if (e) e.querySelector('.pg').textContent = '';
    if (r.error) note(r.error);
    muPaint();
    return r.error || r.canceled ? null : r;
  });
  MUS.dl[id] = p;
  MUS.dlId = id;
  const e = row();
  if (e) e.querySelector('.pg').textContent = '…';
  muPaint();
  return p;
}
$('#mu_go').onclick = muSearch;
$('#mu_q').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    muSearch();
  }
};
$('#mu_res').onclick = async e => {
  const b = e.target.closest('button[data-a]');
  if (!b) return;
  const id = b.closest('.mur').dataset.v,
    x = MUS.items.find(i => i.id === id);
  if (!x) return;
  if (MUS.dl[id]) {
    api('yt_cancel', { key: 'bgm:' + id });
    $('#mu_i').textContent = 'Download cancelado.';
    return;
  }
  if (b.dataset.a === 'pv') {
    if (MUS.pv === id) {
      muStop();
      muPaint();
      return;
    }
    const r = await muGet(id);
    if (r && MUD.open) muPlay(id, r.url);
    muPaint();
    return;
  }
  if (b.dataset.a === 'use') {
    const g = muGame();
    if (!g) return;
    const r = await muGet(id);
    if (!r) return;
    const s = await api('bgm_set', { id: g.id, file: r.file, name: x.t, vid: id });
    if (s.error) return note(s.error);
    await load();
    muPaint();
    $('#mu_i').textContent = 'Música salva: toca no Big Picture.';
  }
};
$('#mu_pc').onclick = async () => {
  const g = muGame();
  if (!g) return;
  const r = await api('bgm_pick', { id: g.id });
  if (r.error) return note(r.error);
  if (r.ok) {
    muStop();
    await load();
    muPaint();
    $('#mu_i').textContent = 'Música salva: toca no Big Picture.';
  }
};
$('#mu_dir').onclick = () => api('bgm_folder', { id: cur });
$('#mu_rm').onclick = async () => {
  const g = muGame();
  if (!g) return;
  muStop();
  await api('bgm_clear', { id: g.id });
  await load();
  muPaint();
  $('#mu_i').textContent = 'Música removida.';
};
$('#mu_play').onclick = () => {
  const g = muGame();
  if (!g || !g.bgm) return;
  if (MUS.pv === 'cur') muStop();
  else muPlay('cur', bgmSrc(g));
  muPaint();
};
$('#mu_vg').oninput = () => {
  const g = muGame();
  const v = +$('#mu_vg').value;
  $('#mu_vgt').textContent = v + '%';
  if (g && g.bgm) {
    g.bgmVol = v;
    clearTimeout(MUS.vt);
    MUS.vt = setTimeout(() => api('bgm_vol', { id: g.id, v }), 400);
  }
  if (MUS.pvA) MUS.pvA.volume = muVol();
};
$('#mu_vm').oninput = () => {
  const v = +$('#mu_vm').value;
  $('#mu_vmt').textContent = v + '%';
  try {
    localStorage.setItem('bgmVol', v);
  } catch {}
  if (MUS.pvA) MUS.pvA.volume = muVol();
  BGM.setVol();
};
MUD.addEventListener('close', () => {
  muStop();
  MUS.gen++;
});
window.bridge &&
  bridge.onPad &&
  bridge.onPad(m => {
    if (m.t !== 'bgm_prog') return;
    if (window.bgmProgBP) bgmProgBP(m);
    if (!MUD.open) return;
    if (m.msg && m.pct == null) $('#mu_i').textContent = m.msg;
    const id = MUS.dlId,
      e = id && $('#mu_res').querySelector(`.mur[data-v="${CSS.escape(id)}"] .pg`);
    if (e && m.pct != null && m.pct >= 0) e.textContent = m.pct + '%';
  });
const SGD = $('#sgd');
let SGS = { gen: 0 };
async function sgdb(kind) {
  const g = cur ? curG() : { name: $('#f_name').value.trim() };
  if (!cur && !g.name) return note('Digite o nome do jogo primeiro.');
  SGS = {
    id: cur || 'novo',
    kind: kind === 'logo' ? 'logo' : kind === 'wall' ? 'wall' : 'cover',
    src: 'sgdb',
    page: 0,
    pages: null,
    total: null,
    more: false,
    n: 0,
    loading: 0,
    anim: kind === 'cover' || !kind ? !!SGS.anim : false,
    gen: SGS.gen + 1
  };
  $('#sg_t').textContent = SGS.kind === 'logo' ? 'Logos' : SGS.kind === 'wall' ? 'Wallpapers' : 'Capas';
  $('#sg_g').classList.toggle('logos', SGS.kind === 'logo');
  $('#sg_g').classList.toggle('walls', SGS.kind === 'wall');
  $('#sg_src').hidden = SGS.kind !== 'wall';
  $('#sg_ty').hidden = SGS.kind !== 'cover';
  tyUi($('#sg_ty'), SGS.anim);
  $('#sg_src')
    .querySelectorAll('[data-src]')
    .forEach(b => b.classList.toggle('on', b.dataset.src === SGS.src));
  {
    const k = SGS.kind;
    $('#sg_rmlogo').textContent = k === 'logo' ? 'Remover logo' : k === 'wall' ? 'Remover wallpaper' : 'Remover capa';
    $('#sg_rmlogo').hidden = !(k === 'cover'
      ? pendCover || g.cover
      : k === 'logo'
        ? pendLogo || pendLogoD || g.logo
        : pendWall || pendWallD || g.wall);
  }
  $('#sg_q').value = (SGS.kind === 'wall' && SGS.src === 'abyss' ? g.wpname : g.sgname) || g.name || '';
  $('#sg_g').innerHTML = '';
  $('#sg_i').textContent = 'Buscando...';
  SGD.showModal();
  wpMine();
  sgLoad(0);
}
// ---- wallpapers salvos do jogo: todo wallpaper escolhido fica na pasta do jogo para usar de novo ou apagar ----
let WPM = { items: [], cur: '' };
async function wpMine() {
  const box = $('#sg_mine');
  box.hidden = SGS.kind !== 'wall' || !cur;
  if (box.hidden) return;
  const id = cur,
    r = await api('wp_list', { id });
  if (id !== cur || SGS.kind !== 'wall' || !SGD.open) return;
  WPM = { items: r.items || [], cur: r.cur || '' };
  const n = WPM.items.length;
  $('#sg_mn').textContent = n ? n + (n === 1 ? ' salvo' : ' salvos') : '';
  $('#sg_mg').innerHTML = n
    ? WPM.items
        .map(x => {
          const on = x.file === WPM.cur;
          return `<div class="wvc${on ? ' on' : ''}" data-f="${esc(x.file)}"><img src="${esc(x.url)}" loading="lazy" decoding="async" alt="">${on ? '<span class="wvb">Em uso</span>' : ''}<div class="wvn" title="${esc(x.name)}">${esc(x.name)}</div><div class="wvs">${fmtSz(x.size)}</div><div class="wva"><button type="button" data-a="use"${on ? ' disabled' : ''}>${on ? 'Em uso' : 'Usar'}</button><button type="button" class="dl" data-a="del" title="Apagar o wallpaper">Apagar</button></div></div>`;
        })
        .join('')
    : '<div class="mu">Nenhum wallpaper salvo ainda. Todo wallpaper que você escolher fica guardado aqui.</div>';
}
$('#sg_mg').onclick = async e => {
  const b = e.target.closest('button[data-a]');
  if (!b) return;
  const f = b.closest('.wvc').dataset.f,
    x = WPM.items.find(m => m.file === f);
  if (!x || !cur) return;
  if (b.dataset.a === 'use') {
    const r = await api('wp_use', { id: cur, file: f });
    if (r.error) return note(r.error);
    pendWall = null;
    pendWallD = null;
    $('#sg_i').textContent = 'Wallpaper aplicado.';
    $('#sg_rmlogo').hidden = false;
  } else {
    const on = f === WPM.cur;
    if (!(await confirmX(`Apagar o wallpaper "${x.name}"? Ele sai da pasta do jogo${on ? ' e deixa de ser usado' : ''}.`, 'Apagar')))
      return;
    const r = await api('wp_del', { id: cur, file: f });
    if (r.error) return note(r.error);
    if (on) $('#sg_rmlogo').hidden = true;
  }
  await load();
  if (D.open && typeof paintD === 'function') paintD();
  wpMine();
};
$('#sg_dir').onclick = () => cur && api('wp_folder', { id: cur });
async function sgLoad(page) {
  if (page === 0 && !(SGS.kind === 'wall' && SGS.src === 'abyss')) {
    const gg = S.games.find(x => x.id === SGS.id),
      q = $('#sg_q').value.trim();
    if (gg) {
      if (q && nz(q) !== nz(gg.name)) gg.sgname = q;
      else delete gg.sgname;
    }
  }
  const gen = SGS.gen,
    all = false;
  SGS.page = page;
  SGS.n = 0;
  SGS.loading = 1;
  $('#sg_g').innerHTML = '';
  $('#sg_g').scrollTop = 0;
  sgUi();
  for (let p = page; ; p++) {
    const r =
      SGS.kind === 'wall' && SGS.src === 'abyss'
        ? await api('abyss', { id: SGS.id, page: p, q: $('#sg_q').value.trim() })
        : await api('sgdb', {
            id: SGS.id,
            page: p,
            q: $('#sg_q').value.trim(),
            kind: SGS.kind === 'wall' ? 'hero' : SGS.kind,
            anim: SGS.kind === 'cover' && SGS.anim
          });
    if (gen !== SGS.gen) return;
    if (r.error) {
      SGS.loading = 0;
      $('#sg_i').textContent = r.error;
      return;
    }
    $('#sg_g').insertAdjacentHTML(
      'beforeend',
      (r.items || []).map(x => sgThumb(x, SGS.kind === 'logo' ? 'Logo' : SGS.kind === 'wall' ? 'Wallpaper' : 'Capa')).join('')
    );
    SGS.n += (r.items || []).length;
    SGS.pages = r.pages;
    SGS.total = r.total;
    SGS.more = r.more;
    sgUi();
    if (!all || !r.more) break;
  }
  SGS.loading = 0;
  sgUi();
  if (!SGS.n)
    $('#sg_i').textContent =
      SGS.kind === 'wall'
        ? 'Nenhum wallpaper encontrado. Tente outro nome ou a outra fonte.'
        : SGS.kind === 'logo'
          ? 'Nenhum logo encontrado para esse jogo.'
          : 'Nenhuma capa encontrada para esse jogo.';
}
function sgUi() {
  const all = false,
    t = SGS.total,
    nm = SGS.kind === 'logo' ? 'logos' : SGS.kind === 'wall' ? 'wallpapers' : 'capas';
  if (SGS.n || t === 0)
    $('#sg_i').textContent = t != null ? (all && SGS.loading ? `${SGS.n} de ${t} ${nm} · carregando...` : `${t} ${nm}`) : `${SGS.n} ${nm}`;
  $('#sg_prev').hidden = $('#sg_next').hidden = $('#sg_p').hidden = all;
  $('#sg_prev').disabled = SGS.page === 0 || !!SGS.loading;
  $('#sg_next').disabled = !SGS.more || !!SGS.loading;
  $('#sg_p').textContent = 'Página ' + (SGS.page + 1) + (SGS.pages ? ' de ' + SGS.pages : '');
}
$('#sg_prev').onclick = () => {
  SGS.gen++;
  sgLoad(SGS.page - 1);
};
$('#sg_next').onclick = () => {
  SGS.gen++;
  sgLoad(SGS.page + 1);
};
SGD.addEventListener('close', () => {
  SGS.gen++;
});
$('#sg_src').onclick = e => {
  const b = e.target.closest('[data-src]');
  if (!b || b.dataset.src === SGS.src) return;
  if (b.dataset.src === 'google') {
    SGS.gen++;
    SGD.close();
    wallDlg();
    return;
  }
  SGS.src = b.dataset.src;
  const g = cur ? curG() : {};
  $('#sg_src')
    .querySelectorAll('[data-src]')
    .forEach(x => x.classList.toggle('on', x === b));
  $('#sg_q').value = (SGS.src === 'abyss' ? g.wpname : g.sgname) || g.name || $('#sg_q').value;
  SGS.gen++;
  sgLoad(0);
};
$('#sg_g').onclick = async e => {
  const i = e.target.closest('[data-u]');
  if (!i) return;
  if (SGS.kind === 'wall') {
    $('#sg_i').textContent = 'Baixando o wallpaper...';
    const r = await api('wall_url', { id: SGS.id, url: i.dataset.u });
    if (r.error) {
      $('#sg_i').textContent = r.error;
      return;
    }
    // continua na tela: dá para trocar de novo na hora se escolheu errado
    if (r.tmp) {
      pendWall = r.tmp;
      $('#look_msg').textContent = 'Wallpaper escolhido: será aplicado ao salvar.';
      $('#sg_i').textContent = 'Wallpaper escolhido: será aplicado ao salvar.';
    } else $('#sg_i').textContent = 'Wallpaper aplicado. Pode escolher outro se quiser.';
    $('#sg_rmlogo').hidden = false;
    await load();
    if (D.open && typeof paintD === 'function') paintD();
    wpMine();
    return;
  }
  if (SGS.kind === 'logo' && SGS.id === 'novo') {
    pendLogo = i.dataset.u;
    SGS.gen++;
    SGD.close();
    $('#look_msg').textContent = 'Logo escolhida: será aplicada ao salvar.';
    return;
  }
  if (SGS.kind === 'logo') {
    $('#sg_i').textContent = 'Aplicando logo...';
    const r = await api('logo_set', { id: SGS.id, url: i.dataset.u });
    if (r.error) {
      $('#sg_i').textContent = r.error;
      return;
    }
    SGS.gen++;
    SGD.close();
    await load();
    return;
  }
  $('#sg_i').textContent = 'Aplicando capa...';
  const r = await api('fetch_img', { url: i.dataset.u });
  if (r.error) {
    $('#sg_i').textContent = r.error;
    return;
  }
  SGS.gen++;
  SGD.close();
  await applyCover(r.data);
};
$('#sg_g').onkeydown = e => {
  if (e.key === 'Enter' && e.target.dataset.u) e.target.click();
};
async function relGet() {
  const r = await api('reldate', { id: cur, name: $('#f_name').value, platform: $('#f_platform').value });
  if (r.error) return note(r.error);
  $('#f_rel').value = dstr(r.released);
  $('#rel_why').textContent = 'Fonte: ' + r.from;
}
function placePop(p, b) {
  const r = b.getBoundingClientRect(),
    w = p.offsetWidth || 290;
  p.style.right = 'auto';
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  p.style.top = r.bottom + 6 + 'px';
}
function exclUi() {
  const e = $('#ex_l');
  if (!e) return;
  const L = S.exclP || [];
  e.innerHTML = L.length
    ? L.map(
        n =>
          `<label class="ck exr"><input type="checkbox" checked data-ex="${esc(n)}"><span class="exi">${ICO[PKEY(n)] || ICO.all}</span>${esc(dispP(n))}</label>`
      ).join('')
    : '<p class="mu">Nada na lista de exclusão.</p>';
}
$('#ex_l').onchange = async e => {
  const c = e.target.closest('[data-ex]');
  if (!c || c.checked) return;
  const n = c.dataset.ex;
  await api('excl_set', { list: (S.exclP || []).filter(x => x !== n) });
  await load();
  exclUi();
};
// ---- Atalhos (formato de acelerador do Electron: "Ctrl+Shift+F12") ----
const KDEF = { bp: 'F11', shot: 'F9', ovl: 'F10' };
const KINFO = [
  ['bp', 'Abrir e fechar o Big Picture', 'Com o Registrando Games em primeiro plano'],
  ['shot', 'Capturar a tela', 'Salva um print do jogo aberto'],
  ['ovl', 'Sobreposição do jogo', 'Com o jogo na frente, na tela principal: capturas e encerrar o jogo']
];
function accFromEvent(e) {
  const c = e.code || '';
  let k = '';
  if (/^Key[A-Z]$/.test(c)) k = c.slice(3);
  else if (/^Digit\d$/.test(c)) k = c.slice(5);
  else if (/^F([1-9]|1\d|2[0-4])$/.test(c)) k = c;
  else if (/^Numpad\d$/.test(c)) k = 'num' + c.slice(6);
  else
    k =
      {
        Tab: 'Tab',
        Space: 'Space',
        Enter: 'Enter',
        Backspace: 'Backspace',
        Insert: 'Insert',
        Delete: 'Delete',
        Home: 'Home',
        End: 'End',
        PageUp: 'PageUp',
        PageDown: 'PageDown',
        PrintScreen: 'PrintScreen',
        ArrowUp: 'Up',
        ArrowDown: 'Down',
        ArrowLeft: 'Left',
        ArrowRight: 'Right',
        Backquote: '`',
        Minus: '-',
        Equal: '=',
        BracketLeft: '[',
        BracketRight: ']',
        Semicolon: ';',
        Quote: "'",
        Comma: ',',
        Period: '.',
        Slash: '/',
        Backslash: '\\',
        NumpadAdd: 'numadd',
        NumpadSubtract: 'numsub',
        NumpadMultiply: 'nummult',
        NumpadDivide: 'numdiv',
        ScrollLock: 'Scrolllock'
      }[c] || '';
  if (!k) return '';
  return [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super', k].filter(Boolean).join('+');
}
const accMatch = (e, acc) => !!acc && accFromEvent(e) === acc;
window.accMatch = accMatch;
const kyLab = a =>
  String(a || '—')
    .replace(/\bnum/, 'Num ')
    .replace('PrintScreen', 'Print Screen')
    .replace('Super', 'Win');
let KREC = null;
// ---- Combinações no controle ----
const PKDEF = { ovl: ['guide'], shot: ['rightStick', 'rt'] };
const PKINFO = [
  ['ovl', 'Sobreposição do jogo', 'Abre e fecha a sobreposição com o jogo na frente'],
  ['shot', 'Capturar a tela', 'Tira um print do jogo na frente']
];
const PKOK = [
  'guide',
  'south',
  'east',
  'west',
  'north',
  'leftShoulder',
  'rightShoulder',
  'lt',
  'rt',
  'back',
  'start',
  'leftStick',
  'rightStick',
  'dpadUp',
  'dpadDown',
  'dpadLeft',
  'dpadRight',
  'misc1',
  'touchpad'
];
let PSTY = 'xbox',
  PREC = null;
const PLAB = {
  xbox: {
    south: 'A',
    east: 'B',
    west: 'X',
    north: 'Y',
    leftShoulder: 'LB',
    rightShoulder: 'RB',
    lt: 'LT',
    rt: 'RT',
    back: 'View',
    start: 'Start',
    leftStick: 'LS',
    rightStick: 'RS',
    misc1: 'Share',
    guide: 'Xbox'
  },
  ps: {
    south: '✕',
    east: '○',
    west: '□',
    north: '△',
    leftShoulder: 'L1',
    rightShoulder: 'R1',
    lt: 'L2',
    rt: 'R2',
    back: 'Share',
    start: 'Options',
    leftStick: 'L3',
    rightStick: 'R3',
    touchpad: 'Touchpad',
    misc1: 'Mic',
    guide: 'PS'
  },
  nin: {
    south: 'B',
    east: 'A',
    west: 'Y',
    north: 'X',
    leftShoulder: 'L',
    rightShoulder: 'R',
    lt: 'ZL',
    rt: 'ZR',
    back: '−',
    start: '+',
    leftStick: 'LS',
    rightStick: 'RS',
    misc1: 'Captura',
    guide: 'Home'
  }
};
const DPL = { dpadUp: '↑', dpadDown: '↓', dpadLeft: '←', dpadRight: '→' };
const pLab = b => DPL[b] || (PLAB[PSTY] || PLAB.xbox)[b] || b;
const comboTxt = c => (c || []).map(pLab).join(' + ') || '—';
async function padStyle() {
  try {
    const r = await api('pad_info');
    const p = ((r && r.pads) || [])[0];
    if (!p) return;
    const t = String(p.type || '').toLowerCase(),
      s = String(p.south || '').toLowerCase();
    PSTY =
      /ps3|ps4|ps5|dualshock|dualsense|playstation/.test(t) || s === 'cross'
        ? 'ps'
        : /nintendo|switch|joycon/.test(t) || s === 'b'
          ? 'nin'
          : 'xbox';
  } catch {}
}
function padKeysUi() {
  const K = { ...PKDEF, ...(S.padKeys || {}) };
  $('#kp_l').innerHTML = PKINFO.map(
    ([k, n, d]) =>
      `<div class="kyr"><div class="kn">${n}<small>${d}</small></div><button type="button" class="kyb${PREC && PREC.k === k ? ' rec' : ''}" data-kp="${k}">${PREC && PREC.k === k ? (PREC.max.length ? esc(comboTxt(PREC.max)) + '…' : 'Segure os botões…') : esc(comboTxt(K[k]))}</button><button type="button" data-kpd="${k}" title="Voltar para ${esc(comboTxt(PKDEF[k]))}"${JSON.stringify(K[k]) === JSON.stringify(PKDEF[k]) ? ' disabled' : ''}>Padrão</button></div>`
  ).join('');
}
async function padRec(k) {
  if (PREC) {
    PREC = null;
    window.PADREC = false;
    api('pad_rec', { on: false });
  } else {
    await padStyle();
    PREC = { k, held: new Set(), max: [] };
    window.PADREC = true;
    api('pad_rec', { on: true });
  }
  padKeysUi();
  $('#ky_msg').textContent = PREC ? 'Segure os botões juntos no controle e solte. Clique de novo para cancelar.' : '';
}
async function padSave(k, c, msg) {
  const K = { ...PKDEF, ...(S.padKeys || {}) };
  K[k] = c;
  await api('pad_keys', { keys: K });
  await load();
  padKeysUi();
  $('#ky_msg').textContent = msg || '';
}
$('#kp_l').onclick = e => {
  const b = e.target.closest('[data-kp]'),
    d = e.target.closest('[data-kpd]');
  if (d) {
    padSave(d.dataset.kpd, PKDEF[d.dataset.kpd], 'Combinação restaurada.');
    return;
  }
  if (b) padRec(b.dataset.kp);
};
window.bridge &&
  bridge.onPad &&
  bridge.onPad(m => {
    // diagnóstico: mostra o último botão que chegou do controle (ajuda a ver se o Home/Xbox está chegando)
    if (m.t === 'down' && $('#c') && $('#c').open) {
      const d = $('#kp_dbg');
      if (d) d.textContent = `Recebido do controle (${m.name || 'controle'}): ${pLab(m.b)}${m.b === 'guide' ? ' (Home)' : ''}`;
    }
    if (!PREC || (m.t !== 'down' && m.t !== 'up')) return;
    if (m.t === 'down') {
      if (!PKOK.includes(m.b)) return;
      PREC.held.add(m.b);
      if (PREC.held.size > PREC.max.length) PREC.max = [...PREC.held];
      padKeysUi();
      return;
    }
    PREC.held.delete(m.b);
    if (PREC.held.size || !PREC.max.length) return;
    const k = PREC.k,
      c = PREC.max;
    PREC = null;
    window.PADREC = false;
    api('pad_rec', { on: false });
    if (c.length < 2 && c[0] !== 'guide') {
      padKeysUi();
      $('#ky_msg').textContent =
        'Use pelo menos 2 botões juntos (só o botão Home pode ser usado sozinho), para não disparar sem querer durante o jogo.';
      return;
    }
    const K = { ...PKDEF, ...(S.padKeys || {}) },
      o = Object.keys(K).find(x => x !== k && JSON.stringify([...K[x]].sort()) === JSON.stringify([...c].sort()));
    if (o) {
      padKeysUi();
      $('#ky_msg').textContent = `${comboTxt(c)} já é usado em "${PKINFO.find(x => x[0] === o)[1]}".`;
      return;
    }
    padSave(k, c, 'Combinação salva: ' + comboTxt(c));
  });
$('#c').addEventListener('close', () => {
  if (PREC) {
    PREC = null;
    window.PADREC = false;
    api('pad_rec', { on: false });
  }
});
function keysUi() {
  padStyle().then(padKeysUi);
  const K = { ...KDEF, ...(S.keys || {}) };
  $('#ky_l').innerHTML = KINFO.map(
    ([k, n, d]) =>
      `<div class="kyr"><div class="kn">${n}<small>${d}</small></div><button type="button" class="kyb${KREC === k ? ' rec' : ''}" data-ky="${k}">${KREC === k ? 'Aperte as teclas…' : esc(kyLab(K[k]))}</button><button type="button" data-kd="${k}" title="Voltar para ${KDEF[k]}"${K[k] === KDEF[k] ? ' disabled' : ''}>Padrão</button></div>`
  ).join('');
  const sv = S.shotSnd || '';
  $('#sn_s').value = sv === '' || sv === 'none' ? sv : 'file';
  $('#sn_n').textContent = sv && sv !== 'none' ? 'Arquivo: ' + decodeURIComponent(sv.split('/').pop()).replace(/^shot-\d+-/, '') : '';
  $('#sn_v').value = S.shotVol ?? 80;
  $('#sn_vl').textContent = (S.shotVol ?? 80) + '%';
  $('#ky_dir').textContent = S.shotsDir || 'Imagens\\RG Capturas';
}
async function keysSave(K, msg) {
  const r = await api('keys_set', { keys: K });
  await load();
  keysUi();
  $('#ky_msg').textContent =
    r && r.fail && r.fail.length
      ? `O Windows não deixou usar ${r.fail.map(kyLab).join(', ')} (outro programa já usa). Escolha outra combinação.`
      : msg || '';
}
$('#ky_l').onclick = e => {
  const b = e.target.closest('[data-ky]'),
    d = e.target.closest('[data-kd]');
  if (d) {
    const K = { ...KDEF, ...(S.keys || {}) };
    K[d.dataset.kd] = KDEF[d.dataset.kd];
    keysSave(K, 'Atalho restaurado.');
    return;
  }
  if (!b) return;
  KREC = KREC === b.dataset.ky ? null : b.dataset.ky;
  keysUi();
  $('#ky_msg').textContent = '';
};
document.addEventListener(
  'keydown',
  e => {
    if (!KREC) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      KREC = null;
      keysUi();
      return;
    }
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
    const a = accFromEvent(e);
    if (!a) {
      $('#ky_msg').textContent = 'Essa tecla não pode ser usada. Tente outra.';
      return;
    }
    const solo = !/\+/.test(a),
      okSolo = /^(F\d+|PrintScreen|Insert|Home|End|PageUp|PageDown|Scrolllock|num.*)$/.test(a);
    if (KREC !== 'bp' && solo && !okSolo) {
      $('#ky_msg').textContent =
        'Para captura e sobreposição, use uma tecla F (F1–F24) ou combine com Ctrl, Alt ou Shift, para não atrapalhar o jogo.';
      return;
    }
    const K = { ...KDEF, ...(S.keys || {}) },
      dup = Object.keys(K).find(x => x !== KREC && K[x] === a);
    if (dup) {
      $('#ky_msg').textContent = `${kyLab(a)} já é usado em "${KINFO.find(x => x[0] === dup)[1]}".`;
      return;
    }
    K[KREC] = a;
    KREC = null;
    keysSave(K, 'Atalho salvo.');
  },
  true
);
$('#ky_pause').onchange = () => api('ovl_pause_set', { on: $('#ky_pause').checked }).then(load);
function shutterTest(vol) {
  try {
    const AC = (window._ac = window._ac || new AudioContext()),
      t = AC.currentTime,
      o = AC.createGain();
    o.gain.value = vol;
    o.connect(AC.destination);
    const burst = (t0, dur, f, v) => {
      const n = Math.floor(AC.sampleRate * dur),
        b = AC.createBuffer(1, n, AC.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      const sr = AC.createBufferSource();
      sr.buffer = b;
      const bp = AC.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = 0.8;
      const g = AC.createGain();
      g.gain.value = v;
      sr.connect(bp);
      bp.connect(g);
      g.connect(o);
      sr.start(t0);
    };
    burst(t, 0.045, 3200, 1.2);
    burst(t + 0.07, 0.06, 1800, 1);
  } catch {}
}
function shotSndPlay() {
  const v = S.shotSnd || '',
    vol = (S.shotVol ?? 80) / 100;
  if (v === 'none') return;
  if (v) {
    try {
      const a = new Audio(v);
      a.volume = vol;
      a.play().catch(() => {});
    } catch {}
  } else shutterTest(vol);
}
$('#sn_s').onchange = async e => {
  let v = e.target.value;
  if (v === 'file') {
    const r = await api('snd_pick', { ev: 'shot' });
    if (!r || !r.url) {
      if (r && r.error) note(r.error);
      keysUi();
      return;
    }
    v = r.url;
  }
  await api('shot_snd', { v });
  await load();
  keysUi();
  shotSndPlay();
};
$('#sn_v').oninput = e => {
  $('#sn_vl').textContent = e.target.value + '%';
};
$('#sn_v').onchange = async e => {
  await api('shot_snd', { vol: +e.target.value });
  await load();
  shotSndPlay();
};
$('#sn_t').onclick = shotSndPlay;
$('#ky_open').onclick = e => {
  e.preventDefault();
  api('shots_open');
};

// ---- Capturas (tela normal) ----
let SHL = [],
  SHI = -1,
  SHG = null,
  SHM = false,
  SHS = new Set();
function shSmUi() {
  $('#sh_g').classList.toggle('sm', SHM);
  $('#sh_sm').hidden = !SHM;
  $('#sh_sel').hidden = SHM || !SHL.length;
  $('#sh_del').textContent = SHS.size ? `Excluir (${SHS.size})` : 'Excluir';
  $('#sh_del').disabled = !SHS.size;
  $('#sh_del').dataset.ok = '';
  $('#sh_all').textContent = SHS.size === SHL.length && SHL.length ? 'Desmarcar todas' : 'Selecionar todas';
  document.querySelectorAll('#sh_g .sc').forEach(b => b.classList.toggle('sel', SHS.has(SHL[+b.dataset.si].f)));
}
// grp: abre agrupado por jogo (pastas); clicar num jogo mostra as capturas dele
let SHGRP = false,
  SHGK = null,
  SHALL = [];
async function shotsOpen(g, grp) {
  $('#wdock')?.remove();
  SHG = g || null;
  SHGRP = !g && !!grp;
  SHGK = null;
  SHM = false;
  SHS.clear();
  $('#sh_g').innerHTML = '<div class="empty mu">Carregando…</div>';
  if (!$('#shd').open) $('#shd').showModal();
  await shotsLoad();
}
const shKey = x => (x.gid ? 'g:' + x.gid : 'n:' + x.game);
function shGroups() {
  const m = new Map();
  for (const x of SHALL) {
    const k = shKey(x);
    if (!m.has(k)) m.set(k, { k, game: x.game, list: [] });
    m.get(k).list.push(x);
  }
  return [...m.values()];
}
async function shotsLoad() {
  const r = await api('shots', { id: SHG && SHG.id });
  SHALL = (r && r.items) || [];
  if (PROF && !DET) pfShotsLoad(true);
  if (SHGK && !SHALL.some(x => shKey(x) === SHGK)) SHGK = null;
  SHL = SHGK ? SHALL.filter(x => shKey(x) === SHGK) : SHALL;
  shotsUi();
}
function shotsUi() {
  const grp = SHGRP && !SHGK,
    cur = SHGK && SHL[0];
  $('#sh_back').hidden = !(SHGRP && SHGK);
  $('#sh_t').textContent = SHG ? 'Capturas · ' + SHG.name : cur ? 'Capturas · ' + cur.game : 'Capturas';
  $('#sh_g').classList.toggle('grp', grp);
  if (grp) {
    const G = shGroups();
    $('#sh_n').textContent =
      `${G.length} ${G.length === 1 ? 'jogo' : 'jogos'} · ${SHALL.length} ${SHALL.length === 1 ? 'imagem' : 'imagens'}`;
    SHM = false;
    SHS.clear();
    $('#sh_g').innerHTML = G.length
      ? G.map(
          o =>
            `<button type="button" class="shgc" data-gk="${esc(o.k)}" title="${esc(o.game)}"><span class="sci"><img src="${esc(o.list[0].thumb)}" loading="lazy" decoding="async" alt=""></span><b>${esc(o.game)}</b><small>${o.list.length} ${o.list.length === 1 ? 'imagem' : 'imagens'}</small></button>`
        ).join('')
      : `<div class="empty mu">Nenhuma captura ainda. Durante o jogo, aperte <b>${esc(kyLab((S.keys || {}).shot || 'F9'))}</b> para tirar uma.</div>`;
    $('#sh_sm').hidden = true;
    $('#sh_sel').hidden = true;
    return;
  }
  $('#sh_n').textContent = `${SHL.length} ${SHL.length === 1 ? 'imagem' : 'imagens'}`;
  $('#sh_g').innerHTML = SHL.length
    ? SHL.map(
        (x, i) =>
          `<button type="button" class="sc" data-si="${i}" title="${esc(x.game)} · ${new Date(x.t * 1000).toLocaleDateString('pt-BR')}"><img src="${esc(x.thumb)}" loading="lazy" decoding="async" alt=""></button>`
      ).join('')
    : `<div class="empty mu">Nenhuma captura ainda. Durante o jogo, aperte <b>${esc(kyLab((S.keys || {}).shot || 'F9'))}</b> para tirar uma.</div>`;
  SHS = new Set([...SHS].filter(f => SHL.some(x => x.f === f)));
  if (!SHL.length) SHM = false;
  shSmUi();
}
$('#sh_back').onclick = () => {
  SHGK = null;
  SHL = SHALL;
  SHM = false;
  SHS.clear();
  shotsUi();
  $('#sh_g').scrollTop = 0;
};
function shvOpen(i) {
  if (!SHL.length) {
    $('#shv').close();
    return;
  }
  SHI = (i + SHL.length) % SHL.length;
  const x = SHL[SHI];
  $('#shv_i').src = x.url;
  $('#shv_n').textContent = `${SHI + 1} / ${SHL.length}`;
  $('#shv_f').innerHTML = `<b>${esc(x.game)}</b><span>${esc(new Date(x.t * 1000).toLocaleString('pt-BR'))}</span>`;
  const d = $('#shv [data-v="del"]');
  d.textContent = 'Excluir';
  d.dataset.ok = '';
  if (!$('#shv').open) $('#shv').showModal();
}
// Janelas de captura: arrastar pelo cabeçalho, maximizar, minimizar (vira um botão no canto) e fechar
function winify(d) {
  const h = d.querySelector('.wh');
  h.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button,input,select,a,label,textarea') || d.classList.contains('wmax')) return;
    const r = d.getBoundingClientRect(),
      ox = e.clientX - r.left,
      oy = e.clientY - r.top;
    d.classList.add('wmov');
    d.style.left = r.left + 'px';
    d.style.top = r.top + 'px';
    h.setPointerCapture(e.pointerId);
    const mv = ev => {
      d.style.left = Math.max(80 - r.width, Math.min(innerWidth - 80, ev.clientX - ox)) + 'px';
      d.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - oy)) + 'px';
    };
    const up = () => {
      h.removeEventListener('pointermove', mv);
      h.removeEventListener('pointerup', up);
      h.removeEventListener('pointercancel', up);
    };
    h.addEventListener('pointermove', mv);
    h.addEventListener('pointerup', up);
    h.addEventListener('pointercancel', up);
  });
  h.addEventListener('dblclick', e => {
    if (!e.target.closest('button')) wMax(d);
  });
  h.addEventListener('click', e => {
    const b = e.target.closest('[data-w]');
    if (!b) return;
    e.stopPropagation();
    const w = b.dataset.w;
    if (w === 'max') wMax(d);
    else if (w === 'min') (d._min || wMin)();
    else d.close();
  });
}
function wMax(d) {
  const on = d.classList.toggle('wmax');
  const b = d.querySelector('[data-w="max"]');
  if (b) {
    b.title = on ? 'Restaurar' : 'Maximizar';
    b.innerHTML = on
      ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="3" y="8" width="13" height="13" rx="2"/><path d="M8 8V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-3"/></svg>'
      : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>';
  }
}
function wMin() {
  const v = $('#shv').open,
    i = SHI;
  $('#shv').close();
  $('#shd').close();
  let dk = $('#wdock');
  if (!dk) {
    dk = document.createElement('div');
    dk.id = 'wdock';
    document.body.appendChild(dk);
  }
  dk.innerHTML = `<button type="button"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>${esc($('#sh_t').textContent)}</button>`;
  dk.firstChild.onclick = () => {
    dk.remove();
    $('#shd').showModal();
    if (v && SHL.length) shvOpen(i);
  };
}
winify($('#shd'));
winify($('#shv'));
// Botao direito numa captura (grade ou imagem aberta): papel de parede, pasta, excluir
{
  const m = document.createElement('div');
  m.id = 'scm';
  m.hidden = true;
  document.body.appendChild(m);
  let IT = null;
  const hide = () => {
    m.hidden = true;
    IT = null;
  };
  const open = (e, i) => {
    e.preventDefault();
    IT = SHL[i];
    if (!IT) return;
    const gid = IT.gid || (SHG && SHG.id);
    m.innerHTML =
      (gid ? '<button type="button" data-sa="wall">Usar como papel de parede do jogo</button>' : '') +
      '<button type="button" data-sa="show">Mostrar na pasta</button><hr><button type="button" data-sa="del" class="dl">Excluir</button>';
    m.hidden = false;
    const host = e.target.closest('dialog');
    if (host && m.parentElement !== host) host.appendChild(m);
    m.style.left = Math.max(8, Math.min(e.clientX, innerWidth - m.offsetWidth - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(e.clientY, innerHeight - m.offsetHeight - 8)) + 'px';
  };
  $('#sh_g').addEventListener('contextmenu', e => {
    const b = e.target.closest('[data-si]');
    if (b) open(e, +b.dataset.si);
  });
  $('#shv').addEventListener('contextmenu', e => {
    if (e.target.closest('.shvi')) open(e, SHI);
  });
  document.addEventListener('mousedown', e => {
    if (!m.hidden && !e.target.closest('#scm')) hide();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') hide();
  });
  m.onclick = async e => {
    const b = e.target.closest('[data-sa]');
    if (!b || !IT) return;
    const it = IT,
      a = b.dataset.sa;
    hide();
    if (a === 'show') return api('shot_show', { f: it.f });
    if (a === 'del') {
      if (!(await confirmX('Excluir esta captura? Ela vai para a Lixeira do Windows.', 'Excluir'))) return;
      const i = SHL.indexOf(it);
      await api('shot_del', { f: it.f });
      await shotsLoad();
      if ($('#shv').open) {
        if (SHL.length) shvOpen(Math.min(i, SHL.length - 1));
        else $('#shv').close();
      }
      return;
    }
    if (a === 'wall') {
      const r = await api('shot_wall', { id: it.gid || (SHG && SHG.id), f: it.f });
      if (r && r.error) return note(r.error);
      CC.clear();
      await load();
      note('Pronto! Essa captura agora é o papel de parede do jogo.');
    }
  };
}
winify($('#ld'));
$('#ld')._min = () => {
  const d = $('#ld'),
    nm = $('#ld_name').value || 'Lista';
  d.close();
  let dk = $('#wdock');
  if (!dk) {
    dk = document.createElement('div');
    dk.id = 'wdock';
    document.body.appendChild(dk);
  }
  dk.innerHTML = `<button type="button"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>${esc(nm)}</button>`;
  dk.firstChild.onclick = () => {
    dk.remove();
    d.showModal();
  };
};
$('#sh_g').onclick = e => {
  const gk = e.target.closest('[data-gk]');
  if (gk) {
    SHGK = gk.dataset.gk;
    SHL = SHALL.filter(x => shKey(x) === SHGK);
    shotsUi();
    $('#sh_g').scrollTop = 0;
    return;
  }
  const b = e.target.closest('[data-si]');
  if (!b) return;
  if (SHM) {
    const f = SHL[+b.dataset.si].f;
    SHS.has(f) ? SHS.delete(f) : SHS.add(f);
    shSmUi();
    return;
  }
  shvOpen(+b.dataset.si);
};
$('#sh_sel').onclick = () => {
  SHM = true;
  SHS.clear();
  shSmUi();
};
$('#sh_cn').onclick = () => {
  SHM = false;
  SHS.clear();
  shSmUi();
};
$('#sh_all').onclick = () => {
  SHS = SHS.size === SHL.length ? new Set() : new Set(SHL.map(x => x.f));
  shSmUi();
};
$('#sh_del').onclick = async () => {
  if (!SHS.size) return;
  if (!(await confirmX(`Excluir ${SHS.size === 1 ? '1 captura' : SHS.size + ' capturas'}? Elas vão para a Lixeira do Windows.`, 'Excluir')))
    return;
  await api('shots_del', { fs: [...SHS] });
  SHS.clear();
  SHM = false;
  await shotsLoad();
};
$('#sh_dir').onclick = () => api('shots_open', { id: SHG && SHG.id });
$('#shv').onclick = async e => {
  if (e.target.closest('[data-w]')) return;
  const b = e.target.closest('[data-v]');
  if (!b) return;
  const v = b.dataset.v;
  if (v === 'prev') return shvOpen(SHI - 1);
  if (v === 'next') return shvOpen(SHI + 1);
  if (v === 'close') return $('#shv').close();
  if (v === 'show') return api('shot_show', { f: SHL[SHI].f });
  if (v === 'del') {
    if (b.dataset.ok !== '1') {
      b.dataset.ok = '1';
      b.textContent = 'Confirmar exclusão';
      return;
    }
    const r = await api('shot_del', { f: SHL[SHI].f });
    if (r && r.error) return note(r.error);
    const i = SHI;
    await shotsLoad();
    if (SHL.length) shvOpen(Math.min(i, SHL.length - 1));
    else $('#shv').close();
  }
};
$('#shv').addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    shvOpen(SHI - 1);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    shvOpen(SHI + 1);
  }
});

function cfg() {
  exclUi();
  tabUi();
  keysUi();
  introUi();
  $('#ky_pause').checked = (S.config || {}).ovlPause !== false;
  const c = S.config;
  $('#c_key').value = c.key;
  $('#c_id').value = c.steamid;
  $('#c_sg').value = c.sgdb;
  $('#c_fam').value = c.fam || '';
  $('#c_famon').checked = !!c.famOn;
  $('#u_ver').textContent = S.version;
  emuSync();
  if (!EMUS.some(x => x.id === EMU_OPEN)) EMU_OPEN = EMUS.length === 1 ? EMUS[0].id : null;
  emuRender();
  lchGrid();
  $('#g_start').checked = !!c.startup;
  $('#g_min').checked = c.startMin !== false;
  $('#u_notif').checked = c.updNotify !== false;
  $('#g_auto').checked = c.autoRefresh !== false;
  sbHidUi();
  $('#g_bp').checked = bpStart();
  C.showModal();
}
const saveCfg = () =>
  api('config', {
    key: $('#c_key').value.trim(),
    steamid: $('#c_id').value.trim(),
    sgdb: $('#c_sg').value.trim(),
    fam: $('#c_fam').value.trim(),
    famOn: $('#c_famon').checked
  });
async function steamTestUi() {
  const b = $('#st_tb'),
    box = $('#st_test');
  b.disabled = true;
  b.textContent = 'Testando…';
  box.hidden = false;
  box.textContent = 'Falando com a Steam…';
  try {
    const r = await api('steam_test', { key: $('#c_key').value, steamid: $('#c_id').value });
    box.innerHTML =
      (r.lines || []).map(l => `<div style="color:${l.startsWith('✓') ? 'var(--ok,#4ade80)' : '#f87171'}">${esc(l)}</div>`).join('') +
      (r.ok ? '<div class="mu" style="margin-top:6px">Tudo certo. Clique em "Salvar e importar".</div>' : '');
  } catch (e) {
    box.textContent = 'Erro: ' + e.message;
  }
  b.disabled = false;
  b.textContent = 'Testar chaves';
}
async function diagUi() {
  const b = $('#l_diag');
  b.disabled = true;
  b.textContent = 'Gerando… (pode levar 1 min)';
  const r = await api('diag');
  b.disabled = false;
  b.textContent = 'Gerar diagnóstico';
  $('#l_msg').textContent = r.error
    ? 'Erro: ' + r.error
    : 'Pronto: o arquivo registrando-games-diagnostico.txt foi salvo na Área de Trabalho.';
}
async function sync() {
  await saveCfg();
  await api('sync');
  $('#c_msg').textContent = 'Sincronizando...';
}
async function lchScan() {
  $('#l_go').disabled = true;
  $('#l_msg').textContent = 'Procurando...';
  const r = await api('launch_scan', { force: true });
  await load();
  $('#l_go').disabled = false;
  $('#l_msg').textContent = r.msg || '';
  $('#l_list').innerHTML = Object.entries(r.counts || {})
    .map(([n, c]) => `<div>${esc(n)}: ${c.total} instalado(s)${c.novos ? `, ${c.novos} novo(s)` : ''}</div>`)
    .join('');
  await load();
}
let UPDDIS = '';
function updBanner() {
  const n = S.updNew,
    b = $('#updb');
  if (!b) return;
  const show = !!n && n.tag !== UPDDIS && !C.open;
  b.hidden = !show;
  if (show) $('#updb_v').textContent = String(n.tag).replace(/^v/i, '');
}
$('#updb_x').onclick = () => {
  UPDDIS = (S.updNew || {}).tag || '';
  updBanner();
};
$('#updb_go').onclick = () => {
  UPDDIS = (S.updNew || {}).tag || '';
  updBanner();
  cfg();
  document.querySelector('[data-t=upd]').click();
  updCheck();
};
async function updCheck() {
  $('#u_msg').textContent = 'Procurando...';
  $('#u_go').hidden = true;
  $('#u_notes').textContent = '';
  const r = await api('upd_check');
  $('#u_msg').textContent = r.msg;
  if (r.novo) {
    $('#u_go').hidden = false;
    $('#u_notes').textContent = r.notes || '';
  }
}
async function updGo() {
  const go = $('#u_go');
  go.disabled = true;
  $('#u_msg').textContent = 'Baixando a atualização...';
  const bar = $('#u_bar'),
    fl = $('#u_fill'),
    pc = $('#u_pct');
  bar.hidden = pc.hidden = false;
  fl.style.width = '0%';
  const mb = n => (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
  const tm = setInterval(async () => {
    const p = await api('upd_prog');
    if (p.phase === 'down' && p.total) {
      const v = Math.min(100, (p.got / p.total) * 100);
      fl.style.width = v + '%';
      pc.textContent = `${Math.floor(v)}%  ·  ${mb(p.got)} de ${mb(p.total)}`;
    }
  }, 200);
  const r = await api('upd_install');
  clearInterval(tm);
  if (r.ok) {
    fl.style.width = '100%';
    pc.textContent = 'Instalando...';
    $('#u_msg').textContent = r.msg;
    return;
  }
  bar.hidden = pc.hidden = true;
  $('#u_msg').textContent = r.msg;
  go.disabled = false;
}
async function testSg() {
  await saveCfg();
  $('#sg_msg').textContent = 'Testando...';
  $('#sg_msg').textContent = (await api('sgdb_test')).msg;
}
$('#tabs').onclick = e => {
  const t = e.target.closest('[data-t]');
  if (!t) return;
  document.querySelectorAll('.tab').forEach(x => {
    x.classList.toggle('on', x === t);
    x.setAttribute('aria-selected', x === t);
  });
  document.querySelectorAll('.tp').forEach(p => (p.hidden = p.id !== 'tp_' + t.dataset.t));
};
const Z = $('#z');
try {
  Z.value = localStorage.getItem('zoom') || 220;
} catch {
  Z.value = 220;
}
const setZ = () => {
  document.documentElement.style.setProperty('--w', Z.value + 'px');
  if (PROF && window.S0) render();
  try {
    localStorage.setItem('zoom', Z.value);
  } catch {}
};
Z.oninput = setZ;
setZ();
const GX = $('#gx'),
  GY = $('#gy');
try {
  GX.value = localStorage.getItem('gx') ?? 25;
  GY.value = localStorage.getItem('gy') ?? 25;
} catch {
  GX.value = 25;
  GY.value = 25;
}
const setSp = () => {
  const r = document.documentElement.style;
  r.setProperty('--gx', GX.value + 'px');
  if (PROF && window.S0) requestAnimationFrame(render);
  r.setProperty('--gy', GY.value + 'px');
  $('#gxv').textContent = GX.value + ' px';
  $('#gyv').textContent = GY.value + ' px';
  try {
    localStorage.setItem('gx', GX.value);
    localStorage.setItem('gy', GY.value);
  } catch {}
};
GX.oninput = GY.oninput = setSp;
setSp();
const resetSp = () => {
  GX.value = 25;
  GY.value = 25;
  setSp();
};
function togPop(e) {
  e.stopPropagation();
  $('#yp').hidden = true;
  $('#fp').hidden = true;
  const v = $('#vp');
  v.hidden = !v.hidden;
  if (!v.hidden) placePop(v, e.currentTarget);
}
document.addEventListener('click', e => {
  if (!e.target.closest('#vp')) $('#vp').hidden = true;
  if (!e.target.closest('#yp')) $('#yp').hidden = true;
  if (!e.target.closest('#fp')) $('#fp').hidden = true;
});
try {
  INST = localStorage.getItem('inst') === '1';
} catch {}
const TAB0 = (() => {
  try {
    // v1.55: o Perfil passa a ser a tela inicial (uma vez; depois vale o que a pessoa escolher em Configurações)
    if (!localStorage.getItem('startTabV2')) {
      localStorage.setItem('startTabV2', '1');
      if (!localStorage.getItem('startTab')) localStorage.setItem('startTab', 'prof');
    }
    return localStorage.getItem('startTab') || '';
  } catch {
    return '';
  }
})();
if (TAB0 === 'prof') PROF = true;
else if (TAB0) {
  INST = TAB0 === 'inst';
  FAV = TAB0 === 'fav';
  F = TAB0 === 'lists' ? { smart: 'lists' } : TAB0.startsWith('p:') ? { smart: 'all', sp: TAB0.slice(2) } : { smart: 'all' };
}
// a tela inicial escolhida foi ocultada da barra lateral: abre a primeira aba que aparece
{
  const h = sbHid(),
    t = TAB0 === 'prof' ? 'prof' : TAB0 === 'inst' || TAB0 === 'fav' || TAB0 === 'lists' ? TAB0 : TAB0 === 'all' ? 'all' : '';
  if (t && h.has(t)) {
    const nx = Object.keys(SBT).find(k => !h.has(k)) || 'all';
    PROF = nx === 'prof';
    INST = nx === 'inst';
    FAV = nx === 'fav';
    F = { smart: nx === 'lists' ? 'lists' : 'all' };
  }
}
function tabUi() {
  const e = $('#g_tab');
  if (!e) return;
  let v = '';
  try {
    v = localStorage.getItem('startTab') || '';
  } catch {}
  const pl = [...(S.sidePlats || SIDE_DEF).filter(n => BRAND[n]), ...(S.sideCons || [])];
  if (v.startsWith('p:') && !pl.includes(v.slice(2))) pl.push(v.slice(2));
  e.innerHTML =
    `<option value="prof">Perfil</option><option value="">Última usada</option><option value="all">Biblioteca</option><option value="inst">Instalados</option><option value="lists">Listas</option><option value="fav">Favoritos</option>` +
    (pl.length
      ? `<optgroup label="Launchers e plataformas">${pl.map(n => `<option value="p:${esc(n)}">${esc(dispP(n))}</option>`).join('')}</optgroup>`
      : '');
  e.value = v;
}
$('#g_tab').onchange = e => {
  try {
    if (e.target.value) localStorage.setItem('startTab', e.target.value);
    else localStorage.removeItem('startTab');
  } catch {}
};
function paintInst() {}
function togInst() {
  INST = !INST;
  if (INST) FAV = false;
  if (F.smart === 'lists') F.smart = 'all';
  try {
    localStorage.setItem('inst', INST ? '1' : '0');
  } catch {}
  paintInst();
  render();
}
paintInst();
let SB = true,
  MC = false;
try {
  SB = localStorage.getItem('sb') !== '0';
  MC = localStorage.getItem('mc') === '1';
} catch {}

function paintSb() {
  document.body.classList.toggle('nosb', SB);
  const b = $('#sbtog');
  b.setAttribute('aria-expanded', !SB);
  b.title = SB ? 'Expandir barra lateral' : 'Recolher barra lateral';
  b.setAttribute('aria-label', b.title);
  b.querySelector('.sbl').textContent = 'Recolher';
}
function togSb() {
  SB = !SB;
  try {
    localStorage.setItem('sb', SB ? '1' : '0');
  } catch {}
  paintSb();
}
function paintMc() {
  document.body.classList.toggle('nomc', !MC);
  $('#mcv').checked = MC;
}
$('#mcv').onchange = () => {
  MC = $('#mcv').checked;
  try {
    localStorage.setItem('mc', MC ? '1' : '0');
  } catch {}
  paintMc();
};
paintSb();
paintMc();
let BOLD = false;
try {
  BOLD = localStorage.getItem('bold') === '1';
} catch {}
// Capas: borda colorida (desligada por padrao) e efeito reflexivo ao passar o mouse (ligado por padrao)
let CBD = true,
  RFX = true;
try {
  CBD = localStorage.getItem('cbord') !== '0';
  RFX = localStorage.getItem('rfx') !== '0';
} catch {}
function paintCv() {
  document.body.classList.toggle('cbord', CBD);
  document.body.classList.toggle('rfx', RFX);
  $('#cbord').checked = CBD;
  $('#rfxc').checked = RFX;
}
$('#cbord').onchange = () => {
  CBD = $('#cbord').checked;
  try {
    localStorage.setItem('cbord', CBD ? '1' : '0');
  } catch {}
  paintCv();
};
$('#grpon').onchange = async () => {
  await api('grp_set', { on: $('#grpon').checked });
  CC.clear();
  await load();
};
$('#rfxc').onchange = () => {
  RFX = $('#rfxc').checked;
  try {
    localStorage.setItem('rfx', RFX ? '1' : '0');
  } catch {}
  paintCv();
};
paintCv();

function paintBold() {
  document.body.classList.toggle('bold', BOLD);
  $('#bold').checked = BOLD;
}
$('#bold').onchange = () => {
  BOLD = $('#bold').checked;
  try {
    localStorage.setItem('bold', BOLD ? '1' : '0');
  } catch {}
  paintBold();
};
paintBold();
$('#f_pbtn').onclick = e => {
  e.stopPropagation();
  $('#f_pl').hidden ? plOpen() : ($('#f_pl').hidden = true);
};
$('#f_pl').onclick = async e => {
  e.stopPropagation();
  const i = e.target.closest('[data-p]');
  if (i) {
    fillPl(i.dataset.p);
    $('#f_pbtn').focus();
  }
};
$('#f_pl').onkeydown = e => {
  if (e.key === 'Enter' && e.target.dataset.p !== undefined) {
    e.preventDefault();
    e.target.click();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    $('#f_pl').hidden = true;
    $('#f_pbtn').focus();
  }
};
D.addEventListener('click', e => {
  if (!e.target.closest('#f_pl') && !e.target.closest('#f_pbtn')) $('#f_pl').hidden = true;
});
document.querySelector('#d .dg2').addEventListener('scroll', () => {
  $('#f_pl').hidden = true;
});
$('#pl_add').onclick = () => {
  $('#f_pl').hidden = true;
  platOpen('p', true);
};
// Janelas proprias (confirm/alert nativos tiram o foco do teclado no Windows)
function dlgMsg(msg, { title = 'Confirmar', ok = 'OK', cancel = true } = {}) {
  return new Promise(res => {
    const C = $('#cf');
    let done = false;
    const fin = x => {
      if (done) return;
      done = true;
      if (C.open) C.close();
      res(x);
    };
    $('#cf_t').textContent = title;
    $('#cf_m').textContent = msg;
    $('#cf_ok').textContent = ok;
    $('#cf_no').hidden = !cancel;
    $('#cf_ok').onclick = () => fin(true);
    $('#cf_no').onclick = $('#cf_x').onclick = () => fin(false);
    C.onclose = () => fin(false);
    C.showModal();
    $('#cf_ok').focus();
  });
}
const confirmX = (m, ok = 'Confirmar') => dlgMsg(m, { title: 'Confirmar', ok });
const note = m => dlgMsg(m, { title: 'Aviso', ok: 'OK', cancel: false });
// Janela pequena para digitar um nome (plataforma, genero, processo)
function ask(t, l, ph, v = '', hint = '') {
  return new Promise(res => {
    const A = $('#ask');
    let done = false;
    const fin = x => {
      if (done) return;
      done = true;
      if (A.open) A.close();
      res(x);
    };
    $('#ask_t').textContent = t;
    $('#ask_l').textContent = l;
    $('#ask_i').placeholder = ph || '';
    $('#ask_i').value = v;
    $('#ask_hint').textContent = hint;
    $('#ask_ok').onclick = () => fin($('#ask_i').value.trim() || null);
    $('#ask_no').onclick = $('#ask_x').onclick = () => fin(null);
    A.onclose = () => fin(null);
    $('#ask_i').onkeydown = e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('#ask_ok').click();
      }
    };
    A.showModal();
    $('#ask_i').focus();
    $('#ask_i').select();
  });
}

const IN = (() => {
  try {
    return JSON.parse(localStorage.getItem('info')) || { nm: true, st: true, ti: true };
  } catch {
    return { nm: true, st: true, ti: true };
  }
})();
function paintIn() {
  for (const [k, c] of [
    ['nm', 'nonm'],
    ['st', 'nost'],
    ['ti', 'noti'],
    ['pl', 'nopl']
  ]) {
    document.body.classList.toggle(c, !!IN[k]);
    $('#in_' + k).checked = !IN[k];
  }
}
['nm', 'st', 'ti', 'pl'].forEach(
  k =>
    ($('#in_' + k).onchange = () => {
      IN[k] = !$('#in_' + k).checked;
      try {
        localStorage.setItem('info', JSON.stringify(IN));
      } catch {}
      paintIn();
    })
);
paintIn();
$('#q').oninput = () => {
  $('#qx').hidden = !$('#q').value;
  render();
};
$('#qx').onclick = () => {
  $('#q').value = '';
  $('#qx').hidden = true;
  render();
  $('#q').focus();
};
$('#q').onkeydown = e => {
  if (e.key === 'Escape' && $('#q').value) $('#qx').click();
};
let YPS = null;
function yearData() {
  const c = {},
    none = S.games.filter(g => !g.hidden && !g.released).length;
  for (const g of S.games) {
    if (g.hidden || !g.released) continue;
    const y = new Date(g.released * 1000).getFullYear();
    c[y] = (c[y] || 0) + 1;
  }
  return { c, none, ys: Object.keys(c).map(Number) };
}
function yrBtn() {
  $('#by').classList.toggle('on', !!YR);
  $('#by').textContent = YR > 0 ? 'Ano: ' + YR : YR < 0 ? 'Sem data' : 'Ano';
}
function yrUi() {
  const { c, none, ys } = yearData(),
    max = ys.length ? Math.max(...ys) : new Date().getFullYear(),
    min = ys.length ? Math.min(...ys) : max;
  if (YPS === null) YPS = Math.max(min, max - 11);
  const end = YPS + 11;
  $('#y_rng').textContent = YPS + ' – ' + end;
  $('#y_prev').disabled = YPS <= min;
  $('#y_next').disabled = end >= max;
  $('#y_g').innerHTML = Array.from({ length: 12 }, (_, i) => YPS + i)
    .map(
      y =>
        `<button class="yb${YR === y ? ' on' : ''}" data-y="${y}"${c[y] ? '' : ' disabled'}><b>${y}</b><small>${c[y] || ''}</small></button>`
    )
    .join('');
  $('#y_none').textContent = `Sem data (${none})`;
  $('#y_none').classList.toggle('on', YR === -1);
  $('#y_none').disabled = !none;
  yrBtn();
}
function setYr(y) {
  YR = YR === y ? 0 : y;
  yrUi();
  render();
}
function togYr(e) {
  e.stopPropagation();
  $('#vp').hidden = true;
  $('#fp').hidden = true;
  $('#yp').hidden = !$('#yp').hidden;
  if (!$('#yp').hidden) {
    if (YR > 0 && YPS !== null && (YR < YPS || YR > YPS + 11)) YPS = YR - 6;
    yrUi();
  }
  placePop($('#yp'), e.currentTarget);
}
$('#y_prev').onclick = () => {
  YPS -= 12;
  yrUi();
};
$('#y_next').onclick = () => {
  YPS += 12;
  yrUi();
};
$('#y_g').onclick = e => {
  e.stopPropagation();
  const b = e.target.closest('[data-y]');
  if (b && !b.disabled) setYr(+b.dataset.y);
};
$('#y_none').onclick = () => setYr(-1);
$('#y_clr').onclick = () => {
  YR = 0;
  yrUi();
  render();
};
async function refreshAll(full) {
  if (full && !(await confirmX('Isso busca de novo os dados de TODOS os jogos da Steam e pode levar vários minutos. Continuar?'))) return;
  await api('refresh', { full: !!full });
  $('#c_msg').textContent = 'Atualizando...';
  $('#rfb').classList.add('spin');
  hprog(true);
  clearInterval(RFT);
  let n = 0;
  RFT = setInterval(async () => {
    n++;
    if (D.open || LD.open || AD.open || DRAGGING) {
      const t = await api('state'),
        on = !!(t.refreshing || t.pending);
      $('#rfb').classList.toggle('spin', on);
      if (!on && n > 3) clearInterval(RFT);
      return;
    }
    await load();
    if (n > 3 && !S.refreshing && !S.pending) clearInterval(RFT);
  }, 1500);
}
// Arrastar para reorganizar: o item acompanha o mouse e os outros se ajustam com animacao
let DRAGGING = false;
function sortable(box, sel, onDone, opt = {}) {
  let st = null,
    just = false;
  const items = () => [...box.children].filter(c => c.matches(sel));
  function flip(fn) {
    const its = items().filter(i => i !== st.it),
      f = new Map(its.map(i => [i, i.getBoundingClientRect()]));
    fn();
    its.forEach(i => {
      const a = f.get(i),
        b = i.getBoundingClientRect(),
        dx = a.left - b.left,
        dy = a.top - b.top;
      if (dx || dy)
        i.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], {
          duration: 220,
          easing: 'cubic-bezier(.2,.8,.2,1)'
        });
    });
  }
  function begin(x, y) {
    const it = st.it,
      r = it.getBoundingClientRect();
    st.on = true;
    DRAGGING = true;
    clearTimeout(st.timer);
    const g = it.cloneNode(true);
    g.removeAttribute('id');
    g.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    Object.assign(g.style, {
      position: 'fixed',
      left: r.left + 'px',
      top: r.top + 'px',
      width: r.width + 'px',
      height: r.height + 'px',
      margin: '0',
      zIndex: '300',
      pointerEvents: 'none',
      boxShadow: '0 12px 30px #0007',
      transform: 'scale(1.06)',
      transition: 'transform .15s',
      opacity: '.97'
    });
    (box.closest('dialog') || document.body).appendChild(g);
    st.g = g;
    st.ox = x - r.left;
    st.oy = y - r.top;
    it.style.opacity = '.25';
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'grabbing';
  }
  function stop() {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    if (st) clearTimeout(st.timer);
  }
  function abort() {
    if (!st) return;
    stop();
    if (st.g) st.g.remove();
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
    DRAGGING = false;
    st = null;
  }
  function move(e) {
    if (!st || e.pointerId !== st.id) return;
    if (st.on && !st.it.isConnected) {
      abort();
      return;
    }
    if (!st.on) {
      if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < 6) return;
      if (st.long) {
        stop();
        st = null;
        return;
      }
      begin(e.clientX, e.clientY);
    }
    st.g.style.left = e.clientX - st.ox + 'px';
    st.g.style.top = e.clientY - st.oy + 'px';
    const t = items().find(i => {
      if (i === st.it) return false;
      const r = i.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    if (!t) return;
    const r = t.getBoundingClientRect(),
      before = opt.axis === 'y' ? e.clientY < r.top + r.height / 2 : e.clientX < r.left + r.width / 2,
      ref = before ? t : t.nextElementSibling;
    if (ref === st.it || ref === st.it.nextElementSibling) return;
    flip(() => box.insertBefore(st.it, ref));
    if (opt.onMove) opt.onMove(st.it, st.g);
  }
  function up(e) {
    if (!st || e.pointerId !== st.id) return;
    stop();
    const s = st;
    st = null;
    if (!s.on) return;
    if (!s.it.isConnected) {
      s.g.remove();
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      DRAGGING = false;
      return;
    }
    just = true;
    setTimeout(() => (just = false), 60);
    const pr = s.it.getBoundingClientRect(),
      g = s.g;
    g.offsetWidth;
    g.style.transition = 'left .2s ease,top .2s ease,transform .2s ease,box-shadow .2s ease';
    g.style.left = pr.left + 'px';
    g.style.top = pr.top + 'px';
    g.style.transform = 'scale(1)';
    g.style.boxShadow = 'none';
    setTimeout(() => {
      g.remove();
      s.it.style.opacity = '';
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      DRAGGING = false;
      if (onDone) onDone(items());
    }, 210);
  }
  box.addEventListener('pointerdown', e => {
    if (e.button !== 0 || st || (opt.off && opt.off())) return;
    const it = e.target.closest(sel);
    if (!it || it.parentElement !== box) return;
    if (opt.handle && !e.target.closest(opt.handle)) return;
    const ctl = !!e.target.closest('input,select,textarea');
    st = { it, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, long: ctl, timer: null };
    if (ctl)
      st.timer = setTimeout(() => {
        if (st && !st.on) begin(st.x, st.y);
      }, 350);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
  box.addEventListener(
    'click',
    e => {
      if (just) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );
}
const HD = document.querySelector('header'),
  HDEF = [
    'search',
    'filter',
    'sort',
    'year',
    'platform',
    'genre',
    'status',
    'view',
    'hidden',
    'zoom',
    'clear',
    'spacer',
    'add',
    'bp',
    'visual',
    'refresh',
    'cfg'
  ];
function hdrApply() {
  let s = [];
  try {
    s = JSON.parse(localStorage.getItem('hdr3')) || [];
  } catch {}
  const ord = [...new Set(s)].filter(k => HDEF.includes(k));
  HDEF.forEach((k, i) => {
    if (ord.includes(k)) return;
    const at = ord.indexOf(HDEF[i - 1]);
    at >= 0 ? ord.splice(at + 1, 0, k) : ord.push(k);
  });
  ord.forEach(k => {
    const el = HD.querySelector(`:scope>[data-h="${k}"]`);
    if (el) HD.appendChild(el);
  });
}
function hdrSave() {
  try {
    // no cabeçalho compacto parte dos botões está no painel de filtros: só troca a ordem dos que estão no cabeçalho
    const vis = [...new Set([...HD.children].map(c => c.dataset.h).filter(Boolean))];
    let cur = [];
    try {
      cur = JSON.parse(localStorage.getItem('hdr3')) || [];
    } catch {}
    cur = [...new Set(cur)].filter(k => HDEF.includes(k));
    HDEF.forEach(k => cur.includes(k) || cur.push(k));
    const pos = cur.map((k, i) => (vis.includes(k) ? i : -1)).filter(i => i >= 0);
    vis.forEach(k => cur.includes(k) || pos.push(cur.push(k) - 1));
    pos.forEach((p, j) => (cur[p] = vis[j]));
    localStorage.setItem('hdr3', JSON.stringify(cur));
  } catch {}
}
// ---- Estilo do cabeçalho: clássico (tudo em cima) ou compacto (busca no centro + painel de filtros à direita) ----
const FPK2 = ['sort', 'status', 'platform', 'genre', 'year', 'view', 'hidden', 'zoom', 'clear'];
const hdrStyle = () => {
  try {
    return localStorage.getItem('hdrStyle') === 'cmp' ? 'cmp' : 'cls';
  } catch {
    return 'cls';
  }
};
function hdrStyleApply() {
  const cmp = hdrStyle() === 'cmp';
  document.body.classList.toggle('hcmp', cmp);
  for (const k of FPK2) {
    const el = document.querySelector(`[data-h="${k}"]`);
    if (!el) continue;
    if (cmp) {
      const slot = document.querySelector(`#fpan [data-slot="${k}"]`);
      if (slot && el.parentElement !== slot) slot.appendChild(el);
    } else if (el.parentElement !== HD) HD.appendChild(el);
  }
  if (!cmp) fpanTog(null, false);
  hdrApply();
  document.querySelectorAll('#hs_seg [data-hs]').forEach(b => {
    const on = b.dataset.hs === (cmp ? 'cmp' : 'cls');
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on);
  });
  const h = $('#hs_hint');
  if (h)
    h.textContent = cmp
      ? 'Só a busca no centro. Ordenação, filtros e exibição ficam no botão de filtro, num painel à direita.'
      : 'Todos os botões ficam no cabeçalho. Arraste para mudar a ordem.';
}
function fpanTog(e, force) {
  if (e) e.stopPropagation();
  const p = $('#fpan'),
    on = force ?? p.hidden;
  if (on === !p.hidden) return;
  $('#fp').hidden = $('#yp').hidden = $('#vp').hidden = true;
  if (on) {
    p.style.top = Math.round(HD.getBoundingClientRect().bottom) + 'px';
    p.hidden = false;
    p.classList.remove('out');
  } else {
    p.classList.add('out');
    setTimeout(() => p.classList.contains('out') && (p.hidden = true), 160);
  }
  const b = $('#fb_filt');
  b.classList.toggle('open', on);
  b.setAttribute('aria-expanded', on);
}
document.addEventListener('mousedown', e => {
  const p = $('#fpan');
  if (p.hidden || e.target.closest('#fpan,#fp,#yp,#fb_filt,dialog')) return;
  fpanTog(null, false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#fpan').hidden && $('#fp').hidden && $('#yp').hidden && !document.querySelector('dialog[open]'))
    fpanTog(null, false);
});
$('#hs_seg').onclick = e => {
  e.stopPropagation();
  const b = e.target.closest('[data-hs]');
  if (!b) return;
  try {
    localStorage.setItem('hdrStyle', b.dataset.hs);
  } catch {}
  hdrStyleApply();
};
$('#sb_seg').onclick = e => {
  e.stopPropagation();
  const b = e.target.closest('[data-sbs]');
  if (!b) return;
  const s = $('#sb_side');
  s.value = b.dataset.sbs;
  s.dispatchEvent(new Event('change'));
  sbSegUi();
};
function sbSegUi() {
  const v = $('#sb_side').value;
  document.querySelectorAll('#sb_seg [data-sbs]').forEach(b => {
    b.classList.toggle('on', b.dataset.sbs === v);
    b.setAttribute('aria-checked', b.dataset.sbs === v);
  });
}
// cabeçalho do Perfil: só a busca no centro, Big Picture e Visual
function hdrMode() {
  document.body.classList.toggle('hprof', !!PROF && !DET);
  const n = [F.status, F.platform, F.genre, YR, F.smart === 'hidden'].filter(Boolean).length,
    c = $('#fb_fn'),
    b = $('#fb_filt');
  if (!c || !b) return;
  c.hidden = !n;
  c.textContent = n;
  b.classList.toggle('on', !!n);
  b.title = n ? `Filtros e ordenação (${n} ${n === 1 ? 'filtro ativo' : 'filtros ativos'})` : 'Filtros e ordenação';
}
sortable(HD, '[data-h]', hdrSave);
function sbSave(its) {
  try {
    const sub = its.map(i => i.dataset.o);
    let cur = [];
    try {
      cur = JSON.parse(localStorage.getItem('sbo')) || [];
    } catch {}
    document.querySelectorAll('#side .it').forEach(i => {
      if (!cur.includes(i.dataset.o)) cur.push(i.dataset.o);
    });
    sub.forEach(k => {
      if (!cur.includes(k)) cur.push(k);
    });
    const pos = cur.map((k, i) => (sub.includes(k) ? i : -1)).filter(i => i >= 0);
    pos.forEach((p, j) => (cur[p] = sub[j]));
    localStorage.setItem('sbo', JSON.stringify([...new Set(cur)]));
  } catch {}
  side._h = null;
  side();
}
sortable($('#side'), '.it', sbSave, { axis: 'y' });
sortable(
  $('#side'),
  '.sg',
  gs => {
    try {
      localStorage.setItem('sbs', JSON.stringify(gs.map(g => g.dataset.sg)));
    } catch {}
    side._h = null;
    side();
  },
  { axis: 'y', handle: '.sh' }
);
HD.addEventListener('keydown', e => {
  if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  const it = e.target.closest('[data-h]');
  if (!it) return;
  e.preventDefault();
  const left = e.key === 'ArrowLeft',
    s = left ? it.previousElementSibling : it.nextElementSibling;
  if (s && s.dataset.h) {
    left ? HD.insertBefore(it, s) : HD.insertBefore(s, it);
    e.target.focus();
    hdrSave();
  }
});
$('#ord_reset').onclick = () => {
  try {
    localStorage.removeItem('hdr3');
    localStorage.removeItem('sbo');
  } catch {}
  hdrApply();
  side._h = null;
  side();
};
const SWR = $('#swr');
try {
  SWR.value = localStorage.getItem('sw') ?? 480;
} catch {
  SWR.value = 480;
}
const setSw = () => {
  document.documentElement.style.setProperty('--sw', SWR.value + 'px');
  $('#swv').textContent = SWR.value + ' px';
  try {
    localStorage.setItem('sw', SWR.value);
  } catch {}
};
SWR.oninput = setSw;
setSw();
// Cabeçalho translúcido: fica por cima do conteúdo (o banner e as capas passam por baixo, desfocados)
const HAR = $('#har');
try {
  HAR.value = localStorage.getItem('hdrA') ?? 0;
} catch {
  HAR.value = 0;
}
const setHa = () => {
  const t = +HAR.value;
  $('#hav').textContent = t ? t + '%' : 'sólido';
  document.body.classList.toggle('htr', t > 0);
  document.documentElement.style.setProperty('--hop', 100 - t + '%');
  try {
    localStorage.setItem('hdrA', t);
  } catch {}
  tbSync();
};
HAR.oninput = setHa;
setHa();
{
  const h = document.querySelector('header'),
    hh = () => document.documentElement.style.setProperty('--hh', h.offsetHeight + 'px');
  new ResizeObserver(hh).observe(h);
  hh();
}
hdrStyleApply();
let LDL = null;
const LD = $('#ld'),
  LG = $('#ld_g'),
  AD = $('#ad');
function openList(id) {
  const l = S.lists.find(x => x.id === id);
  if (!l) return;
  LDL = { id, name: l.name, ranked: l.ranked !== false, ids: [...l.ids] };
  ldOpen();
}
function openListDraft(ids) {
  LDL = { id: null, name: '', ranked: true, ids: [...(ids || [])] };
  ldOpen();
}
function ldOpen() {
  $('#wdock')?.remove();
  $('#ld_name').value = LDL.name;
  let so = '';
  try {
    so = (JSON.parse(localStorage.getItem('ldsort')) || {})[LDL.id || ''] || '';
  } catch {}
  $('#ld_sort').value = so;
  $('#ld_rank').checked = LDL.ranked;
  listUi();
  LD.showModal();
  if (!LDL.id) $('#ld_name').focus();
}
function liHtml(g, i) {
  const base = coverSrc(g),
    fb = FB[base],
    src = fb === 'none' ? '' : fb || base;
  return `<div class="li" tabindex="0" data-id="${g.id}" data-tip="${esc(g.name)}"><div class="cv${src ? '' : ' noimg'}" data-i="${esc(g.name || '?')}">${src ? `<img src="${esc(src)}" data-a="${g.appid || ''}" data-k="${esc(base)}" onerror="imgErr(this)" alt="" draggable="false">` : ''}<span class="rk${i < 3 ? ' r' + (i + 1) : ''}">${i + 1}</span><button class="lx" data-rm="${g.id}" title="Remover da lista" aria-label="Remover da lista">×</button></div><div class="n">${esc(g.name)}</div></div>`;
}
function listUi() {
  if (LDL.id) {
    const l = S.lists.find(x => x.id === LDL.id);
    if (!l) {
      LD.close();
      return;
    }
    LDL.ids = [...l.ids];
    LDL.ranked = l.ranked !== false;
  }
  let gs = LDL.ids.map(id => S.games.find(g => g.id === id)).filter(Boolean);
  const so = $('#ld_sort').value;
  if (so && SORT[so]) gs = [...gs].sort(SORT[so]);
  LG.classList.toggle('norank', !LDL.ranked || !!so);
  LG.classList.toggle('srt', !!so);
  $('#ld_tip').textContent = so
    ? 'Visualizando em outra ordem. Volte para “Ordem da lista” para arrastar e montar o ranking.'
    : 'Segure e arraste as capas para montar seu ranking (ou use Alt + ← →). O 1º, 2º e 3º lugares ganham ouro, prata e bronze.';
  $('#ld_n').textContent = `${gs.length} ${gs.length === 1 ? 'jogo' : 'jogos'}`;
  $('#ld_new').hidden = !!LDL.id;
  $('#ld_del').hidden = !LDL.id;
  LG.innerHTML = gs.length
    ? gs.map(liHtml).join('')
    : '<div class="empty">Lista vazia. Use “+ Adicionar jogos” para incluir jogos nela.</div>';
}
const lis = () => [...LG.children].filter(c => c.classList.contains('li'));
function renum(it, ghost) {
  lis().forEach((x, i) => {
    const r = x.querySelector('.rk');
    if (r) {
      r.textContent = i + 1;
      r.className = 'rk' + (i < 3 ? ' r' + (i + 1) : '');
    }
  });
  if (it && ghost) {
    const i = lis().indexOf(it),
      r = ghost.querySelector('.rk');
    if (r) {
      r.textContent = i + 1;
      r.className = 'rk' + (i < 3 ? ' r' + (i + 1) : '');
    }
  }
}
async function saveOrder() {
  const ids = lis().map(c => c.dataset.id);
  LDL.ids = ids;
  if (LDL.id) {
    await api('list_order', { id: LDL.id, ids });
    const l = S.lists.find(x => x.id === LDL.id);
    if (l) l.ids = ids;
  }
}
sortable(
  LG,
  '.li',
  () => {
    renum();
    saveOrder();
  },
  { onMove: renum, off: () => !!$('#ld_sort').value }
);
$('#ld_sort').onchange = () => {
  try {
    const m = JSON.parse(localStorage.getItem('ldsort')) || {};
    if (LDL.id) {
      if ($('#ld_sort').value) m[LDL.id] = $('#ld_sort').value;
      else delete m[LDL.id];
    }
    localStorage.setItem('ldsort', JSON.stringify(m));
  } catch {}
  listUi();
};
LG.addEventListener('keydown', e => {
  const it = e.target.closest('.li');
  if (!it) return;
  if (e.key === 'Enter') openG(it.dataset.id);
  if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !$('#ld_sort').value) {
    e.preventDefault();
    const left = e.key === 'ArrowLeft',
      s = left ? it.previousElementSibling : it.nextElementSibling;
    if (s && s.classList.contains('li')) {
      left ? LG.insertBefore(it, s) : LG.insertBefore(s, it);
      renum();
      it.focus();
      saveOrder();
    }
  }
});
LG.onclick = async e => {
  const rm = e.target.closest('[data-rm]');
  if (rm) {
    if (!(await confirmX('Remover este jogo da lista?'))) return;
    const id = rm.dataset.rm;
    if (LDL.id) {
      await api('list_toggle', { list: LDL.id, game: id });
      await load();
    } else {
      LDL.ids = LDL.ids.filter(x => x !== id);
      listUi();
    }
    return;
  }
  const it = e.target.closest('.li');
  if (it) openG(it.dataset.id);
};

// ---- Exportar lista como imagem ----
const loadImg = u =>
  new Promise(ok => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = u;
  });
async function gameImg(g) {
  const tries = [];
  if (g.cover) tries.push(coverSrc(g));
  else {
    if (g.capsule) tries.push(g.capsule);
    if (g.appid)
      tries.push(
        `https://cdn.akamai.steamstatic.com/steam/apps/${g.appid}/library_600x900.jpg`,
        `https://cdn.akamai.steamstatic.com/steam/apps/${g.appid}/header.jpg`
      );
  }
  for (const u of tries) {
    const r = await api('img_b64', { url: u });
    if (r.data) {
      const i = await loadImg(r.data);
      if (i) return i;
    }
  }
  return null;
}
function fitTxt(c, t, w) {
  if (c.measureText(t).width <= w) return t;
  while (t.length > 1 && c.measureText(t + '…').width > w) t = t.slice(0, -1);
  return t + '…';
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
async function exportList(fmt, ori) {
  const gs = LDL.ids.map(id => S.games.find(g => g.id === id)).filter(Boolean);
  if (!gs.length) return note('A lista está vazia.');
  const btn = $('#ld_exp');
  btn.disabled = true;
  $('#ld_n').textContent = 'Gerando imagem...';
  try {
    const imgs = await Promise.all(gs.map(gameImg));
    const ac = (getComputedStyle(document.documentElement).getPropertyValue('--acb') || '#1f9d6b').trim() || '#1f9d6b';
    // Horizontal: 10 por fileira, 4 fileiras (40 por imagem). Vertical: 4 por fileira, 5 fileiras (20 por imagem). Passou disso, vira outra imagem.
    const cols = Math.min(gs.length, ori === 'h' ? 10 : 4),
      per = cols * (ori === 'h' ? 4 : 5),
      cw = 300,
      ch = 450,
      gap = 28,
      pad = 70,
      nameH = 60,
      headH = 206;
    const pages = Math.ceil(gs.length / per),
      title = (LDL.name || '').trim() || 'Minha lista',
      items = [];
    for (let p = 0; p < pages; p++) {
      const part = gs.slice(p * per, (p + 1) * per),
        rows = Math.ceil(part.length / cols);
      const W = Math.max(pad * 2 + cols * cw + (cols - 1) * gap, 900),
        H = headH + rows * (ch + nameH + gap) + pad + 30;
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const c = cv.getContext('2d');
      const bg = c.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#141b2b');
      bg.addColorStop(1, '#0b0f19');
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.fillStyle = ac;
      c.fillRect(pad, pad + 6, 8, 64);
      c.fillStyle = '#f2f5fa';
      c.font = '800 58px "Segoe UI",Arial,sans-serif';
      c.textBaseline = 'alphabetic';
      c.fillText(fitTxt(c, title, W - pad * 2 - 30), pad + 26, pad + 54);
      c.fillStyle = '#8b93a5';
      c.font = '500 23px "Segoe UI",Arial,sans-serif';
      c.fillText(
        `${gs.length} ${gs.length === 1 ? 'jogo' : 'jogos'}` + (pages > 1 ? `  ·  parte ${p + 1} de ${pages}` : ''),
        pad + 26,
        pad + 94
      );
      const gw = cols * cw + (cols - 1) * gap,
        x0 = Math.round((W - gw) / 2);
      part.forEach((g, j) => {
        const i = p * per + j;
        const x = x0 + (j % cols) * (cw + gap),
          y = headH + Math.floor(j / cols) * (ch + nameH + gap);
        c.save();
        rr(c, x, y, cw, ch, 16);
        c.clip();
        c.fillStyle = '#232a3b';
        c.fillRect(x, y, cw, ch);
        const im = imgs[i];
        if (im) {
          const s = Math.max(cw / im.width, ch / im.height),
            w = im.width * s,
            h = im.height * s;
          c.drawImage(im, x + (cw - w) / 2, y + (ch - h) / 2, w, h);
        } else {
          c.fillStyle = '#8b93a5';
          c.font = '700 100px "Segoe UI",Arial';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText((g.name || '?')[0].toUpperCase(), x + cw / 2, y + ch / 2);
          c.textAlign = 'left';
        }
        c.restore();
        c.textBaseline = 'alphabetic';
        if (LDL.ranked) {
          const col = i === 0 ? '#f5c542' : i === 1 ? '#c9d1dc' : i === 2 ? '#d9894b' : '#2a3347',
            tx = i < 3 ? '#15110a' : '#f2f5fa',
            bw = i >= 99 ? 66 : 56;
          c.fillStyle = '#0008';
          rr(c, x + 9, y + 9, bw + 2, 48, 11);
          c.fill();
          c.fillStyle = col;
          rr(c, x + 9, y + 9, bw, 46, 11);
          c.fill();
          c.fillStyle = tx;
          c.font = '800 26px "Segoe UI",Arial';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(i + 1), x + 9 + bw / 2, y + 32);
          c.textAlign = 'left';
          c.textBaseline = 'alphabetic';
        }
        c.fillStyle = '#e6eaf2';
        c.font = '600 21px "Segoe UI",Arial';
        c.fillText(fitTxt(c, g.name || '', cw), x, y + ch + 32);
      });
      c.fillStyle = '#5b647a';
      c.font = '500 17px "Segoe UI",Arial';
      c.textAlign = 'right';
      c.fillText('Registrando Games', W - pad, H - 26);
      c.textAlign = 'left';
      items.push({
        data: cv.toDataURL(fmt === 'jpg' ? 'image/jpeg' : 'image/png', 0.93),
        name: pages > 1 ? `${title} (${p + 1} de ${pages})` : title
      });
    }
    const r = await api('save_imgs', { items, ext: fmt });
    if (r && r.error) note('Não consegui salvar a imagem.');
  } catch {
    note('Não consegui gerar a imagem.');
  }
  btn.disabled = false;
  listUi();
}
let EXO = 'v',
  EXF = 'png';
try {
  const v = JSON.parse(localStorage.getItem('expopt')) || {};
  if (v.o) EXO = v.o;
  if (v.f) EXF = v.f;
} catch {}
function exUi() {
  document.querySelectorAll('#ex_o [data-o]').forEach(b => b.classList.toggle('on', b.dataset.o === EXO));
  document.querySelectorAll('#ex_f [data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === EXF));
}
$('#ld_exp').onclick = () => {
  if (!LDL || !LDL.ids.length) return note('A lista está vazia.');
  exUi();
  $('#exd').showModal();
};
$('#ex_o').onclick = e => {
  const b = e.target.closest('[data-o]');
  if (b) {
    EXO = b.dataset.o;
    exUi();
  }
};
$('#ex_f').onclick = e => {
  const b = e.target.closest('[data-f]');
  if (b) {
    EXF = b.dataset.f;
    exUi();
  }
};
$('#ex_ok').onclick = () => {
  try {
    localStorage.setItem('expopt', JSON.stringify({ o: EXO, f: EXF }));
  } catch {}
  $('#exd').close();
  exportList(EXF, EXO);
};
$('#ld_expo').onclick = e => {
  const b = e.target.closest('[data-x]');
  if (b) exportList(b.dataset.x);
};
LD.addEventListener('close', () => {
  $('#ld_expo').hidden = true;
  $('#ld_exp').hidden = false;
});
$('#ld_rank').onchange = async () => {
  LDL.ranked = $('#ld_rank').checked;
  LG.classList.toggle('norank', !LDL.ranked);
  if (LDL.id) {
    await api('list_save', { id: LDL.id, ranked: LDL.ranked });
    await load();
  }
};
$('#ld_name').onchange = async () => {
  const n = $('#ld_name').value.trim();
  LDL.name = n;
  if (LDL.id && n) {
    await api('list_save', { id: LDL.id, name: n });
    await load();
  }
};
$('#ld_name').onkeydown = e => {
  if (e.key === 'Enter' && !LDL.id) {
    e.preventDefault();
    $('#ld_new').click();
  }
};
$('#ld_new').onclick = async () => {
  const n = $('#ld_name').value.trim();
  if (!n) {
    $('#ld_name').focus();
    return;
  }
  await api('list_save', { name: n, ids: LDL.ids, ranked: LDL.ranked });
  await load();
  const l = S.lists[S.lists.length - 1];
  if (l) {
    LDL.id = l.id;
    LDL.name = n;
  }
  listUi();
};
$('#ld_del').onclick = async () => {
  if (await confirmX('Excluir esta lista? Os jogos não serão apagados.')) {
    await api('list_delete', { id: LDL.id });
    LD.close();
    await load();
  }
};
// incluir jogos na lista
let ADS = new Set();
function openPicker() {
  ADS = new Set();
  $('#ad_q').value = '';
  adUi();
  AD.showModal();
  $('#ad_q').focus();
}
function adUi() {
  const q = nz($('#ad_q').value).split(/\s+/).filter(Boolean),
    have = new Set(LDL.ids);
  const l = S.games.filter(g => !g.hidden && q.every(t => (nz(g.name) + ' ' + nz(g.sortname)).includes(t))).sort(NC);
  $('#ad_g').innerHTML =
    l
      .map(g => {
        const base = coverSrc(g),
          fb = FB[base],
          src = fb === 'none' ? '' : fb || base,
          on = ADS.has(g.id),
          inl = have.has(g.id);
        return `<div class="ai${on ? ' sel' : ''}${inl ? ' dim' : ''}" tabindex="0" data-id="${g.id}" title="${esc(g.name)}"><div class="cv${src ? '' : ' noimg'}" data-i="${esc(g.name || '?')}">${src ? `<img src="${esc(src)}" loading="lazy" data-a="${g.appid || ''}" data-k="${esc(base)}" onerror="imgErr(this)" alt="">` : ''}${on ? '<span class="chk">✓</span>' : ''}${inl ? '<span class="run">Na lista</span>' : ''}</div><div class="n">${esc(g.name)}</div></div>`;
      })
      .join('') || '<div class="empty">Nenhum jogo encontrado.</div>';
  adCount();
}
function adCount() {
  $('#ad_n').textContent = ADS.size ? `${ADS.size} selecionado(s)` : '';
  $('#ad_ok').disabled = !ADS.size;
}
$('#ad_q').oninput = adUi;
$('#ad_g').onclick = e => {
  const it = e.target.closest('.ai');
  if (!it || it.classList.contains('dim')) return;
  const id = it.dataset.id;
  if (ADS.has(id)) {
    ADS.delete(id);
    it.classList.remove('sel');
    const c = it.querySelector('.chk');
    if (c) c.remove();
  } else {
    ADS.add(id);
    it.classList.add('sel');
    it.querySelector('.cv').insertAdjacentHTML('beforeend', '<span class="chk">✓</span>');
  }
  adCount();
};
$('#ad_ok').onclick = async () => {
  const ids = [...ADS];
  AD.close();
  if (LDL.id) {
    await api('list_add', { id: LDL.id, ids });
    await load();
  } else {
    LDL.ids.push(...ids.filter(i => !LDL.ids.includes(i)));
    listUi();
  }
};
$('#ld_add').onclick = openPicker;
let NEWFORLIST = false,
  NEWFORT5 = false;
$('#ad_new').onclick = () => {
  AD.close();
  NEWFORLIST = true;
  openG();
};
D.addEventListener('close', () =>
  setTimeout(() => {
    NEWFORLIST = false;
    NEWFORT5 = false;
  }, 50)
);

// ---- Top 5 favoritos ----
const top5 = () => {
  const ok = new Set(S.games.map(g => g.id));
  return (S.top5 || []).filter(id => ok.has(id)).slice(0, 5);
};
const CROWN =
  '<svg class="crown" viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><path d="M2.5 18.5h19L23 6.5l-5.2 4.3L12 3 6.2 10.8 1 6.5z" fill="#f5c542" stroke="#b8860b" stroke-width="1.2" stroke-linejoin="round"/><rect x="2.5" y="19.6" width="19" height="2.6" rx="1.2" fill="#f5c542" stroke="#b8860b" stroke-width="1.2"/></svg>';
const T5V = [3, 1, 0, 2, 4];
// cor do jogo "rei" do Top 5 (borda, coroa e o título "Top 5 favoritos"); dourado por padrão, escolhida em Editar perfil
const T5GOLD = '#f5c542',
  T5SW = [T5GOLD, '#c9d1dc', '#d9894b', '#e5484d', '#ff5fa2', '#a874ff', '#4f8cff', '#2ec4d6', '#3fb950', '#f2f2f2'];
const t5Col = () => ((S.profile || {}).t5c && /^#[0-9a-f]{6}$/i.test(S.profile.t5c) ? S.profile.t5c : T5GOLD);
const t5ColApply = () => document.documentElement.style.setProperty('--t5c', t5Col());
function t5ColUi() {
  const c = t5Col();
  $('#pf_t5c').value = c;
  if (document.activeElement !== $('#pf_t5x')) $('#pf_t5x').value = c;
  $('#pf_t5s').innerHTML = T5SW.map(
    x =>
      `<button type="button" class="swb${x === c ? ' on' : ''}" data-t5c="${x}" style="background:${x}" title="${x === T5GOLD ? 'Dourado (padrão)' : x}" aria-label="${x === T5GOLD ? 'Dourado (padrão)' : 'Cor ' + x}"></button>`
  ).join('');
}
let T5CT = null;
function t5ColSet(v) {
  const c = v === T5GOLD ? '' : v;
  S.profile = { ...(S.profile || {}), t5c: c };
  t5ColApply();
  t5ColUi();
  clearTimeout(T5CT);
  T5CT = setTimeout(() => api('profile_set', { t5c: c }), 300);
}
$('#pf_t5c').oninput = e => t5ColSet(e.target.value.toLowerCase());
$('#pf_t5x').oninput = e => {
  let v = e.target.value.trim();
  if (v && v[0] !== '#') v = '#' + v;
  if (/^#[0-9a-f]{6}$/i.test(v)) t5ColSet(v.toLowerCase());
};
$('#pf_t5s').onclick = e => {
  const b = e.target.closest('[data-t5c]');
  if (b) t5ColSet(b.dataset.t5c);
};
const t5on = () => FAV && !PROF && VIEW !== 'list' && F.smart !== 'lists' && !BYL() && !BYY() && !$('#q').value.trim();
function t5Els(ids, nOther) {
  const mk = (key, h) => {
    const o = CC.get(key);
    if (o && o.h === h) return o.el;
    const t = document.createElement('template');
    t.innerHTML = h;
    const el = t.content.firstElementChild;
    const rw = el.querySelector('.t5r');
    // as capas ficam na ordem 4, 2, 1, 3, 5 (o 1º no meio); ao arrastar, a posição na tela vira o ranking
    if (rw)
      sortable(
        rw,
        '.t5s[data-t5]',
        () => {
          const R = [];
          [...rw.children]
            .filter(c => c.matches('.t5s'))
            .forEach((c, v) => {
              if (c.dataset.t5) R[T5V[v]] = c.dataset.t5;
            });
          t5Save(R.filter(Boolean));
        },
        { axis: 'x' }
      );
    CC.set(key, { el, h });
    return el;
  };
  const slots = T5V.map(i => {
    const g = S.games.find(x => x.id === ids[i]);
    if (!g)
      return `<button type="button" class="t5s t5e" data-t5add="${i}" aria-label="Escolher jogo para a posição ${i + 1}"><span>+</span>Escolher jogo</button>`;
    return `<div class="t5s${i === 0 ? ' gold' : ''}" data-t5="${g.id}" data-pos="${i}">${i === 0 ? CROWN : ''}${card(g)}<span class="t5n">${i + 1}</span><button type="button" class="t5x" data-t5x="${g.id}" title="Tirar do top 5" aria-label="Tirar do top 5">×</button></div>`;
  }).join('');
  const out = [mk('h:t5', `<div class="t5"><div class="t5h">Top 5 favoritos</div><div class="t5r">${slots}</div></div>`)];
  if (nOther) out.push(mk('h:t5o', '<div class="t5o">Outros favoritos</div>'));
  return out;
}
async function t5Save(ids) {
  S.top5 = ids;
  render();
  await api('top5_set', { ids });
  await load();
}
const T5D = $('#t5d');
let T5POS = 0;
function t5Ui() {
  const q = nz($('#t5_q').value).split(/\s+/).filter(Boolean),
    have = new Set(top5());
  const l = S.games.filter(g => !g.hidden && q.every(t => (nz(g.name) + ' ' + nz(g.sortname)).includes(t))).sort(NC);
  $('#t5_g').innerHTML =
    l
      .map(g => {
        const base = coverSrc(g),
          fb = FB[base],
          src = fb === 'none' ? '' : fb || base,
          inl = have.has(g.id);
        return `<div class="ai${inl ? ' dim' : ''}" tabindex="0" data-id="${g.id}" title="${esc(g.name)}"><div class="cv${src ? '' : ' noimg'}" data-i="${esc(g.name || '?')}">${src ? `<img src="${esc(src)}" loading="lazy" data-a="${g.appid || ''}" data-k="${esc(base)}" onerror="imgErr(this)" alt="">` : ''}${inl ? '<span class="run">No top 5</span>' : ''}</div><div class="n">${esc(g.name)}</div></div>`;
      })
      .join('') || '<div class="empty">Nenhum jogo encontrado.</div>';
}
$('#t5_q').oninput = t5Ui;
$('#t5_new').onclick = () => {
  T5D.close();
  NEWFORT5 = true;
  openG();
};
$('#t5_g').onclick = e => {
  const it = e.target.closest('.ai');
  if (!it || it.classList.contains('dim')) return;
  T5D.close();
  t5Save([...top5(), it.dataset.id].slice(0, 5));
};
$('#grid').addEventListener(
  'click',
  e => {
    const x = e.target.closest('[data-t5x]');
    if (x) {
      e.stopPropagation();
      t5Save(top5().filter(id => id !== x.dataset.t5x));
      return;
    }
    const a = e.target.closest('[data-t5add]');
    if (a) {
      e.stopPropagation();
      T5POS = +a.dataset.t5add;
      $('#t5_q').value = '';
      t5Ui();
      T5D.showModal();
      $('#t5_q').focus();
    }
  },
  true
);
// ---- Perfil (tela inicial): foto, nome, números, continuar jogando, Top 5 da vida e estatísticas ----
const profSig = () => JSON.stringify([F.smart, F.sp, F.status, F.platform, F.genre, F.list, $('#q').value, YR, $('#sort').value, VIEW]);
function profGo() {
  DET = null;
  PROF = true;
  INST = FAV = false;
  PFSHT = 0;
  F = { smart: 'all' };
  YR = 0;
  $('#q').value = '';
  PROFSIG = profSig();
  CC.clear();
  $('#grid').replaceChildren();
  render();
  $('#grid').scrollTop = 0;
}
// fileiras do perfil (Continuar jogando e listas): as capas têm o tamanho da biblioteca; cabem quantas couberem na largura
const PFPG = {};
// largura real de uma capa na grade (as colunas esticam para preencher a linha); o Top 5 usa a mesma
function cardW(cw) {
  const cs = getComputedStyle(document.documentElement),
    w = parseFloat(cs.getPropertyValue('--w')) || 150,
    gx = parseFloat(cs.getPropertyValue('--gx')) || 18,
    n = Math.max(1, Math.floor((cw + gx) / (w + gx)));
  return (cw - (n - 1) * gx) / n;
}
function pfPer() {
  const g = $('#grid'),
    cs = getComputedStyle(document.documentElement),
    cw = Math.min(g.clientWidth - 44, 1456) - 44,
    w = parseFloat(cs.getPropertyValue('--w')) || 150,
    gx = parseFloat(cs.getPropertyValue('--gx')) || 18;
  return Math.max(1, Math.floor((cw + gx) / (w + gx)));
}
function pfRowHtml(key, title, games) {
  const n = pfPer(),
    np = Math.max(1, Math.ceil(games.length / n)),
    p = (PFPG[key] = Math.max(0, Math.min(PFPG[key] || 0, np - 1))),
    ar = (k, dis, d) =>
      `<button type="button" data-pf="${k}" data-ps="${esc(key)}"${dis ? ' disabled' : ''} aria-label="${k === 'prev' ? 'Anteriores' : 'Próximos'}" title="${k === 'prev' ? 'Anteriores' : 'Próximos'}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return `<div class="pf-sec pf-cont" data-pfs="${esc(key)}"><div class="pf-ch"><h3>${esc(title)}</h3>${np > 1 ? ar('prev', p === 0, 'm15 18-6-6 6-6') + ar('next', p >= np - 1, 'm9 18 6-6-6-6') : ''}</div><div class="pf-row" style="--n:${n}">${games
    .slice(p * n, p * n + n)
    .map(g => card(g))
    .join('')}</div></div>`;
}
const nfmt = n => Math.round(n).toLocaleString('pt-BR');
const PFI = {
  exp: '<path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  play: '<path d="M6 4l14 8-14 8z"/>',
  plat: '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 12h4M8 10v4"/><path d="M15 11h.01M18 13h.01"/>',
  rep: '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const pfIc = (k, s = 15) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PFI[k]}</svg>`;
function profData() {
  const V = S.games.filter(g => !g.hidden && !g.cat),
    T = V.filter(topOnly),
    yNow = new Date().getFullYear();
  const pl = new Map();
  for (const g of V) {
    const p = canonP(g.platform) || 'Sem plataforma',
      o = pl.get(p) || { n: 0, s: 0 };
    o.n++;
    o.s += secs1(g);
    pl.set(p, o);
  }
  // terminados = data em "Finalizado em" de cada jogo da biblioteca (igual ao filtro); rejogadas contadas à parte
  const yr = new Map(),
    ry = new Map(),
    addY = (M, ts) => {
      if (!ts) return;
      const y = new Date(ts * 1000).getFullYear();
      M.set(y, (M.get(y) || 0) + 1);
    };
  for (const g of V) {
    addY(yr, g.finished);
    for (const r of g.replays || []) addY(ry, r);
  }
  const gen = new Map();
  for (const g of T) for (const x of g.genres || []) gen.set(x, (gen.get(x) || 0) + 1);
  const sc = T.filter(g => g.score != null && g.score !== ''),
    rep = T.filter(g => (g.replays || []).length).sort((a, b) => b.replays.length - a.replays.length || secs(b) - secs(a))[0],
    most = T.filter(g => secs(g) > 0).sort((a, b) => secs(b) - secs(a))[0],
    G0 = [...gen].sort((a, b) => b[1] - a[1])[0];
  return {
    n: V.length,
    hrs: V.reduce((a, g) => a + secs1(g), 0) / 3600,
    fin: V.filter(g => g.finished || FINS(g.status)).length,
    lists: (S.lists || []).length,
    plats: [...pl].sort((a, b) => b[1].n - a[1].n).slice(0, 6),
    years: [...yr].sort((a, b) => a[0] - b[0]).slice(-12),
    yNow,
    finNow: yr.get(yNow) || 0,
    repNow: ry.get(yNow) || 0,
    ry,
    avg: sc.length ? sc.reduce((a, g) => a + +g.score, 0) / sc.length : null,
    nsc: sc.length,
    genre: G0,
    rep,
    most,
    recent: T.filter(recOk)
      .sort((a, b) => recLP(b) - recLP(a))
      .slice(0, 40)
  };
}
function profBanner() {
  const P = S.profile || {};
  return P.banner || '';
}
const profAv = (P, cls = 'pf-av') =>
  `<div class="${cls}${P.avBorder === false ? ' nob' : ''}">${P.avatar ? `<img src="${esc(P.avatar)}" alt="">` : `<span>${esc((P.name || '?').trim()[0] || '?').toUpperCase()}</span>`}</div>`;
function profHero(d) {
  const P = S.profile || {},
    bn = profBanner();
  return `<div class="pf-hero"><div class="pf-ban"${bn ? ` style="background-image:url('${esc(bn).replace(/'/g, '%27')}')"` : ''}${bn && P.bannerA ? ` data-pbg="${esc(bn)}"` : ''}></div><div class="pf-top">${profAv(P)}<div class="pf-id"><h1>${esc(P.name || 'Jogador')}</h1><div class="pf-st"><span><b>${nfmt(d.n)}</b> jogos</span><span><b>${nfmt(d.hrs)}</b> horas jogadas</span><span><b>${nfmt(d.fin)}</b> terminados</span><span><b>${nfmt(d.lists)}</b> ${d.lists === 1 ? 'lista' : 'listas'}</span></div></div><span class="sp"></span><button type="button" data-pf="exp">${pfIc('exp')}Exportar card</button><button type="button" data-pf="edit">${pfIc('edit')}Editar perfil</button></div></div>`;
}
const pfMini = (g, sub) => {
  const base = coverSrc(g),
    fb = FB[base],
    src = fb === 'none' ? '' : fb || base;
  return `<div class="pf-g" data-pfg="${g.id}" role="button" tabindex="0"><div class="cv${src ? '' : ' noimg'}" data-i="${esc(g.name || '?')}">${src ? `<img src="${esc(src)}" loading="lazy" data-a="${g.appid || ''}" data-k="${esc(base)}" onerror="imgErr(this)" alt="">` : ''}</div><div><b>${esc(g.name)}</b>${sub}</div></div>`;
};
function profNums(d) {
  const mx = Math.max(1, ...d.plats.map(x => x[1].n)),
    ymx = Math.max(1, ...d.years.map(x => x[1])),
    rec = d.years.find(x => x[1] === ymx);
  const plat = d.plats.length
    ? d.plats
        .map(
          ([p, o]) =>
            `<div class="pf-bar" title="${o.n} ${o.n === 1 ? 'jogo' : 'jogos'} · ${fmt(o.s)}"><span>${esc(dispP(p))}</span><i><em style="width:${Math.max(2, (o.n / mx) * 100).toFixed(1)}%"></em></i><b>${o.n}</b></div>`
        )
        .join('')
    : '<p class="mu">Nenhum jogo ainda.</p>';
  const yrs = d.years.length
    ? `<div class="pf-yrs">${d.years.map(([y, n]) => `<div class="pf-y${n === ymx ? ' on' : ''}" title="${n} ${n === 1 ? 'jogo terminado' : 'jogos terminados'} em ${y}${d.ry.get(y) ? ` · ${d.ry.get(y)} ${d.ry.get(y) === 1 ? 'rejogada' : 'rejogadas'}` : ''}"><small>${n}</small><div class="pf-yb"><i style="height:${Math.max(3, (n / ymx) * 100).toFixed(1)}%"></i></div><span>${y}</span></div>`).join('')}</div><p class="pf-rec">Seu ano recorde: <b>${rec[0]}</b>, com <b>${rec[1]} ${rec[1] === 1 ? 'jogo terminado' : 'jogos terminados'}</b></p>`
    : '<p class="mu">Marque a data em que terminou seus jogos para ver o gráfico por ano.</p>';
  const tops =
    (d.most ? pfMini(d.most, `<span>Mais jogado · <b>${fmt(secs(d.most))}</b></span>`) : '') +
    (d.rep
      ? pfMini(
          d.rep,
          `<span>Mais rejogado · jogado <b>${d.rep.replays.length + 1} vezes</b></span><small>${[d.rep.finished, ...d.rep.replays]
            .filter(Boolean)
            .map(x => new Date(x * 1000).getFullYear())
            .join(' · ')}</small>`
        )
      : '');
  const tile = (v, l) => `<div class="pf-tile"><b>${v}</b><span>${l}</span></div>`;
  return `<div class="pf-sec"><h3>Seus números</h3><div class="pf-num">
<div class="pf-card"><h4>${pfIc('plat')}Plataformas mais jogadas</h4>${plat}</div>
<div class="pf-card"><h4>${pfIc('rep')}Destaques</h4>${tops || '<p class="mu">Jogue um pouco para aparecer aqui.</p>'}</div>
<div class="pf-card"><h4>${pfIc('cal')}Jogos terminados por ano</h4>${yrs}</div>
<div class="pf-card"><h4>${pfIc('star')}Resumo</h4><div class="pf-tiles">${tile(d.avg != null ? scF(d.avg.toFixed(1)) : '–', d.avg != null ? `nota média (${d.nsc} ${d.nsc === 1 ? 'jogo' : 'jogos'})` : 'nota média')}${tile(nfmt(d.finNow), 'terminados em ' + d.yNow + (d.repNow ? ` (+${d.repNow} ${d.repNow === 1 ? 'rejogada' : 'rejogadas'})` : ''))}${d.genre ? `<div class="pf-tile w"><b>${esc(d.genre[0])}</b><span>gênero que mais aparece (${d.genre[1]} jogos)</span></div>` : ''}</div></div>
</div></div>`;
}
// seções da tela de perfil (ordem e quais aparecem ficam no perfil salvo)
const PFSEC = [
  ['t5', 'Top 5 favoritos'],
  ['cont', 'Continuar jogando'],
  ['shots', 'Capturas recentes'],
  ['nums', 'Seus números']
];
// além das seções fixas, cada lista criada pode virar uma fileira ("l:<id>"); listas começam desligadas
function pfSecs() {
  const P = S.profile || {},
    base = PFSEC.map(x => x[0]),
    keys = [...base, ...(S.lists || []).map(l => 'l:' + l.id)],
    saved = P.secs || [],
    ord = [...new Set(saved.filter(k => keys.includes(k)))];
  keys.forEach((k, i) => {
    if (ord.includes(k)) return;
    const at = k.startsWith('l:') ? -1 : ord.indexOf(keys[i - 1]);
    at >= 0 ? ord.splice(at + 1, 0, k) : ord.push(k);
  });
  const off = new Set(P.secOff || []);
  return ord.map(k => {
    const list = k.startsWith('l:');
    return {
      k,
      list,
      on: list ? saved.includes(k) && !off.has(k) : !off.has(k),
      l: list ? ((S.lists || []).find(l => 'l:' + l.id === k) || {}).name || 'Lista' : PFSEC.find(x => x[0] === k)[1]
    };
  });
}
// capturas recentes (as que o app tira com o atalho durante o jogo)
let PFSH = null,
  PFSHT = 0,
  PFSHB = false;
async function pfShotsLoad(force) {
  if (PFSHB || (!force && PFSH && Date.now() - PFSHT < 60e3)) return;
  PFSHB = true;
  try {
    const pk = (S.profile || {}).shotPick || [];
    let r = pk.length ? await api('shots', { files: pk }) : null;
    if (!r || !r.items || !r.items.length) r = await api('shots', { lim: 24 });
    PFSH = (r && r.items) || [];
  } catch {
    PFSH = PFSH || [];
  }
  PFSHT = Date.now();
  PFSHB = false;
  if (PROF && !DET) render();
}
// faixa de capturas: passa sozinha em loop e dá para clicar e arrastar para os lados
function pfMq(w) {
  if (w._mq && w._mq.on) return;
  const t = w.querySelector('.pf-sht'),
    st = (w._mq = { x: (w._mq && w._mq.x) || 0, drag: null, moved: false, hover: false, last: performance.now(), on: true }),
    red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = now => {
    if (!w.isConnected) {
      st.on = false;
      return;
    }
    const dt = Math.min(64, now - st.last),
      half = t.scrollWidth / 2 + 7,
      n = +getComputedStyle(t).getPropertyValue('--n') || 1,
      spd = half / (n * (+w.dataset.spi || 5) * 1000);
    st.last = now;
    if (!st.drag && !st.hover && !red && !document.hidden) st.x -= dt * spd;
    if (half > 7) st.x = ((st.x % half) - half) % half || 0;
    t.style.transform = `translateX(${st.x}px)`;
    requestAnimationFrame(loop);
  };
  if (!w._mqEv) {
    w._mqEv = true;
    w.addEventListener('pointerenter', () => w._mq && (w._mq.hover = true));
    w.addEventListener('pointerleave', () => w._mq && (w._mq.hover = false));
    // o arraste é acompanhado pela janela toda (outros elementos do perfil também escutam o mouse)
    w.addEventListener(
      'pointerdown',
      e => {
        if (e.button || !w._mq) return;
        const s = w._mq;
        s.drag = { x0: e.clientX, s: s.x };
        s.moved = false;
        const mv = ev => {
          if (!s.drag) return;
          const dx = ev.clientX - s.drag.x0;
          if (!s.moved && Math.abs(dx) > 5) {
            s.moved = true;
            w.classList.add('drag');
          }
          if (s.moved) {
            s.x = s.drag.s + dx;
            ev.preventDefault();
          }
        };
        const up = () => {
          s.drag = null;
          w.classList.remove('drag');
          removeEventListener('pointermove', mv, true);
          removeEventListener('pointerup', up, true);
          removeEventListener('pointercancel', up, true);
          setTimeout(() => s.moved && (s.moved = false), 0);
        };
        addEventListener('pointermove', mv, true);
        addEventListener('pointerup', up, true);
        addEventListener('pointercancel', up, true);
      },
      true
    );
    w.addEventListener('dragstart', e => e.preventDefault());
  }
  requestAnimationFrame(loop);
}
// ---- escolher até 6 capturas fixas para a faixa do perfil ----
const PKD = $('#pkd');
let PK = [];
async function pkOpen() {
  PK = [...((S.profile || {}).shotPick || [])];
  $('#pk_g').innerHTML = '<div class="mu">Carregando capturas…</div>';
  PKD.showModal();
  const r = await api('shots', { lim: 3000 }),
    L = (r && r.items) || [];
  $('#pk_g').innerHTML = L.length
    ? L.map(
        x =>
          `<button type="button" class="pk-i" data-f="${esc(x.f)}" title="${esc(x.game)} · ${new Date(x.t * 1000).toLocaleString('pt-BR')}"><img src="${esc(x.thumb)}" loading="lazy" decoding="async" alt=""><b></b></button>`
      ).join('')
    : '<div class="mu">Nenhuma captura ainda.</div>';
  pkUi();
}
function pkUi() {
  $('#pk_g')
    .querySelectorAll('.pk-i')
    .forEach(b => {
      const i = PK.indexOf(b.dataset.f);
      b.classList.toggle('on', i >= 0);
      b.querySelector('b').textContent = i >= 0 ? i + 1 : '';
    });
  $('#pk_n').textContent = PK.length ? `${PK.length} de 6 escolhidas` : 'Nenhuma escolhida: a faixa mostra as capturas mais recentes';
}
$('#pk_g').onclick = e => {
  const b = e.target.closest('.pk-i');
  if (!b) return;
  const f = b.dataset.f,
    i = PK.indexOf(f);
  if (i >= 0) PK.splice(i, 1);
  else if (PK.length < 6) PK.push(f);
  else return note('Dá para escolher no máximo 6 capturas. Tire uma para trocar.');
  pkUi();
};
$('#pk_clr').onclick = () => {
  PK = [];
  pkUi();
};
$('#pk_ok').onclick = async () => {
  await api('profile_set', { shotPick: PK });
  PKD.close();
  await load();
  pfShotsLoad(true);
};
// velocidade da faixa de capturas (1 = bem devagar, 10 = rápida); padrão 5
const pfSpd = () => Math.max(1, Math.min(10, +(S.profile || {}).shotSpd || 5));
function profShots() {
  const L = PFSH || [],
    k = esc(kyLab((S.keys || {}).shot || 'F9')),
    pk = ((S.profile || {}).shotPick || []).length,
    all =
      `<button type="button" class="pf-all" data-pf="shpick" title="Escolher até 6 capturas que ficam passando aqui">${pk ? 'Fixas: ' + pk : 'Escolher'}</button>` +
      (L.length ? `<button type="button" class="pf-all" data-pf="shots">Ver todas</button>` : '');
  let body;
  if (!PFSH) body = '<div class="pf-shx mu">Carregando capturas…</div>';
  else if (!L.length)
    body = `<div class="pf-shx mu">Nenhuma captura ainda. Durante o jogo, aperte <b>${k}</b> para tirar uma e ela aparece aqui.</div>`;
  else {
    const it = L.map(
        (x, i) =>
          `<button type="button" class="pf-sh" data-pfsh="${i}" title="${esc(x.game)} · ${new Date(x.t * 1000).toLocaleString('pt-BR')}"><img src="${esc(x.thumb)}" loading="lazy" decoding="async" alt=""></button>`
      ).join(''),
      run = L.length >= 4;
    // a faixa passa sozinha (em loop, com a lista repetida); para quando o mouse está em cima
    body = `<div class="pf-shw${run ? ' mq' : ''}" data-spi="${(25 / pfSpd()).toFixed(2)}"><div class="pf-sht" style="--n:${L.length}">${it}${run ? it.replace(/<button /g, '<button tabindex="-1" aria-hidden="true" ') : ''}</div></div>`;
  }
  return `<div class="pf-sec pf-shots" data-pfs="shots"><div class="pf-ch"><h3>Capturas recentes</h3>${all}</div>${body}</div>`;
}
function renderProf(grid) {
  const d = profData(),
    mk = (key, h, fn) => {
      const o = CC.get(key);
      if (o && o.h === h) return o.el;
      const t = document.createElement('template');
      t.innerHTML = h;
      const el = t.content.firstElementChild;
      fn && fn(el);
      CC.set(key, { el, h });
      return el;
    };
  grid.style.setProperty('--t5w', cardW(Math.min(grid.clientWidth - 44, 1456) - 44) + 'px');
  const els = [mk('h:pfh', profHero(d))];
  for (const s of pfSecs()) {
    if (!s.on) continue;
    if (s.k === 't5') {
      const t = t5Els(top5(), 0);
      t[0].dataset.pfs = 't5';
      els.push(...t);
    } else if (s.k === 'cont' && d.recent.length) els.push(mk('h:pfc', pfRowHtml('cont', 'Continuar jogando', d.recent)));
    else if (s.list) {
      const L = (S.lists || []).find(l => 'l:' + l.id === s.k),
        gs = L ? L.ids.map(id => S.games.find(g => g.id === id)).filter(g => g && !g.hidden) : [];
      if (gs.length) els.push(mk('h:pf' + s.k, pfRowHtml(s.k, L.name, gs)));
    } else if (s.k === 'shots') {
      pfShotsLoad();
      els.push(mk('h:pfs', profShots()));
    } else if (s.k === 'nums') {
      const el = mk('h:pfn', profNums(d));
      el.dataset.pfs = 'nums';
      els.push(el);
    }
  }
  const cur = [...grid.children];
  if (cur.length !== els.length || cur.some((c, i) => c !== els[i])) grid.replaceChildren(...els);
  requestAnimationFrame(profFit);
  grid.querySelectorAll('.pf-shw.mq').forEach(pfMq);
}
// banner cresce até as duas primeiras seções (sem contar "Seus números") encostarem no fim da tela
function profFit() {
  const grid = $('#grid');
  if (!PROF || !grid.classList.contains('prof')) return;
  const ban = grid.querySelector('.pf-ban'),
    secs = [...grid.querySelectorAll(':scope>[data-pfs]')].filter(x => x.dataset.pfs !== 'nums').slice(0, 2),
    last = secs[secs.length - 1],
    row = last && (last.querySelector('.pf-row,.t5r,.pf-shw,.pf-shx') || last);
  if (!ban) return;
  ban.style.height = '';
  if (!row) return;
  const g = grid.getBoundingClientRect(),
    bottom = row.getBoundingClientRect().bottom - g.top + grid.scrollTop,
    gap = grid.clientHeight - bottom - 24;
  // só cresce: com capas grandes (tamanho escolhido no slide) o banner fica no tamanho normal e a tela rola
  if (gap > 0) ban.style.height = Math.min(ban.offsetHeight + gap, innerHeight * 0.6) + 'px';
}
// largura mudou: recalcula quantas capas cabem nas fileiras do perfil e o tamanho do Top 5
addEventListener('resize', () => (PROF || FAV) && requestAnimationFrame(render));
// ---- Editar perfil ----
const PFD = $('#pfd');
function profEdit() {
  const P = S.profile || {};
  $('#pf_name').value = P.name || '';
  $('#pf_av').innerHTML = profAv(P, 'pf-av sm');
  $('#pf_avx').hidden = $('#pf_avadj').hidden = !P.avatar;
  if (P.avatarA) $('#pf_avadj').hidden = true; // foto animada não tem recorte
  $('#pf_avb').checked = P.avBorder !== false;
  $('#pf_bn').style.backgroundImage = profBanner() ? `url('${profBanner().replace(/'/g, '%27')}')` : '';
  $('#pf_bnrm').hidden = $('#pf_bnadj').hidden = !P.banner;
  if (P.bannerA) $('#pf_bnadj').hidden = true; // banner animado não tem recorte
  $('#pf_bn').dataset.pbg = P.bannerA ? P.banner : '';
  requestAnimationFrame(() => animApply());
  pfSecUi();
  t5ColUi();
  $('#pf_spd').value = pfSpd();
  $('#pf_spdv').textContent = pfSpdL(pfSpd());
  if (!PFD.open) PFD.showModal();
}
const GRIP =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
function pfSecUi() {
  const A = pfSecs(),
    L = A.filter(s => !s.list || s.on);
  $('#pf_secs').innerHTML = L.map(
    (s, i) =>
      `<div class="pfs-r${s.on ? '' : ' off'}${s.list ? ' lst' : ''}" data-s="${esc(s.k)}"><span class="pfs-g" title="Arraste para mudar a ordem">${GRIP}</span>${
        s.list
          ? `<span class="pfs-n"><em class="pfs-l">Lista</em>${esc(s.l)}</span>`
          : `<label class="tgl"><input type="checkbox" data-sk="${esc(s.k)}"${s.on ? ' checked' : ''}><span>${esc(s.l)}</span></label>`
      }<span class="sp"></span>${
        s.list
          ? `<button type="button" class="pfs-b pfs-x" data-rm="${esc(s.k)}" aria-label="Tirar ${esc(s.l)} do perfil" title="Tirar do perfil"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`
          : ''
      }<button type="button" class="pfs-b" data-mv="-1" data-k="${esc(s.k)}"${i === 0 ? ' disabled' : ''} aria-label="Subir ${esc(s.l)}" title="Subir"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></button><button type="button" class="pfs-b" data-mv="1" data-k="${esc(s.k)}"${i === L.length - 1 ? ' disabled' : ''} aria-label="Descer ${esc(s.l)}" title="Descer"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></div>`
  ).join('');
  // listas que ainda não estão no perfil: num seletor, para não encher a tela quando tiver muitas
  const fora = A.filter(s => s.list && !s.on);
  $('#pf_ladd').innerHTML =
    `<option value="">${fora.length ? '+ Adicionar uma lista ao perfil…' : (S.lists || []).length ? 'Todas as suas listas já estão no perfil' : 'Crie uma lista para mostrar no perfil'}</option>` +
    fora.map(s => `<option value="${esc(s.k)}">${esc(s.l)}</option>`).join('');
  $('#pf_ladd').disabled = !fora.length;
}
async function pfSecSave(order, off) {
  S.profile = { ...(S.profile || {}), secs: order, secOff: off };
  pfSecUi();
  if (PROF) render();
  await api('profile_set', { secs: order, secOff: off });
}
$('#pf_avb').onchange = async e => {
  const on = e.target.checked;
  S.profile = { ...(S.profile || {}), avBorder: on };
  $('#pf_av').innerHTML = profAv(S.profile, 'pf-av sm');
  if (PROF) render();
  await api('profile_set', { avBorder: on });
};
const pfSpdL = v => (v <= 2 ? 'Bem devagar' : v <= 4 ? 'Devagar' : v <= 6 ? 'Normal' : v <= 8 ? 'Rápida' : 'Bem rápida');
let PFSPT = null;
$('#pf_spd').oninput = e => {
  const v = +e.target.value;
  $('#pf_spdv').textContent = pfSpdL(v);
  S.profile = { ...(S.profile || {}), shotSpd: v };
  if (PROF) render();
  clearTimeout(PFSPT);
  PFSPT = setTimeout(() => api('profile_set', { shotSpd: v }), 300);
};
const pfSecRead = () => {
  const rows = [...$('#pf_secs').children];
  return [
    rows.map(r => r.dataset.s),
    rows
      .filter(r => {
        const i = r.querySelector('input');
        return i && !i.checked;
      })
      .map(r => r.dataset.s)
  ];
};
$('#pf_secs').onchange = e => {
  if (e.target.matches('[data-sk]')) pfSecSave(...pfSecRead());
};
$('#pf_ladd').onchange = e => {
  const k = e.target.value;
  if (!k) return;
  const [o, off] = pfSecRead();
  pfSecSave([...o, k], off);
};
$('#pf_secs').onclick = e => {
  const x = e.target.closest('[data-rm]');
  if (x) {
    const [o, off] = pfSecRead();
    return pfSecSave(
      o.filter(k => k !== x.dataset.rm),
      off
    );
  }
  const b = e.target.closest('[data-mv]');
  if (!b) return;
  const [o, off] = pfSecRead(),
    i = o.indexOf(b.dataset.k),
    j = i + +b.dataset.mv;
  if (j < 0 || j >= o.length) return;
  [o[i], o[j]] = [o[j], o[i]];
  pfSecSave(o, off);
  requestAnimationFrame(() => $(`#pf_secs [data-k="${o[j]}"][data-mv="${b.dataset.mv}"]`)?.focus());
};
sortable($('#pf_secs'), '.pfs-r', () => pfSecSave(...pfSecRead()), { axis: 'y', handle: '.pfs-g' });
// recorta e salva (src = imagem original nova; sem src = reajuste da original que já está salva)
async function profCrop(kind, src, st, keep) {
  const r = await cropOpen(src, kind, st);
  if (!r) return;
  const x = await api('profile_img', { kind, data: r.data, src: keep ? undefined : src, keep, st: r.st });
  if (x && x.error) return note(x.error);
  await load();
  profEdit();
}
async function profImg(kind) {
  const r = await api('pick_img');
  if (!r || !r.data) return;
  const an = animOf(r.data);
  if (an) return profAnim(kind, an);
  profCrop(kind, r.data);
}
async function profAdj(kind) {
  const P = S.profile || {},
    u = P[kind + 'Src'] || P[kind];
  if (!u) return;
  const r = await api('img_b64', { url: u.replace(/\?v=\d+$/, '') });
  if (!r || !r.data) return note('Não consegui abrir a imagem.');
  if (P[kind + 'Src']) profCrop(kind, r.data, P[kind + 'St'], true);
  else profCrop(kind, r.data); // imagem antiga, sem a original: a recortada vira a base
}
$('#pf_avadj').onclick = () => profAdj('avatar');
$('#pf_bnadj').onclick = () => profAdj('banner');
// ---- Ajustar a foto/banner: arrastar para posicionar e zoom ----
const CRD = $('#crd'),
  CRK = { avatar: { W: 340, H: 340, OW: 512, OH: 512 }, banner: { W: 744, H: 240, OW: 3840, OH: 1240 } }; // banner na proporção dos heroes do SteamGridDB (3840×1240 / 1920×620)
let CR = null;
function crDraw() {
  const c = CR,
    w = c.iw * c.s0 * c.z,
    h = c.ih * c.s0 * c.z;
  c.x = Math.min(0, Math.max(c.W - w, c.x));
  c.y = Math.min(0, Math.max(c.H - h, c.y));
  const i = $('#cr_i');
  i.style.width = w + 'px';
  i.style.height = h + 'px';
  i.style.transform = `translate(${c.x}px,${c.y}px)`;
}
function crZoom(z, px, py) {
  const c = CR,
    z2 = Math.max(1, Math.min(5, z));
  px = px ?? c.W / 2;
  py = py ?? c.H / 2;
  c.x = px - (px - c.x) * (z2 / c.z);
  c.y = py - (py - c.y) * (z2 / c.z);
  c.z = z2;
  $('#cr_z').value = z2;
  crDraw();
}
// st: posição salva antes ({ z, cx, cy }: zoom e o ponto da imagem, de 0 a 1, que fica no centro do recorte)
function cropOpen(src, kind, st0) {
  return new Promise(done => {
    const im = new Image();
    im.onload = () => {
      const k = CRK[kind];
      CR = { ...k, kind, im, iw: im.width, ih: im.height, z: 1, done };
      CR.s0 = Math.max(k.W / im.width, k.H / im.height);
      CR.x = (k.W - im.width * CR.s0) / 2;
      CR.y = (k.H - im.height * CR.s0) / 2;
      if (st0 && st0.z) {
        CR.z = Math.max(1, Math.min(5, st0.z));
        CR.x = k.W / 2 - st0.cx * im.width * CR.s0 * CR.z;
        CR.y = k.H / 2 - st0.cy * im.height * CR.s0 * CR.z;
      }
      const st = $('#cr_st');
      st.style.width = k.W + 'px';
      st.style.height = k.H + 'px';
      st.classList.toggle('round', kind === 'avatar');
      $('#cr_i').src = src;
      $('#cr_t').textContent = kind === 'avatar' ? 'Ajustar foto' : 'Ajustar banner';
      $('#cr_z').value = CR.z;
      crDraw();
      CRD.showModal();
    };
    im.onerror = () => {
      note('Não consegui abrir essa imagem.');
      done(null);
    };
    im.src = src;
  });
}
function crEnd(ok) {
  const c = CR;
  if (!c) return;
  CR = null;
  CRD.close();
  if (!ok) return c.done(null);
  const cv = document.createElement('canvas'),
    f = c.OW / c.W;
  cv.width = c.OW;
  cv.height = c.OH;
  const x = cv.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(c.im, c.x * f, c.y * f, c.iw * c.s0 * c.z * f, c.ih * c.s0 * c.z * f);
  const sc = c.s0 * c.z;
  c.done({ data: cv.toDataURL('image/jpeg', 0.92), st: { z: c.z, cx: (c.W / 2 - c.x) / (c.iw * sc), cy: (c.H / 2 - c.y) / (c.ih * sc) } });
}
$('#cr_z').oninput = e => CR && crZoom(+e.target.value);
$('#cr_ok').onclick = () => crEnd(true);
$('#cr_c').onclick = () => crEnd(false);
CRD.addEventListener('close', () => CR && crEnd(false));
{
  const st = $('#cr_st');
  let drag = null;
  st.addEventListener('pointerdown', e => {
    if (!CR) return;
    drag = { x: e.clientX - CR.x, y: e.clientY - CR.y };
    st.setPointerCapture(e.pointerId);
  });
  st.addEventListener('pointermove', e => {
    if (!drag || !CR) return;
    CR.x = e.clientX - drag.x;
    CR.y = e.clientY - drag.y;
    crDraw();
  });
  st.addEventListener('pointerup', () => (drag = null));
  st.addEventListener(
    'wheel',
    e => {
      if (!CR) return;
      e.preventDefault();
      const r = st.getBoundingClientRect();
      crZoom(CR.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false }
  );
}
$('#pf_avpc').onclick = () => profImg('avatar');
$('#pf_bnpc').onclick = () => profImg('banner');
// banner a partir das artes "hero" do SteamGridDB (busca por qualquer jogo)
const PBD = $('#pbd');
let PB = { page: 0, more: false, gen: 0, kind: 'hero', anim: false };
async function pbLoad(page) {
  const q = $('#pb_q').value.trim();
  if (!q) return;
  try {
    localStorage.setItem('pbq', q); // a próxima busca já abre com o último jogo pesquisado
  } catch {}
  const gen = ++PB.gen;
  PB.page = page;
  $('#pb_i').textContent = 'Buscando…';
  $('#pb_g').innerHTML = '';
  $('#pb_prev').disabled = $('#pb_next').disabled = true;
  const r = await api('sgdb', { id: 'novo', q, page, kind: PB.kind, anim: PB.kind === 'hero' && PB.anim });
  if (gen !== PB.gen) return;
  if (r.error) {
    $('#pb_i').textContent = r.error;
    return;
  }
  const it = r.items || [];
  PB.more = !!r.more;
  $('#pb_i').textContent = it.length
    ? PB.kind === 'icon'
      ? 'Clique na imagem para usar como foto. Depois você ajusta a posição e o zoom.'
      : PB.anim
        ? 'Clique na imagem para usar como banner animado.'
        : 'Clique na imagem para usar como banner. Depois você ajusta a posição e o zoom.'
    : 'Nada encontrado. Tente o nome em inglês.';
  $('#pb_g').innerHTML = it.map(x => sgThumb(x, '')).join('');
  $('#pb_p').textContent = 'Página ' + (page + 1) + (r.pages ? ' de ' + r.pages : '');
  $('#pb_prev').disabled = page === 0;
  $('#pb_next').disabled = !PB.more;
}
function pbOpen(kind) {
  PB.kind = kind;
  PB.gen++;
  $('#pb_t').textContent = kind === 'icon' ? 'Foto do SteamGridDB' : 'Banner do SteamGridDB';
  $('#pb_g').classList.toggle('ico', kind === 'icon');
  $('#pb_ty').hidden = kind !== 'hero';
  tyUi($('#pb_ty'), PB.anim);
  let q = '';
  try {
    q = localStorage.getItem('pbq') || '';
  } catch {}
  $('#pb_q').value = q; // abre vazia até a primeira busca; depois, com o último jogo pesquisado
  $('#pb_g').innerHTML = '';
  $('#pb_i').textContent = '';
  $('#pb_p').textContent = '';
  PBD.showModal();
  $('#pb_q').focus();
  $('#pb_q').select();
  if (q) pbLoad(0);
}
$('#pf_bnsg').onclick = () => pbOpen('hero');
$('#pf_avsg').onclick = () => pbOpen('icon');
$('#pb_ty').onclick = e => {
  const b = e.target.closest('[data-ty]');
  if (!b) return;
  PB.anim = b.dataset.ty === '1';
  tyUi($('#pb_ty'), PB.anim);
  pbLoad(0);
};
$('#sg_ty').onclick = e => {
  const b = e.target.closest('[data-ty]');
  if (!b) return;
  SGS.anim = b.dataset.ty === '1';
  tyUi($('#sg_ty'), SGS.anim);
  SGS.gen++;
  sgLoad(0);
};
function tyUi(el, anim) {
  el.querySelectorAll('[data-ty]').forEach(b => b.classList.toggle('on', (b.dataset.ty === '1') === !!anim));
}
$('#pb_go').onclick = () => pbLoad(0);
$('#pb_q').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    pbLoad(0);
  }
};
$('#pb_prev').onclick = () => pbLoad(Math.max(0, PB.page - 1));
$('#pb_next').onclick = () => pbLoad(PB.page + 1);
$('#pb_g').onclick = async e => {
  const i = e.target.closest('[data-u]');
  if (!i) return;
  $('#pb_i').textContent = 'Baixando a imagem…';
  const r = await api('img_b64', { url: i.dataset.u });
  if (!r || !r.data) {
    $('#pb_i').textContent = 'Não consegui baixar essa imagem. Tente outra.';
    return;
  }
  PBD.close();
  const an = animOf(r.data);
  if (an) return profAnim(PB.kind === 'icon' ? 'avatar' : 'banner', an);
  if (PB.kind === 'icon') return profCrop('avatar', r.data);
  profCrop('banner', r.data);
};
// foto/banner animado: sem recorte (a animação fica inteira, centralizada); o quadro parado é usado quando o app não está em foco
async function profAnim(kind, an) {
  try {
    const po = await new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => {
        const W = kind === 'avatar' ? 512 : 3840,
          H = kind === 'avatar' ? 512 : 1240,
          c = document.createElement('canvas'),
          s = Math.max(W / i.width, H / i.height);
        c.width = W;
        c.height = H;
        c.getContext('2d').drawImage(i, (W - i.width * s) / 2, (H - i.height * s) / 2, i.width * s, i.height * s);
        ok(c.toDataURL('image/jpeg', 0.9));
      };
      i.onerror = no;
      i.src = an;
    });
    const x = await api('profile_img', { kind, data: po, anim: an });
    if (x && x.error) return note(x.error);
    await load();
    profEdit();
  } catch {
    note('Não consegui usar essa imagem.');
  }
}

$('#pf_avx').onclick = async () => {
  await api('profile_img', { kind: 'avatar' });
  await load();
  profEdit();
};
$('#pf_bnrm').onclick = async () => {
  await api('profile_img', { kind: 'banner' });
  await load();
  profEdit();
};
$('#pf_name').onchange = async () => {
  await api('profile_set', { name: $('#pf_name').value });
  await load();
};
$('#pf_ok').onclick = async () => {
  await api('profile_set', { name: $('#pf_name').value });
  PFD.close();
  await load();
};
// ---- Exportar card do perfil (imagem) ----
// ---- Exportar card: escolher o que sai na imagem (Top 5 ou os jogos terminados num ano) ----
const PXD = $('#pxd');
const pxVis = () => S.games.filter(g => !g.hidden && !g.cat);
// terminados no ano: uma capa por jogo (versões do mesmo jogo em plataformas diferentes contam uma vez)
function pxYear(y) {
  const all = pxVis().filter(g => g.finished && new Date(g.finished * 1000).getFullYear() === +y),
    seen = new Set(),
    one = [];
  for (const g of [...all].sort((a, b) => a.finished - b.finished)) {
    const k = GP[g.id] || g.id;
    if (seen.has(k)) continue;
    seen.add(k);
    one.push(g);
  }
  return { games: one, secs: all.reduce((a, g) => a + secs1(g), 0) };
}
function pxGames(o) {
  if (o.mode === 'year') return pxYear(o.year).games;
  return top5()
    .map(id => S.games.find(g => g.id === id))
    .filter(Boolean);
}
const pxOpt = () => ({ mode: (PXD.querySelector('[name=pxm]:checked') || {}).value || 't5', year: $('#px_y').value });
function pxInfo() {
  const o = pxOpt(),
    G = pxGames(o),
    h = o.mode === 'year' ? pxYear(o.year).secs / 3600 : 0;
  $('#px_y').disabled = o.mode !== 'year';
  $('#px_i').textContent =
    o.mode === 't5'
      ? `${G.length} de 5 jogos no Top 5`
      : `${G.length} ${G.length === 1 ? 'jogo' : 'jogos'} · ${nfmt(h)} ${Math.round(h) === 1 ? 'hora' : 'horas'} de jogo${G.length > 60 ? ' · a imagem mostra as 60 primeiras capas' : ''}`;
  $('#px_ok').disabled = !G.length;
}
function pxOpen() {
  const ys = [
    ...new Set(
      pxVis()
        .filter(g => g.finished)
        .map(g => new Date(g.finished * 1000).getFullYear())
    )
  ].sort((a, b) => b - a);
  $('#px_y').innerHTML = ys.length ? ys.map(y => `<option>${y}</option>`).join('') : '<option value="">Nenhum jogo terminado</option>';
  PXD.querySelector('[name=pxm][value=year]').disabled = !ys.length;
  pxInfo();
  PXD.showModal();
}
PXD.onchange = pxInfo;
$('#px_c').onclick = () => PXD.close();
$('#px_ok').onclick = () => {
  const o = pxOpt();
  PXD.close();
  profExport(o);
};
async function profExport(o = { mode: 't5' }) {
  const P = S.profile || {},
    d = profData(),
    G = pxGames(o),
    t5 = o.mode === 't5',
    MAX = 60,
    GS = G.slice(0, t5 ? 5 : MAX);
  const b64 = async u => {
    if (!u) return null;
    if (u.startsWith('data:')) return loadImg(u);
    const r = await api('img_b64', { url: u.replace(/\?v=\d+$/, '') });
    return r && r.data ? loadImg(r.data) : null;
  };
  const [ban, av, ...cov] = await Promise.all([b64(profBanner()), b64(P.avatar), ...GS.map(gameImg)]);
  // grade de capas: 5 grandes no Top 5; em listas/anos, mais colunas conforme a quantidade
  const W = 1600,
    n = GS.length + (G.length > GS.length ? 1 : 0),
    cols = t5 ? 5 : n <= 5 ? 5 : n <= 12 ? 6 : n <= 21 ? 7 : n <= 40 ? 8 : 10,
    gap = t5 ? (W - 160 - 260 * 5) / 4 : 22,
    cw = t5 ? 260 : (W - 160 - (cols - 1) * gap) / cols,
    chh = Math.round(cw * 1.5),
    nameH = cols <= 6 ? 44 : 0,
    rows = Math.max(1, Math.ceil(n / cols)),
    TOP = 330, // topo compacto (foto, nome e números menores) para sobrar espaço às capas
    H = TOP + rows * (chh + nameH + gap) + 70,
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d'),
    ac = (getComputedStyle(document.documentElement).getPropertyValue('--acb') || '#2b4fd8').trim() || '#2b4fd8',
    FNT = '"Segoe UI",Arial,sans-serif';
  c.fillStyle = '#0b0f19';
  c.fillRect(0, 0, W, H);
  if (ban) {
    const s = Math.max(W / ban.width, 300 / ban.height);
    c.drawImage(ban, (W - ban.width * s) / 2, 0, ban.width * s, ban.height * s);
  }
  let gr = c.createLinearGradient(0, 0, 0, 640);
  gr.addColorStop(0, 'rgba(11,15,25,.15)');
  gr.addColorStop(0.36, 'rgba(11,15,25,.85)');
  gr.addColorStop(0.5, '#0b0f19');
  c.fillStyle = gr;
  c.fillRect(0, 0, W, 640);
  // foto
  const ax = 80,
    ay = 70,
    ar = 66;
  c.save();
  c.beginPath();
  c.arc(ax + ar, ay + ar, ar + 5, 0, Math.PI * 2);
  c.fillStyle = '#f2f5fa';
  c.fill();
  c.beginPath();
  c.arc(ax + ar, ay + ar, ar, 0, Math.PI * 2);
  c.clip();
  if (av) c.drawImage(av, ax, ay, ar * 2, ar * 2);
  else {
    c.fillStyle = ac;
    c.fillRect(ax, ay, ar * 2, ar * 2);
    c.fillStyle = '#fff';
    c.font = `700 62px ${FNT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(((P.name || '?').trim()[0] || '?').toUpperCase(), ax + ar, ay + ar + 4);
  }
  c.restore();
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#f2f5fa';
  c.font = `800 46px ${FNT}`;
  c.fillText(fitTxt(c, P.name || 'Jogador', W - 360), ax + ar * 2 + 34, ay + 72);
  const hG = (o.mode === 'year' ? pxYear(o.year).secs : G.reduce((a, g) => a + secs1(g), 0)) / 3600;
  const st =
    o.mode === 'year'
      ? [
          [nfmt(G.length), (G.length === 1 ? 'jogo terminado em ' : 'jogos terminados em ') + o.year],
          [nfmt(hG), 'horas jogadas']
        ]
      : [
          [nfmt(d.n), 'jogos'],
          [nfmt(d.hrs), 'horas jogadas'],
          [nfmt(d.fin), 'terminados']
        ];
  let x = ax + ar * 2 + 36;
  for (const [v, l] of st) {
    c.font = `800 24px ${FNT}`;
    c.fillStyle = '#f2f5fa';
    c.fillText(v, x, ay + 114);
    x += c.measureText(v).width + 9;
    c.font = `500 19px ${FNT}`;
    c.fillStyle = '#9aa3b5';
    c.fillText(l, x, ay + 114);
    x += c.measureText(l).width + 32;
  }
  const T5C = t5Col(),
    L = null;
  c.fillStyle = t5 ? T5C : '#f2f5fa';
  c.font = `800 22px ${FNT}`;
  c.fillText(fitTxt(c, (t5 ? 'Top 5 favoritos' : L ? L.name : 'Terminados em ' + o.year).toUpperCase(), W - 160), 80, TOP - 18);
  GS.forEach((g, i) => {
    const x = 80 + (i % cols) * (cw + gap),
      y = TOP + Math.floor(i / cols) * (chh + nameH + gap),
      rad = cw > 200 ? 16 : 10;
    c.save();
    rr(c, x, y, cw, chh, rad);
    c.clip();
    c.fillStyle = '#232a3b';
    c.fillRect(x, y, cw, chh);
    const im = cov[i];
    if (im) {
      const s = Math.max(cw / im.width, chh / im.height);
      c.drawImage(im, x + (cw - im.width * s) / 2, y + (chh - im.height * s) / 2, im.width * s, im.height * s);
    } else {
      c.fillStyle = '#c9d1dc';
      c.font = `600 ${Math.round(cw / 9)}px ${FNT}`;
      c.textAlign = 'center';
      c.fillText(fitTxt(c, g.name || '', cw - 16), x + cw / 2, y + chh / 2);
      c.textAlign = 'left';
    }
    c.restore();
    if (t5) {
      if (i === 0) {
        c.strokeStyle = T5C;
        c.lineWidth = 5;
        rr(c, x - 2, y - 2, cw + 4, chh + 4, 18);
        c.stroke();
      }
      c.fillStyle = i === 0 ? T5C : '#000b';
      rr(c, x + 12, y + chh - 52, 40, 40, 10);
      c.fill();
      c.fillStyle = i === 0 ? '#2a2000' : '#fff';
      c.font = `800 22px ${FNT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(i + 1), x + 32, y + chh - 31);
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
    }
    if (nameH) {
      c.fillStyle = '#e6eaf2';
      c.font = `600 ${t5 ? 21 : 18}px ${FNT}`;
      c.fillText(fitTxt(c, g.name || '', cw), x, y + chh + 32);
    }
  });
  if (G.length > GS.length) {
    const i = GS.length,
      x = 80 + (i % cols) * (cw + gap),
      y = TOP + Math.floor(i / cols) * (chh + nameH + gap);
    c.fillStyle = '#1a2030';
    rr(c, x, y, cw, chh, 10);
    c.fill();
    c.fillStyle = '#9aa3b5';
    c.font = `800 ${Math.round(cw / 4)}px ${FNT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('+' + (G.length - GS.length), x + cw / 2, y + chh / 2);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
  }
  if (!GS.length) {
    c.fillStyle = '#6b7385';
    c.font = `500 24px ${FNT}`;
    c.fillText('Escolha seu Top 5 no perfil do Registrando Games.', 80, TOP + 40);
  }
  c.fillStyle = '#5b647a';
  c.font = `500 18px ${FNT}`;
  c.textAlign = 'right';
  c.fillText('Registrando Games', W - 80, H - 30);
  const nm = 'Perfil - ' + (P.name || 'Jogador') + (o.mode === 'year' ? ' - Terminados em ' + o.year : L ? ' - ' + L.name : '');
  const r = await api('save_imgs', { items: [{ data: cv.toDataURL('image/png'), name: nm }], ext: 'png' });
  if (r && r.error) note('Não consegui salvar a imagem.');
}
$('#grid').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-pf]');
    if (b) {
      e.stopPropagation();
      if (b.dataset.pf === 'prev' || b.dataset.pf === 'next') {
        const k = b.dataset.ps || 'cont';
        PFPG[k] = (PFPG[k] || 0) + (b.dataset.pf === 'next' ? 1 : -1);
        render();
      } else if (b.dataset.pf === 'edit') profEdit();
      else if (b.dataset.pf === 'shots') shotsOpen(null, true);
      else if (b.dataset.pf === 'shpick') pkOpen();
      else pxOpen();
      return;
    }
    const sh = e.target.closest('[data-pfsh]');
    if (sh) {
      e.stopPropagation();
      // foi um arraste na faixa, não um clique
      const mq = sh.closest('.pf-shw');
      if (mq && mq._mq && mq._mq.moved) {
        mq._mq.moved = false;
        e.preventDefault();
        return;
      }
      SHG = null;
      SHL = PFSH || [];
      shvOpen(+sh.dataset.pfsh);
      return;
    }
    const g = e.target.closest('[data-pfg]');
    if (g) {
      e.stopPropagation();
      openDet(g.dataset.pfg);
    }
  },
  true
);
function renderGroups(grid) {
  grid.innerHTML =
    S.lists
      .map(l => {
        const gs = l.ids
          .map(id => S.games.find(g => g.id === id))
          .filter(Boolean)
          .slice(0, 4);
        const cells = gs
          .map((g, i) => {
            const base = coverSrc(g),
              fb = FB[base],
              src = fb === 'none' ? '' : fb || base;
            return `<div class="cv${src ? '' : ' noimg'}" data-i="${esc((g.name || '?')[0])}" style="z-index:${i}">${src ? `<img src="${esc(src)}" loading="lazy" data-a="${g.appid || ''}" data-k="${esc(base)}" onerror="imgErr(this)" alt="">` : ''}</div>`;
          })
          .join('');
        return `<div class="gcard" tabindex="0" data-list="${l.id}" title="${esc(l.name)}"><div class="fan">${cells || '<span class="mu">Lista vazia</span>'}</div><div class="gn">${esc(l.name)}</div><div class="gc">${l.ids.length} ${l.ids.length === 1 ? 'jogo' : 'jogos'}</div></div>`;
      })
      .join('') +
    `<div class="gcard newt" id="newg" tabindex="0"><div class="fan newf"><span>+</span></div><div class="gn">Nova lista</div></div>`;
}
async function lookupGame() {
  const name = $('#f_name').value.trim();
  if (!name) return $('#f_name').focus();
  const m = $('#look_msg');
  m.textContent = 'Buscando dados...';
  $('#f_look').disabled = true;
  const r = await api('lookup', { name, platform: $('#f_platform').value });
  $('#f_look').disabled = false;
  if (r.error) {
    m.textContent = r.error;
    return;
  }
  const got = [];

  if (r.released && !$('#f_rel').value) {
    $('#f_rel').value = dstr(r.released);
    got.push('data');
  }
  if (r.cover && !(cur && curG().cover)) {
    try {
      const f = await api('fetch_img', { url: r.cover });
      if (f.data) {
        pendCover = await toCover(f.data);
        pendCoverA = null;
        got.push('capa');
      }
    } catch {}
  }
  if (r.logo && !(cur && curG().logo)) {
    pendLogo = r.logo;
    got.push('logo');
  }
  paintD();
  m.textContent =
    (got.length
      ? `Preenchido: ${got.join(', ')}${r.title ? ` · encontrado: ${r.title}` : ''}. Confira antes de salvar.`
      : 'Não encontrei dados novos para esse nome.') +
    (r.mcErr ? ' ' + r.mcErr : '') +
    (!r.cover && !S.config.sgdb ? ' Para buscar a capa, configure o SteamGridDB em Configurações.' : '');
}
$('#f_look').onclick = lookupGame;
$('#f_name').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    lookupGame();
  }
};
let FPK = null;
const FLAB = { status: 'Status', platform: 'Plataforma', genre: 'Gênero' };
const SORTS = [
  ['name', 'Nome (A–Z)'],
  ['namez', 'Nome (Z–A)'],
  ['hours', 'Mais horas'],
  ['played', 'Jogado recentemente'],
  ['score', 'Nota'],
  ['rel', 'Lançamento (mais novos)'],
  ['relo', 'Lançamento (mais antigos)'],
  ['added', 'Adicionado'],
  ['bylist', 'Listas']
];
const EYE =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--ac)"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--ac)"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>';
function fOpts(k) {
  const vis = S.games.filter(g => !g.hidden);
  if (k === 'sort') return SORTS.map(([v, l]) => [v, '', '', l]);
  if (k === 'status') return ST.map(s => [s, vis.filter(g => STM(g, s)).length, stIco(s, 14), stN(s)]);
  if (k === 'platform') return plList().map(p => [p, vis.filter(g => canonP(g.platform) === p).length, '', dispP(p)]);
  return genList().map(x => [x, vis.filter(g => (g.genres || []).includes(x)).length, '']);
}
function fpUi() {
  const k = FPK;
  if (!k) return;
  const on = v => (k === 'sort' ? $('#sort').value === v : F[k] === v);
  $('#fp_l').innerHTML =
    (k === 'platform'
      ? '<div class="it add" tabindex="0" data-fadd="p"><i style="font-style:normal">Adicionar Plataforma</i></div>'
      : k === 'genre'
        ? '<div class="it add" tabindex="0" data-fadd="g"><i style="font-style:normal">Adicionar Gênero</i></div>'
        : '') +
    (k === 'sort' ? '' : `<div class="it ${F[k] ? '' : 'on'}" tabindex="0" data-fv=""><i style="font-style:normal">Todos</i></div>`) +
    fOpts(k)
      .map(
        ([v, n, ic, lab]) =>
          `<div class="it ${on(v) ? 'on' : ''}" tabindex="0" data-fv="${esc(v)}"><i style="font-style:normal">${ic}${esc(lab || v)}</i><span>${n}</span></div>`
      )
      .join('');
}
async function genreNew() {
  const v = await ask('Novo gênero', 'Nome do gênero', 'Ex.: Ritmo');
  if (!v) return;
  await api('genre_add', { name: v });
  await load();
  if (D.open) genreUi();
}
function togF(e, k) {
  e.stopPropagation();
  $('#vp').hidden = true;
  $('#yp').hidden = true;
  const p = $('#fp');
  if (!p.hidden && FPK === k) {
    p.hidden = true;
    return;
  }
  FPK = k;
  fpUi();
  p.hidden = false;
  placePop(p, e.currentTarget);
}
$('#fp').onclick = e => {
  e.stopPropagation();
  {
    const fa = e.target.closest('[data-fadd]');
    if (fa) {
      $('#fp').hidden = true;
      if (fa.dataset.fadd === 'g') return genreNew();
      return platOpen(fa.dataset.fadd);
    }
  }
  const t = e.target.closest('[data-fv]');
  if (!t) return;
  const k = FPK,
    v = t.dataset.fv;
  if (k === 'sort') $('#sort').value = v || 'name';
  else {
    F[k] = v && F[k] !== v ? v : null;
    if (F.smart === 'lists') F.smart = 'all';
  }
  $('#fp').hidden = true;
  render();
};
$('#fp').onkeydown = e => {
  if (e.key === 'Enter' && (e.target.dataset.fv !== undefined || e.target.dataset.fadd !== undefined)) e.target.click();
};
function fbUi() {
  for (const k of ['status', 'platform', 'genre']) {
    const b = $('#fb_' + k),
      v = F[k];
    b.classList.toggle('on', !!v);
    const vv = v && k === 'platform' ? dispP(v) : v && k === 'status' ? stN(v) : v;
    b.textContent = v ? (vv.length > 18 ? vv.slice(0, 17) + '…' : vv) : FLAB[k];
    b.title = v ? `${FLAB[k]}: ${vv}` : '';
  }
  $('#fb_sort').textContent = (SORTS.find(s => s[0] === $('#sort').value) || SORTS[0])[1];
  const hid = F.smart === 'hidden',
    nh = S.games.filter(g => g.hidden).length,
    b = $('#fb_hidden');
  b.classList.toggle('on', hid);
  b.innerHTML = hid ? EYE_OFF : EYE;
  b.title = hid ? 'Voltar para todos os jogos' : `Mostrar só os jogos ocultos (${nh})`;
  b.setAttribute('aria-label', b.title);
  $('#fb_clear').hidden = !filtActive();
  hdrMode();
}
const filtActive = () => !!(F.list || F.status || F.platform || F.genre || F.smart === 'hidden' || YR || $('#q').value.trim());
function clearFilters() {
  F = { smart: F.smart === 'lists' ? 'lists' : 'all', ...(F.sp ? { sp: F.sp } : {}) };
  YR = 0;
  $('#q').value = '';
  $('#qx').hidden = true;
  SEL = null;
  render();
}

function togHidden() {
  F = { ...F, smart: F.smart === 'hidden' ? 'all' : 'hidden' };
  render();
}
let SBS = 'l',
  SBW = 235,
  sbDrag = null,
  sbRs = null;
try {
  SBS = localStorage.getItem('sbs') === 'r' ? 'r' : 'l';
  SBW = +localStorage.getItem('sbw') || 260;
} catch {}
function paintSbDock() {
  document.body.classList.toggle('sbr', SBS === 'r');
  document.documentElement.style.setProperty('--sbw', SBW + 'px');
  $('#sb_side').value = SBS;
  sbSegUi();
}
function saveSbDock() {
  try {
    localStorage.setItem('sbs', SBS);
    localStorage.setItem('sbw', SBW);
  } catch {}
  paintSbDock();
}
$('#sb_side').onchange = e => {
  SBS = e.target.value;
  saveSbDock();
};
$('#sbrs').addEventListener('pointerdown', e => {
  sbRs = true;
  $('#sbrs').setPointerCapture(e.pointerId);
  $('#sbrs').classList.add('on');
});
$('#sbrs').addEventListener('pointermove', e => {
  if (!sbRs) return;
  SBW = Math.max(150, Math.min(420, Math.round(SBS === 'l' ? e.clientX : innerWidth - e.clientX)));
  document.documentElement.style.setProperty('--sbw', SBW + 'px');
});
$('#sbrs').addEventListener('pointerup', () => {
  sbRs = null;
  $('#sbrs').classList.remove('on');
  saveSbDock();
});
paintSbDock();
// Janelas que podem ser arrastadas pela barra de cima
function movable(dlg, handle) {
  let st = null;
  handle.style.cursor = 'grab';
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button,input,select,textarea,label,a')) return;
    st = { x: e.clientX - (dlg._tx || 0), y: e.clientY - (dlg._ty || 0) };
    try {
      handle.setPointerCapture(e.pointerId);
    } catch {}
    handle.style.cursor = 'grabbing';
  });
  handle.addEventListener('pointermove', e => {
    if (!st) return;
    dlg._tx = e.clientX - st.x;
    dlg._ty = e.clientY - st.y;
    dlg.style.transform = `translate(${dlg._tx}px,${dlg._ty}px)`;
  });
  const end = () => {
    st = null;
    handle.style.cursor = 'grab';
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  dlg.addEventListener('close', () => {
    dlg._tx = dlg._ty = 0;
    dlg.style.transform = '';
  });
}

// ---- Buscar wallpaper ----
const WPD = $('#wpd');
let WS = { gen: 0, res: '1080', page: 1 };
const WRES = [
  [
    '16:9',
    [
      ['1080', '1080p · 1920×1080'],
      ['1440', '1440p · 2560×1440'],
      ['2160', '2160p · 3840×2160']
    ]
  ],
  [
    'Ultrawide',
    [
      ['uw1080', '2560×1080'],
      ['uw1440', '3440×1440'],
      ['uw2160', '5120×2160']
    ]
  ]
];
function wpResUi() {
  $('#wp_res').innerHTML = WRES.map(
    ([t, l]) =>
      `<div class="wprow"><span class="wpgl">${t}</span><div class="wpch">` +
      l
        .map(([k, n]) => {
          const [a, b] = n.includes(' · ') ? n.split(' · ') : [n, ''];
          return `<button type="button" class="wpc${WS.res === k ? ' on' : ''}" data-res="${k}" aria-pressed="${WS.res === k}"><b>${b || a}</b>${b ? `<small>${a}</small>` : ''}</button>`;
        })
        .join('') +
      '</div></div>'
  ).join('');
}
function wallOpen() {
  const q = $('#wp_q').value.trim();
  const gg = S.games.find(x => x.id === WS.id);
  if (gg) {
    if (q && nz(q) !== nz(gg.name)) gg.wpname = q;
    else delete gg.wpname;
  }
  $('#wp_m').textContent = 'Abrindo o Google Imagens em outra janela...';
  api('wall_open', { id: WS.id, q, res: WS.res }).then(r => {
    $('#wp_m').textContent = r.error || 'Janela do Google aberta. Escolha a imagem e use a barra verde lá embaixo.';
  });
}
function wallDlg() {
  const g = cur ? curG() : { name: $('#f_name').value.trim() };
  if (!cur && !g.name) return note('Digite o nome do jogo primeiro.');
  WS = { id: cur || 'novo', res: WS.res || '1080' };
  $('#wp_q').value = g.wpname || g.name || '';
  $('#wp_rm').hidden = !g.wall;
  wpResUi();
  $('#wp_m').textContent = '';
  WPD.showModal();
  $('#wp_q').focus();
  $('#wp_q').select();
}
async function wallDone(f) {
  WPD.close();
  if (f) {
    pendWall = f;
    $('#look_msg').textContent = 'Wallpaper escolhido: será aplicado ao salvar.';
  }
  await load();
  if (D.open) paintD && paintD();
}
$('#wp_go').onclick = wallOpen;
$('#wp_q').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    wallOpen();
  }
};
$('#wp_res').onclick = e => {
  const b = e.target.closest('[data-res]');
  if (!b) return;
  WS.res = b.dataset.res;
  wpResUi();
};
$('#wp_rm').onclick = async () => {
  // remove e continua na tela
  await api('wall_clear', { id: WS.id });
  $('#wp_rm').hidden = true;
  $('#wp_m').textContent = 'Wallpaper removido. Você pode buscar outro.';
  await load();
  if (D.open && typeof paintD === 'function') paintD();
};
movable(WPD, document.querySelector('#wpd .dh'));
viewUi();
movable(D, $('#d_h'));
movable(SGD, document.querySelector('#sgd .sgh'));
movable(MUD, document.querySelector('#mud .sgh'));
movable(WVD, document.querySelector('#wvd .sgh'));
movable(AD, document.querySelector('#ad .sgh'));
$('#d_x').onclick = () => D.close();
{
  let GST = 0;
  const sm = D.showModal.bind(D);
  D.showModal = () => {
    GST = $('#grid').scrollTop;
    sm();
  };
  D.addEventListener('close', () => {
    const f = () => {
      $('#grid').scrollTop = GST;
    };
    f();
    setTimeout(f, 60);
    setTimeout(f, 400);
  });
}
$('#sg_go').onclick = () => {
  SGS.gen++;
  sgLoad(0);
};
$('#sg_rmlogo').onclick = async () => {
  // remove e continua na tela (dá para escolher outra imagem em seguida)
  const k = SGS.kind;
  if (k === 'cover') await clearCover();
  else if (k === 'logo') {
    pendLogo = null;
    pendLogoD = null;
    if (cur) await api('logo_clear', { id: cur });
  } else {
    pendWall = null;
    pendWallD = null;
    if (cur) await api('wall_clear', { id: cur });
  }
  $('#sg_rmlogo').hidden = true;
  const m =
    k === 'logo' ? 'Logo removida.' : k === 'cover' ? 'Capa removida.' : 'Wallpaper removido (continua salvo em "Seus wallpapers").';
  $('#sg_i').textContent = m;
  if (k !== 'cover') {
    $('#look_msg').textContent = m;
    await load();
    if (D.open) paintD();
  }
  if (k === 'wall') wpMine();
};
$('#sg_q').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('#sg_go').click();
  }
};
const GDEF = [
  'Ação',
  'Action RPG',
  'Aventura',
  'Corrida',
  'Hack and slash',
  'Indie',
  'JRPG',
  'Luta',
  'Metroidvania',
  'Mundo aberto',
  'Plataforma',
  'RPG',
  'Soulslike',
  'Terror',
  'Tiro'
];
const gsel = () =>
  $('#f_genres')
    .value.split(',')
    .map(x => x.trim())
    .filter(Boolean);
function genreUi() {
  const sel = gsel(),
    all = [...new Set([...sel, ...genList()])].sort((a, b) => a.localeCompare(b));
  $('#f_gchips').innerHTML =
    all
      .map(
        x =>
          `<span class="gw"><button type="button" class="gchip${sel.includes(x) ? ' on' : ''}" data-g="${esc(x)}">${esc(x)}</button><button type="button" class="gx" data-gx="${esc(x)}" title="Remover este gênero" aria-label="Remover o gênero ${esc(x)}">${XS}</button></span>`
      )
      .join('') +
    '<button type="button" class="p gadd" id="g_add" title="Adicionar outro gênero" aria-label="Adicionar outro gênero"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>';
}
$('#f_gchips').onclick = async e => {
  if (e.target.closest('#g_add')) {
    const v = await ask('Novo gênero', 'Nome do gênero', 'Ex.: Ritmo');
    if (v) {
      await api('genre_add', { name: v });
      const s = gsel();
      if (!s.includes(v)) $('#f_genres').value = [...s, v].join(', ');
      await load();
      genreUi();
    }
    return;
  }
  const gx = e.target.closest('[data-gx]');
  if (gx) {
    const n = gx.dataset.gx;
    if (!(await confirmX(`Remover o gênero "${n}"? Ele sai da lista e de todos os jogos que o usam.`))) return;
    await api('genre_del', { name: n });
    $('#f_genres').value = gsel()
      .filter(x => x !== n)
      .join(', ');
    await load();
    genreUi();
    return;
  }
  const b = e.target.closest('[data-g]');
  if (!b) return;
  const g = b.dataset.g,
    s = gsel();
  $('#f_genres').value = (s.includes(g) ? s.filter(x => x !== g) : [...s, g]).join(', ');
  genreUi();
};

function dropHint() {
  const e = $('#d_cv');
  if (!pendCover && !e.querySelector('img'))
    e.innerHTML = '<div class="drop"><div>Arraste uma imagem aqui<br>ou cole com <kbd>Ctrl</kbd> + <kbd>V</kbd></div></div>';
}
$('#f_score').addEventListener('input', scPaint);
$('#f_score').addEventListener('blur', () => {
  const v = scParse();
  if (v !== false) $('#f_score').value = v ?? '';
  scPaint();
});
function scParse() {
  const t = $('#f_score').value.trim().replace(',', '.');
  if (!t) return null;
  const v = +t;
  if (!isFinite(v) || v < 0 || v > 10) return false;
  return Math.round(v * 10) / 10;
}
function scPaint() {
  const e = $('#f_score'),
    v = scParse();
  e.style.color = v == null || v === false ? '' : scC(v);
}
let REP = [];
function rpUi() {
  const X =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  $('#f_rp').innerHTML =
    REP.map(
      (v, i) =>
        `<div class="rpi"><b>#${i + 2}</b><input type="date" data-rpi="${i}" value="${esc(v)}" aria-label="Data do replay ${i + 1}"><button type="button" data-rpx="${i}" title="Remover este replay" aria-label="Remover o replay ${i + 1}">${X}</button></div>`
    ).join('') +
    `<button type="button" class="rpadd" id="rp_add"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Adicionar replay</button>`;
  $('#rp_n').textContent = REP.length ? REP.length + '×' : '';
}
$('#f_rp').addEventListener('click', e => {
  if (e.target.closest('#rp_add')) {
    REP.push(new Date().toLocaleDateString('sv-SE'));
    rpUi();
    const l = document.querySelectorAll('#f_rp input');
    l[l.length - 1] && l[l.length - 1].focus();
    return;
  }
  const x = e.target.closest('[data-rpx]');
  if (x) {
    REP.splice(+x.dataset.rpx, 1);
    rpUi();
  }
});
$('#f_rp').addEventListener('change', e => {
  const i = e.target.dataset.rpi;
  if (i != null) REP[+i] = e.target.value;
});
function stOpen() {
  const l = $('#f_sl'),
    b = $('#f_sbtn').getBoundingClientRect(),
    d = D.getBoundingClientRect();
  l.innerHTML =
    `<div class="pdi${!status ? ' on' : ''}" role="option" tabindex="0" data-sv=""><span class="sti0"></span><span class="mu">Sem status</span></div>` +
    ST.map(
      k =>
        `<div class="pdi${k === status ? ' on' : ''}" role="option" tabindex="0" data-sv="${k}">${stIco(k, 15)}<span>${esc(stN(k))}</span><button type="button" class="pdx" data-sr="${k}" title="Renomear este status" aria-label="Renomear o status ${esc(stN(k))}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/></svg></button></div>`
    ).join('');
  l.style.left = b.left - d.left + 'px';
  l.style.top = b.bottom - d.top + 4 + 'px';
  l.style.width = b.width + 'px';
  l.hidden = false;
  const on = l.querySelector('.on');
  on && on.focus();
}
$('#f_sbtn').onclick = e => {
  e.stopPropagation();
  $('#f_pl').hidden = true;
  $('#f_sl').hidden ? stOpen() : ($('#f_sl').hidden = true);
};
$('#f_sl').onclick = async e => {
  e.stopPropagation();
  const r = e.target.closest('[data-sr]');
  if (r) {
    const k = r.dataset.sr;
    $('#f_sl').hidden = true;
    const v = await ask('Renomear status', 'Novo nome', k, stN(k), k !== stN(k) ? `Para voltar ao nome original, digite: ${k}` : '');
    if (v == null) return;
    const n = { ...(S.config.stNames || {}) };
    if (v !== k) n[k] = v.slice(0, 24);
    else delete n[k];
    S.config.stNames = n;
    await api('st_names', { names: n });
    await load();
    paintD();
    return;
  }
  const i = e.target.closest('[data-sv]');
  if (!i) return;
  status = i.dataset.sv;
  $('#f_sl').hidden = true;
  if (FINS(status) && !$('#f_fin').value) $('#f_fin').value = new Date().toLocaleDateString('sv-SE');
  paintD();
  $('#f_sbtn').focus();
};
$('#f_sl').onkeydown = e => {
  const it = [...$('#f_sl').querySelectorAll('.pdi')],
    k = it.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    (it[Math.max(0, Math.min(it.length - 1, k + (e.key === 'ArrowDown' ? 1 : -1)))] || it[0]).focus();
  } else if (e.key === 'Enter' && k >= 0) {
    e.preventDefault();
    it[k].click();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    $('#f_sl').hidden = true;
    $('#f_sbtn').focus();
  }
};
D.addEventListener('click', e => {
  if (!e.target.closest('#f_sl') && !e.target.closest('#f_sbtn')) $('#f_sl').hidden = true;
});
document.querySelector('#d .dg2').addEventListener('scroll', () => {
  $('#f_sl').hidden = true;
});
async function applyCover(d) {
  try {
    if (cur) await setCover(d);
    else {
      pendCover = await toCover(d);
      pendCoverA = animOf(d);
      paintD();
    }
  } catch {
    note('Não consegui usar essa imagem.');
  }
}

async function clearCover() {
  pendCover = pendCoverA = null;
  if (!cur) {
    paintD();
    return;
  }
  await api('cover_clear', { id: cur });
  await load();
  paintD();
}

$('#sg_pc').onclick = async () => {
  const k = SGS.kind,
    NM = { cover: 'Capa', logo: 'Logo', wall: 'Wallpaper' },
    o = k === 'wall' ? 'o' : 'a';
  if (k === 'cover') {
    const r = await api('pick_img');
    if (!r.data) return;
    SGS.gen++;
    SGD.close();
    applyCover(r.data);
    return;
  }
  const r = await api('pick_img');
  if (!r.data) return;
  if (k === 'wall' && cur) {
    const x = await api('img_local', { id: cur, kind: k, data: r.data });
    if (x.error) return note(x.error);
    $('#sg_i').textContent = 'Wallpaper aplicado. Pode escolher outro se quiser.';
    $('#sg_rmlogo').hidden = false;
    await load();
    if (D.open) paintD();
    wpMine();
    return;
  }
  SGS.gen++;
  SGD.close();
  if (!cur) {
    if (k === 'logo') {
      pendLogo = null;
      pendLogoD = r.data;
    } else {
      pendWall = null;
      pendWallD = r.data;
    }
    $('#look_msg').textContent = NM[k] + ' escolhid' + o + ': será aplicad' + o + ' ao salvar.';
    return;
  }
  const x = await api('img_local', { id: cur, kind: k, data: r.data });
  if (x.error) return note(x.error);
  $('#look_msg').textContent = NM[k] + ' atualizad' + o + '.';
  await load();
  if (D.open) paintD();
};
const fileData = f =>
  new Promise(ok => {
    const fr = new FileReader();
    fr.onload = () => ok(fr.result);
    fr.readAsDataURL(f);
  });
D.addEventListener('paste', async e => {
  const f = [...((e.clipboardData && e.clipboardData.files) || [])].find(x => x.type.startsWith('image/'));
  if (f) {
    e.preventDefault();
    applyCover(await fileData(f));
  }
});
const dcv = $('#d_cv');
dcv.addEventListener('dragover', e => {
  e.preventDefault();
  dcv.classList.add('over');
});
dcv.addEventListener('dragleave', () => dcv.classList.remove('over'));
dcv.addEventListener('drop', async e => {
  e.preventDefault();
  dcv.classList.remove('over');
  const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/'));
  if (f) applyCover(await fileData(f));
});
$('#sort').onchange = render;
load().then(() => {
  if (S.config.autoRefresh !== false && !(S.refreshing || S.pending)) refreshAll();
  // "Abrir direto no Big Picture": entra no BP com a intro (se o app não abriu escondido na bandeja)
  if (bpStart() && !document.hidden && typeof bpSet === 'function') bpSet(true);
});
setTimeout(load, 2500);
setInterval(() => {
  if (!D.open && !LD.open && !AD.open && !DRAGGING && !(window.bpBusy && bpBusy())) load();
}, 8000);

// nome do jogo ao parar o mouse em cima da capa: só aparece depois de 5 s parado (o title nativo aparecia rápido demais)
(() => {
  const tip = document.createElement('div');
  tip.id = 'ctip';
  tip.hidden = true;
  document.body.appendChild(tip);
  let el = null,
    tm = 0,
    x = 0,
    y = 0;
  const hide = () => {
    clearTimeout(tm);
    tip.hidden = true;
  };
  const arm = () => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      if (!el || !el.isConnected || document.body.classList.contains('padnav')) return;
      tip.textContent = el.dataset.tip;
      tip.hidden = false;
      const r = tip.getBoundingClientRect();
      tip.style.left = Math.min(innerWidth - r.width - 8, x + 14) + 'px';
      tip.style.top = Math.min(innerHeight - r.height - 8, y + 18) + 'px';
    }, 5000);
  };
  document.addEventListener(
    'mouseover',
    e => {
      const c = e.target.closest && e.target.closest('[data-tip]');
      if (c === el) return;
      el = c;
      hide();
      if (el) arm();
    },
    { passive: true }
  );
  document.addEventListener(
    'mousemove',
    e => {
      x = e.clientX;
      y = e.clientY;
      if (el && tip.hidden) arm();
    },
    { passive: true }
  );
  document.addEventListener('mousedown', hide, true);
  document.addEventListener('wheel', hide, { passive: true });
})();

// resolução das imagens do SteamGridDB: aparece num selo ao passar o mouse (ou focar) em qualquer imagem da busca
function resAttr(x) {
  return x && x.w && x.h ? ` data-res="${x.w} × ${x.h}"` : '';
}
{
  const tip = document.createElement('div');
  tip.id = 'restip';
  tip.hidden = true;
  let cur = null;
  const show = el => {
    cur = el;
    const host = el.closest('dialog') || document.body;
    if (tip.parentElement !== host) host.appendChild(tip);
    tip.textContent = el.dataset.res;
    tip.hidden = false;
    const r = el.getBoundingClientRect();
    tip.style.left = Math.round(r.right - tip.offsetWidth - 8) + 'px';
    tip.style.top = Math.round(r.bottom - tip.offsetHeight - 8) + 'px';
  };
  const hide = () => {
    cur = null;
    tip.hidden = true;
  };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('[data-res]');
    if (el) el !== cur && show(el);
    else if (cur) hide();
  });
  document.addEventListener('focusin', e => {
    const el = e.target.closest && e.target.closest('[data-res]');
    el ? show(el) : cur && hide();
  });
  document.addEventListener('scroll', () => cur && hide(), true);
  document.addEventListener('close', hide, true);
}

// todas as janelas: dá para arrastar pelo cabeçalho, e todas têm o X de fechar no canto superior direito
const XSVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
document.querySelectorAll('dialog').forEach(d => {
  if (d.classList.contains('wdlg')) return; // janelas de captura/lista já têm os próprios controles
  const h = d.querySelector(':scope > .dh, :scope > .sgh') || d;
  if (!d.querySelector('.xb, .wctl')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'xb';
    b.title = b.ariaLabel = 'Fechar';
    b.innerHTML = XSVG;
    b.onclick = () => d.close();
    h.appendChild(b);
  }
  if (!h.style.cursor) movable(d, h);
});

// ---- Imagens animadas (capas e banner): WebP animado, APNG ou GIF ----
// devolve a data URL (com o tipo certo) se a imagem for animada; senão null
function animOf(d) {
  if (!/^data:/.test(String(d || ''))) return null;
  const b64 = d.slice(d.indexOf(',') + 1);
  let s;
  try {
    s = atob(b64.slice(0, 400000));
  } catch {
    return null;
  }
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP')
    return s.slice(12, 16) === 'VP8X' && s.charCodeAt(20) & 2 ? 'data:image/webp;base64,' + b64 : null;
  if (s.startsWith('\x89PNG')) {
    const a = s.indexOf('acTL'),
      i = s.indexOf('IDAT');
    return a > 0 && (i < 0 || a < i) ? 'data:image/png;base64,' + b64 : null;
  }
  if (s.startsWith('GIF8')) return (s.match(/\x21\xF9\x04/g) || []).length > 1 ? 'data:image/gif;base64,' + b64 : null;
  return null;
}
// a animação só roda com o app em foco (janela ativa e visível); fora de foco mostra o quadro parado
const ANIM = new Map();
function animMap() {
  ANIM.clear();
  const dir = S.coversDir ? 'file:///' + S.coversDir.replace(/\\/g, '/') + '/' : '';
  if (dir) for (const g of S.games || []) if (g.cover && g.coverA) ANIM.set(encodeURI(dir + g.cover), encodeURI(dir + g.coverA));
  const P = S.profile || {};
  if (P.banner && P.bannerA) ANIM.set(P.banner, P.bannerA);
  if (P.avatar && P.avatarA) ANIM.set(P.avatar, P.avatarA);
}
const animOn = () => document.hasFocus() && !document.hidden;
function animApply() {
  const on = animOn();
  // prévias animadas da busca do SteamGridDB (vídeo): também param fora de foco
  document.querySelectorAll('video.sgv').forEach(v => (on ? v.paused && v.play().catch(() => {}) : !v.paused && v.pause()));
  if (!ANIM.size) return;
  document.querySelectorAll('img').forEach(i => {
    const po = i.dataset.po || i.getAttribute('src'),
      a = po && ANIM.get(po);
    if (!a) return;
    i.dataset.po = po;
    const want = on ? a : po;
    if (i.getAttribute('src') !== want) i.setAttribute('src', want);
  });
  document.querySelectorAll('[data-pbg]').forEach(el => {
    const po = el.dataset.pbg,
      a = po && ANIM.get(po);
    if (!a) return;
    const want = `url("${on ? a : po}")`;
    if (el.style.backgroundImage !== want) el.style.backgroundImage = want;
  });
}
{
  let rq = 0;
  const later = () => {
    if (rq) return;
    rq = requestAnimationFrame(() => {
      rq = 0;
      animApply();
    });
  };
  new MutationObserver(m => m.some(r => r.addedNodes.length) && later()).observe(document.body, {
    childList: true,
    subtree: true
  });
  addEventListener('focus', later);
  addEventListener('blur', later);
  document.addEventListener('visibilitychange', later);
  setInterval(later, 1500);
}

// miniatura da busca do SteamGridDB: nas animadas a prévia do site é um vídeo (webm/mp4); se a prévia falhar, usa a imagem inteira
function sgThumb(x, alt) {
  const t = String(x.thumb || x.url || ''),
    at = `data-u="${esc(x.url)}"${resAttr(x)} tabindex="0"`;
  if (/\.(webm|mp4)(\?|$)/i.test(t))
    return `<video class="sgv" src="${esc(t)}" ${at} muted loop autoplay playsinline preload="metadata" title="${esc(alt)}"></video>`;
  return `<img src="${esc(t)}" ${at}${x.anim ? ' class="sga"' : ''} loading="lazy" alt="${esc(alt)}" onerror="if(this.dataset.u&&this.src!==this.dataset.u)this.src=this.dataset.u">`;
}
