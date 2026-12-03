// ===== Modo Big Picture (controle, teclado e mouse) =====
// Usa as funcoes e o estado do index.html (S, api, play, load, coverSrc, wallSrc...).
(() => {
  let HOLD = false;
  const BP = {
    on: false,
    th: 'orig',
    scr: 'home',
    hist: [],
    style: 'kb',
    padOk: null,
    home: { list: [], idx: 0, sel: null, rk: '' },
    lib: { tab: 0, tabs: [], idx: 0, sel: {}, rk: '', sort: 'name', f: {} },
    det: { g: null, f: 0 },
    cfg: { i: 0 },
    ed: { i: 1 },
    dev: { i: 0, bt: null, t: 0 },
    srch: { q: '', list: [], idx: 0 },
    topF: false,
    side: { open: false, i: 0 },
    ov: null,
    kb: null
  };
  try {
    const t = localStorage.getItem('bpth');
    if (t === 'ps') BP.th = t;
  } catch {}
  const BPTH = [
    ['orig', 'Registrando Games'],
    ['ps', 'PlayStation']
  ];
  BP.pads = {};
  BP.cz = 100;
  BP.sq = false;
  try {
    BP.sq = localStorage.getItem('bpsq') === '1';
  } catch {}
  try {
    const o = JSON.parse(localStorage.getItem('bplib') || '{}');
    if (o.sort) BP.lib.sort = o.sort;
    if (o.f) BP.lib.f = o.f;
  } catch {}
  try {
    BP.cz = Math.max(70, Math.min(160, +localStorage.getItem('bpcz') || 100));
  } catch {}
  const SV = (d, f) =>
    `<svg viewBox="0 0 24 24" ${f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'} aria-hidden="true">${d}</svg>`;
  const BPI = {
    play: SV('<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>', 1),
    stop: SV('<rect x="5" y="5" width="14" height="14" rx="2"/>', 1),
    inst: SV('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>'),
    fav: SV('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
    favOn: SV(
      '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
      1
    ),
    edit: SV('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>'),
    book: SV('<path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>'),
    home: SV('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),
    lib: SV(
      '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'
    ),
    cfg: SV(
      '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
    ),
    theme: SV(
      '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7h2A5.6 5.6 0 0 0 22 11c0-5-4.5-9-10-9z"/>'
    ),
    cam: SV(
      '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>'
    ),
    media: SV('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>'),
    sync: SV('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
    exit: SV('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'),
    pad: SV(
      '<path d="M6 11h4M8 9v4"/><path d="M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15.6A3 3 0 0 0 5 19c1 0 1.9-.5 2.4-1.3L9 15h6l1.6 2.7A2.8 2.8 0 0 0 19 19a3 3 0 0 0 3-3.4l-.7-7A4 4 0 0 0 17.3 5z"/>'
    )
  };
  const bpEl = document.createElement('div');
  bpEl.id = 'bp';
  bpEl.hidden = true;
  bpEl.innerHTML = `<div class="bp-bg"><div class="bp-bgi"></div><div class="bp-bgi"></div><div class="bp-bgv lvh"></div></div><div class="bp-sh"></div>
<div class="bp-top"><div class="bp-av">${BPI.pad}</div><div class="bp-cw"><div class="bp-cats" id="bpcats"></div><i class="bp-disc" id="bpdisc" aria-hidden="true"></i></div><button class="bp-sr" id="bpsr" title="Pesquisar jogo" aria-label="Pesquisar jogo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>Pesquisar</span></button><div class="bp-bat" id="bpbat"></div><div class="bp-clk" id="bpclk"></div></div>
<div class="bp-sb" id="bpsb"><div class="sb-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span id="bpsbt"></span></div></div>
<section class="bp-scr" id="bps-home"><div class="bp-sec" id="bpsec">Jogados recentemente</div><div class="bp-row"><div class="bp-trk" id="bptrk"></div></div><div class="bp-info" id="bpinfo"></div></section>
<section class="bp-scr" id="bps-lib" hidden><div class="bl-tabs" id="bltabs"></div><div class="bl-g" id="blg"></div></section>
<section class="bp-scr" id="bps-det" hidden></section>
<section class="bp-scr" id="bps-srch" hidden><div class="sr-q" id="srq"></div><div class="bl-g" id="srg"></div></section>
<section class="bp-scr" id="bps-edit" hidden><div class="bc-l" id="bel"></div></section>
<section class="bp-scr" id="bps-dev" hidden><div class="bc-l" id="bdl"></div></section>
<section class="bp-scr" id="bps-cfg" hidden><div class="bc-l" id="bcl"></div></section>
<div class="bp-foot" id="bpfoot"></div>
<div class="bp-side" id="bpside"></div>
<div class="bp-ov" id="bpov" hidden></div><div class="bp-kb" id="bpkb" hidden></div><div class="bp-toast" id="bptoast"></div>`;
  document.body.appendChild(bpEl);
  const bq = s => bpEl.querySelector(s);
  // rola so o container (scrollIntoView rolaria a tela inteira do Big Picture)
  // rolagem propria (rAF): segue o alvo mesmo quando ele muda a cada passo do d-pad segurado
  function scrollAnim(c, y) {
    c._tgt = y;
    if (c._raf) return;
    const st = () => {
      const cur = c.scrollTop,
        d = c._tgt - cur;
      if (Math.abs(d) < 1) {
        c.scrollTop = c._tgt;
        c._raf = 0;
        return;
      }
      c.scrollTop = cur + d * (HOLD ? 0.42 : 0.26);
      c._raf = requestAnimationFrame(st);
    };
    c._raf = requestAnimationFrame(st);
  }
  function scrV(c, el, smooth) {
    if (!c || !el) return;
    let t = 0,
      e = el;
    while (e && e !== c) {
      t += e.offsetTop;
      e = e.offsetParent;
    }
    if (e !== c) {
      const r = el.getBoundingClientRect(),
        cr = c.getBoundingClientRect();
      t = r.top - cr.top + c.scrollTop;
    }
    const p = Math.round(c.clientHeight * 0.12),
      b = t + el.offsetHeight;
    let y = c._raf ? c._tgt : c.scrollTop;
    const y0 = y;
    if (t - p < y) y = t - p;
    else if (b + p > y + c.clientHeight) y = b + p - c.clientHeight;
    y = Math.max(0, Math.min(y, c.scrollHeight - c.clientHeight));
    if (y === y0 && y === c.scrollTop) return;
    if (!smooth) {
      if (c._raf) {
        cancelAnimationFrame(c._raf);
        c._raf = 0;
      }
      c.scrollTop = y;
      c._tgt = y;
      return;
    }
    scrollAnim(c, y);
  }
  function scrH(c, el) {
    if (!c || !el) return;
    c.scrollTo({ left: Math.max(0, el.offsetLeft - c.clientWidth / 2 + el.offsetWidth / 2), behavior: 'smooth' });
  }
  // a logo fica dentro de uma área (altura 13vh × largura 40vh no tamanho padrão); logos largas não passam da largura. "Largura da área" expande o limite
  const lgStyle = g => {
    const s = (g.bpLogoSize || 120) / 120,
      w = (g.bpLogoW || 100) / 100,
      x = g.bpLogoX || 0,
      y = g.bpLogoY || 0;
    return `height:${(13 * s).toFixed(2)}vh;width:${(40 * s * w).toFixed(2)}vh;object-fit:contain;object-position:left bottom;max-height:none;max-width:none;transform:translate(${x}vw,${-y}vh)`;
  };

  // ---- rotulos dos botoes conforme o controle ----
  const BPGL = {
    xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', start: '☰', lt: 'LT', rt: 'RT', r3: 'RS', l3: 'LS' },
    ps5: { lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', r3: 'R3', l3: 'L3' },
    ps4: { lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', r3: 'R3', l3: 'L3' },
    nin: { a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', start: '+', lt: 'ZL', rt: 'ZR', r3: 'RS', l3: 'LS' },
    kb: { a: 'Enter', b: 'Esc', x: 'F', y: 'R', lb: 'Q', rb: 'E', start: 'O', lt: 'PgUp', rt: 'PgDn', r3: 'M', l3: 'H' }
  };
  // símbolos do PlayStation desenhados no centro exato do viewBox (24x24), grandes como no DualSense/DualShock 4
  const PSY = {
    a: '<path d="M6.6 6.6l10.8 10.8M17.4 6.6L6.6 17.4"/>',
    b: '<circle cx="12" cy="12" r="6.1"/>',
    x: '<rect x="6.5" y="6.5" width="11" height="11" rx=".5"/>',
    y: '<path d="M12 5.9l6.4 10.9H5.6z"/>'
  };
  const PSV = d =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
  const glyph = k => {
    const P = BP.style === 'ps5' || BP.style === 'ps4';
    if (P && PSY[k]) return `<i class="g g-${k} gp">${PSV(PSY[k])}</i>`;
    if (BP.style === 'ps5' && k === 'start')
      return `<i class="g g-start gp5o"><svg viewBox="0 0 14 26" fill="currentColor" aria-hidden="true"><rect x="2" y="1" width="10" height="2" rx="1"/><rect x="2" y="4.6" width="10" height="2" rx="1"/><rect x="2" y="8.2" width="10" height="2" rx="1"/><path d="M3.2 12h7.6l1 11.2a2.6 2.6 0 0 1-2.6 2.8H4.8a2.6 2.6 0 0 1-2.6-2.8z"/></svg></i>`;
    if (BP.style === 'ps4' && k === 'start') return `<i class="g g-start gp4o">OPTIONS</i>`;
    const t = (BPGL[BP.style] || BPGL.xbox)[k] || k;
    return `<i class="g g-${k}${t.length > 2 ? ' sh' : ''}"><b class="gt">${t}</b></i>`;
  };
  function bpStyleFrom(m) {
    const t = String(m.type || '').toLowerCase(),
      s = String(m.south || '').toLowerCase();
    const st = /ps3|ps4|dualshock/.test(t)
      ? 'ps4'
      : /ps5|playstation|dualsense/.test(t) || s === 'cross'
        ? 'ps5'
        : /nintendo|switch|joycon/.test(t) || s === 'b'
          ? 'nin'
          : 'xbox';
    if (st !== BP.style) {
      BP.style = st;
      bpClass();
      bpFoot();
      if (BP.ov) ovRender();
      if (BP.kb) kbRender();
    }
  }
  window.BP_ON = () => BP.on;
  function bpClass() {
    setTimeout(() => window.lvSync && lvSync(), 0);
    bpEl.className =
      'th-' +
      BP.th +
      ' st-' +
      BP.style +
      ' scr-' +
      BP.scr +
      (BP.side.open ? ' side-on' : '') +
      (BP.kb ? ' kb-on' : '') +
      (bpEl.classList.contains('nocur') ? ' nocur' : '') +
      (BP.sq ? ' sqm' : '') +
      (bpEl.classList.contains('ov-light') ? ' ov-light' : '') +
      (bpEl.classList.contains('tab-f') ? ' tab-f' : '') +
      (bpEl.classList.contains('top-f') ? ' top-f' : '') +
      (bpEl.classList.contains('zen') ? ' zen' : '');
  }

  // ---- utilidades de jogo ----
  const vis = () => S.games.filter(g => !g.hidden && !(GP[g.id] && GP[g.id] !== g.id));
  const bpRec = l => [...l].sort((a, b) => (b.last_played || 0) - (a.last_played || 0) || NC(a, b));
  function bpAct(g) {
    const L = grpOf(g),
      run = anyRun(g),
      ins = L ? L.some(memInst) : (S.inst || []).includes(g.id),
      ok = L ? ins : g.appid || g.lkey ? ins : !!(g.exe || g.rom),
      rm = (L || [g]).find(x => S.running.includes(x.id));
    if (run && rm && (rm.exe || rm.proc)) return ['stop', 'Parar', BPI.stop];
    if (run || (L || [g]).some(x => LAUNCH[x.id] > Date.now() - 60000)) return ['playing', 'Jogando', BPI.play];
    if (!ok) return ['inst', 'Instalar', BPI.inst];
    return ['play', 'Jogar', BPI.play];
  }
  const sqSrc = g => (g.sq ? encodeURI('file:///' + S.coversDir.replace(/\\/g, '/') + '/' + g.sq) : '');
  function bpTile(g, j, home) {
    const cv = (home && (BP.sq || BP.th === 'ps') && sqSrc(g)) || coverSrc(g),
      run = S.running.includes(g.id);
    return `<div class="bt" data-bi="${j}"><div class="bi">${cv ? `<img src="${esc(cv)}" loading="lazy" decoding="async" alt="" onerror="this.remove()">` : ''}<span class="bn">${esc(g.name)}</span></div>${run ? '<i class="rn" title="Rodando"></i>' : ''}<span class="nm">${home ? plIco(g) : ''}<b>${esc(g.name)}</b></span></div>`;
  }
  let BGT = 0,
    BGF = 0,
    BGK = 0,
    BGL = '';
  // ---- música de fundo por jogo (toca em loop com o jogo selecionado) ----
  let BGMG = null,
    BGMPV = null,
    INTRO = null,
    BGMMUTE = false;
  try {
    BGMMUTE = localStorage.getItem('bgmMute') === '1';
  } catch {}
  function bgmFor(g) {
    if (!g) return null;
    const m = (grpOf(g) || [g]).find(x => x.bgm);
    return m ? { src: bgmSrc(m), v: (m.bgmVol ?? 100) / 100 } : null;
  }
  function bgmSync() {
    if (BGMPV && !BP.ov && !BP.kb) BGMPV = null;
    const w = BGMPV || (BGMG ? bgmFor(S.games.find(x => x.id === BGMG)) : null);
    const run = BP.on && !INTRO && !(BGMMUTE && !BGMPV) && !document.hidden && !(S.running && S.running.length);
    if (!w || !BP.on) {
      BGM.want(null);
      return;
    }
    BGM.want(w.src, w.v, run);
  }
  window.bgmSync = bgmSync;
  // disco no canto da capa: aparece em jogos com música e gira enquanto ela toca
  const BGMD =
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#111"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="rgba(255,255,255,.14)" stroke-width=".6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="rgba(255,255,255,.12)" stroke-width=".6"/><path d="M12 1a11 11 0 0 1 9.5 5.5" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2" stroke-linecap="round"/><circle cx="12" cy="12" r="4" fill="var(--bpa)"/><circle cx="12" cy="12" r="1.1" fill="#111"/></svg>';
  function bgmSpin() {
    if (!BP.on) return;
    const d = bq('#bpdisc');
    if (!d) return;
    if (!d.firstChild) d.innerHTML = BGMD;
    const ps = BGM.playing && BGM.playing(),
      G = BGMG && !INTRO ? S.games.find(x => x.id === BGMG) : null,
      w = G && bgmFor(G),
      play = !!(w && ps && !BGMPV && w.src === ps),
      has = !!(w && (play || BGMMUTE));
    d.classList.toggle('on', has);
    d.classList.toggle('spin', play);
    d.classList.toggle('mute', has && BGMMUTE);
    d.title = has
      ? BGMMUTE
        ? 'Música mutada (R3 / M)'
        : 'Tocando: ' + (((grpOf(G) || [G]).find(x => x.bgm) || {}).bgmName || 'música de fundo')
      : '';
  }
  function bgmHas() {
    const G = BGMG && S.games.find(x => x.id === BGMG);
    return !!(G && bgmFor(G));
  }
  function bgmMute() {
    BGMMUTE = !BGMMUTE;
    setTimeout(bpFoot, 0);
    try {
      localStorage.setItem('bgmMute', BGMMUTE ? '1' : '0');
    } catch {}
    bgmSync();
    bgmSpin();
    bpToast(BGMMUTE ? 'Música de fundo mutada' : 'Música de fundo ativada');
  }
  setInterval(bgmSpin, 400);
  window.bpMusic = g => bgmMenu(g);
  window.bgmProgBP = m => {
    if (!BP.on) return;
    {
      const o = BP.ov;
      if (o && o.type === 'mus' && o.dl) {
        if (m.pct != null) {
          o.pct = m.pct;
          const j = o.items.findIndex(x => x.id === o.dl),
            e = bq(`#bpov .mr[data-mj="${j}"] .mst`);
          if (e && m.pct >= 0) e.textContent = m.pct + '%';
        }
        return;
      }
    }
    if (!m.msg) return;
    if (m.pct != null && m.pct >= 0) {
      const n = performance.now();
      if (n - (bgmProgBP.t || 0) < 700) return;
      bgmProgBP.t = n;
      bpToast(m.msg + ' ' + m.pct + '%');
    } else bpToast(m.msg);
  };
  // ---- papéis de parede salvos do jogo (Dados\\wallpapers\\<Jogo>): usar de novo ou apagar ----
  async function wpmOpen(g) {
    const r = await api('wp_list', { id: g.id });
    const items = r.items || [];
    ovOpen(
      {
        type: 'wpm',
        title: 'Meus papéis de parede',
        sub: g.name,
        g,
        items,
        cur: r.cur || '',
        i: Math.max(
          0,
          items.findIndex(x => x.file === r.cur)
        )
      },
      true
    );
  }
  function wpmHtml(o) {
    const it = o.items[o.i],
      n = o.items.length;
    return `<div class="bo-p"><div class="bo-h">${esc(o.title)}<small>${esc(o.sub || '')}${n ? ` · ${n} ${n === 1 ? 'salvo' : 'salvos'}` : ''}</small></div><div class="bo-g k-hero k-wpm">${o.items.map((x, j) => `<div class="gc${j === o.i ? ' on' : ''}${x.file === o.cur ? ' use' : ''}" data-oi="${j}"><img src="${esc(x.url)}" loading="lazy" decoding="async" alt="">${x.file === o.cur ? '<i class="wpu">Em uso</i>' : ''}</div>`).join('')}</div>${n ? '' : '<div class="bo-m">Nenhum papel de parede salvo ainda. Todo papel de parede que você escolher fica guardado aqui.</div>'}<div class="bo-f">${it ? `<span data-fk="a">${glyph('a')}${it.file === o.cur ? 'Em uso' : 'Usar'}</span><span data-fk="x">${glyph('x')}Apagar</span>` : ''}<span data-fk="y">${glyph('y')}Abrir pasta</span><span data-fk="b">${glyph('b')}Voltar</span></div></div>`;
  }
  async function wpmUse(o) {
    const x = o.items[o.i];
    if (!x || x.file === o.cur) return;
    const r = await api('wp_use', { id: o.g.id, file: x.file });
    if (!r || r.error) return bpToast((r && r.error) || 'Não consegui usar esse papel de parede.');
    o.cur = x.file;
    await load();
    BGL = '';
    bpPaint(true);
    if (BP.ov === o) ovRender();
    bpToast('Papel de parede trocado!');
  }
  function wpmDel(o) {
    const x = o.items[o.i];
    if (!x) return;
    ovOpen(
      {
        type: 'menu',
        title: 'Apagar este papel de parede?',
        sub: x.name + (x.file === o.cur ? ' · em uso (o jogo fica sem papel de parede)' : ''),
        items: [
          {
            n: 'Apagar',
            dl: 1,
            fn: async () => {
              const r = await api('wp_del', { id: o.g.id, file: x.file });
              ovClose();
              if (r && r.error) return bpToast(r.error);
              o.items = o.items.filter(y => y !== x);
              if (x.file === o.cur) o.cur = '';
              o.i = Math.min(o.i, Math.max(0, o.items.length - 1));
              await load();
              BGL = '';
              bpPaint(true);
              if (BP.ov === o) ovRender();
              bpToast('Papel de parede apagado');
            }
          },
          { n: 'Cancelar', fn: () => ovClose() }
        ]
      },
      true
    );
  }
  // ---- wallpaper animado no BP: mesma ideia da tela do modo normal, com o controle ----
  function wvoOpen(g) {
    const o = {
      type: 'wvo',
      g: g.id,
      q: g.wvQ || (g.sgname || g.name) + ' live wallpaper',
      items: [],
      mine: [],
      cur: '',
      f: 0,
      dl: null,
      pct: null,
      msg: ''
    };
    ovOpen(o, !!BP.ov);
    wvoMine(o).then(() => wvoSearch(o));
  }
  async function wvoMine(o) {
    const r = await api('wv_list', { id: o.g });
    o.mine = r.items || [];
    o.cur = r.cur || '';
    if (BP.ov === o) ovRender();
  }
  function wvoF(o) {
    const F = [
      { k: 'q', r: 0 },
      { k: 'cap', r: 0 },
      { k: 'dir', r: 0 }
    ];
    if (o.cur) F.push({ k: 'off', r: 0 });
    o.mine.forEach((x, j) => F.push({ k: 'mv', j, r: 1 }));
    o.items.forEach((x, j) => F.push({ k: 'it', j, r: 2 + j }));
    return F;
  }
  async function wvoSearch(o) {
    const q = (o.q || '').trim();
    if (!q) return;
    const g = S.games.find(x => x.id === o.g);
    if (g) g.wvQ = q;
    o.items = [];
    o.msg = 'Buscando no YouTube…';
    ovRender();
    const r = await api('bgm_search', { q });
    if (BP.ov !== o) return;
    if (r.error) {
      o.msg = r.error;
      ovRender();
      return;
    }
    o.items = r.items || [];
    o.msg = o.items.length ? '' : 'Nada encontrado. Tente outro nome.';
    const fi = wvoF(o).findIndex(x => x.k === 'it');
    if (fi >= 0 && !wvoF(o).some((x, i) => i === o.f && x.k === 'mv')) o.f = fi;
    ovRender();
  }
  function wvoHtml(o) {
    const g = S.games.find(x => x.id === o.g) || {},
      F = wvoF(o);
    if (o.f >= F.length) o.f = F.length - 1;
    const fk = F[o.f] || F[0],
      on = (k, j) => (fk.k === k && (j == null || fk.j === j) ? ' f' : '');
    const have = wvHave(o.mine),
      cx = fk.k === 'it' ? o.items[fk.j] : null,
      mx = fk.k === 'mv' ? o.mine[fk.j] : null;
    const st = x => {
      const h = have.get(x.id);
      return o.dl === x.id ? (o.pct != null && o.pct >= 0 ? o.pct + '%' : 'Baixando…') : h ? (h.file === o.cur ? 'Em uso' : 'Baixado') : '';
    };
    return `<div class="bo-p bo-mus bo-wvo"><div class="bo-h">Wallpaper animado<small>${esc(g.name || '')}</small></div>
<div class="mtop"><div class="mq${on('q')}" data-wk="q">${SV('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')}<span>${esc(o.q)}</span></div><div class="mbt${on('cap')}" data-wk="cap">Limite: ${lvCap() ? lvCap() + ' fps' : 'sem limite'}</div><div class="mbt${on('dir')}" data-wk="dir">${SV('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')}Abrir pasta</div>${o.cur ? `<div class="mbt dl${on('off')}" data-wk="off">Não usar</div>` : ''}</div>
<div class="wvb2"><span class="wvt">Seus vídeos${o.mine.length ? ' · ' + o.mine.length : ''}</span><div class="wvs2">${o.mine.length ? o.mine.map((x, j) => `<div class="wvi${on('mv', j)}${x.file === o.cur ? ' use' : ''}" data-wk="mv" data-wj="${j}"><video muted loop preload="metadata" src="${esc(x.url)}#t=1"></video>${x.file === o.cur ? '<i>Em uso</i>' : ''}<b>${esc(x.name)}</b></div>`).join('') : '<div class="wve">Nenhum vídeo salvo ainda. Baixe um da lista abaixo.</div>'}</div></div>
<div class="ml">${o.items.map((x, j) => `<div class="mr${on('it', j)}" data-wk="it" data-wj="${j}"><img src="https://i.ytimg.com/vi/${esc(x.id)}/mqdefault.jpg" alt=""><div class="mt"><b>${esc(x.t)}</b><span>${esc(x.ch || '')}${x.d ? ' · ' + fmtDur(x.d) : ''}</span></div><div class="mst">${st(x)}</div></div>`).join('')}${o.msg ? `<div class="bo-m">${esc(o.msg)}</div>` : ''}</div>
<div class="bo-f">${fk.k === 'cap' ? `<span data-fk="a">${glyph('a')}Trocar o limite de quadros</span>` : mx ? `<span data-fk="a">${glyph('a')}${mx.file === o.cur ? 'Em uso' : 'Usar'}</span><span data-fk="x">${glyph('x')}Apagar</span>` : cx ? (o.dl === cx.id ? `<span data-fk="a">${glyph('a')}Cancelar download</span>` : `<span data-fk="a">${glyph('a')}${have.has(cx.id) ? (have.get(cx.id).file === o.cur ? 'Em uso' : 'Usar') : 'Baixar'}</span>`) : `<span data-fk="a">${glyph('a')}Selecionar</span>`}<span data-fk="y">${glyph('y')}Pesquisar</span><span data-fk="b">${glyph('b')}Voltar</span></div></div>`;
  }
  function wvoPlay() {
    const el = bq('#bpov');
    el.querySelectorAll('.wvi video').forEach(v => {
      const f = v.parentElement.classList.contains('f');
      if (f && v.paused) v.play().catch(() => {});
      else if (!f && !v.paused) v.pause();
    });
  }
  async function wvoUse(o, x) {
    bpToast('Verificando o vídeo…');
    if (!(await vidOk(x.url))) return bpToast('Esse vídeo não pode ser reproduzido (use MP4 H.264 ou WebM).');
    const r = await api('wv_use', { id: o.g, file: x.file });
    if (r.error) return bpToast(r.error);
    await load();
    o.cur = x.file;
    BGL = '';
    bpPaint(true);
    if (BP.ov === o) ovRender();
    bpToast('Wallpaper animado definido');
  }
  function wvoIn(o, k) {
    const F = wvoF(o);
    if (o.f >= F.length) o.f = F.length - 1;
    const fk = F[o.f];
    if (k === 'b' || k === 'back') {
      ovClose();
      return;
    }
    if (k === 'up') {
      for (let i = o.f - 1; i >= 0; i--)
        if (F[i].r < fk.r) {
          o.f = F.findIndex(x => x.r === F[i].r);
          break;
        }
      ovRender();
      return;
    }
    if (k === 'down') {
      const i = F.findIndex(x => x.r > fk.r);
      if (i >= 0) o.f = i;
      ovRender();
      return;
    }
    if (k === 'left' || k === 'right') {
      const n = o.f + (k === 'left' ? -1 : 1);
      if (F[n] && F[n].r === fk.r) {
        o.f = n;
        ovRender();
      }
      return;
    }
    if (k === 'y' || (k === 'a' && fk.k === 'q')) {
      kbOpen('Buscar vídeo no YouTube', o.q, 'Ex.: nome do jogo live wallpaper', v => {
        v = (v || '').trim();
        if (!v) return;
        o.q = v;
        wvoSearch(o);
      });
      return;
    }
    if (k === 'a' && fk.k === 'cap') {
      const L = [0, 60, 30, 24, 15],
        c = lvCap();
      lvCapSet(L[(L.indexOf(c) + 1) % L.length]);
      ovRender();
      bpToast('Limite do wallpaper animado: ' + (lvCap() ? lvCap() + ' fps' : 'sem limite'));
      return;
    }
    if (k === 'a' && fk.k === 'dir') {
      api('wv_folder', { id: o.g });
      bpToast('Pasta dos vídeos aberta na área de trabalho');
      return;
    }
    if (k === 'a' && fk.k === 'off') {
      api('wv_off', { id: o.g })
        .then(load)
        .then(() => {
          o.cur = '';
          BGL = '';
          bpPaint(true);
          if (BP.ov === o) ovRender();
          bpToast('Wallpaper animado desligado (o vídeo continua salvo)');
        });
      return;
    }
    if (fk.k === 'mv') {
      const x = o.mine[fk.j];
      if (!x) return;
      if (k === 'a' && x.file !== o.cur) wvoUse(o, x);
      if (k === 'x')
        ovOpen(
          {
            type: 'menu',
            title: 'Apagar este vídeo?',
            sub: x.name,
            items: [
              {
                n: 'Apagar',
                dl: 1,
                fn: async () => {
                  const r = await api('wv_del', { id: o.g, file: x.file });
                  ovClose();
                  if (r.error) return bpToast(r.error);
                  await load();
                  await wvoMine(o);
                  BGL = '';
                  bpPaint(true);
                  bpToast('Vídeo apagado');
                }
              },
              { n: 'Cancelar', fn: () => ovClose() }
            ]
          },
          true
        );
      return;
    }
    if (fk.k === 'it' && k === 'a') {
      const x = o.items[fk.j];
      if (!x) return;
      if (o.dl === x.id) {
        api('yt_cancel', { key: 'wv:' + x.id });
        bpToast('Download cancelado');
        return;
      }
      const h = wvHave(o.mine).get(x.id);
      if (h) {
        if (h.file !== o.cur) wvoUse(o, h);
        return;
      }
      if (o.dl) return bpToast('Aguarde o download atual terminar.');
      wvoRes(o, x);
    }
  }
  async function wvoRes(o, x) {
    bpToast('Carregando as resoluções…');
    const r = await api('wv_formats', { vid: x.id });
    if (BP.ov !== o) return;
    if (r.error) return bpToast(r.error);
    if (!(r.items || []).length) return bpToast('Esse vídeo não tem resoluções disponíveis.');
    ovOpen(
      {
        type: 'menu',
        title: 'Resolução do vídeo',
        sub: x.t,
        items: r.items.map(f => ({
          n:
            wvResN(f.h) + (f.fps ? ' · ' + f.fps + ' fps' : '') + (f.codec ? ' · ' + f.codec : '') + (f.size ? ' · ~' + fmtSz(f.size) : ''),
          fn: () => {
            ovClose();
            wvoDl(o, x, f.h);
          }
        }))
      },
      true
    );
  }
  function wvoDl(o, x, h) {
    o.dl = x.id;
    o.pct = null;
    ovRender();
    api('wv_get', { id: o.g, vid: x.id, name: x.t, h }).then(async r => {
      o.dl = null;
      o.pct = null;
      if (r.canceled) {
        if (BP.ov === o) ovRender();
        return;
      }
      if (r.error) {
        bpToast(r.error);
        if (BP.ov === o) ovRender();
        return;
      }
      await wvoMine(o);
      const h2 = o.mine.find(m => m.file === r.file);
      if (!o.cur && h2) await wvoUse(o, h2);
      else bpToast('Vídeo baixado: está em "Seus vídeos"');
    });
  }
  window.wvProgBP = m => {
    if (!BP.on) return;
    const o = BP.ov;
    if (o && o.type === 'wvo' && o.dl === m.vid && m.pct != null) {
      o.pct = m.pct;
      const j = o.items.findIndex(x => x.id === o.dl),
        e = bq(`#bpov .mr[data-wj="${j}"] .mst`);
      if (e && m.pct >= 0) e.textContent = m.pct + '%';
    }
  };
  // tela de música de fundo (parecida com a do modo normal), navegável com o controle
  function bgmMenu(g) {
    const o = {
      type: 'mus',
      g: g.id,
      q: g.bgmQ || (g.sgname || g.name) + ' OST',
      items: [],
      f: 0,
      loading: 0,
      pv: null,
      dl: null,
      pct: null,
      msg: ''
    };
    ovOpen(o, !!BP.ov);
    musSearch(o);
  }
  const musG = o => S.games.find(x => x.id === o.g);
  function musF(o) {
    const g = musG(o),
      F = [
        { k: 'q', r: 0 },
        { k: 'dir', r: 0 }
      ];
    if (g && g.bgm) F.push({ k: 'rm', r: 0 }, { k: 'vg', r: 1 });
    F.push({ k: 'vm', r: 2 });
    o.items.forEach((x, j) => F.push({ k: 'it', j, r: 3 + j }));
    return F;
  }
  async function musSearch(o) {
    const q = (o.q || '').trim();
    if (!q) return;
    const g = musG(o);
    if (g) g.bgmQ = q;
    o.loading = 1;
    o.items = [];
    o.msg = 'Buscando no YouTube…';
    const F0 = musF(o);
    if (o.f >= F0.length) o.f = 0;
    ovRender();
    const r = await api('bgm_search', { q });
    if (BP.ov !== o) return;
    o.loading = 0;
    if (r.error) {
      o.msg = r.error;
      ovRender();
      return;
    }
    o.items = r.items || [];
    o.msg = o.items.length ? '' : 'Nada encontrado. Tente outro nome.';
    const fi = musF(o).findIndex(x => x.k === 'it');
    if (fi >= 0) o.f = fi;
    ovRender();
  }
  function musHtml(o) {
    const g = musG(o) || {},
      F = musF(o);
    if (o.f >= F.length) o.f = F.length - 1;
    const fk = F[o.f] || F[0],
      on = (k, j) => (fk.k === k && (j == null || fk.j === j) ? ' f' : '');
    const vg = g.bgmVol ?? 100,
      vm = bgmMaster(),
      bar = v => `<div class="szt"><i style="width:${v}%"></i></div>`,
      cx = fk.k === 'it' ? o.items[fk.j] : null;
    const st = x =>
      o.dl === x.id
        ? o.pct != null && o.pct >= 0
          ? o.pct + '%'
          : 'Baixando…'
        : o.pv === x.id
          ? '▶ Prévia'
          : g.bgmVid === x.id
            ? 'Em uso'
            : '';
    return `<div class="bo-p bo-mus"><div class="bo-h">Música de fundo<small>${esc(g.name || '')}</small></div>
<div class="mtop"><div class="mq${on('q')}" data-mk="q">${SV('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')}<span>${esc(o.q)}</span></div><div class="mbt${on('dir')}" data-mk="dir">${SV('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')}Abrir pasta</div>${g.bgm ? `<div class="mbt dl${on('rm')}" data-mk="rm">Remover música</div>` : ''}</div>
<div class="mbar"><div class="mcur"><span>Tocando no Big Picture</span><b>${esc(g.bgm ? g.bgmName || 'Música escolhida' : 'Nenhuma música')}</b></div><div class="mvs">${g.bgm ? `<div class="mv${on('vg')}" data-mk="vg"><span>Volume desta música</span>${bar(vg)}<b>${vg}%</b></div>` : ''}<div class="mv${on('vm')}" data-mk="vm"><span>Volume geral</span>${bar(vm)}<b>${vm}%</b></div></div></div>
<div class="ml">${o.items.map((x, j) => `<div class="mr${on('it', j)}" data-mk="it" data-mj="${j}"><img src="https://i.ytimg.com/vi/${esc(x.id)}/mqdefault.jpg" alt=""><div class="mt"><b>${esc(x.t)}</b><span>${esc(x.ch || '')}${x.d ? ' · ' + fmtDur(x.d) : ''}</span></div><div class="mst">${st(x)}</div></div>`).join('')}${o.msg ? `<div class="bo-m">${esc(o.msg)}</div>` : ''}</div>
<div class="bo-f">${cx ? (o.dl === cx.id ? `<span data-fk="a">${glyph('a')}Cancelar download</span>` : `<span data-fk="a">${glyph('a')}Usar esta música</span><span data-fk="x">${glyph('x')}${o.pv === cx.id ? 'Parar prévia' : 'Ouvir prévia'}</span>`) : fk.k === 'vg' || fk.k === 'vm' ? '<span>←/→ Ajustar volume</span>' : `<span data-fk="a">${glyph('a')}Selecionar</span>`}<span data-fk="y">${glyph('y')}Pesquisar</span><span data-fk="b">${glyph('b')}Voltar</span></div></div>`;
  }
  async function musGet(o, x) {
    if (o.dl && o.dl !== x.id) {
      bpToast('Aguarde o download atual terminar.');
      return null;
    }
    o.dl = x.id;
    o.pct = null;
    ovRender();
    const r = await api('bgm_get', { vid: x.id });
    o.dl = null;
    o.pct = null;
    if (BP.ov === o) ovRender();
    if (r.canceled) return null;
    if (r.error) {
      bpToast(r.error);
      return null;
    }
    return r;
  }
  function musIn(o, k) {
    const F = musF(o);
    if (o.f >= F.length) o.f = F.length - 1;
    const fk = F[o.f],
      g = musG(o);
    if (k === 'b' || k === 'back') {
      BGMPV = null;
      ovClose();
      bgmSync();
      return;
    }
    if (k === 'up') {
      for (let i = o.f - 1; i >= 0; i--)
        if (F[i].r < fk.r) {
          o.f = F.findIndex(x => x.r === F[i].r);
          break;
        }
      ovRender();
      return;
    }
    if (k === 'down') {
      const i = F.findIndex(x => x.r > fk.r);
      if (i >= 0) o.f = i;
      ovRender();
      return;
    }
    if (k === 'left' || k === 'right') {
      const d = k === 'left' ? -1 : 1;
      if (fk.k === 'vg' && g) {
        const v = Math.max(0, Math.min(100, (g.bgmVol ?? 100) + 5 * d));
        g.bgmVol = v;
        clearTimeout(musIn.t);
        musIn.t = setTimeout(() => api('bgm_vol', { id: g.id, v }), 400);
        if (BGMPV) BGMPV.v = v / 100;
        bgmSync();
        ovRender();
        return;
      }
      if (fk.k === 'vm') {
        const v = Math.max(0, Math.min(100, bgmMaster() + 5 * d));
        try {
          localStorage.setItem('bgmVol', v);
        } catch {}
        BGM.setVol();
        ovRender();
        return;
      }
      const n = o.f + d;
      if (F[n] && F[n].r === fk.r) {
        o.f = n;
        ovRender();
      }
      return;
    }
    if (k === 'y' || (k === 'a' && fk.k === 'q')) {
      kbOpen('Buscar música no YouTube', o.q, 'Ex.: nome do jogo OST', v => {
        v = (v || '').trim();
        if (!v) return;
        o.q = v;
        musSearch(o);
      });
      return;
    }
    if (k === 'a' && fk.k === 'dir') {
      api('bgm_folder', { id: o.g });
      bpToast('Pasta das músicas aberta na área de trabalho');
      return;
    }
    if (k === 'a' && fk.k === 'rm') {
      api('bgm_clear', { id: o.g })
        .then(load)
        .then(() => {
          bgmSync();
          if (BP.ov === o) ovRender();
          bpToast('Música removida');
        });
      return;
    }
    if (fk.k !== 'it') return;
    const x = o.items[fk.j];
    if (!x) return;
    if (o.dl === x.id && (k === 'x' || k === 'a')) {
      api('yt_cancel', { key: 'bgm:' + x.id });
      bpToast('Download cancelado');
      return;
    }
    if (k === 'x') {
      if (o.pv === x.id) {
        o.pv = null;
        BGMPV = null;
        bgmSync();
        ovRender();
        return;
      }
      musGet(o, x).then(r => {
        if (!r || BP.ov !== o) return;
        o.pv = x.id;
        BGMPV = { src: r.url, v: (g && g.bgm ? (g.bgmVol ?? 100) : 100) / 100 };
        bgmSync();
        ovRender();
      });
      return;
    }
    if (k === 'a')
      musGet(o, x).then(async r => {
        if (!r) return;
        const s = await api('bgm_set', { id: o.g, file: r.file, name: x.t, vid: x.id });
        if (s.error) return bpToast(s.error);
        o.pv = null;
        BGMPV = null;
        await load();
        bgmSync();
        if (BP.ov === o) {
          const F2 = musF(o),
            i = F2.findIndex(y => y.k === 'it' && y.j === fk.j);
          if (i >= 0) o.f = i;
          ovRender();
        }
        bpToast('Música de fundo salva');
      });
  }
  function bpBg(g) {
    BGMG = g ? g.id : null;
    bgmSync();
    {
      const hm = bgmHas();
      if (hm !== bpBg.hm) {
        bpBg.hm = hm;
        bpFoot();
      }
    }
    {
      const vh = bq('.bp-bgv'),
        vs = vidSrc(g);
      if (vh) {
        vh.classList.toggle('flip', !!(g && g.wallFlip));
        if (vs) loopVid(vh, vs);
        else if (vh._lv) vh._lv.stop();
      }
    }
    const sig = g ? g.id + '|' + (g.wallFlip ? 1 : 0) + '|' + vidSrc(g) + '|' + wallSrc(g) + '|' + coverSrc(g) : '';
    if (sig === BGL) return;
    BGL = sig;
    clearTimeout(BGT);
    const k = ++BGK;
    BGT = setTimeout(() => {
      const L = bpEl.querySelectorAll('.bp-bgi');
      const use = (u, blur, fl) => {
        if (k !== BGK) return;
        const nx = L[BGF ^ 1];
        nx.classList.toggle('flip', !!fl);
        nx.style.backgroundImage = u ? `url("${u.replace(/"/g, '%22')}")` : 'none';
        nx.classList.toggle('blur', !!blur);
        L[BGF].classList.remove('on');
        nx.classList.add('on');
        BGF ^= 1;
      };
      if (!g || vidSrc(g)) return use('', false);
      const ws = wallSrc(g),
        cv = coverSrc(g);
      if (ws) {
        const im = new Image();
        im.onload = () => use(ws, false, g.wallFlip);
        im.onerror = () => use(cv, true);
        im.src = ws;
      } else use(cv, true);
    }, 140);
  }
  let BPTT = 0;
  function bpToast(t) {
    const e = bq('#bptoast');
    e.textContent = t;
    e.classList.add('on');
    clearTimeout(BPTT);
    BPTT = setTimeout(() => e.classList.remove('on'), 2600);
  }
  function bpClock() {
    bq('#bpclk').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  setInterval(() => {
    if (BP.on) bpClock();
  }, 10000);
  const SCRN = {
    home: 'Início',
    lib: 'Biblioteca',
    cfg: 'Configurações',
    det: '',
    srch: 'Pesquisar',
    edit: 'Editar jogo',
    dev: 'Controles e fones'
  };
  function bpTop() {
    const nf = Object.keys(BP.lib.f).length,
      ex =
        BP.scr === 'lib'
          ? `<span class="ct sub">${esc((SORTS.find(x => x[0] === BP.lib.sort) || SORTS[0])[1])}${nf ? ` · ${nf} filtro${nf > 1 ? 's' : ''}` : ''}</span>`
          : '';
    bq('#bpcats').innerHTML = BP.scr === 'det' ? '' : `<span class="ct on">${SCRN[BP.scr]}</span>` + ex;
    bq('#bpcats').style.transform = '';
  }
  function bpFoot() {
    let h;
    if (BP.kb && BP.style === 'kb')
      h = [
        ['<i class="g sh">Enter</i>', 'Confirmar'],
        ['<i class="g sh">⌫</i>', 'Apagar'],
        ['<i class="g sh">Esc</i>', 'Cancelar']
      ];
    else if (BP.kb)
      h = [
        [glyph('a'), 'Digitar'],
        [glyph('x'), 'Apagar'],
        [glyph('y'), 'Espaço'],
        [glyph('start'), 'Confirmar'],
        [glyph('b'), 'Cancelar']
      ];
    else if (BP.scr === 'lib' && BP.lib.mv)
      h = [
        ['<i class="g sh">←→</i>', 'Mover aba'],
        [glyph('a'), 'Pronto']
      ];
    else if (BP.scr === 'lib')
      h = [
        [
          glyph('start'),
          BP.lib.tf ? 'Alterar abas' : (C => C && C.grp && C.base === 'col')(BP.lib.tabs[BP.lib.tab]) ? 'Trocar ícone' : 'Opções'
        ],
        [glyph('y'), 'Ordenar'],
        [glyph('x'), 'Filtrar'],
        [glyph('a'), 'Selecionar'],
        [glyph('b'), 'Voltar']
      ];
    else if (BP.scr === 'det' && (BP.det.list || []).length > 1)
      h = [
        [glyph('lb') + glyph('rb'), 'Trocar jogo'],
        [glyph('start'), 'Opções'],
        [glyph('a'), 'Selecionar'],
        [glyph('b'), 'Voltar']
      ];
    else
      h = [
        [glyph('start'), 'Opções'],
        [glyph('a'), 'Selecionar'],
        [glyph('b'), 'Voltar']
      ];
    if (!BP.kb && /^(home|lib|det|srch)$/.test(BP.scr) && bgmHas()) h.unshift([glyph('r3'), BGMMUTE ? 'Ativar música' : 'Mutar música']);
    if (!BP.kb && !BP.ov && /^(home|det)$/.test(BP.scr)) h.unshift([glyph('l3'), 'Ver fundo']);
    bq('#bpfoot').innerHTML = h
      .map(([g, t]) => {
        const k = (g.match(/g-(\w+)/) || [])[1] || '';
        return `<span data-fk="${k}">${g}${t}</span>`;
      })
      .join('');
  }

  // ---- telas ----
  function bpGo(scr, push = true) {
    BP.topF = false;
    BP.lib.tf = false;
    bpEl.classList.remove('tab-f');
    if (push && BP.scr !== scr) BP.hist.push(BP.scr);
    BP.scr = scr;
    bpEl.querySelectorAll('.bp-scr').forEach(s => (s.hidden = s.id !== 'bps-' + scr));
    bpClass();
    bpTop();
    bpFoot();
    bpPaint(true);
  }
  function bpBack() {
    if (BP.scr === 'home') return;
    const p = BP.hist.pop() || 'home';
    bpGo(p, false);
  }
  function bpPaint(full) {
    if (!BP.on) return;
    ({ home: homeRender, lib: libRender, det: detRender, cfg: cfgRender, srch: srchRender, edit: edRender, dev: devRender })[BP.scr](full);
    topUi();
  }

  // Inicio: so jogos instalados ou jogados recentemente
  function homeRender(full) {
    const H = BP.home,
      A = bpRec(vis().filter(g => recOk(g))),
      L = A.slice(0, 20);
    if (A.length > 20) L.push({ id: '__more', more: true, name: 'Veja mais na sua biblioteca' });
    H.list = L;
    const key =
      BP.th + (BP.sq ? 'q' : '') + L.map(g => g.id + (S.running.includes(g.id) ? 'r' : '') + (g.cover || '') + (g.sq || '')).join(',');
    if (full || key !== H.rk) {
      H.rk = key;
      bq('#bptrk').innerHTML = L.length
        ? L.map((g, j) =>
            g.more
              ? `<div class="bt bmore" data-bi="${j}"><div class="bi"><span class="mr">${BPI.lib}<b>Veja mais na sua biblioteca</b></span></div></div>`
              : bpTile(g, j, 1)
          ).join('')
        : '<div class="bp-empty">Nenhum jogo jogado recentemente.<br>Aperte o botão Home para abrir a Biblioteca.</div>';
    }
    homeSel(
      Math.max(
        0,
        L.findIndex(g => g.id === H.sel)
      ),
      true
    );
  }
  const TG = { orig: { w: 15, ws: 18, g: 1.4 }, ps: { w: 11, ws: 15.5, g: 1.1 }, sq: { w: 20, ws: 24, g: 1.4 } };
  function homeGeo() {
    const t = (BP.sq && BP.th === 'orig' ? TG.sq : TG[BP.th]) || TG.orig,
      vh = innerHeight / 100,
      vw = innerWidth / 100,
      z = BP.cz / 100;
    return { w: t.w * vh * z, ws: t.ws * vh * z, g: t.g * vw, pad: 4 * vw };
  }
  function homeTx(i) {
    const H = BP.home,
      G = homeGeo(),
      st = G.w + G.g,
      n = H.list.length,
      Rr = innerWidth - G.pad,
      Ll = G.pad;
    let tx = H.tx || 0;
    const x = G.pad + i * st + tx;
    if (x + G.ws > Rr) tx -= x + G.ws - Rr;
    else if (x < Ll) tx += Ll - x;
    const minTx = Math.min(0, Rr - (G.pad + (n - 1) * st + G.ws));
    H.tx = Math.round(Math.max(minTx, Math.min(0, tx)));
    bq('#bptrk').style.transform = `translateX(${H.tx}px)`;
  }
  function homeSel(i, force, mouse) {
    const H = BP.home,
      L = H.list;
    if (!L.length) {
      bq('#bpinfo').innerHTML = '';
      bpBg(null);
      return;
    }
    i = Math.max(0, Math.min(L.length - 1, i));
    if (i === H.idx && !force && H.sel === L[i].id) return;
    H.idx = i;
    H.sel = L[i].id;
    const T = bq('#bptrk'),
      K = T.children;
    for (let q = 0; q < K.length; q++) {
      const c = K[q];
      c.classList.toggle('on', q === i);
      c.classList.toggle('aft', q > i);
    }
    const t = K[i];
    if (t) homeTx(i, mouse);
    const g = L[i];
    if (g.more) {
      const IE = bq('#bpinfo');
      if (IE._id !== '__more') {
        IE._id = '__more';
        IE._k = '';
        IE.innerHTML = `<div class="bi-t"><h1>Biblioteca</h1></div>`;
      }
      return;
    }
    const lg = logoSrc(g) && !g.logoHide ? logoSrc(g) : '';
    bpBg(g);
    const IE = bq('#bpinfo'),
      IK = g.id + '|' + lg + '|' + lgStyle(g) + '|' + g.name;
    if (IE._k === IK) return;
    const nw = IE._id !== g.id;
    IE._k = IK;
    IE._id = g.id;
    if (nw) {
      IE.classList.remove('fi');
      void IE.offsetWidth;
      IE.classList.add('fi');
    }
    IE.innerHTML = `<div class="bi-t${lg ? ' lg' : ''}">${lg ? `<img class="bi-lg" style="${lgStyle(g)}" src="${esc(lg)}" alt="" onerror="this.parentElement.classList.remove('lg');this.remove()">` : ''}<h1>${esc(g.name)}</h1></div>`;
    bpBg(g);
  }

  // Biblioteca: abas como na Steam (Todos, Instalados, Favoritos, launchers/plataformas, listas)
  const libSave = () => {
    try {
      localStorage.setItem('bplib', JSON.stringify({ sort: BP.lib.sort, f: BP.lib.f }));
    } catch {}
  };
  const yr = g => (g.released ? new Date(g.released * 1000).getFullYear() : 0);
  function libPass(g) {
    const f = BP.lib.f;
    if (f.status && !STM(g, f.status)) return false;
    if (f.platform && canonP(g.platform) !== f.platform) return false;
    if (f.genre && !(g.genres || []).includes(f.genre)) return false;
    if (f.year && yr(g) !== f.year) return false;
    return true;
  }
  const libSort = l => {
    const fn = SORT[BP.lib.sort] || NC;
    return [...l].sort((a, b) => fn(a, b) || NC(a, b));
  };
  const LTABS = [
    ['all', 'Todos'],
    ['inst', 'Instalados'],
    ['col', 'Coleções'],
    ['lists', 'Listas'],
    ['fav', 'Favoritos'],
    ['rec', 'Recentes']
  ];
  BP.ltab = { all: 1, inst: 1, col: 1, fav: 0, rec: 0, lists: 0 };
  try {
    Object.assign(BP.ltab, JSON.parse(localStorage.getItem('bptabs') || '{}'));
  } catch {}
  BP.tord = [];
  try {
    BP.tord = JSON.parse(localStorage.getItem('bptord') || '[]');
  } catch {}
  BP.colIco = {};
  try {
    BP.colIco = JSON.parse(localStorage.getItem('bpcolico') || '{}');
  } catch {}
  const isManual = g => !g.appid && !g.lkey;
  const byPlat = v => {
    const by = new Map();
    for (const g of v) {
      const p = canonP(g.platform) || 'Outros';
      if (!by.has(p)) by.set(p, []);
      by.get(p).push(g);
    }
    return by;
  };
  // aba com grupos (Colecoes e Listas): mostra os cartoes; A abre o grupo e mostra os jogos
  function grpTab(k, n, groups) {
    const op = BP.lib.open && BP.lib.open.k === k && groups.find(x => x.id === BP.lib.open.id);
    if (op) return { k: k + ':' + op.id, base: k, n, cnt: groups.length, sub: op, g: k === 'lists' ? op.games : libSort(op.games) };
    return { k, base: k, n, cnt: groups.length, grp: true, g: groups };
  }
  function libTabs() {
    const v = vis().filter(libPass),
      T = BP.ltab,
      t = [],
      by = byPlat(v);
    if (T.all) t.push({ k: 'all', n: 'Todos', g: libSort(v) });
    if (T.inst)
      t.push({
        k: 'inst',
        n: 'Instalados',
        g: libSort(
          v.filter(g => !g.cat && ((S.inst || []).includes(g.id) || (canonP(g.platform) === 'PC' && isManual(g) && (g.exe || g.proc))))
        )
      });
    if (T.col)
      t.push(
        grpTab(
          'col',
          'Coleções',
          [...by.entries()]
            .sort((a, b) => dispP(a[0]).localeCompare(dispP(b[0])))
            .map(([p, l]) => ({ id: p, kind: 'col', name: dispP(p), games: l }))
        )
      );
    if (T.lists)
      t.push(
        grpTab(
          'lists',
          'Listas',
          (S.lists || [])
            .map(L => ({
              id: L.id,
              kind: 'list',
              name: L.name || 'Lista',
              games: (L.ids || []).map(id => v.find(g => g.id === id)).filter(Boolean)
            }))
            .filter(x => x.games.length)
        )
      );
    if (T.fav) {
      const fav = v.filter(g => g.fav);
      t.push({ k: 'fav', n: 'Favoritos', g: libSort(fav) });
    }
    if (T.rec) {
      const rec = v.filter(g => recOk(g));
      t.push({ k: 'rec', n: 'Recentes', g: bpRec(rec) });
    }
    for (const [p, l] of [...by.entries()].sort((a, b) => dispP(a[0]).localeCompare(dispP(b[0]))))
      if (T['p:' + p]) t.push({ k: 'p:' + p, n: dispP(p), g: libSort(l) });
    if (!t.length) t.push({ k: 'all', n: 'Todos', g: libSort(v) });
    const O = BP.tord,
      ix = x => {
        const i = O.indexOf(x.base || x.k);
        return i < 0 ? 999 : i;
      };
    return t
      .map((x, i) => [x, i])
      .sort((a, b) => ix(a[0]) - ix(b[0]) || a[1] - b[1])
      .map(x => x[0]);
  }
  function colIcon(p) {
    const c = BP.colIco[p];
    if (c && c.startsWith('data:')) return `<img class="cli" src="${esc(c)}" alt="">`;
    const k = c || BRAND[p] || (CONSOLES.some(x => x.n === p) ? CSLUG(p) : null);
    return (k && ICO[k]) || BPI.lib;
  }
  function grpTile(c, j) {
    if (c.kind === 'list') {
      const cv = c.games
        .slice(0, 4)
        .map(g => coverSrc(g))
        .filter(Boolean);
      return `<div class="bt bcol blst" data-bi="${j}"><div class="bi"><span class="mos n${cv.length}">${cv.map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</span><span class="cl"><b>${esc(c.name)}</b><em>${c.games.length} jogo${c.games.length === 1 ? '' : 's'}</em></span></div></div>`;
    }
    return `<div class="bt bcol" data-bi="${j}"><div class="bi"><span class="cl"><span class="ci">${colIcon(c.id)}</span><b>${esc(c.name)}</b><em>${c.games.length} jogo${c.games.length === 1 ? '' : 's'}</em></span></div></div>`;
  }
  const tabSave = () => {
    try {
      localStorage.setItem('bptabs', JSON.stringify(BP.ltab));
    } catch {}
  };
  function tabMove(d) {
    const B = BP.lib,
      T = B.tabs,
      ks = T.map(x => x.base || x.k),
      i = B.tab,
      j = i + d;
    if (j < 0 || j >= ks.length) return;
    [ks[i], ks[j]] = [ks[j], ks[i]];
    BP.tord = [...ks, ...BP.tord.filter(k => !ks.includes(k))];
    try {
      localStorage.setItem('bptord', JSON.stringify(BP.tord));
    } catch {}
    B.tab = j;
    libRender(true);
    tabFocus(true);
  }
  function tabsMenu() {
    const plats = [...byPlat(vis()).keys()].sort((a, b) => dispP(a).localeCompare(dispP(b)));
    const all = [...LTABS.map(([k, n]) => [k, n]), ...plats.map(p => ['p:' + p, dispP(p)])];
    const o = {
      type: 'menu',
      title: 'Alterar abas',
      sub: 'A mostra ou esconde cada aba',
      items: [
        {
          n: 'Mudar a posição das abas',
          ar: 1,
          fn: () => {
            ovClose(true);
            BP.lib.mv = true;
            bpEl.classList.add('tab-mv');
            bpFoot();
            bpToast('←/→ move a aba · A ou B termina');
          }
        },
        ...all.map(([k, n], i) => ({
          n,
          ck: !!BP.ltab[k],
          fn: () => {
            BP.ltab[k] = BP.ltab[k] ? 0 : 1;
            if (!all.some(([x]) => BP.ltab[x])) BP.ltab.all = 1;
            tabSave();
            o.items.forEach((it, j) => {
              if (j) it.ck = !!BP.ltab[all[j - 1][0]];
            });
            ovRender();
            BP.lib.open = null;
            BP.lib.rk = '';
            libRender(true);
            tabFocus(true);
          }
        }))
      ]
    };
    ovOpen(o);
  }
  // trocar o icone de uma colecao
  function colIconMenu(c) {
    const opts = [...CATALOG.map(n => [BRAND[n], n]), ...CONSOLES.map(x => [CSLUG(x.n), x.n])].filter(([k]) => ICO[k]);
    const cur = BP.colIco[c.id];
    const ov = {
      type: 'ico',
      title: 'Ícone da coleção',
      sub: c.name,
      items: [['', 'Padrão'], ...opts, ['__pc', 'Imagem do PC…']],
      i: 0,
      c
    };
    ov.i = Math.max(
      0,
      ov.items.findIndex(x => x[0] === (cur && !cur.startsWith('data:') ? cur : ''))
    );
    ovOpen(ov);
  }
  async function colIcoSet(ov) {
    const [k] = ov.items[ov.i],
      id = ov.c.id;
    if (k === '__pc') {
      const r = await api('pick_img');
      if (!r || !r.data) return;
      try {
        BP.colIco[id] = await new Promise((ok, no) => {
          const im = new Image();
          im.onload = () => {
            const c = document.createElement('canvas'),
              m = 128,
              s = Math.min(1, m / Math.max(im.width, im.height));
            c.width = Math.round(im.width * s);
            c.height = Math.round(im.height * s);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            ok(c.toDataURL('image/png'));
          };
          im.onerror = no;
          im.src = r.data;
        });
      } catch {
        return bpToast('Não consegui usar essa imagem.');
      }
    } else if (!k) delete BP.colIco[id];
    else BP.colIco[id] = k;
    try {
      localStorage.setItem('bpcolico', JSON.stringify(BP.colIco));
    } catch {}
    ovClose(true);
    BP.lib.rk = '';
    libRender(true);
    bpToast('Ícone trocado');
  }
  function libRender(full) {
    const B = BP.lib,
      T = (B.tabs = libTabs());
    if (B.tab >= T.length) B.tab = 0;
    const C = T[B.tab];
    bq('#bltabs').innerHTML =
      `<span class="tg">${glyph('lb')}</span>` +
      T.map(
        (t, i) =>
          `<span class="tb${i === B.tab ? ' on' : ''}" data-lt="${i}">${esc(t.n)}${t.sub ? `<b class="tsub">› ${esc(t.sub.name)}</b>` : ''}<em>${t.sub ? t.g.length : t.cnt != null ? t.cnt : t.g.length}</em></span>`
      ).join('') +
      `<span class="tg">${glyph('rb')}</span>`;
    scrH(bq('#bltabs'), bq('#bltabs .tb.on'));
    if (B.tf) {
      const t = bq('#bltabs .tb.on');
      t && t.classList.add('f');
    }
    const key = C.k + '|' + C.g.map(g => g.id + (g.cover || '')).join(',');
    const chg = B.lastK !== C.k;
    if (chg && !B.keep) delete B.sel[C.k];
    B.keep = false;
    if (full || key !== B.rk) {
      B.rk = key;
      const G = bq('#blg');
      G.classList.toggle('cols', !!C.grp);
      G.innerHTML = (C.grp ? C.g.map(grpTile) : C.g.map(bpTile)).join('') || '<div class="bp-empty">Nenhum jogo aqui.</div>';
      if (B.lastK !== C.k) {
        G.scrollTop = 0;
        G._ty = null;
        B.lastK = C.k;
      }
    }
    libSel(
      Math.max(
        0,
        C.g.findIndex(g => g.id === B.sel[C.k])
      ),
      true
    );
  }
  function libSel(i, force, mouse) {
    const B = BP.lib,
      C = B.tabs[B.tab];
    if (!C || !C.g.length) {
      bpBg(null);
      return;
    }
    i = Math.max(0, Math.min(C.g.length - 1, i));
    B.idx = i;
    B.sel[C.k] = C.g[i].id;
    const G = bq('#blg');
    G.querySelectorAll('.bt.on').forEach(x => x.classList.remove('on'));
    const t = G.children[i];
    if (C.grp) {
      if (t) {
        t.classList.add('on');
        if (!mouse) scrV(G, t, !force);
      }
      bpBg(null);
      return;
    }
    if (t) {
      t.classList.add('on');
      if (!mouse) scrV(G, t, !force);
    }
    bpBg(C.g[i]);
  }
  function tabFocus(on) {
    BP.lib.tf = on;
    setTimeout(bpFoot);
    bpEl.classList.toggle('tab-f', on);
    const t = bq('#bltabs .tb.on');
    if (t) t.classList.toggle('f', on);
  }
  function libCols() {
    const G = bq('#blg'),
      c = G.children;
    if (c.length < 2) return 1;
    const y = c[0].offsetTop;
    let n = 0;
    for (const e of c) {
      if (e.offsetTop !== y) break;
      n++;
    }
    return n || 1;
  }

  // Detalhes do jogo (parecido com o modo tela cheia do launcher)
  // Lista de onde o jogo foi aberto (inicio, aba da biblioteca ou busca): LB/RB passam para o jogo anterior/proximo dela
  function detOpen(g) {
    const sc = BP.scr;
    let L = [];
    if (sc === 'home') L = BP.home.list.filter(x => x && !x.more);
    else if (sc === 'lib') L = ((BP.lib.tabs[BP.lib.tab] || { g: [] }).g || []).filter(x => x && !x.kind);
    else if (sc === 'srch') L = BP.srch.list || [];
    if (BP.scr !== 'det') {
      BP.det.from = sc;
      BP.det.list = L.map(x => x.id);
    }
    if (!(BP.det.list || []).includes(g.id)) BP.det.list = [g.id];
    BP.det.g = g.id;
    BP.det.f = 0;
    bpGo('det');
  }
  function detStep(d) {
    const L = (BP.det.list || []).filter(id => S.games.some(x => x.id === id));
    if (L.length < 2) return;
    let i = L.indexOf(BP.det.g);
    i = (i + d + L.length) % L.length;
    BP.det.g = L[i];
    const f = BP.det.from;
    if (f === 'home') {
      const j = BP.home.list.findIndex(x => x && x.id === L[i]);
      if (j >= 0) BP.home.idx = j;
    } else if (f === 'lib') {
      const G = (BP.lib.tabs[BP.lib.tab] || { g: [] }).g || [],
        j = G.findIndex(x => x && x.id === L[i]);
      if (j >= 0) BP.lib.idx = j;
    } else if (f === 'srch') {
      const j = (BP.srch.list || []).findIndex(x => x && x.id === L[i]);
      if (j >= 0) BP.srch.idx = j;
    }
    const g = detGame();
    BP.det.f = Math.min(BP.det.f, detBtns(g || {}).length - 1);
    detRender();
    bpFoot();
    const r = bq('.dt-r');
    if (r) r.scrollTop = 0;
  }
  function detGame() {
    return S.games.find(x => x.id === BP.det.g);
  }
  function detBtns(g) {
    const a = bpAct(g),
      b = [
        { k: 'a', n: a[1], ic: a[2], cls: 'pri a-' + a[0] },
        { k: 'fav', n: g.fav ? 'Favorito' : 'Favoritar', ic: g.fav ? BPI.favOn : BPI.fav, cls: g.fav ? 'on' : '' },
        { k: 'shots', n: 'Capturas', ic: BPI.cam, cls: '' }
      ];
    b.push({ k: 'edit', n: 'Editar', ic: BPI.edit, cls: '' });
    if ((g.review || '').trim()) b.push({ k: 'rev', n: 'Ler review', ic: BPI.book, cls: '' });
    return b;
  }
  function detRender() {
    const g = detGame(),
      el = bq('#bps-det');
    if (!g) {
      bpBack();
      return;
    }
    const t = secs(g),
      lg = logoSrc(g) && !g.logoHide ? logoSrc(g) : '',
      rp = (g.replays || []).length,
      btn = detBtns(g);
    BP.det.f = Math.min(BP.det.f, btn.length - 1);
    const row = (k, v) => (v ? `<div class="dr"><span>${k}</span><b>${v}</b></div>` : '');
    const h = `<div class="dt-c"><div class="bi-t${lg ? ' lg' : ''}">${lg ? `<img class="bi-lg" style="${lgStyle(g)}" src="${esc(lg)}" alt="" onerror="this.parentElement.classList.remove('lg');this.remove()">` : ''}<h1>${esc(g.name)}</h1></div>
 <div class="dt-p">${g.score != null ? `<span class="pi">Nota: <b style="color:${scC(g.score)}">${scF(g.score)}</b></span>` : ''}${g.platform ? `<span class="pi">${esc(dispP(canonP(g.platform)))}</span>` : ''}${g.released ? `<span class="pi">${dpt(g.released)}</span>` : ''}${(g.genres || []).map(x => `<span class="pi">${esc(x)}</span>`).join('')}</div>
 <div class="dt-g">${row('Status', g.status ? `${stIco(g.status, 20)}${esc(stN(g.status))}` : '')}${row('Finalizado em', g.finished ? dpt(g.finished) : '')}${row('Replays', rp ? rp + '×' : '')}${row('Tempo de jogo', t ? fmt(t) : '')}${row('Último jogo', g.last_played ? dpt(g.last_played) : '')}</div>
 ${(g.review || '').trim() ? `<p class="dt-r">${esc(g.review)}</p>` : ''}
 <div class="dt-b">${btn.map((b, i) => `<button class="db ${b.cls}${i === BP.det.f ? ' f' : ''}" data-db="${i}">${b.ic}<span class="dbl">${esc(b.n)}</span></button>`).join('')}</div></div>`;
    if (el._h !== h) {
      el._h = h;
      el.innerHTML = h;
    }
    bpBg(g);
  }
  function detPress() {
    const g = detGame();
    if (!g) return;
    const b = detBtns(g)[BP.det.f];
    if (!b) return;
    if (b.k === 'a') return bpPlay(g);
    if (b.k === 'fav') return bpFav(g);
    if (b.k === 'shots') return bpShots(g);
    if (b.k === 'rev') ovOpen({ type: 'text', title: g.name, text: g.review });
    if (b.k === 'edit') edOpen(g);
  }

  // Configuracoes
  function cfgRows() {
    const c = S.config,
      mask = v => (v ? (v.length > 8 ? v.slice(0, 4) + '••••' + v.slice(-4) : '••••') : 'Não preenchido');
    const txt = (n, k, ph, sec) => ({
      t: 'txt',
      n,
      v: c[k] || '',
      show: sec ? mask(c[k]) : c[k] || 'Não preenchido',
      fn: () =>
        kbOpen(n, c[k] || '', ph, async v => {
          c[k] = v;
          await saveCfgBP();
          bpToast('Salvo');
        })
    });
    const tog = (n, on, fn) => ({ t: 'tog', n, on, fn });
    return [
      { t: 'h', n: 'Dispositivos' },
      {
        t: 'act',
        n: 'Controles e fones de ouvido',
        show: 'Ver bateria',
        fn: () => {
          BP.dev.i = 0;
          bpGo('dev');
          devLoad(true);
        }
      },
      { t: 'h', n: 'Big Picture' },
      { t: 'ch', n: 'Tema', show: (BPTH.find(x => x[0] === BP.th) || BPTH[0])[1], fn: themeMenu },
      {
        t: 'ch',
        n: 'Intro ao abrir o Big Picture',
        show: { def: 'Registrando Games', custom: 'Vídeo do PC', off: 'Sem intro' }[c.intro || 'def'],
        fn: introMenu
      },
      { t: 'act', n: 'Capas no Início (tamanho e formato)', show: BP.cz + '% · ' + (BP.sq ? 'Quadrado 1:1' : 'Vertical 2:3'), fn: czOpen },
      { t: 'h', n: 'Sons da interface' },
      {
        t: 'tog',
        n: 'Sons da interface',
        on: BP.snd.on,
        fn: v => {
          BP.snd.on = v;
          sndSave();
          cfgRender();
        },
        local: 1
      },
      {
        t: 'num',
        n: 'Volume dos sons',
        show: BP.snd.vol + '%',
        fn: d => {
          BP.snd.vol = Math.max(0, Math.min(100, BP.snd.vol + 10 * d));
          sndSave();
          cfgRender();
          sndPreset('tick');
        }
      },
      { t: 'ch', n: 'Som de cada ação', show: SNDE.length + ' ações', fn: sndList },
      { t: 'h', n: 'Música de fundo dos jogos' },
      {
        t: 'num',
        n: 'Volume das músicas',
        show: bgmMaster() + '%',
        fn: d => {
          const v = Math.max(0, Math.min(100, bgmMaster() + 10 * d));
          try {
            localStorage.setItem('bgmVol', v);
          } catch {}
          BGM.setVol();
          cfgRender();
        }
      },
      { t: 'h', n: 'Geral' },
      tog('Iniciar com o Windows', !!c.startup, v => api('startup_set', { on: v, min: c.startMin !== false })),
      tog('Abrir minimizado ao iniciar com o Windows', c.startMin !== false, v => api('startup_set', { on: !!c.startup, min: v })),
      tog('Atualizar e sincronizar automaticamente ao abrir o app', c.autoRefresh !== false, v => api('auto_refresh_set', { on: v })),
      tog('Avisar quando tiver versão nova', c.updNotify !== false, v => api('upd_notify_set', { on: v })),
      { t: 'h', n: 'Steam' },
      txt('Chave da API da Steam', 'key', 'Cole ou digite a chave', 1),
      txt('SteamID ou link do perfil', 'steamid', 'Ex.: 7656119… ou o link do perfil'),
      { t: 'h', n: 'SteamGridDB' },
      txt('Chave do SteamGridDB', 'sgdb', 'Cole ou digite a chave', 1),
      { t: 'h', n: 'Biblioteca' },
      {
        t: 'act',
        n: 'Atualizar e sincronizar agora',
        fn: () => {
          refreshAll();
          bpToast('Atualizando a biblioteca…');
        }
      },
      { t: 'h', n: 'Atualizações' },
      { t: 'act', n: 'Procurar atualização', show: 'Versão ' + (S.version || ''), fn: bpUpd }
    ];
  }
  const saveCfgBP = () => {
    const c = S.config;
    return api('config', {
      key: (c.key || '').trim(),
      steamid: (c.steamid || '').trim(),
      sgdb: (c.sgdb || '').trim(),
      fam: (c.fam || '').trim(),
      famOn: !!c.famOn,
      gh: c.gh || '',
      ghRepo: c.ghRepo || ''
    }).then(load);
  };
  async function bpUpd() {
    bpToast('Procurando atualização…');
    const r = await api('upd_check');
    if (!r.novo) {
      bpToast(r.msg || 'Você já está na versão mais nova.');
      return;
    }
    ovOpen({
      type: 'menu',
      title: 'Versão nova disponível',
      sub: r.msg || '',
      items: [
        {
          n: 'Instalar agora',
          fn: async () => {
            ovClose(true);
            bpToast('Baixando a atualização… o app vai reiniciar sozinho.');
            const x = await api('upd_install');
            if (x && x.msg && !x.ok) bpToast(x.msg);
          }
        },
        { n: 'Depois', fn: () => ovClose(true) }
      ]
    });
  }
  function cfgRender() {
    const R = cfgRows(),
      C = BP.cfg;
    if (R[C.i] && R[C.i].t === 'h') C.i++;
    if (C.i >= R.length) C.i = 1;
    bq('#bcl').innerHTML = R.map((r, i) =>
      r.t === 'h'
        ? `<div class="bc-h">${esc(r.n)}</div>`
        : `<div class="bc-r${i === C.i ? ' f' : ''}" data-ci="${i}"><span class="bc-n">${esc(r.n)}</span><span class="bc-v">${r.t === 'tog' ? `<i class="bsw${r.on ? ' on' : ''}"><i></i></i>` : r.t === 'num' ? `<b class="bc-go">‹</b><b class="sc">${esc(r.show)}</b><b class="bc-go">›</b>` : r.t === 'act' ? `${r.show ? `<small>${esc(r.show)}</small>` : ''}<b class="bc-go">›</b>` : `${esc(r.show)}<b class="bc-go">›</b>`}</span></div>`
    ).join('');
    scrV(bq('#bcl'), bq('#bcl .bc-r.f'), true);
    bpBg(null);
  }
  async function cfgPress(d = 0) {
    const r = cfgRows()[BP.cfg.i];
    if (!r || r.t === 'h') return;
    if (r.t === 'num') {
      r.fn(d || 1);
      return;
    }
    if (d) return;
    if (r.t === 'tog') {
      snd('toggle');
      await r.fn(!r.on);
      if (!r.local) await load();
      return;
    }
    r.fn();
  }
  function czOpen() {
    bpGo('home', false);
    const o = { type: 'cz', title: 'Capas no Início', v: BP.cz, v0: BP.cz, q0: BP.sq };
    ovOpen(o);
    bpEl.classList.add('ov-light');
  }
  function bpSq() {
    bpEl.classList.toggle('sqm', BP.sq);
    BP.home.rk = '';
    if (BP.on && BP.scr === 'home') homeRender(true);
  }
  function bpZoom() {
    bpEl.style.setProperty('--bpz', BP.cz / 100);
    if (BP.on && BP.scr === 'home') homeTx(BP.home.idx);
  }
  function cfgMove(d) {
    const R = cfgRows();
    let i = BP.cfg.i;
    do {
      i += d;
    } while (R[i] && R[i].t === 'h');
    if (i < 0 || i >= R.length) return;
    BP.cfg.i = i;
    cfgRender();
  }

  // ---- liga / desliga ----
  function bpSet(on) {
    on = !!on;
    if (on === BP.on) return;
    BP.on = on;
    if (on) introPlay();
    else introEnd(true);
    setTimeout(bgmSync, 0);
    bpEl.hidden = !on;
    document.body.classList.toggle('bpon', on);
    api('bp_full', { on });
    if (on) {
      document.querySelectorAll('dialog[open]').forEach(d => {
        try {
          d.close();
        } catch {}
      });
      BP.ov = null;
      BP.kb = null;
      BP.side.open = false;
      bq('#bpov').hidden = true;
      bq('#bpkb').hidden = true;
      BP.hist = [];
      BP.home.sel = null;
      BP.home.idx = 0;
      bpClock();
      bpGo('home', false);
      {
        const T = bq('#bptrk');
        if (T) {
          T.scrollLeft = 0;
          T.style.transform = '';
        }
      }
      sideRender();
    } else {
      Object.keys(REP).forEach(padUp);
      if (render._dirty) {
        render._dirty = 0;
        render();
      }
    }
  }

  // ---- intro do Big Picture (padrão de ~4,6 s, vídeo do PC ou desligada). Pula com A ou qualquer tecla ----
  function introSfx() {
    if (!BP.snd.on) return;
    try {
      if (!AC) {
        AC = new AudioContext();
        AC._m = AC.createGain();
        AC._m.connect(AC.destination);
      }
      if (AC.state === 'suspended') AC.resume();
      const C = AC,
        t = C.currentTime + 0.05,
        V = Math.max(0, Math.min(1, BP.snd.vol / 100)),
        M = C.createGain();
      M.gain.value = 0.9 * V;
      M.connect(C.destination);
      // subida (ruído filtrado)
      const n = C.createBuffer(1, C.sampleRate * 1.4, C.sampleRate),
        d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ns = C.createBufferSource();
      ns.buffer = n;
      const bp = C.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(300, t);
      bp.frequency.exponentialRampToValueAtTime(5000, t + 1.1);
      const ng = C.createGain();
      ng.gain.setValueAtTime(0, t);
      ng.gain.linearRampToValueAtTime(0.22, t + 1);
      ng.gain.linearRampToValueAtTime(0, t + 1.2);
      ns.connect(bp);
      bp.connect(ng);
      ng.connect(M);
      ns.start(t);
      ns.stop(t + 1.3);
      // impacto (grave) + acorde brilhante na entrada da logo
      const h = t + 1.1,
        o = C.createOscillator(),
        og = C.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(110, h);
      o.frequency.exponentialRampToValueAtTime(42, h + 0.7);
      og.gain.setValueAtTime(0.7, h);
      og.gain.exponentialRampToValueAtTime(0.001, h + 0.9);
      o.connect(og);
      og.connect(M);
      o.start(h);
      o.stop(h + 1);
      [261.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const x = C.createOscillator(),
          g = C.createGain();
        x.type = i % 2 ? 'triangle' : 'sine';
        x.frequency.value = f;
        x.detune.value = (i - 2.5) * 4;
        const st = h + i * 0.035;
        g.gain.setValueAtTime(0, st);
        g.gain.linearRampToValueAtTime(0.09, st + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, st + 2.6);
        x.connect(g);
        g.connect(M);
        x.start(st);
        x.stop(st + 2.7);
      });
    } catch {}
  }
  function introPlay(force) {
    const c = S.config || {},
      mode = force || c.intro || 'def';
    if (mode === 'off') return;
    introEnd(true);
    const el = document.createElement('div');
    el.id = 'rgintro';
    const ac = (getComputedStyle(document.documentElement).getPropertyValue('--ac') || '').trim() || '#52c889';
    el.style.setProperty('--ia', ac);
    const sk = `<div class="ri-skip st-${esc(BP.style || 'xbox')}">${typeof glyph === 'function' ? glyph('a') : ''}<span>Pular</span></div>`;
    INTRO = { el, t0: performance.now(), tm: 0 };
    if (mode === 'custom' && c.introUrl) {
      el.className = 'ri-vid';
      el.innerHTML = `<video src="${esc(c.introUrl)}" playsinline></video>${sk}`;
      const v = el.querySelector('video');
      v.volume = 1;
      v.onended = () => introEnd();
      v.onerror = () => introEnd();
      v.play().catch(() => {
        v.muted = true;
        v.play().catch(() => introEnd());
      });
      INTRO.tm = setTimeout(() => {
        if (v.readyState < 1) introEnd();
      }, 6000);
    } else {
      el.className = 'ri-def';
      el.innerHTML = `<div class="ri-glow"></div><div class="ri-line"></div><div class="ri-c"><div class="ri-mark"><span class="ri-r">R</span><span class="ri-g">G</span></div><div class="ri-wm"><span class="ri-a">REGISTRANDO</span><span class="ri-b">GAMES</span></div><div class="ri-sub">BIG PICTURE</div></div>${sk}`;
      introSfx();
      INTRO.tm = setTimeout(() => introEnd(), 4600);
    }
    el.addEventListener('click', () => introEnd());
    document.body.appendChild(el);
    try {
      el.popover = 'manual';
      el.showPopover();
    } catch {}
  }
  function introEnd(now) {
    if (!INTRO) return;
    const I = INTRO;
    INTRO = null;
    clearTimeout(I.tm);
    const v = I.el.querySelector('video');
    if (now) {
      if (v) v.pause();
      I.el.remove();
      return;
    }
    I.el.classList.add('out');
    if (v) {
      const st = performance.now(),
        v0 = v.volume;
      const f = setInterval(() => {
        const k = Math.min(1, (performance.now() - st) / 450);
        v.volume = v0 * (1 - k);
        if (k >= 1) clearInterval(f);
      }, 40);
    }
    setTimeout(() => {
      if (v) v.pause();
      I.el.remove();
    }, 500);
    setTimeout(() => window.bgmSync && bgmSync(), 300);
  }
  function introMenu() {
    const c = S.config || {},
      m = c.intro || 'def',
      set = async v => {
        const r = await api('intro_set', { mode: v });
        if (r && r.error) return bpToast(r.error);
        await load();
        ovClose(true);
        cfgRender();
        bpToast('Intro salva');
      };
    ovOpen({
      type: 'menu',
      title: 'Intro do Big Picture',
      sub: 'Pula com A ou qualquer tecla',
      items: [
        { n: 'Intro do Registrando Games', ck: m === 'def', fn: () => set('def') },
        ...(c.introUrl ? [{ n: 'Vídeo do PC: ' + (c.introName || 'vídeo'), ck: m === 'custom', fn: () => set('custom') }] : []),
        {
          n: c.introUrl ? 'Trocar o vídeo do PC…' : 'Escolher vídeo do PC…',
          fn: async () => {
            const r = await api('intro_pick');
            if (r && r.error) return bpToast(r.error);
            if (r && r.ok) {
              await load();
              ovClose(true);
              cfgRender();
              bpToast('Vídeo da intro salvo');
            }
          }
        },
        { n: 'Sem intro', ck: m === 'off', fn: () => set('off') },
        {
          n: 'Ver a intro agora',
          fn: () => {
            ovClose(true);
            introPlay(m === 'off' ? 'def' : m);
          }
        }
      ]
    });
  }
  window.rgIntro = m => {
    introPlay(m || undefined);
  };
  window.rgIntroOn = () => !!INTRO;
  let LIN = 0,
    LSIG = '';
  window.bpBusy = () => BP.on && (HOLD || performance.now() - LIN < 2500);
  function stSig() {
    let h =
      S.games.length +
      '|' +
      S.running.join() +
      '|' +
      (S.inst || []).length +
      '|' +
      (S.lists || []).map(l => l.id + (l.ids || []).length).join();
    const G = S.games;
    for (let i = 0; i < G.length; i++) {
      const g = G[i];
      h +=
        (g.cover || '') +
        (g.sq || '') +
        (g.fav ? 1 : 0) +
        (g.hidden ? 1 : 0) +
        (g.cat ? 1 : 0) +
        (g.status || '')[0] +
        ((g.last_played || 0) % 9973) +
        (g.score ?? '') +
        (g.logo || '') +
        (g.wall || '') +
        (g.name || '').length;
    }
    return h;
  }
  window.bpOnLoad = () => {
    if (BP.on) {
      const sg = stSig();
      if (sg === LSIG && !BP.ov && !BP.kb) return;
      LSIG = sg;
      bpPaint(false);
      if (BP.ov && BP.ov.type === 'logo') logoLive(BP.ov);
      if (BP.side.open) sideRender();
      if (BP.ov && BP.ov.type === 'menu') ovRender();
    }
  };

  // ---- acoes ----
  const curGame = () =>
    BP.scr === 'home'
      ? (x => (x && !x.more ? x : null))(BP.home.list[BP.home.idx])
      : BP.scr === 'srch'
        ? BP.srch.list[BP.srch.idx]
        : BP.scr === 'edit'
          ? detGame()
          : BP.scr === 'lib'
            ? (x => (x && !x.kind ? x : null))((BP.lib.tabs[BP.lib.tab] || { g: [] }).g[BP.lib.idx])
            : BP.scr === 'det'
              ? detGame()
              : null;
  // Jogo agrupado (mesmo jogo em varios launchers): pergunta a plataforma pelo controle
  function bpGrpMenu(g, mode) {
    const L = grpOf(g).filter(m => (mode === 'play' ? memInst(m) : !memInst(m)));
    ovOpen({
      type: 'menu',
      title: mode === 'play' ? 'Jogar por qual plataforma?' : 'Instalar por qual plataforma?',
      sub: g.name,
      items: L.map(m => ({
        n: (dispP(canonP(m.platform)) || 'Sem plataforma') + (secs1(m) ? ' · ' + fmt(secs1(m)) : ''),
        fn: async () => {
          ovClose(true);
          if (mode === 'play') {
            bpToast('Abrindo ' + g.name + '…');
            setTimeout(() => snd('launch'), 60);
            await play(m.id, true);
          } else {
            bpToast('Abrindo o launcher para instalar…');
            installGame(m);
          }
        }
      })).concat([{ n: 'Cancelar', fn: () => ovClose() }])
    });
  }
  async function bpPlay(g) {
    const a = bpAct(g)[0],
      GL = grpOf(g);
    if (GL) {
      if (a === 'stop') return bpConfirmStop(GL.find(x => S.running.includes(x.id)) || g);
      if (a === 'inst') return bpGrpMenu(g, 'install');
      if (a === 'play') {
        const ins = GL.filter(memInst);
        let pref = '';
        try {
          pref = (JSON.parse(localStorage.getItem('grpPref')) || {})[g.id] || '';
        } catch {}
        const one = ins.length === 1 ? ins[0].id : ins.some(x => x.id === pref) ? pref : '';
        if (!one) return bpGrpMenu(g, 'play');
        setTimeout(() => snd('launch'), 60);
        bpToast('Abrindo ' + g.name + '…');
        return play(one, true);
      }
    }
    if (a === 'play') setTimeout(() => snd('launch'), 60);
    if (a === 'stop') return bpConfirmStop(g);
    if (a === 'playing') return bpToast('O jogo já está abrindo.');
    if (a === 'inst') {
      if (g.appid || g.lkey || g.uri) {
        bpToast('Abrindo o launcher para instalar…');
        installGame(g);
      } else bpToast('Esse jogo não tem .exe. Adicione pela tela de editar, fora do Big Picture.');
      return;
    }
    bpToast('Abrindo ' + g.name + '…');
    await play(g.id);
  }
  async function bpFav(g) {
    await api('save', { id: g.id, fav: !g.fav });
    bpToast(g.fav ? 'Removido dos favoritos' : 'Adicionado aos favoritos');
    await load();
  }
  function bpConfirmStop(g) {
    ovOpen({
      type: 'menu',
      title: `Fechar "${g.name}"?`,
      sub: 'O progresso que não foi salvo no jogo será perdido.',
      items: [
        {
          n: 'Fechar o jogo',
          dl: 1,
          fn: async () => {
            ovClose(true);
            bpToast('Fechando…');
            const r = await api('stop', { id: g.id });
            if (r && r.error) bpToast(r.error);
            delete LAUNCH[g.id];
            setTimeout(load, 800);
          }
        },
        { n: 'Cancelar', fn: () => ovClose(true) }
      ]
    });
  }
  function bpOpts() {
    const g = curGame();
    if (!g) return;
    const a = bpAct(g),
      it = [];
    it.push({
      n: a[1],
      fn: () => {
        ovClose(true);
        bpPlay(g);
      }
    });
    if (BP.scr !== 'det')
      it.push({
        n: 'Ver detalhes',
        fn: () => {
          ovClose(true);
          detOpen(g);
        }
      });
    if (BP.scr !== 'edit')
      it.push({
        n: 'Editar jogo',
        fn: () => {
          ovClose(true);
          edOpen(g);
        }
      });
    if (a[0] === 'stop') it.push({ n: 'Fechar o jogo', dl: 1, fn: () => bpConfirmStop(g) });
    it.push({
      n: g.fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos',
      fn: () => {
        ovClose(true);
        bpFav(g);
      }
    });
    it.push({
      n: 'Trocar capa',
      ar: 1,
      fn: () =>
        ovOpen(
          {
            type: 'menu',
            title: 'Trocar capa',
            sub: g.name,
            items: [
              { n: 'Capa vertical', ar: 1, fn: () => bpCovers(g, 'cover') },
              { n: 'Capa quadrada (1:1)', ar: 1, fn: () => bpCovers(g, 'square') },
              ...(g.sq
                ? [
                    {
                      n: 'Remover a capa quadrada',
                      dl: 1,
                      fn: async () => {
                        await api('sq_clear', { id: g.id });
                        ovClose(true);
                        await load();
                        bpPaint(true);
                        bpToast('Capa quadrada removida');
                      }
                    }
                  ]
                : [])
            ]
          },
          true
        )
    });
    it.push({ n: 'Logo', ar: 1, fn: () => bpLogoMenu(g) });
    it.push({
      n: 'Papel de parede',
      ar: 1,
      fn: () =>
        ovOpen(
          {
            type: 'menu',
            title: 'Papel de parede',
            sub: g.name,
            items: [
              { n: 'Meus papéis de parede', ar: 1, fn: () => wpmOpen(g) },
              { n: 'Buscar no SteamGridDB', ar: 1, fn: () => bpCovers(g, 'hero') },
              { n: 'Buscar no Google Imagens', ar: 1, fn: () => wallGoogle(g) },
              { n: 'Wallpaper animado' + (g.wallv ? ' ✓' : ''), ar: 1, fn: () => wvoOpen(g) },
              {
                n: 'Inverter (espelhar)',
                ck: !!g.wallFlip,
                fn: async () => {
                  g.wallFlip = !g.wallFlip;
                  BP.ov.items.find(x => x.n === 'Inverter (espelhar)').ck = g.wallFlip;
                  ovRender();
                  await api('save', { id: g.id, wallFlip: g.wallFlip });
                  bpBg(g);
                }
              },
              ...(g.wall
                ? [
                    {
                      n: 'Remover o papel de parede',
                      dl: 1,
                      fn: async () => {
                        await api('wall_clear', { id: g.id });
                        ovClose(true);
                        BGL = '';
                        await load();
                        bpPaint(true);
                        bpToast('Papel de parede removido');
                      }
                    }
                  ]
                : [])
            ]
          },
          true
        )
    });
    it.push({ n: 'Música de fundo', ar: 1, fn: () => bgmMenu(g) });
    if (recOk(g))
      it.push({
        n: 'Remover dos jogados recentemente',
        fn: async () => {
          ovClose(true);
          await recHide(g.id);
          bpPaint(true);
          bpToast('Removido dos jogados recentemente');
        }
      });
    it.push({
      n: 'Mudar status',
      ar: 1,
      fn: () =>
        ovOpen(
          {
            type: 'menu',
            title: 'Status',
            items: ['', ...ST].map(s => ({
              n: s ? stN(s) : 'Sem status',
              ic: stIco(s, 20),
              ck: (g.status || '') === s,
              fn: async () => {
                const b = { id: g.id, status: s };
                if (FINS(s) && !g.finished) b.finished = Math.floor(Date.now() / 1000);
                await api('save', b);
                ovClose(true);
                bpToast('Status: ' + (s ? stN(s) : 'sem status'));
                await load();
              }
            }))
          },
          true
        )
    });
    if ((g.review || '').trim())
      it.push({ n: 'Ler review', ar: 1, fn: () => ovOpen({ type: 'text', title: g.name, text: g.review }, true) });
    ovOpen({ type: 'menu', title: g.name, items: it });
  }
  function themeMenu() {
    ovOpen(
      {
        type: 'menu',
        title: 'Tema do Big Picture',
        items: BPTH.map(([k, n]) => ({
          n,
          ck: BP.th === k,
          fn: () => {
            BP.th = k;
            try {
              localStorage.setItem('bpth', k);
            } catch {}
            bpClass();
            ovClose(true);
            bpPaint(true);
            bpToast('Tema: ' + n);
          }
        }))
      },
      !!BP.ov
    );
  }
  const KTIT = {
    abyss: 'Wallpaper Abyss',
    square: 'Capa quadrada (1:1)',
    cover: 'Trocar capa',
    logo: 'Trocar logo',
    hero: 'Trocar papel de parede'
  };
  async function bpCovers(g, kind = 'cover') {
    if (kind !== 'abyss' && !S.config.sgdb) {
      bpToast('Para trocar imagens, coloque a chave do SteamGridDB nas Configurações.');
      return;
    }
    const ov = {
      type: 'grid',
      kind,
      title: KTIT[kind],
      sub: (kind === 'abyss' ? g.wpname : g.sgname) || g.name,
      q: (kind === 'abyss' ? g.wpname : g.sgname) || g.name,
      items: [],
      i: 0,
      page: -1,
      more: true,
      loading: false,
      g
    };
    ovOpen(ov, true);
    await bpCovMore(ov);
  }
  function covRename(ov) {
    kbOpen('Nome usado na busca do SteamGridDB', ov.q, 'Ex.: o nome em inglês', v => {
      v = v.trim();
      if (!v) return;
      ov.q = v;
      ov.sub = v;
      ov.items = [];
      ov.i = 0;
      ov.page = -1;
      ov.more = true;
      ovRender();
      bpCovMore(ov);
    });
  }
  async function covPc(ov) {
    const r = await api('pick_img');
    if (!r || !r.data) return;
    bpToast('Aplicando a imagem…');
    try {
      const g = ov.g;
      if (ov.kind === 'cover') {
        await api('cover_data', { id: g.id, data: await toCover(r.data) });
      } else if (ov.kind === 'square') {
        const d = await new Promise((ok, no) => {
          const im = new Image();
          im.onload = () => {
            const c = document.createElement('canvas'),
              z = Math.min(im.width, im.height),
              o = Math.min(1024, z);
            c.width = c.height = o;
            c.getContext('2d').drawImage(im, (im.width - z) / 2, (im.height - z) / 2, z, z, 0, 0, o, o);
            ok(c.toDataURL('image/jpeg', 0.92));
          };
          im.onerror = no;
          im.src = r.data;
        });
        const x = await api('img_local', { id: g.id, kind: 'sq', data: d });
        if (x && x.error) throw 0;
      } else {
        const x = await api('img_local', { id: g.id, kind: ov.kind === 'hero' || ov.kind === 'abyss' ? 'wall' : 'logo', data: r.data });
        if (x && x.error) throw 0;
      }
      ovClose(true);
      BGL = '';
      await load();
      bpPaint(true);
      bpToast('Imagem aplicada!');
    } catch {
      bpToast('Não consegui usar essa imagem.');
    }
  }
  function bpLogoMenu(g) {
    g = S.games.find(x => x.id === g.id) || g;
    ovOpen(
      {
        type: 'menu',
        title: 'Logo',
        sub: g.name,
        items: [
          { n: 'Ajustar tamanho e posição', ar: 1, fn: () => bpLogoSize(g) },
          { n: 'Trocar logo', ar: 1, fn: () => bpCovers(g, 'logo') },
          {
            n: g.logoHide ? 'Mostrar a logo' : 'Ocultar a logo (mostrar o nome)',
            fn: async () => {
              await api('save', { id: g.id, logoHide: !g.logoHide });
              ovClose(true);
              await load();
              bpPaint(true);
            }
          },
          {
            n: 'Restaurar tamanho e posição',
            fn: async () => {
              await api('save', { id: g.id, bpLogoSize: 120, bpLogoX: 0, bpLogoY: 0, bpLogoW: 100 });
              ovClose(true);
              await load();
              bpPaint(true);
              bpToast('Logo restaurada');
            }
          },
          ...(g.logo
            ? [
                {
                  n: 'Remover a logo',
                  dl: 1,
                  fn: async () => {
                    await api('logo_clear', { id: g.id });
                    ovClose(true);
                    await load();
                    bpPaint(true);
                    bpToast('Logo removida');
                  }
                }
              ]
            : [])
        ]
      },
      true
    );
  }

  function bpLogoSize(g) {
    if (!(BP.scr === 'home' || BP.scr === 'det')) detOpen(g);
    const v = [g.bpLogoSize || 120, g.bpLogoX || 0, g.bpLogoY || 0, g.bpLogoW || 100];
    ovOpen({ type: 'logo', g, v: [...v], v0: v, f: 0, title: 'Logo no Big Picture' }, true);
    bpEl.classList.add('ov-light');
    logoLive(BP.ov);
  }
  const LGR = [
    { n: 'Tamanho', min: 40, max: 260, st: 5, u: '%' },
    { n: 'Horizontal', min: 0, max: 50, st: 1, u: '' },
    { n: 'Vertical', min: -20, max: 30, st: 1, u: '' },
    { n: 'Largura da área', min: 50, max: 250, st: 5, u: '%' }
  ];
  function logoLive(o) {
    const L = { bpLogoSize: o.v[0], bpLogoX: o.v[1], bpLogoY: o.v[2], bpLogoW: o.v[3] };
    bpEl.querySelectorAll('.bi-lg').forEach(im => (im.style.cssText = lgStyle(L)));
  }
  const gcH = (it, j, on) =>
    `<div class="gc${on ? ' on' : ''}" data-oi="${j}"><img src="${esc(it.thumb)}" loading="lazy" decoding="async" alt="">${it.w && it.h ? `<i class="gres">${it.w} × ${it.h}</i>` : ''}</div>`;
  async function bpCovMore(ov) {
    if (ov.loading || !ov.more) return;
    ov.loading = true;
    const first = !ov.items.length;
    if (first) ovRender();
    const n0 = ov.items.length;
    try {
      const r =
        ov.kind === 'abyss'
          ? await api('abyss', { id: ov.g.id, page: ov.page + 1, q: ov.q })
          : await api('sgdb', { id: ov.g.id, page: ov.page + 1, kind: ov.kind || 'cover', q: ov.q });
      if (r.error) {
        bpToast(r.error);
        ov.more = false;
      } else {
        ov.page++;
        ov.items.push(...(r.items || []));
        ov.more = !!r.more;
      }
    } catch {
      ov.more = false;
    }
    ov.loading = false;
    if (BP.ov !== ov) return;
    const G = bq('#bpov .bo-g');
    if (first || !G) {
      ovRender();
      return;
    }
    G.insertAdjacentHTML(
      'beforeend',
      ov.items
        .slice(n0)
        .map((it, j) => gcH(it, n0 + j, n0 + j === ov.i))
        .join('')
    );
  }
  async function bpCovApply(ov) {
    const it = ov.items[ov.i];
    if (!it) return;
    bpToast('Aplicando a capa…');
    try {
      if (ov.kind === 'logo' || ov.kind === 'hero' || ov.kind === 'square' || ov.kind === 'abyss') {
        const r = await api(ov.kind === 'logo' ? 'logo_set' : ov.kind === 'square' ? 'sq_sgdb' : 'wall_url', { id: ov.g.id, url: it.url });
        if (!r || r.error) throw 0;
      } else {
        const f = await api('fetch_img', { url: it.url });
        if (!f.data) throw 0;
        await api('cover_data', { id: ov.g.id, data: await toCover(f.data) });
      }
      // papel de parede: continua na lista para trocar de novo se escolheu errado
      if (ov.kind === 'hero' || ov.kind === 'abyss') {
        await load();
        BGL = '';
        bpPaint(true);
        if (BP.ov === ov) ovRender();
        bpToast('Papel de parede trocado!');
        return;
      }
      ovClose(true);
      BGL = '';
      await load();
      bpPaint(true);
      bpToast(
        ov.kind === 'abyss'
          ? 'Papel de parede trocado!'
          : ov.kind === 'square'
            ? 'Capa quadrada trocada!'
            : ov.kind === 'logo'
              ? 'Logo trocada!'
              : ov.kind === 'hero'
                ? 'Papel de parede trocado!'
                : 'Capa trocada!'
      );
    } catch {
      bpToast('Não consegui usar essa imagem. Tente outra.');
    }
  }

  // ---- barra lateral (botao Home) ----
  const SIDE = () => [
    {
      k: 'home',
      n: 'Início',
      ic: BPI.home,
      fn: () => {
        BP.hist = [];
        BP.home.sel = null;
        BP.home.idx = -1;
        bpGo('home', false);
      }
    },
    {
      k: 'lib',
      n: 'Biblioteca',
      ic: BPI.lib,
      fn: () => {
        BP.hist = ['home'];
        BP.lib.lastK = null;
        BP.lib.open = null;
        BP.lib.sel = {};
        bpGo('lib', false);
      }
    },
    { k: 'media', n: 'Mídias', ic: BPI.media, fn: () => bpShots(null) },
    { k: 'theme', n: 'Tema', ic: BPI.theme, fn: themeMenu },
    {
      k: 'sync',
      n: 'Atualizar e sincronizar',
      ic: BPI.sync,
      fn: () => {
        refreshAll();
        bpToast('Atualizando a biblioteca…');
      }
    },
    {
      k: 'cfg',
      n: 'Configurações',
      ic: BPI.cfg,
      fn: () => {
        BP.hist = ['home'];
        BP.cfg.i = 1;
        bpGo('cfg', false);
      }
    },
    { k: 'exit', n: 'Sair do Big Picture', ic: BPI.exit, fn: () => bpSet(false) }
  ];
  function sideRender() {
    const L = SIDE();
    bq('#bpside').innerHTML =
      `<div class="sd-h">${BPI.pad}<b>Registrando Games</b></div>` +
      L.map(
        (x, i) =>
          `<div class="sd-i${i === BP.side.i ? ' f' : ''}${x.k === BP.scr ? ' cur' : ''}" data-si="${i}">${x.ic}<span>${x.n}</span></div>`
      ).join('');
  }
  function sideToggle(on) {
    BP.side.open = on === undefined ? !BP.side.open : on;
    if (BP.side.open) {
      const L = SIDE();
      BP.side.i = Math.max(
        0,
        L.findIndex(x => x.k === BP.scr)
      );
    }
    sideRender();
    bpClass();
  }
  function sideIn(k) {
    const L = SIDE(),
      n = L.length;
    if (k === 'up') BP.side.i = (BP.side.i - 1 + n) % n;
    else if (k === 'down') BP.side.i = (BP.side.i + 1) % n;
    else if (k === 'a') {
      const x = L[BP.side.i];
      sideToggle(false);
      x.fn();
      return;
    } else if (k === 'b' || k === 'right') {
      sideToggle(false);
      return;
    } else return;
    sideRender();
  }

  // ---- Capturas / Mídias ----
  async function bpShots(g) {
    const o = { type: 'shots', title: g ? 'Capturas' : 'Mídias', sub: g ? g.name : 'Todas as capturas', g, items: [], loading: true };
    ovOpen(o);
    const r = await api('shots', { id: g && g.id });
    o.items = (r && r.items) || [];
    o.loading = false;
    if (!g) {
      const m = new Map();
      for (const it of o.items) {
        const k = it.gid || 'n:' + it.game;
        if (!m.has(k)) m.set(k, { gid: it.gid || null, name: it.game || 'Outros', list: [] });
        m.get(k).list.push(it);
      }
      o.items = [...m.values()];
      o.groups = true;
      o.total = o.items.reduce((a, x) => a + x.list.length, 0);
    }
    o.i = Math.min(o.i, Math.max(0, o.items.length - 1));
    if (BP.ov === o) ovRender();
  }
  function shotView(o) {
    const x = o.list.items[o.i];
    return x
      ? `<div class="bo-sv"><img src="${esc(x.url)}" alt=""><div class="sv-i"><b>${esc(x.game || '')}</b><span>${new Date(x.t * 1000).toLocaleString('pt-BR')} · ${o.i + 1}/${o.list.items.length}</span></div></div>`
      : '';
  }
  const shotGid = o => {
    const it = o.list.items[o.i];
    return (it && it.gid) || (o.list.g && o.list.g.id) || null;
  };
  async function shotWall(o) {
    const id = shotGid(o),
      it = o.list.items[o.i];
    if (!id || !it) {
      bpToast('Essa captura não está ligada a um jogo.');
      return;
    }
    ovOpen(
      {
        type: 'menu',
        title: 'Usar como papel de parede?',
        sub: 'Esta captura vira o fundo do jogo no Big Picture e na tela de detalhes.',
        items: [
          {
            n: 'Usar como papel de parede',
            fn: async () => {
              ovClose();
              bpToast('Aplicando papel de parede…');
              const r = await api('shot_wall', { id, f: it.f });
              if (r && r.error) {
                bpToast(r.error);
                return;
              }
              await load();
              const g = S.games.find(x => x.id === id);
              if (g && typeof bpBg === 'function') bpBg(g);
              bpToast('Papel de parede definido');
            }
          },
          { n: 'Cancelar', fn: () => ovClose() }
        ]
      },
      true
    );
  }
  async function shotDel(o) {
    const x = o.list.items[o.i];
    if (!x) return;
    ovOpen(
      {
        type: 'menu',
        title: 'Excluir esta captura?',
        sub: 'Ela vai para a Lixeira do Windows.',
        items: [
          {
            n: 'Excluir',
            dl: 1,
            fn: async () => {
              ovClose();
              const r = await api('shot_del', { f: x.f });
              if (r && r.error) {
                bpToast(r.error);
                return;
              }
              o.list.items.splice(o.i, 1);
              bpToast('Captura excluída');
              if (!o.list.items.length) {
                ovClose();
                ovRender();
                return;
              }
              o.i = Math.min(o.i, o.list.items.length - 1);
              o.list.i = o.i;
              ovRender();
            }
          },
          { n: 'Cancelar', fn: () => ovClose() }
        ]
      },
      true
    );
  }

  // ---- painel por cima (menus, capas, review) ----
  function ovOpen(o, stack) {
    o.i = o.i || 0;
    o.prev = stack ? BP.ov : null;
    BP.ov = o;
    o.anim = 1;
    ovRender();
  }
  function ovClose(all) {
    BP.ov = all ? null : (BP.ov && BP.ov.prev) || null;
    ovRender();
  }
  function ovCols() {
    const g = bq('.bo-g');
    if (!g) return 6;
    return getComputedStyle(g).gridTemplateColumns.split(' ').length || 6;
  }
  function ovRender() {
    const el = bq('#bpov'),
      o = BP.ov;
    bpFoot();
    el.classList.toggle('anim', !!(o && o.anim));
    if (o) o.anim = 0;
    if (!o || (o.type !== 'size' && o.type !== 'logo' && o.type !== 'cz')) bpEl.classList.remove('ov-light');
    if (!o) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }
    el.hidden = false;
    const ft = `<div class="bo-f">${o.type === 'grid' ? `<span data-fk="y">${glyph('y')}Renomear busca</span><span data-fk="x">${glyph('x')}Do PC</span>` : ''}${o.type === 'grid' ? `<span>${glyph('lb')}${glyph('rb')}Página</span>` : ''}${o.type !== 'text' ? `<span data-fk="a">${glyph('a')}Selecionar</span>` : ''}<span data-fk="b">${glyph('b')}Voltar</span></div>`;
    if (o.type === 'menu') {
      el.innerHTML = `<div class="bo-p"><div class="bo-h">${esc(o.title)}</div>${o.sub ? `<div class="bo-m">${esc(o.sub)}</div>` : ''}<div class="bo-l">${o.items.map((it, j) => `<div class="bo-i${j === o.i ? ' on' : ''}${it.dl ? ' dl' : ''}" data-oi="${j}"><span class="ck">${it.ck ? '✓' : ''}</span>${it.ic || ''}${esc(it.n)}${it.ar ? '<span class="ar">›</span>' : ''}</div>`).join('')}</div>${ft}</div>`;
      scrV(el.querySelector('.bo-l'), el.querySelector('.bo-i.on'), false);
    } else if (o.type === 'ico') {
      el.innerHTML = `<div class="bo-p"><div class="bo-h">${esc(o.title)}<small>${esc(o.sub || '')}</small></div><div class="bo-g bo-ic">${o.items.map(([k, n], j) => `<div class="gc${j === o.i ? ' on' : ''}" data-oi="${j}"><span>${k === '' ? (d => (d && ICO[d]) || BPI.lib)(BRAND[o.c.id] || (CONSOLES.some(x => x.n === o.c.id) ? CSLUG(o.c.id) : null)) : k === '__pc' ? SV('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>') : ICO[k]}</span><b>${esc(n)}</b></div>`).join('')}</div>${ft}</div>`;
      scrV(el.querySelector('.bo-g'), el.querySelector('.gc.on'));
    } else if (o.type === 'cz')
      el.innerHTML = `<div class="bo-p bo-sz"><div class="bo-h">${esc(o.title)}<small>${o.v}%</small></div><div class="szb"><span>${glyph('lb')}</span><div class="szt"><i style="width:${((o.v - 70) / 90) * 100}%"></i></div><span>${glyph('rb')}</span></div><div class="czf" data-fk="x"><span>Formato</span><b class="${BP.sq ? '' : 'on'}">Vertical 2:3</b><b class="${BP.sq ? 'on' : ''}">Quadrado 1:1</b></div><div class="bo-f"><span>←/→ Ajustar</span><span data-fk="x">${glyph('x')}Formato</span><span>${glyph('y')}Padrão</span><span data-fk="a">${glyph('a')}Salvar</span><span data-fk="b">${glyph('b')}Cancelar</span></div></div>`;
    else if (o.type === 'logo')
      el.innerHTML = `<div class="bo-p bo-sz"><div class="bo-h">${esc(o.title)}</div>${LGR.map((r, i) => `<div class="lgr${i === o.f ? ' f' : ''}" data-lf="${i}"><span>${r.n}</span><div class="szt"><i style="width:${((o.v[i] - r.min) / (r.max - r.min)) * 100}%"></i></div><b>${o.v[i]}${r.u}</b></div>`).join('')}<div class="bo-f"><span>↑/↓ Escolher · ←/→ Ajustar</span><span>${glyph('y')}Padrão</span><span data-fk="a">${glyph('a')}Salvar</span><span data-fk="b">${glyph('b')}Cancelar</span></div></div>`;
    else if (o.type === 'size')
      el.innerHTML = `<div class="bo-p bo-sz"><div class="bo-h">${esc(o.title)}<small>${o.v}%</small></div><div class="szb"><span>${glyph('lb')}</span><div class="szt"><i style="width:${((o.v - 40) / 220) * 100}%"></i></div><span>${glyph('rb')}</span></div><div class="bo-f"><span>←/→ Ajustar</span><span>${glyph('a')}Salvar</span><span>${glyph('b')}Cancelar</span></div></div>`;
    else if (o.type === 'date' || o.type === 'hm') {
      const lab = o.type === 'date' ? ['Dia', 'Mês', 'Ano'] : ['Horas', 'Minutos'],
        val =
          o.type === 'date'
            ? [String(o.v[0]).padStart(2, '0'), String(o.v[1]).padStart(2, '0'), o.v[2]]
            : [o.v[0], String(o.v[1]).padStart(2, '0')];
      el.innerHTML = `<div class="bo-p bo-dt"><div class="bo-h">${esc(o.title)}</div><div class="dtf">${val.map((v, i) => `<div class="dc${i === o.f ? ' f' : ''}" data-df="${i}"><span>${lab[i]}</span><b>▲</b><strong>${v}</strong><b>▼</b></div>`).join('')}</div><div class="bo-f">${o.type === 'date' ? `<span>${glyph('x')}Limpar</span>` : `<span>${glyph('lb')}${glyph('rb')}±10 h</span>`}<span>${glyph('a')}Salvar</span><span>${glyph('b')}Cancelar</span></div></div>`;
    } else if (o.type === 'shot')
      el.innerHTML = `<div class="bo-p bo-shot">${shotView(o)}<div class="bo-f"><span data-fk="lb">${glyph('lb')}${glyph('rb')}Anterior / próxima</span>${shotGid(o) ? `<span data-fk="a">${glyph('a')}Usar como papel de parede</span>` : ''}<span data-fk="y">${glyph('y')}Mostrar na pasta</span><span data-fk="x">${glyph('x')}Excluir</span><span data-fk="b">${glyph('b')}Voltar</span></div></div>`;
    else if (o.type === 'shots') {
      el.innerHTML = `<div class="bo-p"><div class="bo-h">${esc(o.title)}<small>${esc(o.sub || '')}${o.groups ? (o.items.length ? ` · ${o.items.length} ${o.items.length === 1 ? 'jogo' : 'jogos'}` : '') : o.items.length ? ` · ${o.items.length} ${o.items.length === 1 ? 'imagem' : 'imagens'}` : ''}</small></div>${o.items.length ? (o.groups ? `<div class="bo-g k-shot k-shotg">${o.items.map((it, j) => `<div class="gc${j === o.i ? ' on' : ''}" data-oi="${j}"><img src="${esc((it.list[0] || {}).thumb || '')}" loading="lazy" decoding="async" alt=""><div class="sgn"><b>${esc(it.name)}</b><span>${it.list.length} ${it.list.length === 1 ? 'imagem' : 'imagens'}</span></div></div>`).join('')}</div>` : `<div class="bo-g k-shot">${o.items.map((it, j) => `<div class="gc${j === o.i ? ' on' : ''}" data-oi="${j}"><img src="${esc(it.thumb)}" loading="lazy" decoding="async" alt=""></div>`).join('')}</div>`) : `<div class="bo-m">${o.loading ? 'Carregando capturas…' : `Nenhuma captura ainda. Durante o jogo, aperte ${esc((S.keys || {}).shot || 'F9')} para tirar uma.`}</div>`}<div class="bo-f"><span data-fk="x">${glyph('x')}Abrir pasta</span>${o.items.length ? `<span data-fk="a">${glyph('a')}${o.groups ? 'Abrir' : 'Ver'}</span>` : ''}<span data-fk="b">${glyph('b')}Voltar</span></div></div>`;
      scrV(el.querySelector('.bo-g'), el.querySelector('.gc.on'));
    } else if (o.type === 'wpm') {
      el.innerHTML = wpmHtml(o);
      scrV(el.querySelector('.bo-g'), el.querySelector('.gc.on'));
    } else if (o.type === 'wvo') {
      el.innerHTML = wvoHtml(o);
      const L = el.querySelector('.ml'),
        F = el.querySelector('.mr.f'),
        V = el.querySelector('.wvi.f');
      if (F) scrV(L, F, false);
      else L.scrollTop = 0;
      if (V) V.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      wvoPlay();
    } else if (o.type === 'mus') {
      el.innerHTML = musHtml(o);
      const L = el.querySelector('.ml'),
        F = el.querySelector('.mr.f');
      if (F) scrV(L, F, false);
      else L.scrollTop = 0;
    } else if (o.type === 'text')
      el.innerHTML = `<div class="bo-p"><div class="bo-h">${esc(o.title)}</div><div class="bo-tx" id="botx">${esc(o.text)}</div>${ft}</div>`;
    else {
      el.innerHTML = `<div class="bo-p"><div class="bo-h">${esc(o.title)}<small>${esc(o.sub || '')}</small></div><div class="bo-g k-${o.kind || 'cover'}">${o.items.map((it, j) => gcH(it, j, j === o.i)).join('')}</div>${o.loading ? '<div class="bo-m">Carregando capas…</div>' : !o.items.length ? '<div class="bo-m">Nenhuma capa encontrada.</div>' : ''}${ft}</div>`;
      scrV(el.querySelector('.bo-g'), el.querySelector('.gc.on'));
    }
  }
  function ovIn(k) {
    const o = BP.ov;
    if (o.type === 'mus') return musIn(o, k);
    if (o.type === 'wvo') return wvoIn(o, k);
    if (o.type === 'shot') {
      const n = o.list.items.length;
      if (k === 'b' || k === 'back') {
        o.list.i = o.i;
        ovClose();
        return;
      }
      if (k === 'left' || k === 'lb' || k === 'lt') o.i = (o.i - 1 + n) % n;
      else if (k === 'right' || k === 'rb' || k === 'rt') o.i = (o.i + 1) % n;
      else if (k === 'x') return shotDel(o);
      else if (k === 'y') {
        api('shot_show', { f: o.list.items[o.i].f });
        return;
      } else if (k === 'a') {
        shotWall(o);
        return;
      } else return;
      o.list.i = o.i;
      ovRender();
      return;
    }
    if (o.type === 'shots') {
      if (k === 'a') {
        const it = o.items[o.i];
        if (!it) return;
        if (o.groups) {
          if (!it.list.length) return;
          ovOpen({ type: 'shots', title: 'Capturas', sub: it.name, g: { id: it.gid, name: it.name }, items: it.list, i: 0 }, true);
          return;
        }
        ovOpen({ type: 'shot', list: o, i: o.i }, true);
        return;
      }
      if (k === 'x') {
        api('shots_open', { id: o.g && o.g.id });
        bpToast('Pasta aberta na área de trabalho');
        return;
      }
      if (k === 'y') return;
    }
    if (o.type === 'cz') {
      if (k === 'b' || k === 'back') {
        BP.cz = o.v0;
        BP.sq = o.q0;
        bpSq();
        bpZoom();
        ovClose();
        BP.hist = ['home'];
        bpGo('cfg', false);
        return;
      }
      if (k === 'left' || k === 'lb') o.v = Math.max(70, o.v - 5);
      else if (k === 'right' || k === 'rb') o.v = Math.min(160, o.v + 5);
      else if (k === 'y') o.v = 100;
      else if (k === 'x') {
        BP.sq = !BP.sq;
        bpSq();
        ovRender();
        return;
      } else if (k === 'a') {
        try {
          localStorage.setItem('bpcz', BP.cz);
          localStorage.setItem('bpsq', BP.sq ? '1' : '0');
        } catch {}
        ovClose();
        bpToast('Tamanho salvo: ' + BP.cz + '%');
        BP.hist = ['home'];
        bpGo('cfg', false);
        return;
      } else return;
      BP.cz = o.v;
      bpZoom();
      ovRender();
      return;
    }
    if (o.type === 'logo') {
      if (k === 'b' || k === 'back') {
        o.v = [...o.v0];
        logoLive(o);
        ovClose();
        return;
      }
      const r = LGR[o.f];
      const NL = LGR.length;
      if (k === 'up') o.f = (o.f + NL - 1) % NL;
      else if (k === 'down') o.f = (o.f + 1) % NL;
      else if (k === 'left' || k === 'lb') o.v[o.f] = Math.max(r.min, o.v[o.f] - r.st);
      else if (k === 'right' || k === 'rb') o.v[o.f] = Math.min(r.max, o.v[o.f] + r.st);
      else if (k === 'y') {
        o.v = [120, 0, 0, 100];
      } else if (k === 'a') {
        api('save', { id: o.g.id, bpLogoSize: o.v[0], bpLogoX: o.v[1], bpLogoY: o.v[2], bpLogoW: o.v[3] }).then(load);
        ovClose(true);
        bpToast('Logo salva');
        return;
      } else return;
      logoLive(o);
      ovRender();
      return;
    }
    if (o.type === 'date' || o.type === 'hm') {
      const D = o.type === 'date';
      if (k === 'b' || k === 'back') {
        ovClose();
        return;
      }
      if (k === 'left') o.f = Math.max(0, o.f - 1);
      else if (k === 'right') o.f = Math.min(o.v.length - 1, o.f + 1);
      else if (k === 'up' || k === 'down' || k === 'lb' || k === 'rb') {
        let d = k === 'up' ? 1 : k === 'down' ? -1 : 0;
        if (!D && (k === 'lb' || k === 'rb')) {
          o.v[0] = Math.max(0, o.v[0] + (k === 'rb' ? 10 : -10));
        } else if (d) {
          if (D) {
            if (o.f === 0) {
              const m = new Date(o.v[2], o.v[1], 0).getDate();
              o.v[0] = ((o.v[0] - 1 + d + m) % m) + 1;
            } else if (o.f === 1) {
              o.v[1] = ((o.v[1] - 1 + d + 12) % 12) + 1;
              o.v[0] = Math.min(o.v[0], new Date(o.v[2], o.v[1], 0).getDate());
            } else o.v[2] = Math.max(1970, Math.min(2100, o.v[2] + d));
          } else if (o.f === 0) o.v[0] = Math.max(0, o.v[0] + d);
          else o.v[1] = (o.v[1] + d + 60) % 60;
        }
      } else if (k === 'x' && D) {
        const f = o.done;
        ovClose();
        f && f('');
        return;
      } else if (k === 'a') {
        const f = o.done,
          v = D ? `${o.v[2]}-${String(o.v[1]).padStart(2, '0')}-${String(o.v[0]).padStart(2, '0')}` : o.v[0] * 3600 + o.v[1] * 60;
        ovClose();
        f && f(v);
        return;
      } else return;
      ovRender();
      return;
    }
    if (o.type === 'size') {
      if (k === 'b' || k === 'back') {
        const g = S.games.find(x => x.id === o.g.id);
        if (g) g.logoSize = o.g0;
        sizeLive({ g: o.g, v: o.g0 || 120 });
        ovClose();
        return;
      }
      if (k === 'left' || k === 'lb') o.v = Math.max(40, o.v - 5);
      else if (k === 'right' || k === 'rb') o.v = Math.min(260, o.v + 5);
      else if (k === 'a') {
        api('save', { id: o.g.id, logoSize: o.v }).then(load);
        ovClose(true);
        bpToast('Tamanho salvo');
        return;
      } else return;
      sizeLive(o);
      ovRender();
      return;
    }
    if (k === 'b' || k === 'back') {
      ovClose();
      return;
    }
    if (o.type === 'text') {
      const t = bq('#botx');
      if (!t) return;
      if (k === 'down' || k === 'sdown') t.scrollBy({ top: 120, behavior: 'smooth' });
      if (k === 'up' || k === 'sup') t.scrollBy({ top: -120, behavior: 'smooth' });
      return;
    }
    if (o.type === 'menu') {
      const n = o.items.length;
      if (k === 'up' || k === 'down') {
        o.i = (o.i + (k === 'up' ? -1 : 1) + n) % n;
        const it = o.items[o.i];
        if (it && it.pv) {
          it.pv();
          ovRender();
          return;
        }
      } else if (k === 'a') {
        const it = o.items[o.i];
        it && it.fn();
        return;
      } else return;
      ovRender();
      return;
    }
    if (o.type === 'wpm') {
      if (k === 'a') return wpmUse(o);
      if (k === 'x') return wpmDel(o);
      if (k === 'y') {
        api('wp_folder', { id: o.g.id });
        bpToast('Pasta dos papéis de parede aberta na área de trabalho');
        return;
      }
    }
    if (o.type === 'grid' && (k === 'y' || k === 'x')) {
      k === 'y' ? covRename(o) : covPc(o);
      return;
    }
    const c = ovCols(),
      n = o.items.length;
    if (!n) return;
    if (k === 'left') o.i = Math.max(0, o.i - 1);
    else if (k === 'right') o.i = Math.min(n - 1, o.i + 1);
    else if (k === 'up') o.i = Math.max(0, o.i - c);
    else if (k === 'down') o.i = Math.min(n - 1, o.i + c);
    else if (k === 'rb' || k === 'rt') o.i = Math.min(n - 1, o.i + c * 3);
    else if (k === 'lb' || k === 'lt') o.i = Math.max(0, o.i - c * 3);
    else if (k === 'a') {
      if (o.type === 'ico') colIcoSet(o);
      else bpCovApply(o);
      return;
    } else return;
    if (o.type === 'wpm') return ovRender();
    if (o.i >= n - c * 2) bpCovMore(o);
    bq('.bo-g .gc.on')?.classList.remove('on');
    const e = bq(`.bo-g .gc[data-oi="${o.i}"]`);
    if (e) {
      e.classList.add('on');
      scrV(bq('.bo-g'), e, true);
    }
  }

  // ---- teclado virtual (para digitar com o controle) ----
  const KBL = {
    abc: [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ç'],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '-'],
      ['⇧', '?123', 'espaço', '⌫', 'Colar', 'OK']
    ],
    sym: [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      ['!', '@', '#', '$', '%', '&', '*', '(', ')', '='],
      ['/', ':', ';', '_', '+', '?', "'", '"', '[', ']'],
      ['<', '>', '{', '}', '|', '\\', '~', '^', '`', '.'],
      ['⇧', 'abc', 'espaço', '⌫', 'Colar', 'OK']
    ]
  };
  function kbOpen(title, val, ph, done, live) {
    BP.kb = { title, v: val || '', ph: ph || '', done, live, lay: 'abc', up: false, r: 1, c: 0 };
    bpClass();
    kbRender();
  }
  function kbClose() {
    BP.kb = null;
    bq('#bpkb').hidden = true;
    bpClass();
    bpFoot();
  }
  function kbRender() {
    const K = BP.kb,
      el = bq('#bpkb');
    bpFoot();
    if (BP.scr === 'srch') sbText();
    if (!K) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    const L = KBL[K.lay];
    el.innerHTML = `<div class="kb-p"><div class="kb-t">${esc(K.title)}</div><div class="kb-v">${K.v ? esc(K.v) : `<span class="ph">${esc(K.ph)}</span>`}<i class="kb-cur"></i></div><div class="kb-k">${L.map((row, r) => `<div class="kb-row">${row.map((k, c) => `<span class="kk${r === K.r && c === K.c ? ' f' : ''}${k.length > 1 && k !== '⌫' && k !== '⇧' ? ' w' : ''}${k === 'espaço' ? ' sp' : ''}${k === 'OK' ? ' ok' : ''}${k === '⇧' && K.up ? ' on' : ''}" data-kr="${r}" data-kc="${c}">${esc(K.up && k.length === 1 ? k.toUpperCase() : k)}</span>`).join('')}</div>`).join('')}</div></div>`;
  }
  async function kbKey(k) {
    const K = BP.kb;
    if (!K) return;
    if (k === '⌫') K.v = K.v.slice(0, -1);
    else if (k === 'espaço') K.v += ' ';
    else if (k === '⇧') K.up = !K.up;
    else if (k === '?123') {
      K.lay = 'sym';
      K.c = Math.min(K.c, KBL.sym[K.r].length - 1);
    } else if (k === 'abc') K.lay = 'abc';
    else if (k === 'Colar') {
      try {
        K.v += (await navigator.clipboard.readText()).trim();
      } catch {
        bpToast('Não consegui colar.');
      }
    } else if (k === 'OK') {
      const d = K.done,
        v = K.v;
      kbClose();
      d && d(v);
      return;
    } else {
      K.v += K.up ? k.toUpperCase() : k;
      if (K.up) K.up = false;
    }
    kbRender();
    K.live && K.live(K.v);
  }
  function kbIn(k) {
    const K = BP.kb,
      L = KBL[K.lay];
    if (k === 'b') {
      const c = K.cancel;
      kbClose();
      c && c();
      return;
    }
    if (k === 'x') {
      kbKey('⌫');
      return;
    }
    if (k === 'y') {
      kbKey('espaço');
      return;
    }
    if (k === 'start') {
      kbKey('OK');
      return;
    }
    if (k === 'a') {
      kbKey(L[K.r][K.c]);
      return;
    }
    if (k === 'left') K.c = (K.c - 1 + L[K.r].length) % L[K.r].length;
    else if (k === 'right') K.c = (K.c + 1) % L[K.r].length;
    else if (k === 'up' || k === 'down') {
      const fr = K.c / L[K.r].length;
      K.r = (K.r + (k === 'up' ? -1 : 1) + L.length) % L.length;
      K.c = Math.min(L[K.r].length - 1, Math.floor(fr * L[K.r].length));
    } else return;
    kbRender();
  }

  // ---- ordenar e filtrar (Biblioteca) ----
  function libRefresh(msg) {
    libSave();
    BP.lib.rk = '';
    BP.lib.sel = {};
    BP.lib.idx = 0;
    const G = bq('#blg');
    G.scrollTop = 0;
    G._ty = null;
    libRender(true);
    bpTop();
    if (msg) bpToast(msg);
  }
  function sortMenu() {
    ovOpen({
      type: 'menu',
      title: 'Ordenar por',
      items: SORTS.filter(x => x[0] !== 'bylist').map(([k, n]) => ({
        n,
        ck: BP.lib.sort === k,
        fn: () => {
          BP.lib.sort = k;
          ovClose(true);
          libRefresh('Ordenado por: ' + n);
        }
      }))
    });
  }
  function filtMenu() {
    const f = BP.lib.f,
      all = vis(),
      cnt = fn => all.filter(fn).length;
    const sub = (title, key, opts) => () =>
      ovOpen(
        {
          type: 'menu',
          title,
          items: [
            {
              n: 'Todos',
              ck: !f[key],
              fn: () => {
                delete f[key];
                ovClose(true);
                libRefresh();
              }
            },
            ...opts.map(([v, n, c]) => ({
              n: `${n}  (${c})`,
              ck: f[key] === v,
              fn: () => {
                f[key] = v;
                ovClose(true);
                libRefresh(title + ': ' + n);
              }
            }))
          ]
        },
        true
      );
    const years = [...new Set(all.map(yr).filter(Boolean))].sort((a, b) => b - a);
    const lab = (k, fmt) => (f[k] != null && f[k] !== '' ? fmt(f[k]) : 'Todos');
    ovOpen({
      type: 'menu',
      title: 'Filtrar',
      items: [
        {
          n: 'Status: ' + lab('status', stN),
          ar: 1,
          fn: sub(
            'Status',
            'status',
            ST.map(s => [s, stN(s), cnt(g => STM(g, s))]).filter(x => x[2])
          )
        },
        {
          n: 'Plataforma: ' + lab('platform', dispP),
          ar: 1,
          fn: sub(
            'Plataforma',
            'platform',
            [...new Set(all.map(g => canonP(g.platform)).filter(Boolean))]
              .sort((a, b) => dispP(a).localeCompare(dispP(b)))
              .map(p => [p, dispP(p), cnt(g => canonP(g.platform) === p)])
          )
        },
        {
          n: 'Gênero: ' + lab('genre', x => x),
          ar: 1,
          fn: sub(
            'Gênero',
            'genre',
            genList()
              .map(x => [x, x, cnt(g => (g.genres || []).includes(x))])
              .filter(x => x[2])
          )
        },
        {
          n: 'Ano de lançamento: ' + lab('year', x => x),
          ar: 1,
          fn: sub(
            'Ano de lançamento',
            'year',
            years.map(y => [y, String(y), cnt(g => yr(g) === y)])
          )
        },
        ...(Object.keys(f).length
          ? [
              {
                n: 'Limpar filtros',
                dl: 1,
                fn: () => {
                  BP.lib.f = {};
                  ovClose(true);
                  libRefresh('Filtros limpos');
                }
              }
            ]
          : [])
      ]
    });
  }

  // ---- sons da interface (sintetizados, sem arquivos) ----
  const SNDP = {
    tick: 'Tique',
    soft: 'Suave',
    bubble: 'Bolha',
    digital: 'Digital',
    pop: 'Pop',
    chime: 'Sino',
    swoosh: 'Sopro',
    low: 'Grave',
    glass: 'Vidro',
    none: 'Nenhum'
  };
  const SNDE = [
    ['move', 'Ao mudar de jogo/opção', 'tick'],
    ['select', 'Ao selecionar', 'bubble'],
    ['back', 'Ao voltar', 'low'],
    ['menu', 'Ao abrir menus', 'swoosh'],
    ['tab', 'Ao trocar de aba', 'digital'],
    ['launch', 'Ao abrir um jogo', 'chime'],
    ['toggle', 'Ao ligar/desligar opções', 'pop']
  ];
  BP.snd = { on: true, vol: 60, map: {} };
  try {
    Object.assign(BP.snd, JSON.parse(localStorage.getItem('bpsnd') || '{}'));
  } catch {}
  const sndSave = () => {
    try {
      localStorage.setItem('bpsnd', JSON.stringify(BP.snd));
    } catch {}
  };
  let AC = null,
    SNL = {};
  function tone(t0, { type = 'sine', f = 800, f2, dur = 0.06, vol = 0.25, att = 0.004 }) {
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(AC._m);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }
  function noise(t0, { dur = 0.12, vol = 0.2, f = 1200, f2 = 4000, q = 1 }) {
    const n = Math.floor(AC.sampleRate * dur),
      b = AC.createBuffer(1, n, AC.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(),
      bf = AC.createBiquadFilter(),
      g = AC.createGain();
    src.buffer = b;
    bf.type = 'bandpass';
    bf.Q.value = q;
    bf.frequency.setValueAtTime(f, t0);
    bf.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bf).connect(g).connect(AC._m);
    src.start(t0);
    src.stop(t0 + dur);
  }
  const SYN = {
    tick: t => tone(t, { type: 'sine', f: 2100, dur: 0.03, vol: 0.18 }),
    soft: t => tone(t, { type: 'triangle', f: 700, f2: 520, dur: 0.07, vol: 0.3 }),
    bubble: t => tone(t, { type: 'sine', f: 420, f2: 980, dur: 0.09, vol: 0.3 }),
    digital: t => tone(t, { type: 'square', f: 1250, dur: 0.035, vol: 0.07 }),
    pop: t => {
      tone(t, { type: 'sine', f: 300, f2: 120, dur: 0.06, vol: 0.35 });
      noise(t, { dur: 0.03, vol: 0.08, f: 2500, f2: 2500 });
    },
    chime: t => {
      tone(t, { type: 'sine', f: 880, dur: 0.18, vol: 0.22 });
      tone(t + 0.09, { type: 'sine', f: 1320, dur: 0.26, vol: 0.2 });
    },
    swoosh: t => noise(t, { dur: 0.18, vol: 0.22, f: 500, f2: 3800, q: 0.8 }),
    low: t => tone(t, { type: 'triangle', f: 360, f2: 180, dur: 0.1, vol: 0.3 }),
    glass: t => {
      tone(t, { type: 'sine', f: 2600, dur: 0.12, vol: 0.12 });
      tone(t, { type: 'sine', f: 3900, dur: 0.08, vol: 0.06 });
    },
    none: () => {}
  };
  function sndPreset(p) {
    if (!p || p === 'none') return;
    if (String(p).startsWith('file:')) {
      try {
        const a = new Audio(p);
        a.volume = BP.snd.vol / 100;
        a.play().catch(() => {});
      } catch {}
      return;
    }
    try {
      if (!AC) {
        AC = new AudioContext();
        AC._m = AC.createGain();
        AC._m.connect(AC.destination);
      }
      if (AC.state === 'suspended') AC.resume();
      AC._m.gain.value = BP.snd.vol / 100;
      (SYN[p] || SYN.tick)(AC.currentTime + 0.005);
    } catch {}
  }
  function snd(ev) {
    if (!BP.on || !BP.snd.on) return;
    const now = performance.now();
    if (now - (SNL[ev] || 0) < (ev === 'move' ? 45 : 80)) return;
    SNL[ev] = now;
    sndPreset(BP.snd.map[ev] || (SNDE.find(x => x[0] === ev) || [])[2]);
  }
  const sndName = v =>
    String(v || '').startsWith('file:')
      ? 'Arquivo: ' + decodeURIComponent(String(v).split('/').pop()).replace(/^[a-z]+-\d+-/, '')
      : SNDP[v] || '';
  function sndList() {
    ovOpen(
      {
        type: 'menu',
        title: 'Som de cada ação',
        items: SNDE.map(([k, n, df]) => ({ n: `${n}  ·  ${sndName(BP.snd.map[k] || df)}`, ar: 1, fn: () => sndMenu(k, n) }))
      },
      true
    );
  }
  function sndMenu(ev, name) {
    const cur = BP.snd.map[ev] || (SNDE.find(x => x[0] === ev) || [])[2],
      cust = String(cur).startsWith('file:');
    const set = v => {
      BP.snd.map[ev] = v;
      sndSave();
      ovClose();
      if (BP.ov && BP.ov.title === 'Som de cada ação') {
        BP.ov.items = SNDE.map(([k, n, df]) => ({ n: `${n}  ·  ${sndName(BP.snd.map[k] || df)}`, ar: 1, fn: () => sndMenu(k, n) }));
        ovRender();
      }
      cfgRender();
      bpToast('Som: ' + sndName(v));
    };
    ovOpen(
      {
        type: 'menu',
        title: name,
        sub: 'O som toca ao passar por cada opção',
        items: [
          ...Object.keys(SNDP).map(k => ({ n: SNDP[k], ck: cur === k, pv: () => sndPreset(k), fn: () => set(k) })),
          ...(cust ? [{ n: sndName(cur), ck: true, pv: () => sndPreset(cur), fn: () => ovClose() }] : []),
          {
            n: 'Escolher arquivo do PC…',
            pv: () => {},
            fn: async () => {
              const r = await api('snd_pick', { ev });
              if (r && r.url) {
                sndPreset(r.url);
                set(r.url);
              } else if (r && r.error) bpToast(r.error);
            }
          }
        ]
      },
      true
    );
  }

  // ---- tela: controles e fones de ouvido (bateria) ----
  const AUD =
      /fone|head|buds|airpods|earbud|earphone|wh-|wf-|jbl|soundcore|galaxy buds|hands-?free|headset|audio|speaker|caixa|beats|sony wh|bose|edifier|qcy|haylou|redmi buds|freebuds/i,
    PADN = /controller|gamepad|dualsense|dualshock|xbox|pro controller|joy-?con|8bitdo|gamesir/i;
  async function devLoad(force) {
    try {
      const r = await api('bt_batt', { force: !!force });
      BP.dev.bt = r.list || [];
    } catch {
      BP.dev.bt = [];
    }
    BP.dev.t = Date.now();
    if (BP.scr === 'dev') devRender();
  }
  setInterval(() => {
    if (BP.on && BP.scr === 'dev') devLoad(true);
  }, 30000);
  function batBar(pc, st) {
    const wired = st === 'wired' || st === 'noBattery',
      chg = st === 'charging',
      lv = pc != null ? pc : st === 'full' ? 100 : st === 'medium' ? 60 : st === 'low' ? 20 : st === 'empty' ? 5 : null,
      col = lv == null ? '#9aa3b2' : lv > 50 ? '#3fd16f' : lv > 20 ? '#f5b301' : '#e5484d';
    if (wired) return '<span class="dv-v">Com fio (sem bateria)</span>';
    return `<span class="dv-v"><span class="dv-bar"><i style="width:${lv || 0}%;background:${col}"></i></span><b>${lv != null ? lv + '%' : '—'}</b>${chg ? '<em>Carregando</em>' : ''}</span>`;
  }
  function devRender() {
    const P = Object.values(BP.pads),
      bt = BP.dev.bt;
    const padNames = new Set(P.map(p => String(p.name || '').toLowerCase()));
    const btPads = (bt || []).filter(x => PADN.test(x.name) && !padNames.has(x.name.toLowerCase())),
      aud = (bt || []).filter(x => !PADN.test(x.name) && (AUD.test(x.name) || /audio|media/i.test(x.cls || ''))),
      oth = (bt || []).filter(x => !PADN.test(x.name) && !aud.includes(x));
    const IC = {
      pad: BPI.pad,
      aud: SV(
        '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 15a2 2 0 0 1-2 2h-1a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3z"/><path d="M3 15a2 2 0 0 0 2 2h1a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H3z"/>'
      ),
      bt: SV('<path d="m7 7 10 10-5 5V2l5 5L7 17"/>')
    };
    const row = (ic, n, sub, bar) =>
      `<div class="bc-r dv"><span class="bc-n dv-n">${ic}<span>${esc(n)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></span>${bar}</div>`;
    let h = `<div class="bc-h">Controles</div>`;
    h +=
      P.length || btPads.length
        ? P.map(p =>
            row(
              IC.pad,
              p.name || 'Controle',
              { ps5: 'DualSense', ps4: 'DualShock 4', xboxOne: 'Xbox', xbox360: 'Xbox 360', xbox: 'Xbox' }[p.type] || '',
              batBar(p.power && p.power.percent, p.power && p.power.state)
            )
          ).join('') + btPads.map(x => row(IC.pad, x.name, 'Bluetooth', batBar(x.battery))).join('')
        : '<div class="dv-e">Nenhum controle conectado.</div>';
    h +=
      `<div class="bc-h">Fones de ouvido</div>` +
      (bt == null
        ? '<div class="dv-e">Procurando…</div>'
        : aud.length
          ? aud.map(x => row(IC.aud, x.name, 'Bluetooth', batBar(x.battery))).join('')
          : '<div class="dv-e">Nenhum fone Bluetooth conectado que informe a bateria.</div>');
    if (oth.length)
      h +=
        `<div class="bc-h">Outros dispositivos Bluetooth</div>` + oth.map(x => row(IC.bt, x.name, 'Bluetooth', batBar(x.battery))).join('');
    h += `<div class="dv-note">A bateria aparece quando o dispositivo informa ao Windows. Fones com receptor USB próprio (2,4 GHz) normalmente não informam. Atualiza a cada 30 segundos.</div>`;
    const el = bq('#bdl');
    if (el._h !== h) {
      el._h = h;
      el.innerHTML = h;
    }
    bpBg(null);
  }

  // ---- bateria dos controles ----
  function batRender() {
    const L = Object.values(BP.pads),
      h = L.map(p => {
        const pw = p.power || {},
          st = pw.state,
          pc = pw.percent;
        const wired = st === 'wired' || st === 'noBattery',
          chg = st === 'charging',
          lv = pc != null ? pc : st === 'full' ? 100 : st === 'medium' ? 60 : st === 'low' ? 20 : st === 'empty' ? 5 : null;
        const col = lv == null ? '#9aa3b2' : lv > 50 ? '#3fd16f' : lv > 20 ? '#f5b301' : '#e5484d';
        const bat = wired
          ? `<svg class="bt-pl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2v6M15 2v6M7 8h10v4a5 5 0 0 1-10 0z"/><path d="M12 17v5"/></svg>`
          : `<span class="btb"><i style="height:${lv == null ? 0 : Math.max(6, lv)}%;background:${col}"></i>${chg ? '<b>⚡</b>' : ''}</span>`;
        return `<span class="bt-c" title="${esc(p.name || 'Controle')}${lv != null && !wired ? ' · ' + lv + '%' : ''}">${BPI.pad}${bat}${lv != null && !wired ? `<small>${lv}%</small>` : ''}</span>`;
      }).join('');
    bq('#bpbat').innerHTML = h;
    bpEl.classList.toggle('has-bat', !!L.length);
    if (BP.on && BP.scr === 'dev') devRender();
  }

  // ---- pesquisa (lupa ao lado do relogio, como na Steam) ----
  function sbGeo() {
    const b = bq('#bpsr'),
      r = b.getBoundingClientRect();
    if (!r.width) return;
    const sb = bq('#bpsb');
    sb.style.right = innerWidth - r.right - r.width * 0.35 + 'px';
    sb.style.top = '0px';
    sb.style.height = Math.round(r.bottom + r.height * 0.18) + 'px';
  }
  let SBT = 0;
  function sbShow(on) {
    const sb = bq('#bpsb');
    clearTimeout(SBT);
    if (on) {
      sbGeo();
      sb.classList.remove('out');
      sb.classList.add('show');
    } else if (sb.classList.contains('show')) {
      sb.classList.add('out');
      SBT = setTimeout(() => sb.classList.remove('show', 'out'), 260);
    }
  }
  function topUi() {
    const on = BP.topF && (BP.scr === 'home' || BP.scr === 'lib');
    bpEl.classList.toggle('top-f', on);
    bq('#bpsr').hidden = !(BP.scr === 'home' || BP.scr === 'lib' || BP.scr === 'srch');
    sbShow(on || BP.scr === 'srch');
    sbText();
  }
  function sbText() {
    const q = BP.scr === 'srch' ? BP.srch.q : '';
    bq('#bpsbt').innerHTML = q ? esc(q) + (BP.kb ? '<i class="kb-cur"></i>' : '') : `<em>Busque jogos…</em>`;
  }
  function srchOpen() {
    BP.topF = false;
    BP.srch.idx = 0;
    bpGo('srch');
    srchKb();
  }
  function srchKb() {
    kbOpen(
      'Pesquisar jogo',
      BP.srch.q,
      'Digite o nome do jogo',
      v => {
        BP.srch.q = v;
        srchRender(true);
      },
      v => {
        BP.srch.q = v;
        srchRender(true);
      }
    );
    BP.kb.cancel = () => {
      if (!BP.srch.q) bpBack();
    };
  }
  function srchRender(full) {
    const q = nz(BP.srch.q).trim(),
      W = q.split(/\s+/).filter(Boolean);
    const L = W.length
      ? vis()
          .filter(g => {
            const n = nz(g.name) + ' ' + nz(g.sortname || '');
            return W.every(w => n.includes(w));
          })
          .sort((a, b) => nz(b.name).startsWith(q) - nz(a.name).startsWith(q) || NC(a, b))
      : [];
    BP.srch.list = L;
    sbText();
    bq('#srq').innerHTML =
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>${BP.srch.q ? esc(BP.srch.q) : '<i>Digite o nome do jogo</i>'}</span><em>${W.length ? L.length + ' jogo' + (L.length === 1 ? '' : 's') : ''}</em>`;
    bq('#srg').innerHTML = L.map(bpTile).join('') || (W.length ? '<div class="bp-empty">Nenhum jogo encontrado.</div>' : '');
    srchSel(Math.min(BP.srch.idx, Math.max(0, L.length - 1)), true);
  }
  function srchSel(i, force, mouse) {
    const L = BP.srch.list;
    if (!L.length) return;
    i = Math.max(0, Math.min(L.length - 1, i));
    BP.srch.idx = i;
    const G = bq('#srg');
    G.querySelectorAll('.bt.on').forEach(x => x.classList.remove('on'));
    const t = G.children[i];
    if (t) {
      if (!BP.kb) t.classList.add('on');
      if (!mouse) scrV(G, t, !force);
    }
    bpBg(L[i]);
  }
  const gridCols = G => {
    const c = G.children;
    if (c.length < 2) return 1;
    const y = c[0].offsetTop;
    let n = 0;
    for (const e of c) {
      if (e.offsetTop !== y) break;
      n++;
    }
    return n || 1;
  };

  // ---- papel de parede pelo Google Imagens (com controle) ----
  function wallGoogle(g) {
    const R = [
      ['1080', '1080p · 1920×1080'],
      ['1440', '1440p · 2560×1440'],
      ['2160', '4K · 3840×2160'],
      ['uw1080', 'Ultrawide 2560×1080'],
      ['uw1440', 'Ultrawide 3440×1440']
    ];
    ovOpen(
      {
        type: 'menu',
        title: 'Resolução do papel de parede',
        sub: g.name,
        items: R.map(([k, n]) => ({
          n,
          fn: async () => {
            ovClose(true);
            const r = await api('wall_open', { id: g.id, q: g.wpname || g.name, res: k, bp: 1 });
            if (r && r.error) return bpToast(r.error);
            bpToast('Na janela do Google: A abre a imagem, ☰ usa como papel de parede, B volta.');
          }
        }))
      },
      true
    );
  }

  // ---- editar jogo (com controle) ----
  function edOpen(g) {
    BP.det.g = g.id;
    BP.ed.i = 1;
    bpGo('edit');
  }
  const dIso = ts => (ts ? new Date(ts * 1000).toLocaleDateString('sv-SE') : '');
  const isoTs = v => (v ? Math.floor(new Date(v + 'T12:00:00').getTime() / 1000) : null);
  async function edSave(b, msg) {
    const g = detGame();
    if (!g) return;
    await api('save', { id: g.id, ...b });
    await load();
    if (msg) bpToast(msg);
  }
  function edRows() {
    const g = detGame();
    if (!g) return [];
    const hm = s => `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} m`,
      rp = g.replays || [];
    const txt = (n, k, ph) => ({
      t: 'txt',
      n,
      show: g[k] || '—',
      fn: () => kbOpen(n, g[k] || '', ph, v => edSave({ [k]: k === 'name' ? v.trim() || g.name : v.trim() }, 'Salvo'))
    });
    const tog = (n, k) => ({ t: 'tog', n, on: !!g[k], fn: v => edSave({ [k]: v }) });
    const rows = [
      { t: 'h', n: g.name },
      txt('Título', 'name', 'Nome do jogo'),
      txt('Nome para ordenação', 'sortname', 'Ex.: Yakuza 01'),
      {
        t: 'ch',
        n: 'Plataforma',
        show: dispP(canonP(g.platform)) || '—',
        fn: () => {
          const P = [...new Set([canonP(g.platform), ...plList()])].filter(Boolean);
          ovOpen({
            type: 'menu',
            title: 'Plataforma',
            items: P.map(p => ({
              n: dispP(p),
              ck: canonP(g.platform) === p,
              fn: () => {
                ovClose(true);
                edSave({ platform: p }, 'Plataforma: ' + dispP(p));
              }
            }))
          });
        }
      },
      { t: 'h', n: 'Progresso' },
      {
        t: 'ch',
        n: 'Status',
        show: g.status ? stN(g.status) : 'Sem status',
        fn: () =>
          ovOpen({
            type: 'menu',
            title: 'Status',
            items: ['', ...ST].map(s => ({
              n: s ? stN(s) : 'Sem status',
              ic: stIco(s, 20),
              ck: (g.status || '') === s,
              fn: () => {
                ovClose(true);
                const b = { status: s };
                if (FINS(s) && !g.finished) b.finished = Math.floor(Date.now() / 1000);
                edSave(b, 'Status: ' + (s ? stN(s) : 'sem status'));
              }
            }))
          })
      },
      {
        t: 'num',
        n: 'Nota',
        show: g.score != null ? scF(g.score) : 'Sem nota',
        col: g.score != null ? scC(g.score) : '',
        fn: d => {
          let v = g.score == null ? (d > 0 ? 0 : null) : Math.round((g.score + d * 0.5) * 10) / 10;
          if (v != null && v < 0) v = null;
          if (v != null) v = Math.min(10, v);
          g.score = v;
          clearTimeout(edSave.t);
          edSave.t = setTimeout(() => edSave({ score: v }), 500);
          edRender();
        }
      },
      {
        t: 'date',
        n: 'Data de lançamento',
        show: g.released ? dpt(g.released) : '—',
        fn: () => dateOpen('Data de lançamento', dIso(g.released), v => edSave({ released: isoTs(v) }, 'Salvo'))
      }
    ];
    rows.push({
      t: 'date',
      n: 'Finalizado em',
      show: g.finished ? dpt(g.finished) : '—',
      fn: () => dateOpen('Finalizado em', dIso(g.finished), v => edSave({ finished: isoTs(v) }, 'Salvo'))
    });
    rows.push(
      { t: 'ch', n: 'Replays', show: rp.length ? rp.length + '×' : 'Nenhum', fn: repMenu },
      {
        t: 'hm',
        n: 'Tempo trackeado',
        show: hm((g.tracked_s || 0) + (g.manual_s || 0)),
        fn: () => hmOpen((g.tracked_s || 0) + (g.manual_s || 0), v => edSave({ tracked_s: v, manual_s: 0 }, 'Tempo salvo'))
      }
    );
    if (g.steam_min) rows.push({ t: 'info', n: 'Tempo na Steam', show: hm(g.steam_min * 60) });
    rows.push(
      { t: 'h', n: 'Detalhes' },
      { t: 'ch', n: 'Gêneros', show: (g.genres || []).join(', ') || 'Nenhum', fn: genreMenu },
      txt('Comentário / review', 'review', 'O que achou do jogo?'),
      { t: 'h', n: 'Outros' },
      { t: 'ch', n: 'Música de fundo', show: g.bgm ? g.bgmName || 'Música escolhida' : 'Nenhuma', fn: () => bgmMenu(g) },
      ...(g.bgm
        ? [
            {
              t: 'num',
              n: 'Volume da música',
              show: (g.bgmVol ?? 100) + '%',
              fn: d => {
                const v = Math.max(0, Math.min(100, (g.bgmVol ?? 100) + 10 * d));
                g.bgmVol = v;
                clearTimeout(edRows.vt);
                edRows.vt = setTimeout(() => api('bgm_vol', { id: g.id, v }), 400);
                edRender();
                bgmSync();
              }
            }
          ]
        : []),
      tog('Favorito', 'fav'),
      tog('Ocultar este jogo', 'hidden')
    );
    return rows;
  }
  function repMenu() {
    const g = detGame();
    if (!g) return;
    const rp = [...(g.replays || [])];
    const set = l => edSave({ replays: l.filter(x => x != null).sort((a, b) => (a || 9e12) - (b || 9e12)) }, 'Replays salvos');
    ovOpen({
      type: 'menu',
      title: 'Replays',
      sub: 'Vezes que você zerou de novo',
      items: [
        {
          n: 'Adicionar replay',
          fn: () => {
            ovClose(true);
            dateOpen('Data do replay', new Date().toLocaleDateString('sv-SE'), v => set([...rp, isoTs(v) || 0]));
          }
        },
        ...rp.map((t, i) => ({
          n: `#${i + 2} · ${t ? dpt(t) : 'sem data'}`,
          ar: 1,
          fn: () =>
            ovOpen(
              {
                type: 'menu',
                title: `Replay #${i + 2}`,
                items: [
                  {
                    n: 'Mudar a data',
                    fn: () => {
                      ovClose(true);
                      dateOpen('Data do replay', dIso(t), v => {
                        rp[i] = isoTs(v) || 0;
                        set(rp);
                      });
                    }
                  },
                  {
                    n: 'Remover',
                    dl: 1,
                    fn: () => {
                      ovClose(true);
                      rp.splice(i, 1);
                      set(rp);
                    }
                  }
                ]
              },
              true
            )
        }))
      ]
    });
  }
  function genreMenu() {
    const g = detGame();
    if (!g) return;
    const sel = new Set(g.genres || []),
      all = [...new Set([...sel, ...genList()])].sort((a, b) => a.localeCompare(b));
    const o = {
      type: 'menu',
      title: 'Gêneros',
      sub: 'A marca e desmarca',
      items: [
        ...all.map(x => ({
          n: x,
          ck: sel.has(x),
          fn: () => {
            sel.has(x) ? sel.delete(x) : sel.add(x);
            o.items.find(i => i.n === x).ck = sel.has(x);
            ovRender();
            clearTimeout(genreMenu.t);
            genreMenu.t = setTimeout(() => edSave({ genres: [...sel] }), 400);
          }
        })),
        {
          n: '+ Novo gênero',
          fn: () => {
            ovClose(true);
            kbOpen('Novo gênero', '', 'Ex.: Ritmo', async v => {
              v = v.trim();
              if (!v) return;
              await api('genre_add', { name: v });
              sel.add(v);
              await edSave({ genres: [...sel] }, 'Gênero criado');
            });
          }
        }
      ]
    };
    ovOpen(o);
  }
  // seletor de data e de horas no controle
  function dateOpen(title, iso, done) {
    const d = iso ? new Date(iso + 'T12:00:00') : new Date();
    ovOpen({ type: 'date', title, v: [d.getDate(), d.getMonth() + 1, d.getFullYear()], f: 0, done, empty: !iso }, true);
  }
  function hmOpen(secs, done) {
    ovOpen({ type: 'hm', title: 'Tempo trackeado', v: [Math.floor(secs / 3600), Math.floor((secs % 3600) / 60)], f: 0, done }, true);
  }
  function edRender() {
    const R = edRows(),
      C = BP.ed;
    if (R[C.i] && R[C.i].t === 'h') C.i++;
    if (C.i >= R.length) C.i = 1;
    bq('#bel').innerHTML = R.map((r, i) =>
      r.t === 'h'
        ? `<div class="bc-h">${esc(r.n)}</div>`
        : `<div class="bc-r${i === C.i ? ' f' : ''}${r.t === 'info' ? ' ro' : ''}" data-ei="${i}"><span class="bc-n">${esc(r.n)}</span><span class="bc-v">${r.t === 'tog' ? `<i class="bsw${r.on ? ' on' : ''}"><i></i></i>` : r.t === 'num' ? `<b class="bc-go">‹</b><b class="sc"${r.col ? ` style="color:${r.col}"` : ''}>${esc(r.show)}</b><b class="bc-go">›</b>` : r.t === 'info' ? esc(r.show) : `${esc(r.show)}<b class="bc-go">›</b>`}</span></div>`
    ).join('');
    scrV(bq('#bel'), bq('#bel .bc-r.f'), true);
    const g = detGame();
    bpBg(g || null);
  }
  async function edPress(d) {
    const r = edRows()[BP.ed.i];
    if (!r || r.t === 'h' || r.t === 'info') return;
    if (r.t === 'tog') {
      if (d) return;
      await r.fn(!r.on);
      return;
    }
    if (r.t === 'num') {
      r.fn(d || 1);
      return;
    }
    if (!d) r.fn();
  }
  function edMove(d) {
    const R = edRows();
    let i = BP.ed.i;
    do {
      i += d;
    } while (R[i] && R[i].t === 'h');
    if (i < 0 || i >= R.length) return;
    BP.ed.i = i;
    edRender();
  }

  // ---- entrada ----
  function bpIn(k) {
    if (!BP.on) return;
    if (INTRO) {
      if (k === 'a' || k === 'b' || k === 'start') introEnd();
      return;
    }
    // L3 (ou H): esconde a interface e deixa só o fundo (imagem ou vídeo). Qualquer botão traz de volta
    if (bpEl.classList.contains('zen')) {
      bpEl.classList.remove('zen');
      return;
    }
    if (k === 'l3') {
      if (!BP.kb && !BP.ov && !BP.side.open && /^(home|det)$/.test(BP.scr)) bpEl.classList.add('zen');
      return;
    }
    if (k === 'r3') {
      if (!BP.kb) bgmMute();
      return;
    }
    LIN = performance.now();
    if (!(BP.ov && BP.ov.type === 'menu' && BP.ov.items[0] && BP.ov.items[0].pv && (k === 'up' || k === 'down')))
      snd(
        k === 'a'
          ? 'select'
          : k === 'b' || k === 'back'
            ? 'back'
            : k === 'lb' || k === 'rb'
              ? 'tab'
              : k === 'start' || k === 'y' || k === 'x' || k === 'guide'
                ? 'menu'
                : 'move'
      );
    if (k === 'guide') {
      if (BP.kb) return;
      if (BP.ov) ((BP.ov = null), ovRender());
      sideToggle();
      return;
    }
    if (BP.kb) return kbIn(k);
    if (BP.ov) return ovIn(k);
    if (BP.side.open) return sideIn(k);
    if (BP.topF) {
      if (k === 'a') {
        srchOpen();
        return;
      }
      if (k === 'down' || k === 'b') {
        BP.topF = false;
        topUi();
        return;
      }
      return;
    }
    if (BP.scr === 'lib' && BP.lib.mv) {
      if (k === 'left' || k === 'lb') tabMove(-1);
      else if (k === 'right' || k === 'rb') tabMove(1);
      else if (k === 'a' || k === 'b') {
        BP.lib.mv = false;
        bpEl.classList.remove('tab-mv');
        bpFoot();
        bpToast('Posição das abas salva');
      }
      return;
    }
    if (k === 'start') {
      if (BP.scr === 'lib') {
        if (BP.lib.tf) {
          tabsMenu();
          return;
        }
        const C = BP.lib.tabs[BP.lib.tab],
          x = C && C.g[BP.lib.idx];
        if (x && x.kind === 'col') {
          colIconMenu(x);
          return;
        }
        if (x && x.kind) return;
      }
      if (BP.scr !== 'cfg' && BP.scr !== 'edit') bpOpts();
      return;
    }
    if (k === 'b') {
      if (BP.scr === 'home') sideToggle(true);
      else if (BP.scr === 'lib' && BP.lib.open) {
        const o = BP.lib.open;
        BP.lib.open = null;
        BP.lib.sel[o.k] = o.id;
        BP.lib.keep = true;
        BP.lib.rk = '';
        libRender(true);
      } else bpBack();
      return;
    }
    if (BP.scr === 'home') {
      if (k === 'up') {
        BP.topF = true;
        topUi();
        return;
      }
      if (k === 'left') homeSel(BP.home.idx - 1);
      else if (k === 'right') homeSel(BP.home.idx + 1);
      else if (k === 'lt') homeSel(BP.home.idx - 10);
      else if (k === 'rt') homeSel(BP.home.idx + 10);
      else if (k === 'a') {
        const x = BP.home.list[BP.home.idx];
        if (x && x.more) {
          BP.hist = ['home'];
          BP.lib.lastK = null;
          BP.lib.open = null;
          BP.lib.sel = {};
          bpGo('lib', false);
        } else if (x) detOpen(x);
      }
      return;
    }
    if (BP.scr === 'lib' && BP.lib.tf && (k === 'x' || k === 'y')) {
      k === 'y' ? sortMenu() : filtMenu();
      return;
    }
    if (BP.scr === 'lib' && BP.lib.tf) {
      const B = BP.lib,
        n = B.tabs.length;
      if (k === 'left' || k === 'right' || k === 'lb' || k === 'rb') {
        B.open = null;
        B.tab = (B.tab + (k === 'left' || k === 'lb' ? -1 : 1) + n) % n;
        libRender(true);
        tabFocus(true);
      } else if (k === 'up') {
        tabFocus(false);
        BP.topF = true;
        topUi();
      } else if (k === 'down' || k === 'a') {
        tabFocus(false);
      }
      return;
    }
    if (BP.scr === 'lib') {
      const B = BP.lib,
        c = libCols();
      if (k === 'left') libSel(B.idx - 1);
      else if (k === 'right') libSel(B.idx + 1);
      else if (k === 'up') {
        if (B.idx < c) tabFocus(true);
        else libSel(B.idx - c);
      } else if (k === 'down') libSel(B.idx + c);
      else if (k === 'lt') libSel(B.idx - c * 3);
      else if (k === 'rt') libSel(B.idx + c * 3);
      else if (k === 'lb' || k === 'rb') {
        const n = B.tabs.length;
        B.open = null;
        B.tab = (B.tab + (k === 'lb' ? -1 : 1) + n) % n;
        libRender(true);
      } else if (k === 'y') sortMenu();
      else if (k === 'x') filtMenu();
      else if (k === 'a') {
        const C = B.tabs[B.tab],
          x = C && C.g[B.idx];
        if (x && x.kind) {
          B.open = { k: B.tabs[B.tab].base, id: x.id };
          B.rk = '';
          libRender(true);
        } else {
          const g = curGame();
          g && detOpen(g);
        }
      }
      return;
    }
    if (BP.scr === 'det') {
      const n = detBtns(detGame() || {}).length;
      if (k === 'left') BP.det.f = Math.max(0, BP.det.f - 1);
      else if (k === 'right') BP.det.f = Math.min(n - 1, BP.det.f + 1);
      else if (k === 'lb' || k === 'rb') {
        detStep(k === 'lb' ? -1 : 1);
        return;
      } else if (k === 'a') {
        detPress();
        return;
      } else if (k === 'down' || k === 'sdown') {
        bq('.dt-r')?.scrollBy({ top: 90, behavior: 'smooth' });
        return;
      } else if (k === 'up' || k === 'sup') {
        bq('.dt-r')?.scrollBy({ top: -90, behavior: 'smooth' });
        return;
      } else return;
      bpEl.querySelectorAll('.db').forEach((b, i) => b.classList.toggle('f', i === BP.det.f));
      return;
    }
    if (BP.scr === 'cfg') {
      if (k === 'up') cfgMove(-1);
      else if (k === 'down') cfgMove(1);
      else if (k === 'a') cfgPress();
      else if (k === 'left') cfgPress(-1);
      else if (k === 'right') cfgPress(1);
    }
    if (BP.scr === 'dev') {
      const L = bq('#bdl');
      if (k === 'down' || k === 'sdown') L.scrollBy({ top: 120, behavior: 'smooth' });
      else if (k === 'up' || k === 'sup') L.scrollBy({ top: -120, behavior: 'smooth' });
      else if (k === 'a') devLoad(true);
      return;
    }
    if (BP.scr === 'edit') {
      if (k === 'up') edMove(-1);
      else if (k === 'down') edMove(1);
      else if (k === 'a') edPress(0);
      else if (k === 'left') edPress(-1);
      else if (k === 'right') edPress(1);
    }
    if (BP.scr === 'srch') {
      const S2 = BP.srch,
        c = gridCols(bq('#srg'));
      if (k === 'left') srchSel(S2.idx - 1);
      else if (k === 'right') srchSel(S2.idx + 1);
      else if (k === 'down') srchSel(S2.idx + c);
      else if (k === 'up') {
        if (S2.idx < c) srchKb();
        else srchSel(S2.idx - c);
      } else if (k === 'a') {
        const g = curGame();
        g && detOpen(g);
      }
    }
  }
  const BPMAP = {
    dpadUp: 'up',
    dpadDown: 'down',
    dpadLeft: 'left',
    dpadRight: 'right',
    lsUp: 'up',
    lsDown: 'down',
    lsLeft: 'left',
    lsRight: 'right',
    south: 'a',
    east: 'b',
    west: 'x',
    north: 'y',
    leftShoulder: 'lb',
    rightShoulder: 'rb',
    lt: 'lt',
    rt: 'rt',
    start: 'start',
    back: 'back',
    guide: 'guide',
    rsUp: 'sup',
    rsDown: 'sdown',
    rightStick: 'r3',
    leftStick: 'l3'
  };
  const REP = {},
    RPT = new Set(['up', 'down', 'left', 'right', 'sup', 'sdown', 'lt', 'rt']);
  function padDown(k) {
    (BP.on ? bpIn : deskIn)(k);
    if (!RPT.has(k)) return;
    clearTimeout(REP[k]);
    let n = 0;
    const slow = k === 'lt' || k === 'rt';
    const r = () => {
      n++;
      HOLD = true;
      (BP.on ? bpIn : deskIn)(k);
      REP[k] = setTimeout(r, slow ? 200 : Math.max(55, 110 - n * 6));
    };
    REP[k] = setTimeout(r, slow ? 340 : 300);
  }
  function padUp(k) {
    clearTimeout(REP[k]);
    delete REP[k];
    if (!Object.keys(REP).length) HOLD = false;
  }

  // ---- controle no modo normal (sem prompts na tela): move o foco entre os elementos da tela ----
  const DSEL = 'button,a[href],input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"]),.card[data-id],.lr[data-lid]';
  function deskRoot() {
    const m = document.getElementById('gcm');
    if (m && !m.hidden) return m;
    const ds = [...document.querySelectorAll('dialog[open]')];
    return ds[ds.length - 1] || document.body;
  }
  function deskCands() {
    const R = deskRoot();
    return [...R.querySelectorAll(DSEL)].filter(e => {
      if (e.disabled || e.closest('#bp,[hidden],[inert]')) return false;
      if (e.checkVisibility && !e.checkVisibility({ checkVisibilityCSS: true })) return false;
      const r = e.getBoundingClientRect();
      return r.width > 3 && r.height > 3;
    });
  }
  let DLAST = null,
    DPF = null,
    DHOV = false;
  // o foco do controle usa o mesmo visual do mouse: copia as regras :hover para a classe .pf
  function deskHover() {
    if (DHOV) return;
    DHOV = true;
    const out = [];
    const walk = (rules, wrap) => {
      for (const r of rules) {
        try {
          if (r.selectorText && r.selectorText.includes(':hover')) {
            const sel = r.selectorText
              .split(',')
              .filter(x => x.includes(':hover'))
              .map(x => x.trim().replace(/:hover/g, '.pf'))
              .join(',');
            if (sel) out.push(wrap(sel + '{' + r.style.cssText + '}'));
          } else if (r.cssRules && r.conditionText != null) {
            const c =
              r.constructor.name === 'CSSMediaRule'
                ? '@media ' + r.conditionText
                : r.constructor.name === 'CSSSupportsRule'
                  ? '@supports ' + r.conditionText
                  : r.constructor.name === 'CSSContainerRule'
                    ? '@container ' + (r.containerName ? r.containerName + ' ' : '') + r.conditionText
                    : null;
            if (c) walk(r.cssRules, x => wrap(c + '{' + x + '}'));
          }
        } catch {}
      }
    };
    for (const sh of document.styleSheets) {
      try {
        walk(sh.cssRules, x => x);
      } catch {}
    }
    const st = document.createElement('style');
    st.id = 'padhov';
    st.textContent = out.join('\n');
    document.head.appendChild(st);
  }
  function deskFocus(e) {
    if (!e) return;
    deskHover();
    if (DPF && DPF !== e) DPF.classList.remove('pf');
    DPF = e;
    e.classList.add('pf');
    if (e.matches('.card,.lr') || !e.closest('#gcm,dialog')) DLAST = e;
    if (!/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !e.hasAttribute('tabindex')) e.tabIndex = -1;
    document.body.classList.add('padnav');
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }
  function deskMove(dir) {
    const C = deskCands();
    if (!C.length) return;
    let cur = document.activeElement;
    if (!cur || cur === document.body || !C.includes(cur)) {
      deskFocus(DLAST && DLAST.isConnected && C.includes(DLAST) ? DLAST : C.find(e => e.matches('.card,.lr')) || C[0]);
      return;
    }
    const a = cur.getBoundingClientRect(),
      H = dir === 'left' || dir === 'right',
      sg = dir === 'right' || dir === 'down' ? 1 : -1;
    let best = null,
      bs = Infinity;
    for (const e of C) {
      if (e === cur || cur.contains(e) || e.contains(cur)) continue;
      const b = e.getBoundingClientRect();
      const gap = H ? (sg > 0 ? b.left - a.right : a.left - b.right) : sg > 0 ? b.top - a.bottom : a.top - b.bottom,
        cen = H ? (b.left + b.width / 2 - (a.left + a.width / 2)) * sg : (b.top + b.height / 2 - (a.top + a.height / 2)) * sg;
      if (cen <= 2 || gap < -Math.min(H ? a.width : a.height, H ? b.width : b.height) * 0.5) continue;
      const ov = H ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : Math.min(a.right, b.right) - Math.max(a.left, b.left),
        cross = ov > 0 ? 0 : -ov;
      const sc = Math.max(0, gap) + cross * 3;
      if (sc < bs) {
        bs = sc;
        best = e;
      }
    }
    if (best) deskFocus(best);
    else {
      const sc = deskScroller(cur);
      if (sc && !H) sc.scrollBy({ top: sg * sc.clientHeight * 0.6, behavior: 'smooth' });
    }
  }
  function deskScroller(e) {
    for (let x = e && e.parentElement; x; x = x.parentElement) {
      const s = getComputedStyle(x);
      if (/(auto|scroll)/.test(s.overflowY) && x.scrollHeight > x.clientHeight + 2) return x;
    }
    return document.getElementById('grid');
  }
  function deskIn(k) {
    if (!document.hasFocus()) return;
    const el = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    if (k === 'up' || k === 'down' || k === 'left' || k === 'right') {
      if (el && el.matches('input[type=range]') && (k === 'left' || k === 'right')) {
        const st = +el.step || 1;
        el.value = +el.value + (k === 'right' ? st : -st);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
      deskMove(k);
      return;
    }
    if (k === 'a') {
      if (!el) {
        deskMove('down');
        return;
      }
      if (el.matches('select')) {
        const n = el.options.length;
        if (n) {
          el.selectedIndex = (el.selectedIndex + 1) % n;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return;
      }
      if (el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]),textarea')) {
        el.select && el.select();
        return;
      }
      el.click();
      setTimeout(() => {
        const C = deskCands();
        if (!C.includes(document.activeElement)) {
          const m = document.getElementById('gcm');
          const R = deskRoot();
          if (R !== document.body) deskFocus(C[0]);
        }
      }, 80);
      return;
    }
    if (k === 'b') {
      const m = document.getElementById('gcm');
      if (m && !m.hidden) {
        document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        if (DLAST && DLAST.isConnected) deskFocus(DLAST);
        return;
      }
      const ds = [...document.querySelectorAll('dialog[open]')],
        d = ds[ds.length - 1];
      if (d) {
        const ev = new Event('cancel', { cancelable: true });
        if (d.dispatchEvent(ev)) d.close();
        return;
      }
      (el || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
      return;
    }
    if (k === 'start' || k === 'x') {
      const c = el && el.closest('.card[data-id],.lr[data-lid]');
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.dispatchEvent(
        new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })
      );
      setTimeout(() => {
        const m = document.getElementById('gcm');
        if (m && !m.hidden) deskFocus(m.querySelector('button'));
      }, 30);
      return;
    }
    if (k === 'y') {
      const c = el && el.closest('.card[data-id],.lr[data-lid]');
      if (c && window.openG) openG(c.dataset.id || c.dataset.lid);
      return;
    }
    if (k === 'lb' || k === 'rb') {
      const L = [...document.querySelectorAll('#side .it')].filter(e => e.offsetParent);
      if (!L.length) return;
      const i = L.findIndex(e => e.classList.contains('on')),
        n = L[(Math.max(0, i) + (k === 'rb' ? 1 : -1) + L.length) % L.length];
      n.click();
      return;
    }
    if (k === 'lt' || k === 'rt' || k === 'sup' || k === 'sdown') {
      const sc = deskScroller(el) || document.getElementById('grid');
      if (sc)
        sc.scrollBy({ top: (k === 'rt' || k === 'sdown' ? 1 : -1) * (k.length === 2 ? sc.clientHeight * 0.85 : 220), behavior: 'smooth' });
      return;
    }
  }
  let DMX = null;
  document.addEventListener(
    'mousemove',
    e => {
      const p = [e.screenX, e.screenY],
        q = DMX;
      DMX = p;
      if (!document.body.classList.contains('padnav')) return;
      if (!q || Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 6) return;
      document.body.classList.remove('padnav');
      if (DPF) {
        DPF.classList.remove('pf');
        DPF = null;
      }
    },
    { passive: true }
  );
  function bpPad(m) {
    if (m.t === 'bp_exit') {
      if (BP.on) {
        if (INTRO) introEnd(true);
        bpSet(false);
      }
      return;
    }
    if (window.PADREC && (m.t === 'down' || m.t === 'up')) return;
    if (m.t === 'conn') {
      BP.pads[m.id] = { name: m.name, type: m.type, power: m.power };
      batRender();
      bpStyleFrom(m);
      if (BP.on) bpToast('Controle conectado: ' + (m.name || ''));
      return;
    }
    if (m.t === 'disc') {
      delete BP.pads[m.id];
      batRender();
      if (BP.on) bpToast('Controle desconectado');
      return;
    }
    if (m.t === 'pow') {
      if (BP.pads[m.id]) {
        BP.pads[m.id].power = m.power;
        batRender();
      }
      return;
    }
    const k = BPMAP[m.b];
    if (!k) return;
    if (m.t === 'down') {
      bpStyleFrom(m);
      bpEl.classList.add('nocur');
      if (k === 'guide' && !BP.on && !(document.getElementById('c') && document.getElementById('c').open)) {
        bpSet(true);
        return;
      }
      if (!BP.on && window.rgIntroOn && rgIntroOn()) {
        if (k === 'a' || k === 'b' || k === 'start') introEnd();
        return;
      }
      padDown(k);
    } else if (m.t === 'up') padUp(k);
  }
  if (window.bridge && bridge.onPad) bridge.onPad(bpPad);
  bpEl.addEventListener('mousemove', () => bpEl.classList.remove('nocur'));
  const BPK = {
    m: 'r3',
    M: 'r3',
    h: 'l3',
    H: 'l3',
    f: 'x',
    F: 'x',
    r: 'y',
    R: 'y',
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    Enter: 'a',
    Escape: 'b',
    Backspace: 'b',
    q: 'lb',
    Q: 'lb',
    e: 'rb',
    E: 'rb',
    o: 'start',
    O: 'start',
    PageUp: 'lt',
    PageDown: 'rt',
    Home: 'guide',
    Tab: 'guide'
  };
  document.addEventListener(
    'keydown',
    e => {
      if (INTRO) {
        if (!e.repeat && performance.now() - INTRO.t0 > 250 && !/^(Shift|Control|Alt|Meta)$/.test(e.key)) introEnd();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (window.accMatch ? accMatch(e, (S.keys && S.keys.bp) || 'F11') : e.key === 'F11') {
        e.preventDefault();
        e.stopPropagation();
        bpSet(!BP.on);
        return;
      }
      if (!BP.on) return;
      e.stopPropagation();
      if (BP.kb && !e.ctrlKey && !e.altKey) {
        // teclado fisico tambem digita
        if (e.key.length === 1) {
          e.preventDefault();
          BP.kb.v += e.key;
          kbRender();
          BP.kb.live && BP.kb.live(BP.kb.v);
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          kbKey('⌫');
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          kbKey('OK');
          return;
        }
      }
      if (BP.kb && e.ctrlKey && (e.key === 'v' || e.key === 'V')) {
        e.preventDefault();
        kbKey('Colar');
        return;
      }
      const k = BPK[e.key];
      if (!k) return;
      e.preventDefault();
      HOLD = e.repeat;
      if (BP.style !== 'kb') {
        BP.style = 'kb';
        bpClass();
        bpFoot();
      }
      bpIn(k);
    },
    true
  );
  // mouse
  bpEl.addEventListener('click', e => {
    const fk0 = e.target.closest('[data-fk]');
    if (fk0 && fk0.dataset.fk) {
      bpIn(fk0.dataset.fk);
      return;
    }
    const kk = e.target.closest('[data-kr]');
    if (kk && BP.kb) {
      BP.kb.r = +kk.dataset.kr;
      BP.kb.c = +kk.dataset.kc;
      kbKey(KBL[BP.kb.lay][BP.kb.r][BP.kb.c]);
      return;
    }
    if (BP.kb) {
      if (e.target.id === 'bpkb') kbClose();
      return;
    }
    const wk = e.target.closest('[data-wk]');
    if (wk && BP.ov && BP.ov.type === 'wvo') {
      const o = BP.ov,
        F = wvoF(o),
        i = F.findIndex(x => x.k === wk.dataset.wk && ((x.k !== 'it' && x.k !== 'mv') || x.j === +wk.dataset.wj));
      if (i >= 0) {
        const same = o.f === i;
        o.f = i;
        if ((F[i].k === 'it' || F[i].k === 'mv') && !same) ovRender();
        else wvoIn(o, 'a');
      }
      return;
    }
    const mk = e.target.closest('[data-mk]');
    if (mk && BP.ov && BP.ov.type === 'mus') {
      const o = BP.ov,
        F = musF(o),
        i = F.findIndex(x => x.k === mk.dataset.mk && (x.k !== 'it' || x.j === +mk.dataset.mj));
      if (i >= 0) {
        const same = o.f === i;
        o.f = i;
        if (F[i].k === 'vg' || F[i].k === 'vm' || (F[i].k === 'it' && !same)) ovRender();
        else musIn(o, 'a');
      }
      return;
    }
    const oi = e.target.closest('[data-oi]');
    if (oi && BP.ov) {
      BP.ov.i = +oi.dataset.oi;
      if (BP.ov.type === 'ico') {
        colIcoSet(BP.ov);
        return;
      }
      if (BP.ov.type === 'grid') {
        ovRender();
        bpCovApply(BP.ov);
      } else ovIn('a');
      return;
    }
    if (BP.ov) {
      if (e.target.id === 'bpov') ovClose();
      return;
    }
    const si = e.target.closest('[data-si]');
    if (si) {
      BP.side.i = +si.dataset.si;
      sideIn('a');
      return;
    }
    if (BP.side.open) {
      if (!e.target.closest('#bpside')) sideToggle(false);
      return;
    }
    const lt = e.target.closest('[data-lt]');
    if (lt) {
      BP.lib.open = null;
      BP.lib.tab = +lt.dataset.lt;
      libRender(true);
      return;
    }
    const t = e.target.closest('[data-bi]');
    if (t) {
      const i = +t.dataset.bi;
      if (BP.scr === 'home') {
        if (i === BP.home.idx) bpIn('a');
        else homeSel(i);
      } else if (BP.scr === 'lib') {
        if (i === BP.lib.idx) bpIn('a');
        else libSel(i);
      }
      return;
    }
    const db = e.target.closest('[data-db]');
    if (db) {
      BP.det.f = +db.dataset.db;
      detPress();
      return;
    }
    const ci = e.target.closest('[data-ci]');
    if (ci) {
      BP.cfg.i = +ci.dataset.ci;
      cfgRender();
      cfgPress();
      return;
    }
    const ei = e.target.closest('[data-ei]');
    if (ei) {
      BP.ed.i = +ei.dataset.ei;
      edRender();
      edPress(0);
      return;
    }
    const df = e.target.closest('[data-df]');
    if (df && BP.ov) {
      BP.ov.f = +df.dataset.df;
      ovRender();
      return;
    }
    if (e.target.closest('#bpsr') || (e.target.closest('#bpsb') && BP.scr !== 'srch')) {
      srchOpen();
      return;
    }
    if (e.target.closest('#bpsb') && BP.scr === 'srch') {
      srchKb();
      return;
    }
    const fk = e.target.closest('[data-fk]');
    if (fk && fk.dataset.fk) {
      bpIn(fk.dataset.fk);
      return;
    }
  });
  // mouse: passar por cima ja seleciona (sem rolar a tela)
  let MMX = -1,
    MMY = -1,
    EDT = 0,
    EDD = 0;
  function edgeStop() {
    clearInterval(EDT);
    EDT = 0;
    EDD = 0;
  }
  function edgeCheck(x, y) {
    const d =
      BP.on && BP.scr === 'home' && !BP.ov && !BP.kb && !BP.side.open && y > innerHeight * 0.55
        ? x > innerWidth * 0.95
          ? 1
          : x < innerWidth * 0.03
            ? -1
            : 0
        : 0;
    if (d === EDD) return;
    edgeStop();
    if (!d) return;
    EDD = d;
    const st = () => {
      const H = BP.home;
      if ((d > 0 && H.idx >= H.list.length - 1) || (d < 0 && H.idx <= 0)) {
        edgeStop();
        return;
      }
      homeSel(H.idx + d, false, true);
    };
    st();
    EDT = setInterval(st, 320);
  }
  bpEl.addEventListener('mouseleave', edgeStop);
  bpEl.addEventListener('mousemove', e => {
    if (e.clientX === MMX && e.clientY === MMY) return;
    MMX = e.clientX;
    MMY = e.clientY;
    if (!BP.on) return;
    if (BP.style !== 'kb') {
      BP.style = 'kb';
      bpClass();
      bpFoot();
      if (BP.ov) ovRender();
      if (BP.kb) kbRender();
      if (BP.scr === 'det') detRender();
    }
    edgeCheck(e.clientX, e.clientY);
    if (EDD) return;
    if (BP.ov || BP.kb) return;
    const si = e.target.closest('[data-si]');
    if (si && BP.side.open) {
      const i = +si.dataset.si;
      if (i !== BP.side.i) {
        BP.side.i = i;
        sideRender();
      }
      return;
    }
    if (BP.side.open) return;
    const t = e.target.closest('[data-bi]');
    if (t) {
      const i = +t.dataset.bi;
      BP.topF = false;
      topUi();
      if ((BP.scr === 'home' && i !== BP.home.idx) || (BP.scr === 'lib' && i !== BP.lib.idx) || (BP.scr === 'srch' && i !== BP.srch.idx))
        snd('move');
      if (BP.scr === 'home' && i !== BP.home.idx) homeSel(i, false, true);
      else if (BP.scr === 'lib' && i !== BP.lib.idx) libSel(i, false, true);
      else if (BP.scr === 'srch' && i !== BP.srch.idx) srchSel(i, false, true);
      return;
    }
    const db = e.target.closest('[data-db]');
    if (db && +db.dataset.db !== BP.det.f) {
      BP.det.f = +db.dataset.db;
      bpEl.querySelectorAll('.db').forEach((b, i) => b.classList.toggle('f', i === BP.det.f));
      return;
    }
    const ci = e.target.closest('[data-ci]');
    if (ci && +ci.dataset.ci !== BP.cfg.i) {
      BP.cfg.i = +ci.dataset.ci;
      bpEl.querySelectorAll('#bcl .bc-r').forEach(r => r.classList.toggle('f', r === ci));
      return;
    }
    const ei = e.target.closest('[data-ei]');
    if (ei && +ei.dataset.ei !== BP.ed.i) {
      BP.ed.i = +ei.dataset.ei;
      bpEl.querySelectorAll('#bel .bc-r').forEach(r => r.classList.toggle('f', r === ei));
    }
  });
  bpEl.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (!BP.on || BP.ov || BP.kb) return;
    const t = e.target.closest('[data-bi]');
    if (t && !t.classList.contains('bmore') && !t.classList.contains('bcol')) {
      const i = +t.dataset.bi;
      if (BP.scr === 'home') homeSel(i, false, true);
      else if (BP.scr === 'lib') libSel(i, false, true);
      else if (BP.scr === 'srch') srchSel(i, false, true);
      bpOpts();
      return;
    }
    bpIn('guide');
  });
  bpEl.addEventListener(
    'wheel',
    e => {
      if (BP.ov || BP.kb || BP.side.open) return;
      if (BP.scr === 'home' && BP.topF) {
        BP.topF = false;
        topUi();
      }
      if (BP.scr === 'home') {
        e.preventDefault();
        homeSel(BP.home.idx + (e.deltaY > 0 || e.deltaX > 0 ? 1 : -1));
      }
    },
    { passive: false }
  );

  // ---- reserva: Gamepad API do navegador, se o SDL nao carregar ----
  (function () {
    const NAMES = [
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
      'guide'
    ];
    const prev = {};
    let on = false;
    function loop() {
      if (!on) return;
      requestAnimationFrame(loop);
      if (!document.hasFocus()) return;
      for (const gp of navigator.getGamepads ? navigator.getGamepads() : []) {
        if (!gp || gp.mapping !== 'standard') continue;
        const st = {};
        NAMES.forEach((n, i) => {
          const b = gp.buttons[i];
          st[n] = !!(b && (b.pressed || b.value > 0.55));
        });
        const [x, y] = gp.axes;
        st.lsLeft = x < -0.55;
        st.lsRight = x > 0.55;
        st.lsUp = y < -0.55;
        st.lsDown = y > 0.55;
        st.rsUp = gp.axes[3] < -0.55;
        st.rsDown = gp.axes[3] > 0.55;
        const p = prev[gp.index] || {},
          type = /09cc|05c4|dualshock|wireless controller/i.test(gp.id)
            ? 'ps4'
            : /054c|dualsense|playstation/i.test(gp.id)
              ? 'ps5'
              : /057e|nintendo|pro controller/i.test(gp.id)
                ? 'nintendo'
                : 'xbox';
        for (const n in st) if (st[n] !== !!p[n]) bpPad({ t: st[n] ? 'down' : 'up', b: n, type });
        prev[gp.index] = st;
      }
    }
    setTimeout(async () => {
      try {
        const r = await api('pad_info');
        BP.padOk = !!r.ok;
        for (const p of r.pads || []) BP.pads[p.id] = p;
        batRender();
      } catch {
        BP.padOk = false;
      }
      if (!BP.padOk) {
        on = true;
        requestAnimationFrame(loop);
      }
    }, 2500);
  })();
  bpZoom();
  bpEl.classList.toggle('sqm', BP.sq);
  window.bpSet = bpSet;
})();
