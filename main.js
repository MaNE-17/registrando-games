const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  Tray,
  Menu,
  nativeImage,
  shell,
  utilityProcess,
  globalShortcut,
  desktopCapturer,
  screen,
  safeStorage
} = require('electron');
const { pathToFileURL } = require('url');
const path = require('path'),
  fs = require('fs'),
  cp = require('child_process'),
  crypto = require('crypto');
const LCH = require('./launchers'),
  STL = require('./steamlib');
process.env.RG_DIAG = '';
app.whenReady().then(() => {
  process.env.RG_DIAG = path.join(app.getPath('userData'), 'epic-diagnostico.txt');
});

// ---------- Pastas ----------
// Tudo fica em uma pasta so:  ...\Registrando Games\Programa (app)  e  ...\Registrando Games\Dados (jogos, capas, preferencias)
const DATA_DIR = (() => {
  if (process.env.RG_DADOS) return process.env.RG_DADOS;
  if (!app.isPackaged) return path.join(app.getPath('appData'), 'registrando-games-dev');
  const dir = path.dirname(process.execPath);
  if (path.basename(dir).toLowerCase() === 'programa') return path.join(dir, '..', 'Dados');
  return path.join(process.env.LOCALAPPDATA || app.getPath('appData'), 'Registrando Games', 'Dados');
})();
const OLD_DIR = process.env.RG_ANTIGO || path.join(app.getPath('appData'), 'backlog-de-jogos');
// Primeira abertura: traz os dados do antigo "Backlog de Jogos" (a pasta antiga fica intacta, como backup)
(function migrate() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(path.join(DATA_DIR, 'backlog_data.json')) || !fs.existsSync(path.join(OLD_DIR, 'backlog_data.json'))) return;
    const skip = new Set([
      'Cache',
      'Code Cache',
      'GPUCache',
      'DawnCache',
      'DawnGraphiteCache',
      'DawnWebGPUCache',
      'blob_storage',
      'Crashpad',
      'Network',
      'lockfile',
      'SingletonLock',
      'SingletonCookie',
      'SingletonSocket'
    ]);
    for (const n of fs.readdirSync(OLD_DIR)) {
      if (skip.has(n)) continue;
      try {
        fs.cpSync(path.join(OLD_DIR, n), path.join(DATA_DIR, n), { recursive: true, force: false });
      } catch {}
    }
  } catch {}
})();
app.setPath('userData', DATA_DIR);
app.setAppUserModelId('com.local.registrandogames');

let wpWin = null,
  wpGame = null;
let stopRefresh = false,
  refreshing = false,
  win,
  tray,
  quitting = false,
  msg = '',
  busy = false,
  tick = 0;
let data = { games: [], config: {}, lists: [] };

// ---------- Atualizacao pelo GitHub (Releases) ----------
const GH_REPO_PADRAO = 'MaNE-17/registrando-games';
const ghRepo = () =>
  (data.config.ghRepo || GH_REPO_PADRAO)
    .replace(/^https?:\/\/github\.com\//, '')
    .replace(/\.git$/, '')
    .replace(/\/+$/, '');
const ghHead = accept => ({
  Accept: accept || 'application/vnd.github+json',
  'User-Agent': 'RegistrandoGames',
  ...(data.config.gh ? { Authorization: 'Bearer ' + data.config.gh } : {})
});
const verNum = v =>
  String(v || '')
    .replace(/^v/i, '')
    .split('.')
    .map(n => parseInt(n, 10) || 0);
const verGt = (a, b) => {
  const x = verNum(a),
    y = verNum(b);
  for (let i = 0; i < 3; i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  }
  return false;
};
let updInfo = null;
async function updCheck() {
  const r = await fetch(`https://api.github.com/repos/${ghRepo()}/releases/latest`, { headers: ghHead() });
  if (r.status === 404)
    return {
      ok: false,
      msg: data.config.gh ? 'Nenhuma versão publicada ainda (ou o token não tem acesso ao repositório).' : 'Nenhuma versão publicada ainda.'
    };
  if (r.status === 401 || r.status === 403) return { ok: false, msg: 'O GitHub recusou o token. Confira se ele está certo e não expirou.' };
  if (!r.ok) return { ok: false, msg: 'Erro ao consultar o GitHub (HTTP ' + r.status + ').' };
  const j = await r.json();
  const asset = (j.assets || []).find(a => /\.exe$/i.test(a.name));
  const tag = j.tag_name || '';
  updInfo = { tag, asset, notes: j.body || '' };
  if (!verGt(tag, app.getVersion()))
    return { ok: true, novo: false, msg: 'Você já está na versão mais recente (' + app.getVersion() + ').' };
  if (!asset) return { ok: false, msg: 'A versão ' + tag + ' não tem instalador (.exe) anexado.' };
  return { ok: true, novo: true, tag, notes: updInfo.notes, size: asset.size, msg: 'Nova versão disponível: ' + tag };
}
let UPD = { phase: '', got: 0, total: 0 },
  UPDNEW = null;
// aviso de versao nova: confere ao abrir e a cada 6 horas (se a opcao estiver ligada)
async function updWatch() {
  try {
    if (data.updNotify === false || UPD.phase) return;
    const c = await updCheck();
    if (c && c.ok && c.novo) {
      UPDNEW = { tag: c.tag, notes: c.notes || '' };
    } else if (c && c.ok) UPDNEW = null;
  } catch {}
}
async function updInstall() {
  if (UPD.phase === 'down') return { ok: false, msg: 'Já está baixando...' };
  if (!updInfo || !updInfo.asset) {
    const c = await updCheck();
    if (!c.novo) return c;
  }
  const a = updInfo.asset;
  UPD = { phase: 'down', got: 0, total: a.size || 0 };
  try {
    const url = `https://api.github.com/repos/${ghRepo()}/releases/assets/${a.id}`,
      opt = { headers: ghHead('application/octet-stream'), redirect: 'follow' };
    let r;
    try {
      r = await require('electron').net.fetch(url, opt);
    } catch {
      r = await fetch(url, opt);
    } // net.fetch usa a rede do Chromium (HTTP/2, proxy do sistema): bem mais rapido
    if (!r.ok) {
      UPD.phase = '';
      return { ok: false, msg: 'Falha ao baixar a atualização (HTTP ' + r.status + ').' };
    }
    const dir = path.join(app.getPath('temp'), 'RegistrandoGamesUpdate');
    fs.mkdirSync(dir, { recursive: true });
    const exe = path.join(dir, a.name.replace(/[^\w.\- ]/g, '_'));
    const ws = fs.createWriteStream(exe),
      rd = r.body.getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      UPD.got += value.length;
      if (!ws.write(value)) await new Promise(res => ws.once('drain', res));
    }
    await new Promise((res, rej) => {
      ws.on('error', rej);
      ws.end(res);
    });
    if (fs.statSync(exe).size !== a.size) {
      UPD.phase = '';
      return { ok: false, msg: 'Download incompleto. Tente de novo.' };
    }
    if (a.digest && /^sha256:[a-f0-9]{64}$/i.test(a.digest)) {
      const h = require('crypto').createHash('sha256').update(fs.readFileSync(exe)).digest('hex');
      if ('sha256:' + h !== a.digest.toLowerCase()) {
        try {
          fs.unlinkSync(exe);
        } catch {}
        UPD.phase = '';
        return { ok: false, msg: 'A atualização baixada não confere com a publicada (arquivo corrompido). Tente de novo.' };
      }
    }
    UPD.phase = 'inst';
    // instalador silencioso direto; ele fecha este app, instala e reabre (--force-run)
    cp.spawn(exe, ['/S', '--force-run'], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    setTimeout(() => {
      quitting = true;
      try {
        if (tray) {
          tray.destroy();
          tray = null;
        }
      } catch {}
      app.quit();
    }, 1200);
    return { ok: true, msg: 'Instalando... o programa vai fechar e abrir sozinho.' };
  } catch (e) {
    UPD.phase = '';
    return { ok: false, msg: 'Erro: ' + e.message };
  }
}
const running = new Set();
const U = p => path.join(app.getPath('userData'), p);
const COVERS = () => U('covers');
const now = () => Math.floor(Date.now() / 1000);
const rid = () => crypto.randomBytes(5).toString('hex');
const isDirP = p => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};
const parseArgs = s => {
  const o = [];
  String(s || '').replace(/"([^"]*)"|(\S+)/g, (_, a, b) => {
    o.push(a !== undefined ? a : b);
    return '';
  });
  return o;
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
// SteamID: aceita o SteamID64, o link do perfil (/profiles/... ou /id/...) ou o nome personalizado
async function steamId64(key, raw) {
  const s = String(raw || '')
    .trim()
    .replace(/\/+$/, '');
  let m = s.match(/(?:^|\/profiles\/)(7656\d{13})$/);
  if (m) return m[1];
  m = s.match(/\/id\/([^/?#]+)/);
  const vanity = m ? m[1] : /^[\w-]{2,32}$/.test(s) ? s : '';
  if (!vanity || !key) return '';
  const r = await J('https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?' + new URLSearchParams({ key, vanityurl: vanity }));
  return r && r.response && r.response.success === 1 ? String(r.response.steamid) : '';
}
async function steamTest(key, raw) {
  key = String(key || '').trim();
  const out = [];
  if (!/^[0-9A-Fa-f]{32}$/.test(key))
    return { ok: false, lines: ['✗ Chave da API: deve ter 32 caracteres (letras A–F e números). Confira se copiou inteira.'] };
  let id;
  try {
    id = await steamId64(key, raw);
  } catch (e) {
    return {
      ok: false,
      lines: [
        /40[13]/.test(e.message)
          ? '✗ Chave da API recusada pela Steam (inválida ou revogada).'
          : '✗ Não consegui falar com a Steam (' + e.message + '). Confira a internet.'
      ]
    };
  }
  if (!id)
    return {
      ok: false,
      lines: [
        '✗ SteamID: não reconheci. Use o SteamID64 (17 dígitos que começam com 7656), o link do seu perfil ou o nome personalizado do link.'
      ]
    };
  let pl;
  try {
    pl = ((await J('https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?' + new URLSearchParams({ key, steamids: id }))).response
      .players || [])[0];
  } catch (e) {
    return {
      ok: false,
      lines: [
        /40[13]/.test(e.message)
          ? '✗ Chave da API recusada pela Steam (inválida ou revogada).'
          : '✗ Não consegui falar com a Steam (' + e.message + ').'
      ]
    };
  }
  out.push('✓ Chave da API aceita pela Steam.');
  if (!pl) return { ok: false, lines: [...out, '✗ Nenhum perfil encontrado com esse SteamID.'] };
  out.push(`✓ Perfil encontrado: ${pl.personaname} (${id}).`);
  if (pl.communityvisibilitystate !== 3)
    out.push(
      '✗ O perfil está privado. Deixe o perfil e os detalhes dos jogos como Públicos (Steam → Perfil → Editar perfil → Privacidade).'
    );
  try {
    const r =
      (
        await J(
          'https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?' + new URLSearchParams({ key, steamid: id, include_appinfo: 0 })
        )
      ).response || {};
    if (typeof r.game_count !== 'number')
      out.push(
        '✗ A Steam não devolveu seus jogos: os "Detalhes dos jogos" do perfil estão privados. Mude para Público em Steam → Perfil → Editar perfil → Privacidade.'
      );
    else out.push(`✓ Biblioteca liberada: ${r.game_count} jogo(s).`);
  } catch (e) {
    out.push('✗ Erro ao ler a biblioteca (' + e.message + ').');
  }
  return { ok: !out.some(l => l.startsWith('✗')), id, lines: out };
}
// Relatorio para descobrir por que um PC nao achou jogos (sem chaves nem tokens)
async function diagReport() {
  const L = [],
    ex = p => {
      try {
        return fs.existsSync(p) ? 'existe' : 'não existe';
      } catch {
        return 'erro';
      }
    };
  const la = process.env.LOCALAPPDATA || '',
    pd = process.env.ProgramData || 'C:\\ProgramData',
    ad = process.env.APPDATA || '';
  L.push('Registrando Games ' + app.getVersion() + ' | Windows ' + require('os').release() + ' | ' + new Date().toISOString());
  L.push(
    'Pasta de dados: ' + DATA_DIR + ' | jogos: ' + data.games.length + ' | barra lateral: ' + JSON.stringify(data.sidePlats || 'padrão')
  );
  L.push(
    'Auto atualizar ao abrir: ' +
      (data.autoRefresh !== false) +
      ' | Steam API: chave ' +
      (data.config.key ? 'preenchida' : 'vazia') +
      ', SteamID ' +
      (data.config.steamid ? 'preenchido' : 'vazio')
  );
  L.push('', '== Pastas dos launchers');
  for (const [n, p] of [
    ['GOG Galaxy', path.join(pd, 'GOG.com', 'Galaxy', 'storage', 'galaxy-2.0.db')],
    ['Epic (novo)', path.join(la, 'com.epicgames.eglv2')],
    ['Epic (antigo)', path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests')],
    ['Ubisoft cache', path.join(la, 'Ubisoft Game Launcher', 'cache')],
    ['EA ProgramData', path.join(pd, 'EA Desktop')],
    ['EA conta', path.join(la, 'Electronic Arts', 'EA Desktop')],
    ['Battle.net logs', path.join(la, 'Battle.net', 'Logs')],
    ['Battle.net cache', path.join(la, 'Battle.net', 'Cache')],
    ['Amazon Games', path.join(la, 'Amazon Games', 'Data', 'Games', 'Sql')]
  ])
    L.push(n + ': ' + ex(p) + '  (' + p + ')');
  L.push('', '== Steam');
  try {
    await scanSteam();
    L.push(
      'Pasta da Steam: ' +
        steamRoot +
        ' (' +
        (fs.existsSync(steamRoot) ? 'existe' : 'não existe') +
        ') | instalados lidos: ' +
        steamNames.size
    );
  } catch (e) {
    L.push('Steam: erro ' + e.message);
  }
  try {
    steamExeFill();
    L.push('Pasta/.exe dos instalados: ' + steamExeInfo + ' | pastas lidas: ' + steamDirs.size);
  } catch (e) {
    L.push('Pasta/.exe: ERRO ' + e.message);
  }
  try {
    const r = STL.steamOwnedLocal(steamRoot);
    L.push('Biblioteca pelo cache local: ' + (r.why || r.games.length + ' jogo(s), ' + r.packages + ' licença(s)'));
  } catch (e) {
    L.push('Biblioteca pelo cache local: ERRO ' + e.message);
  }
  L.push('', '== Busca nos launchers');
  for (const n of LCH.NAMES) {
    const t0 = Date.now();
    try {
      const r = await LCH.scanAll([n]),
        f = r[n] || [];
      L.push(
        `${n}: ${f.length} jogo(s), ${f.filter(x => x.installed !== false).length} instalado(s), ${Date.now() - t0} ms` +
          (f.err || r[n + '_err'] ? ' | aviso: ' + (f.err || r[n + '_err']) : '')
      );
    } catch (e) {
      L.push(`${n}: ERRO ${e.message} (${Date.now() - t0} ms)`);
    }
  }
  L.push('', '== Última mensagem do app', msg || '(nenhuma)');
  const file = path.join(app.getPath('desktop'), 'registrando-games-diagnostico.txt');
  fs.writeFileSync(file, L.join('\r\n'), 'utf8');
  return file;
}
const J = async u => {
  const r = await fetch(u);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
};
const find = id => data.games.find(x => x.id === id);
function load() {
  try {
    data = { ...data, ...JSON.parse(fs.readFileSync(U('backlog_data.json'), 'utf8')) };
  } catch {}
  data.lists = data.lists || [];
  data.config = data.config || {};
  for (const k of SECRETS) if (data.config[k]) data.config[k] = secDec(data.config[k]);
  // Barra lateral: instalacao nova comeca sem launchers (eles entram quando algum jogo for encontrado).
  // Uma vez so: tira os launchers padrao que nunca tiveram jogo.
  if (!data.sideMig1) {
    if (data.sidePlats === undefined) data.sidePlats = data.games.length ? [...LCH.SIDE_DEF] : [];
    const has = new Set(data.games.map(g => String(g.platform || '').toLowerCase()));
    data.sidePlats = data.sidePlats.filter(n => has.has(n.toLowerCase()));
    data.sideMig1 = 1;
  }
  data.sideOff = data.sideOff || [];
  // v1.32: Backlog deixa de ser o padrao (vira em branco) e Catalogar sai do app. Roda uma vez so.
  if (!data.plMig1321) {
    data.plMig1321 = 1;
    data.plHidden = [];
  } // o X do editor escondia plataformas sem querer: volta todas
  if (!data.padMig151) {
    data.padMig151 = 1; // sobreposicao passou a abrir no botao Home do controle
    const k = data.padKeys || {};
    if (JSON.stringify(k.ovl) === JSON.stringify(['rightStick', 'back'])) delete k.ovl;
    data.padKeys = k;
  }
  if (!data.padMig1371) {
    data.padMig1371 = 1;
    const k = data.padKeys || {},
      eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (eq(k.ovl, ['leftStick', 'start'])) delete k.ovl;
    if (eq(k.shot, ['leftStick', 'rightShoulder'])) delete k.shot;
    data.padKeys = k;
  }
  if (!data.keyMig138) {
    data.keyMig138 = 1;
    const k = data.keys || {};
    if (!k.shot || k.shot === 'F1') k.shot = 'F9';
    if (!k.ovl || k.ovl === 'Shift+F1') k.ovl = 'F10';
    data.keys = { ...k };
  }
  try {
    grpSync();
  } catch {}
  delete data.padPin; // bloco de notas fixado foi removido
  if (!data.keyMig135) {
    data.keyMig135 = 1;
    const k = data.keys || {};
    if (!k.shot || k.shot === 'F12') k.shot = 'F1';
    if (!k.ovl || k.ovl === 'Shift+Tab') k.ovl = 'Shift+F1';
    data.keys = { ...k };
  }
  if (!data.stMig132) {
    data.stMig132 = 1;
    for (const g of data.games || []) {
      if (g.status === 'Backlog') g.status = '';
      if (g.cat) delete g.cat;
    }
  }
  if (!data.manMig1) {
    data.manMig1 = 1;
    for (const g of data.games || [])
      if (g.manual_s > 0) {
        g.tracked_s = (g.tracked_s || 0) + g.manual_s;
        g.manual_s = 0;
      }
  }
  if (!data.scoreMig1) {
    data.scoreMig1 = 1;
    for (const g of data.games || []) {
      if (g.rating > 0 && g.score == null) g.score = Math.min(10, g.rating * 2);
      delete g.rating;
      delete g.meta;
      delete g.meta_url;
    }
  }
  try {
    emuMigrate();
  } catch {}
  if (!data.clearLP1) {
    data.clearLP1 = 1;
    for (const g of data.games || []) g.last_played = 0;
  }
  if (!data.fixRomTrack) {
    data.fixRomTrack = 1;
    for (const g of data.games || [])
      if (g.rom) {
        g.last_played = 0;
        g.tracked_s = 0;
        if (g.status === 'Jogando') g.status = '';
      }
  }
  for (const g of data.games) if (!g.info4 && g.info3 && g.released) g.info4 = true;
}
// chaves (Steam API, SteamGridDB, token do GitHub) ficam criptografadas no arquivo com o cofre do Windows (so este usuário deste PC consegue ler)
const SECRETS = new Set(['key', 'sgdb', 'gh']);
const encOk = () => {
  try {
    return safeStorage.isEncryptionAvailable();
  } catch {
    return false;
  }
};
function secEnc(v) {
  if (!v || typeof v !== 'string' || !encOk()) return v;
  try {
    return 'enc1:' + safeStorage.encryptString(v).toString('base64');
  } catch {
    return v;
  }
}
function secDec(v) {
  if (typeof v !== 'string' || !v.startsWith('enc1:')) return v;
  try {
    return safeStorage.decryptString(Buffer.from(v.slice(5), 'base64'));
  } catch {
    return '';
  }
}
function save() {
  const f = U('backlog_data.json');
  const cfg = data.config || {};
  fs.writeFileSync(
    f + '.tmp',
    JSON.stringify(
      data,
      function (k, v) {
        return this === cfg && SECRETS.has(k) ? secEnc(v) : v;
      },
      1
    )
  );
  fs.renameSync(f + '.tmp', f);
}
const rmLogo = g => {
  if (g.logo)
    try {
      fs.unlinkSync(path.join(COVERS(), g.logo));
    } catch {}
  g.logo = '';
};
const rmWall = g => {
  if (g.wall)
    try {
      fs.unlinkSync(path.join(COVERS(), g.wall));
    } catch {}
  g.wall = '';
  delete g.wallLib;
};
const MUSDIR = () => U('musicas');
const rmBgm = g => {
  if (g.bgm) {
    if (!data.games.some(x => x !== g && x.bgm === g.bgm))
      try {
        const f = path.join(MUSDIR(), g.bgm);
        fs.unlinkSync(f);
        const d = path.dirname(f);
        if (d !== MUSDIR() && !fs.readdirSync(d).length) fs.rmdirSync(d);
      } catch {}
  }
  delete g.bgm;
  delete g.bgmName;
  delete g.bgmVid;
};
// nome legivel na pasta de musicas: "Jogo - Titulo.ext" (sem caracteres que quebram caminho/URL)
// musicas ficam numa pasta por jogo: Dados\musicas\<Jogo>\<Titulo>.ext  (g.bgm = "Jogo/Titulo.ext")
const bgmCl = t =>
  String(t || '')
    .replace(/[<>:"/\\|?*#%&{}\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '')
    .slice(0, 80);
const bgmFile = (g, title, ext) => {
  const dir = bgmCl(g.name) || 'Jogo';
  fs.mkdirSync(path.join(MUSDIR(), dir), { recursive: true });
  const base = bgmCl(title) || 'Música';
  let n = base + ext,
    i = 2;
  while (fs.existsSync(path.join(MUSDIR(), dir, n))) n = `${base} (${i++})${ext}`;
  return dir + '/' + n;
};
function bgmMig() {
  let ch = false;
  for (const g of data.games || [])
    if (g.bgm) {
      try {
        const a = path.join(COVERS(), g.bgm),
          b = path.join(MUSDIR(), g.bgm);
        if (!fs.existsSync(b) && fs.existsSync(a)) {
          fs.mkdirSync(MUSDIR(), { recursive: true });
          fs.renameSync(a, b);
        }
        if (!/[\/\\]/.test(g.bgm) && fs.existsSync(b)) {
          // versao antiga: arquivo solto "Jogo - Titulo.ext" -> pasta do jogo
          const ext = path.extname(g.bgm),
            dir = bgmCl(g.name) || 'Jogo',
            pre = dir + ' - ';
          let t = path.basename(g.bgm, ext);
          if (t.startsWith(pre)) t = t.slice(pre.length);
          const nm = bgmFile(g, t, ext);
          fs.renameSync(b, path.join(MUSDIR(), nm));
          for (const x of data.games) if (x.bgm === g.bgm && x !== g) x.bgm = nm;
          g.bgm = nm;
          ch = true;
        }
      } catch {}
    }
  if (ch) save();
}
// ---------- Musica de fundo (YouTube via yt-dlp, baixado na primeira vez) ----------
const YTDLP = () => U(path.join('bin', 'yt-dlp.exe'));
const BGM_TMP = () => path.join(app.getPath('temp'), 'RegistrandoGamesBGM');
const bgmProg = (msg, pct) => {
  try {
    if (win && !win.isDestroyed()) win.webContents.send('pad', { t: 'bgm_prog', msg, pct });
  } catch {}
};
let ytdlpP = null;
function ytdlpGet() {
  if (ytdlpP) return ytdlpP;
  ytdlpP = (async () => {
    const f = YTDLP();
    if (fs.existsSync(f) && fs.statSync(f).size > 1e6) {
      // o YouTube muda com frequencia: atualiza o yt-dlp a cada 3 dias (em segundo plano)
      try {
        if (Date.now() - fs.statSync(f).mtimeMs > 3 * 864e5) {
          const c = cp.spawn(f, ['-U'], { windowsHide: true, stdio: 'ignore' });
          c.on('exit', () => {
            try {
              const t = new Date();
              fs.utimesSync(f, t, t);
            } catch {}
          });
          c.on('error', () => {});
        }
      } catch {}
      return f;
    }
    fs.mkdirSync(path.dirname(f), { recursive: true });
    bgmProg('Baixando o componente do YouTube (só na primeira vez)…');
    const url = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';
    let r;
    try {
      r = await require('electron').net.fetch(url);
    } catch {
      r = await fetch(url, { redirect: 'follow' });
    }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 1e6) throw new Error('arquivo inválido');
    try {
      // confere com o SHA-256 publicado na mesma release
      let rs;
      const su = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/SHA2-256SUMS';
      try {
        rs = await require('electron').net.fetch(su);
      } catch {
        rs = await fetch(su, { redirect: 'follow' });
      }
      if (rs.ok) {
        const t = await rs.text(),
          m = /^([a-f0-9]{64})\s+\*?yt-dlp\.exe\s*$/im.exec(t),
          h = require('crypto').createHash('sha256').update(buf).digest('hex');
        if (m && m[1].toLowerCase() !== h) throw new Error('arquivo corrompido (soma de verificação não confere)');
      }
    } catch (e) {
      if (/corrompido/.test(e.message)) throw e;
    }
    fs.writeFileSync(f + '.tmp', buf);
    fs.renameSync(f + '.tmp', f);
    return f;
  })();
  ytdlpP.catch(() => {
    ytdlpP = null;
  });
  return ytdlpP;
}
// O yt-dlp precisa de um "Node" para os desafios de JavaScript do YouTube: usa o proprio app (Electron como Node)
// downloads em andamento (para cancelar): chave -> processo do yt-dlp
const YT_RUN = new Map();
function ytKill(c) {
  if (!c || c.exitCode != null) return;
  c._cancel = true;
  try {
    if (process.platform === 'win32') cp.spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    else c.kill();
  } catch {}
}
function ytClean(dir, id) {
  try {
    for (const n of fs.readdirSync(dir))
      if (n.includes(id) && /\.(part|ytdl|temp)$|\.part-Frag|\.f\d+\.\w+$/i.test(n))
        try {
          fs.unlinkSync(path.join(dir, n));
        } catch {}
  } catch {}
}
function ytRun(args, onLine, ms = 180000, key) {
  return new Promise(async (ok, no) => {
    let f;
    try {
      f = await ytdlpGet();
    } catch (e) {
      return no(new Error('Não consegui baixar o componente do YouTube (yt-dlp): ' + e.message));
    }
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1', PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };
    let c;
    try {
      c = cp.spawn(
        f,
        ['--no-warnings', '--no-playlist', '--no-colors', '--encoding', 'utf-8', '--js-runtimes', 'node:' + process.execPath, ...args],
        { windowsHide: true, env }
      );
    } catch (e) {
      return no(e);
    }
    if (key) YT_RUN.set(key, c);
    let out = '',
      err = '',
      buf = '';
    const t = setTimeout(() => {
      try {
        c.kill();
      } catch {}
      no(new Error('O YouTube demorou demais para responder.'));
    }, ms);
    c.stdout.on('data', d => {
      const x = d.toString('utf8');
      out += x;
      if (onLine) {
        buf += x;
        const L = buf.split(/\r?\n|\r/);
        buf = L.pop();
        L.forEach(onLine);
      }
    });
    c.stderr.on('data', d => {
      err += d.toString('utf8');
    });
    c.on('error', e => {
      clearTimeout(t);
      no(e);
    });
    c.on('close', code => {
      clearTimeout(t);
      if (key && YT_RUN.get(key) === c) YT_RUN.delete(key);
      if (c._cancel) return no(new Error('__cancel'));
      if (code === 0) ok(out);
      else
        no(
          new Error(
            (
              err
                .split(/\r?\n/)
                .filter(l => /ERROR/i.test(l))
                .pop() ||
              err.trim().split(/\r?\n/).pop() ||
              'código ' + code
            )
              .replace(/^ERROR:\s*/, '')
              .slice(0, 300)
          )
        );
    });
  });
}
const BGM_DL = new Map();
function bgmGet(id) {
  if (BGM_DL.has(id)) return BGM_DL.get(id);
  const p = (async () => {
    const dir = BGM_TMP();
    fs.mkdirSync(dir, { recursive: true });
    const have = () => fs.readdirSync(dir).find(n => n.startsWith(id + '.') && !/\.(part|ytdl|tmp)$/i.test(n) && !/\.part-/i.test(n));
    let h = have();
    if (h) return h;
    bgmProg('Baixando a música…', 0);
    await ytRun(
      [
        '-f',
        'bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio',
        '-o',
        path.join(dir, id + '.%(ext)s'),
        '--newline',
        '--progress-template',
        'download:RGP %(progress.downloaded_bytes)s %(progress.total_bytes,progress.total_bytes_estimate)s',
        'https://www.youtube.com/watch?v=' + id
      ],
      l => {
        const m = /RGP\s+(\d+)\s+([\d.]+)/.exec(l);
        if (m && +m[2] > 0) bgmProg('Baixando a música…', Math.min(100, Math.round((+m[1] / +m[2]) * 100)));
      },
      600000,
      'bgm:' + id
    ).catch(e => {
      if (e.message === '__cancel') ytClean(dir, id);
      throw e;
    });
    h = have();
    if (!h) throw new Error('O download não gerou o arquivo de áudio.');
    bgmProg('', 100);
    return h;
  })();
  BGM_DL.set(id, p);
  p.then(
    () => BGM_DL.delete(id),
    () => BGM_DL.delete(id)
  );
  return p;
}
// ---------- Wallpaper animado: vídeos por pasta de jogo (Dados\videos\<Jogo>\...), vários por jogo; g.wallv = "Jogo/arquivo.mp4" ----------
const VIDDIR = () => U('videos');
const VEXT = /\.(mp4|m4v|webm|mkv|mov|ogv)$/i;
const wvDir = g => {
  if (!g.wvDir) g.wvDir = bgmCl(g.name) || 'Jogo ' + g.id;
  return g.wvDir;
};
const wvProg = (msg, pct, vid) => {
  try {
    if (win && !win.isDestroyed()) win.webContents.send('pad', { t: 'wv_prog', msg, pct, vid });
  } catch {}
};
function wvList(g) {
  const out = [],
    dirs = new Set([wvDir(g)]);
  if (g.wallv && g.wallv.includes('/')) dirs.add(g.wallv.split('/')[0]);
  for (const d of dirs) {
    let L = [];
    try {
      L = fs.readdirSync(path.join(VIDDIR(), d));
    } catch {}
    for (const n of L) {
      if (!VEXT.test(n)) continue;
      const f = path.join(VIDDIR(), d, n);
      let st;
      try {
        st = fs.statSync(f);
      } catch {
        continue;
      }
      const m = /\[([\w-]{6,20})\]\.\w+$/.exec(n);
      out.push({
        file: d + '/' + n,
        name: n.replace(/\s*\[[\w-]{6,20}\](?=\.\w+$)/, '').replace(VEXT, ''),
        size: st.size,
        t: st.mtimeMs,
        vid: m ? m[1] : '',
        url: pathToFileURL(f).href
      });
    }
  }
  return out.sort((a, b) => b.t - a.t);
}
function wvMig() {
  let ch = false;
  for (const g of data.games || [])
    if (g.wallv && !g.wallv.includes('/')) {
      try {
        const a = path.join(COVERS(), g.wallv);
        if (!fs.existsSync(a)) continue;
        const d = wvDir(g);
        fs.mkdirSync(path.join(VIDDIR(), d), { recursive: true });
        let n = 'Vídeo' + path.extname(g.wallv),
          i = 2;
        while (fs.existsSync(path.join(VIDDIR(), d, n))) n = `Vídeo (${i++})${path.extname(g.wallv)}`;
        fs.renameSync(a, path.join(VIDDIR(), d, n));
        g.wallv = d + '/' + n;
        ch = true;
      } catch {}
    }
  if (ch) save();
}
// ---------- Perfil (tela inicial): nome, foto e banner ficam em Dados\\perfil ----------
function profOut() {
  const p = data.profile || {},
    url = f => {
      try {
        if (!f) return '';
        const a = U(f),
          st = fs.statSync(a);
        return pathToFileURL(a).href + '?v=' + Math.round(st.mtimeMs);
      } catch {
        return '';
      }
    };
  let def = '';
  try {
    def = require('os').userInfo().username || '';
  } catch {}
  return {
    name: p.name || def || 'Jogador',
    avatar: url(p.avatar),
    banner: url(p.banner),
    bannerA: url(p.bannerA),
    avatarA: url(p.avatarA),
    avatarSrc: url(p.avatarSrc),
    bannerSrc: url(p.bannerSrc),
    avatarSt: p.avatarSt || null,
    bannerSt: p.bannerSt || null,
    secs: Array.isArray(p.secs) ? p.secs : null,
    secOff: Array.isArray(p.secOff) ? p.secOff : [],
    shotSpd: p.shotSpd || 5,
    shotPick: Array.isArray(p.shotPick) ? p.shotPick : [],
    avBorder: p.avBorder !== false,
    t5c: p.t5c || ''
  };
}
// ---------- Papéis de parede salvos por jogo (Dados\\wallpapers\\<Jogo>\\...): todo wallpaper escolhido fica guardado para usar de novo ----------
// o que está em uso continua sendo uma cópia em covers (g.wall); g.wallLib = "Jogo/arquivo.jpg" diz de qual arquivo salvo ele veio
const WPDIR = () => U('wallpapers');
const WPEXT = /\.(jpe?g|png|webp|gif|bmp)$/i;
function wpKeep(g) {
  if (!g || !g.wall || !data.games.includes(g)) return '';
  let buf;
  try {
    buf = fs.readFileSync(path.join(COVERS(), g.wall));
  } catch {
    return '';
  }
  const d = wvDir(g),
    dir = path.join(WPDIR(), d);
  try {
    fs.mkdirSync(dir, { recursive: true });
    for (const n of fs.readdirSync(dir)) {
      if (!WPEXT.test(n)) continue;
      const f = path.join(dir, n);
      if (fs.statSync(f).size === buf.length && fs.readFileSync(f).equals(buf)) return (g.wallLib = d + '/' + n);
    }
    const ext = (path.extname(g.wall) || '.jpg').toLowerCase();
    // numera sem repetir o nome mesmo com extensão diferente (Wallpaper 1.jpg e Wallpaper 1.png)
    const usados = new Set(fs.readdirSync(dir).map(x => x.replace(/\.[^.]+$/, '').toLowerCase()));
    let i = 1;
    while (usados.has('wallpaper ' + i)) i++;
    const n = `Wallpaper ${i}${ext}`;
    fs.writeFileSync(path.join(dir, n), buf);
    return (g.wallLib = d + '/' + n);
  } catch {
    return '';
  }
}
const wpFile = f => {
  f = String(f || '');
  if (!f || f.includes('..') || !WPEXT.test(f)) return '';
  const a = path.join(WPDIR(), f);
  return fs.existsSync(a) ? a : '';
};
function wpList(g) {
  if (g.wall && !wpFile(g.wallLib)) {
    wpKeep(g);
    save();
  }
  const out = [],
    dirs = new Set([wvDir(g)]);
  if (g.wallLib && g.wallLib.includes('/')) dirs.add(g.wallLib.split('/')[0]);
  for (const d of dirs) {
    let L = [];
    try {
      L = fs.readdirSync(path.join(WPDIR(), d));
    } catch {}
    for (const n of L) {
      if (!WPEXT.test(n)) continue;
      const f = path.join(WPDIR(), d, n);
      let st;
      try {
        st = fs.statSync(f);
      } catch {
        continue;
      }
      out.push({
        file: d + '/' + n,
        name: n.replace(WPEXT, ''),
        size: st.size,
        t: st.mtimeMs,
        url: pathToFileURL(f).href + '?v=' + Math.round(st.mtimeMs)
      });
    }
  }
  return out.sort((a, b) => b.t - a.t);
}
const WV_DL = new Map();
function wvGet(g, id, title, H) {
  H = Math.max(144, Math.min(4320, Math.round(+H) || 1080));
  const tag = `${H}p`,
    key = id + '|' + tag;
  if (WV_DL.has(key)) return WV_DL.get(key);
  const p = (async () => {
    const d = wvDir(g),
      dir = path.join(VIDDIR(), d);
    fs.mkdirSync(dir, { recursive: true });
    const have = () => fs.readdirSync(dir).find(n => n.includes('[' + id + ']') && n.includes('(' + tag + ')') && VEXT.test(n));
    let h = have();
    if (h) return d + '/' + h;
    const base = (bgmCl(title) || 'Vídeo').slice(0, 64) + ' (' + tag + ') [' + id + ']';
    wvProg('Baixando o vídeo…', 0, id);
    // so a imagem (o wallpaper toca mudo), na resolucao escolhida (a melhor taxa de quadros dela). Prefere H.264 (a placa de video decodifica), depois VP9
    const e = `[height=${H}]`,
      fmt = [
        `bv*${e}[vcodec^=avc1]`,
        `bv*${e}[vcodec^=vp9]`,
        `bv*${e}[vcodec^=vp09]`,
        `bv*${e}`,
        `bv*[height<=${H}][vcodec!^=av01]`,
        `b[height<=${H}]`,
        'b'
      ].join('/');
    await ytRun(
      [
        '-f',
        fmt,
        '-o',
        path.join(dir, base + '.%(ext)s'),
        '--newline',
        '--progress-template',
        'download:RGP %(progress.downloaded_bytes)s %(progress.total_bytes,progress.total_bytes_estimate)s',
        'https://www.youtube.com/watch?v=' + id
      ],
      l => {
        const m = /RGP\s+(\d+)\s+([\d.]+)/.exec(l);
        if (m && +m[2] > 0) wvProg('Baixando o vídeo…', Math.min(100, Math.round((+m[1] / +m[2]) * 100)), id);
      },
      1800000,
      'wv:' + id
    ).catch(e => {
      if (e.message === '__cancel') ytClean(dir, id);
      throw e;
    });
    h = have();
    if (!h) throw new Error('O download não gerou o arquivo de vídeo.');
    wvProg('', 100, id);
    save();
    return d + '/' + h;
  })();
  WV_DL.set(key, p);
  p.then(
    () => WV_DL.delete(key),
    () => WV_DL.delete(key)
  );
  return p;
}
app.whenReady().then(() => {
  try {
    const dir = BGM_TMP();
    for (const n of fs.readdirSync(dir)) {
      const f = path.join(dir, n);
      if (Date.now() - fs.statSync(f).mtimeMs > 864e5) fs.unlinkSync(f);
    }
  } catch {}
});
const rmSq = g => {
  if (g.sq)
    try {
      fs.unlinkSync(path.join(COVERS(), g.sq));
    } catch {}
  g.sq = '';
};
const rmCover = g => {
  for (const f of [g.cover, g.coverA])
    if (f)
      try {
        fs.unlinkSync(path.join(COVERS(), f));
      } catch {}
  g.cover = '';
  delete g.coverA;
};
// imagem animada (WebP animado, APNG ou GIF) vinda em data URL -> { buf, ext } ou null
function animBuf(d) {
  const m = /^data:image\/(webp|png|gif);base64,/.exec(String(d || ''));
  if (!m) return null;
  const buf = Buffer.from(String(d).split(',')[1] || '', 'base64');
  if (buf.length < 100 || buf.length > 250e6) return null;
  return { buf, ext: m[1] };
}

// Rastreio: a cada 5s confere se o .exe de algum jogo esta aberto (Windows)
function track() {
  if (process.platform !== 'win32') return;
  cp.exec('tasklist /fo csv /nh', { windowsHide: true, maxBuffer: 8e6 }, (err, out) => {
    if (err) return;
    const names = new Set(
      out
        .split(/\r?\n/)
        .map(l => (l.match(/^"([^"]+)"/) || [])[1])
        .filter(Boolean)
        .map(s => s.toLowerCase())
    );
    const emu = [],
      hit = [];
    for (const g of data.games) {
      // só conta jogos abertos pelo launcher (botão Jogar); jogo aberto por fora não é detectado nem registrado
      if (!LAUNCHED.has(g.id) || !(running.has(g.id) || launchedOk(g))) continue;
      const pn = (g.proc || (g.exe && !/\.(bat|cmd)$/i.test(g.exe) ? path.win32.basename(g.exe) : '')).toLowerCase();
      if (!pn || !names.has(pn)) continue;
      // So trata como jogo de emulador se ele ainda abre pelo emulador (com a ROM nos argumentos).
      // Se a pessoa trocou o .exe para um executavel proprio (ex.: um recomp), conta como jogo normal.
      const ee = g.rom && (Array.isArray(data.emus) ? data.emus.find(e => e.id === g.emu) : null);
      const viaEmu =
        g.rom &&
        ((ee && ee.exe && path.win32.basename(ee.exe).toLowerCase() === pn) ||
          String(g.args || '')
            .toLowerCase()
            .includes(path.win32.basename(g.rom).toLowerCase()));
      if (viaEmu) emu.push([g, pn]);
      else hit.push(g);
    }
    const done = extra => {
      const prev = new Set(running);
      running.clear();
      for (const g of [...hit, ...extra]) {
        // sobreposição aberta neste jogo: o tempo de jogo e a sessão ficam pausados
        // (jogo da Steam: a Steam continua contando, então guardamos o tempo parado para descontar)
        if (ovlVisible() && OVLG === g.id) {
          if (g.appid) g.idle_s = (g.idle_s || 0) + 5;
          if (RUNAT[g.id]) RUNAT[g.id] += 5000;
        } else if (!g.appid) g.tracked_s = (g.tracked_s || 0) + 5; // Steam ja conta as horas dela
        g.last_played = now();
        running.add(g.id);
        if (LAUNCHED.has(g.id)) LAUNCHED.get(g.id).seen = true;
        if (!prev.has(g.id)) RUNAT[g.id] = Date.now();
        if (!g.status || g.status === 'Backlog' || (g.status === 'Pausado' && !prev.has(g.id))) {
          g.status = 'Jogando';
          grpSync(g.id);
        }
      }
      if (running.size && ++tick % 6 === 0) save();
      for (const id of prev) if (!running.has(id)) LAUNCHED.delete(id); // fechou: só volta a valer se abrir pelo launcher de novo
      for (const [id] of LAUNCHED) if (!launchedOk(data.games.find(g => g.id === id))) LAUNCHED.delete(id);
      keysSync();
      const fechou = [...prev].filter(id => !running.has(id) && (data.games.find(x => x.id === id) || {}).appid);
      if (fechou.length) {
        setTimeout(() => steamPlayRefresh(fechou), 15000);
        setTimeout(() => steamPlayRefresh(fechou), 60000);
      }
    };
    if (!emu.length) return done([]);
    // Jogos de emulador dividem o mesmo .exe: so conta o que tem a ROM na linha de comando do processo aberto
    const filt = [...new Set(emu.map(x => x[1]))].map(n => `Name='${n.replace(/'/g, "''")}'`).join(' OR ');
    cp.execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', `Get-CimInstance Win32_Process -Filter "${filt}" | ForEach-Object { $_.CommandLine }`],
      { windowsHide: true, timeout: 8000, maxBuffer: 4e6 },
      (e, o) => {
        if (e) return done([]);
        const lines = String(o).toLowerCase().replace(/\//g, '\\');
        done(emu.filter(([g]) => lines.includes(g.rom.toLowerCase().replace(/\//g, '\\'))).map(x => x[0]));
      }
    );
  });
}

// Generos + nota do Metacritic (a Steam entrega a nota quando existe)
const MES = { jan: 0, fev: 1, mar: 2, abr: 3, mai: 4, jun: 5, jul: 6, ago: 7, set: 8, out: 9, nov: 10, dez: 11 };
// Data de lancamento da Steam ("12 de nov. de 2020", "nov. de 2020", "2020" ou formato em ingles) -> timestamp (meio-dia UTC)
function parseRel(s) {
  if (!s) return null;
  const mo = x => MES[x.slice(0, 3).toLowerCase()];
  let a = s.match(/(\d{1,2})\s+de\s+([a-zç]+)\.?\s+de\s+(\d{4})/i);
  if (a && mo(a[2]) != null) return Math.floor(Date.UTC(+a[3], mo(a[2]), +a[1], 12) / 1000);
  a = s.match(/([a-zç]+)\.?\s+de\s+(\d{4})/i);
  if (a && mo(a[1]) != null) return Math.floor(Date.UTC(+a[2], mo(a[1]), 1, 12) / 1000);
  a = s.match(/^\s*(\d{4})\s*$/);
  if (a) return Math.floor(Date.UTC(+a[1], 0, 1, 12) / 1000);
  const t = Date.parse(s);
  return isNaN(t) ? null : Math.floor(t / 1000) + 43200;
}
// ---------- Datas, notas do Metacritic e generos ----------
const nzn = s =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const isPC = p => {
  const s = (p || '').toLowerCase();
  return !s || s === 'pc' || s.includes('steam') || s.includes('windows');
};
const normDay = t => {
  const d = new Date(t * 1000);
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12) / 1000);
};
const dateEn = s => {
  const t = Date.parse(/^\d{4}-/.test(s) ? s : s.replace(/\./g, '') + ' UTC');
  return isNaN(t) ? null : normDay(t / 1000);
};
const steamDetails = async id => (await J(`https://store.steampowered.com/api/appdetails?appids=${id}&l=portuguese`))[id] || {};
async function steamSearchId(name, loose) {
  const items =
    (await J('https://store.steampowered.com/api/storesearch/?cc=br&l=portuguese&term=' + encodeURIComponent(name))).items || [];
  const n = nzn(name),
    hit = items.find(x => nzn(x.name) === n) || (loose ? items[0] : null);
  return hit && hit.id;
}
const steamMeta = async id => {
  const d = (await steamDetails(id)).data || {};
  return d.metacritic ? { score: d.metacritic.score, url: d.metacritic.url } : {};
};

// --- Metacritic direto (paginas publicas, sem chave) ---
const UA = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9'
};
async function pageText(u) {
  const r = await fetch(u, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(15000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}
const slugify = s =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
// Plataformas do Metacritic que correspondem a plataforma do jogo
function mcPlats(p) {
  const s = (p || '').toLowerCase();
  if (isPC(p)) return ['pc'];
  const m = s.match(/(?:playstation|ps)\s*(\d)/);
  if (m) return [m[1] === '1' ? 'playstation' : 'playstation-' + m[1]];
  if (s.includes('vita')) return ['playstation-vita'];
  if (s.includes('psp')) return ['psp'];
  if (s.includes('playstation') || /^ps\b/.test(s)) return ['playstation-5', 'playstation-4', 'playstation-3'];
  if (s.includes('xbox')) {
    if (s.includes('360')) return ['xbox-360'];
    if (s.includes('one')) return ['xbox-one'];
    if (s.includes('series')) return ['xbox-series-x'];
    return ['xbox-series-x', 'xbox-one', 'xbox-360', 'xbox'];
  }
  if (s.includes('switch')) return ['switch'];
  if (s.includes('wii u')) return ['wii-u'];
  if (s.includes('wii')) return ['wii'];
  if (s.includes('3ds')) return ['3ds'];
  if (/\bds\b/.test(s)) return ['ds'];
  if (s.includes('gamecube')) return ['gamecube'];
  return ['pc', 'playstation-5', 'playstation-4', 'switch', 'xbox-one'];
}
const MCG = {
  Action: 'Ação',
  Adventure: 'Aventura',
  'Action Adventure': 'Ação',
  'Role-Playing': 'RPG',
  Strategy: 'Estratégia',
  Shooter: 'Tiro',
  Simulation: 'Simulação',
  Sports: 'Esportes',
  Racing: 'Corrida',
  Fighting: 'Luta',
  Puzzle: 'Quebra-cabeça',
  Platformer: 'Plataforma',
  Horror: 'Terror',
  Survival: 'Sobrevivência',
  Stealth: 'Furtividade',
  Music: 'Música',
  Party: 'Festa',
  Card: 'Cartas',
  'Open-World': 'Mundo aberto',
  Sandbox: 'Mundo aberto',
  'Action RPG': 'RPG de ação',
  'Action Adventure': 'Ação e aventura'
};
const MCDROP = new Set(['General', 'Linear', 'Modern', 'Miscellaneous', 'Other', 'Compilation', 'Fantasy', 'Real-Time', 'Turn-Based']);
const mapGenres = l =>
  [
    ...new Set(
      l
        .map(x => x.trim())
        .filter(x => x && !MCDROP.has(x))
        .map(x => MCG[x] || x)
    )
  ].slice(0, 4);
const toText = h =>
  h
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
const GENRE_RE =
  /Genre\(s\):\s*(.+?)(?=\s+(?:Number of Online Players|Developer|Publisher|Rating|Summary|Official Site|Release Date|Other Platforms|Also On|Cheats)\b|$)/;
function mcParse(h) {
  const t = toText(h);
  const sc = (t.match(/Metascore\s+(\d{1,3}|tbd)\b/i) || [])[1];
  const rd = (t.match(/Release Date:?\s+([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4})/) || [])[1];
  const ti = (h.match(/<title>\s*([^<]+?)\s*<\/title>/i) || [])[1] || '';
  return {
    score: sc && /^\d+$/.test(sc) ? +sc : null,
    released: rd ? dateEn(rd) : null,
    has: !!sc || !!rd,
    title: (ti.match(/^(.*?)\s+(?:for|Reviews)\b/i) || [])[1] || ''
  };
}
const ALLP = [
  'pc',
  'playstation-5',
  'playstation-4',
  'playstation-3',
  'xbox-series-x',
  'xbox-one',
  'xbox-360',
  'switch',
  'wii-u',
  'wii',
  '3ds',
  'playstation-vita',
  'playstation-2'
];
const PLAB = {
  pc: 'PC',
  'playstation-5': 'PlayStation 5',
  'playstation-4': 'PlayStation 4',
  'playstation-3': 'PlayStation 3',
  'playstation-2': 'PlayStation 2',
  playstation: 'PlayStation',
  'playstation-vita': 'PS Vita',
  psp: 'PSP',
  'xbox-series-x': 'Xbox Series X|S',
  'xbox-one': 'Xbox One',
  'xbox-360': 'Xbox 360',
  xbox: 'Xbox',
  switch: 'Switch',
  'wii-u': 'Wii U',
  wii: 'Wii',
  '3ds': '3DS',
  ds: 'DS',
  gamecube: 'GameCube'
};
// Parecido entre dois nomes (tolera erros de digitacao): 0 a 1
function dice(a, b) {
  a = nzn(a);
  b = nzn(b);
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bg = s => {
    const m = new Map();
    for (let i = 0; i < s.length - 1; i++) {
      const k = s.slice(i, i + 2);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  };
  const A = bg(a),
    B = bg(b);
  let n = 0;
  for (const [k, v] of A) n += Math.min(v, B.get(k) || 0);
  return (2 * n) / (a.length + b.length - 2);
}
// Corrige o nome (ex.: "Secon Son") usando a busca da Wikipedia
async function wikiTitle(name) {
  try {
    const r = await (
      await fetch(
        'https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=6&srprop=&format=json&srsearch=' +
          encodeURIComponent(name + ' video game'),
        { headers: { 'User-Agent': 'RegistrandoGames/1.0 (app local de backlog)' }, signal: AbortSignal.timeout(10000) }
      )
    ).json();
    const c = ((r.query || {}).search || [])
      .map(x => x.title.replace(/\s*\(.*?\)\s*$/, ''))
      .map(t => [t, dice(t, name)])
      .sort((a, b) => b[1] - a[1])[0];
    return c && c[1] >= 0.6 ? c[0] : null;
  } catch {
    return null;
  }
}
async function mcLegacy(plat, slug) {
  const url = `https://legacy.prod.metacritic.com/game/${plat}/${slug}`;
  const h = await pageText(url);
  if (!h) return null;
  const p = mcParse(h);
  if (!p.has) return null;
  let genres = [];
  try {
    const d = await pageText(url + '/details'),
      g = d && toText(d).match(GENRE_RE);
    if (g) genres = g[1].split(/\s*,\s*/);
  } catch {}
  return { url, score: p.score, released: p.released, genres: mapGenres(genres), title: p.title, platSlug: plat };
}
async function mcNew(slug) {
  const url = `https://www.metacritic.com/game/${slug}/`;
  const h = await pageText(url);
  if (!h) return null;
  const sc = (h.match(/"aggregateRating"[\s\S]{0,300}?"ratingValue"\s*:\s*"?(\d{1,3})/) || [])[1];
  const rd = (h.match(/"datePublished"\s*:\s*"([^"]+)"/) || [])[1];
  const gm = (h.match(/"genre"\s*:\s*\[([^\]]*)\]/) || [])[1];
  if (sc == null && !rd) return null;
  return {
    url,
    score: sc != null ? +sc : null,
    released: rd ? dateEn(rd) : null,
    genres: mapGenres(gm ? [...gm.matchAll(/"([^"]+)"/g)].map(x => x[1]) : []),
    plat: false
  };
}
// Nota, data e generos do Metacritic. Corrige erros de digitacao no nome e,
// se o jogo nao estiver na plataforma escolhida, usa a primeira plataforma em que ele existir.
async function mcInfo(g) {
  const w = await wikiTitle(g.name),
    slugs = [];
  for (const n of [w, g.name]) {
    const s = slugify(n);
    if (s && !slugs.includes(s)) slugs.push(s);
  }
  if (!slugs.length) return null;
  const first = mcPlats(g.platform),
    plats = [...first, ...ALLP.filter(p => !first.includes(p))];
  let errs = 0;
  for (const slug of slugs) {
    for (let i = 0; i < plats.length; i += 4) {
      const batch = plats.slice(i, i + 4);
      const rs = await Promise.all(
        batch.map(p =>
          mcLegacy(p, slug).catch(() => {
            errs++;
            return null;
          })
        )
      );
      const k = rs.findIndex(Boolean);
      if (k >= 0) {
        const r = rs[k];
        r.plat = first.includes(batch[k]);
        return r;
      }
    }
  }
  for (const slug of slugs) {
    try {
      const r = await mcNew(slug);
      if (r) return r;
    } catch {
      errs++;
    }
  }
  if (errs) throw new Error('não consegui acessar o Metacritic agora');
  return null;
}
// Botao "Buscar nota": so a nota do Metacritic
async function scoreFor(g) {
  if (g.appid) {
    const m = await steamMeta(g.appid);
    if (m.score != null) return m;
  }
  const r = await mcInfo(g);
  if (r && r.score != null)
    return {
      score: r.score,
      url: r.url,
      note: r.plat ? '' : 'Não achei a página dessa plataforma; usei a nota principal do jogo no Metacritic.'
    };
  if (!g.appid && isPC(g.platform)) {
    const id = await steamSearchId(g.name, true);
    if (id) return steamMeta(id);
  }
  return {};
}
// Lupa do jogo novo: nota, data, generos e capa
async function lookup(t) {
  const out = {};
  let found = null;
  try {
    found = await mcInfo(t);
    if (!found) out.mcErr = 'Não achei esse jogo no Metacritic (confira o nome).';
  } catch (e) {
    out.mcErr = e.message;
  }
  if (found)
    Object.assign(out, {
      meta: found.score,
      url: found.url,
      released: found.released,
      title: found.title,
      platFound: PLAB[found.platSlug] || ''
    });
  if ((out.meta == null || !out.released) && isPC(t.platform)) {
    try {
      const id = await steamSearchId(t.name, !found);
      if (id) {
        const d = (await steamDetails(id)).data || {};
        if (out.meta == null && d.metacritic) {
          out.meta = d.metacritic.score;
          out.url = d.metacritic.url;
        }
        if (!out.released && d.release_date) out.released = parseRel(d.release_date.date);
        out.title = d.name;
      }
    } catch {}
  }
  if (data.config.sgdb) {
    try {
      const p = await sgPage({ id: 'novo', name: t.name }, 0);
      if (p.items[0]) out.cover = p.items[0].url;
    } catch {}
    try {
      const pl = await sgPage({ id: 'novo', name: t.name }, 0, 'logo');
      if (pl.items[0]) out.logo = pl.items[0].url;
    } catch {}
  }
  return out;
}

// Dados da Steam de um jogo. So marca como "preenchido" (info4) quando a Steam respondeu;
// se falhar, o jogo volta a ser tentado na proxima atualizacao.
async function steamInfo(g) {
  try {
    const r = (await J(`https://store.steampowered.com/api/appdetails?appids=${g.appid}&l=portuguese`))[g.appid] || {};
    const d = r.data || {};
    if (!g.rel_manual && !g.released && d.release_date) {
      const t = parseRel(d.release_date.date);
      if (t) g.released = t;
    }
    if (g.released) delete g.rel_why;
    else
      g.rel_why =
        r.success === false
          ? 'A Steam não tem página para esse jogo (removido ou restrito na sua região).'
          : !d.release_date
            ? 'A Steam não informou data de lançamento.'
            : d.release_date.coming_soon
              ? 'Jogo ainda não lançado.'
              : `Data em formato não reconhecido: "${d.release_date.date}".`;
    g.info4 = true;
    return true;
  } catch (e) {
    return /HTTP (429|403)/.test(e.message) ? 'rate' : false;
  }
}
// Datas em lote (100 jogos por consulta): evita o limite de consultas da loja
async function batchRelease(list) {
  for (let i = 0; i < list.length; i += 100) {
    const chunk = list.slice(i, i + 100);
    const input = {
      ids: chunk.map(g => ({ appid: g.appid })),
      context: { language: 'portuguese', country_code: 'BR', steam_realm: 1 },
      data_request: { include_release: true, include_assets: true }
    };
    try {
      const r = await J(
        'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + encodeURIComponent(JSON.stringify(input))
      );
      for (const it of (r.response || {}).store_items || []) {
        const g = chunk.find(x => x.appid === it.appid),
          rel = it.release || {},
          t = rel.original_release_date || rel.steam_release_date;
        if (g && t && !g.rel_manual) {
          g.released = normDay(t);
          delete g.rel_why;
        }
        // Capa vertical pelo endereco oficial da loja (jogos novos usam um caminho com codigo)
        const as = it.assets || {},
          fmt = as.asset_url_format,
          file = as.library_capsule || as.library_capsule_2x || as.header;
        if (g) {
          if (fmt && file) g.capsule = 'https://shared.akamai.steamstatic.com/store_item_assets/' + fmt.replace('${FILENAME}', file);
          g.cap1 = true;
        }
      }
      save();
    } catch {}
    await sleep(600);
  }
}
let tried = new Set(),
  fails = 0;
const needInfo = x => x.appid && !x.info4 && !tried.has(x.id);
async function fillInfo() {
  if (busy) return;
  busy = true;
  tried = new Set();
  fails = 0;
  let rate = 0;
  try {
    await batchRelease(data.games.filter(x => x.appid && (!x.info4 || !x.cap1)));
    for (;;) {
      if (stopRefresh) break;
      const g = data.games.find(needInfo);
      if (!g) break;
      tried.add(g.id);
      const ok = await steamInfo(g);
      if (ok === 'rate') {
        tried.delete(g.id);
        if (++rate > 4) break;
        msg = 'A Steam limitou as consultas; aguardando 1 minuto...';
        await sleep(65000);
        continue;
      }
      rate = 0;
      if (!ok) fails++;
      save();
      await sleep(1800);
    }
    if (rate > 4) fails = -1;
  } finally {
    busy = false;
    if (!refreshing) stopRefresh = false;
  }
  const warn =
    fails < 0
      ? 'A Steam limitou as consultas; tente de novo em alguns minutos.'
      : fails
        ? `${fails} jogo(s) sem resposta; tente de novo.`
        : '';
  msg = (msg || '').split(' ‣ ')[0] + (warn ? ' ‣ ' + warn : '');
}

// Jogos da Familia Steam (API nao oficial; exige o token temporario da loja)
async function importFamily(c) {
  const t = encodeURIComponent(c.fam),
    sid = encodeURIComponent((await steamId64(c.key, c.steamid).catch(() => '')) || c.steamid);
  const gid = (
    (await J(`https://api.steampowered.com/IFamilyGroupsService/GetFamilyGroupForUser/v1/?access_token=${t}&steamid=${sid}`)).response || {}
  ).family_groupid;
  if (!gid) throw new Error('não encontrei uma Família Steam nessa conta');
  const apps =
    (
      (
        await J(
          `https://api.steampowered.com/IFamilyGroupsService/GetSharedLibraryApps/v1/?access_token=${t}&family_groupid=${gid}&steamid=${sid}&include_own=true&include_free=false&include_excluded=false&include_non_games=false`
        )
      ).response || {}
    ).apps || [];
  const by = new Map(data.games.filter(g => g.appid).map(g => [g.appid, g]));
  let n = 0;
  for (const a of apps) {
    if (!a.appid) continue;
    const pm = Number(a.rt_playtime || a.playtime_forever || 0) || 0,
      lp = Number(a.rt_last_played || a.rtime_last_played || 0) || 0;
    const ex = by.get(a.appid);
    if (ex) {
      if (pm > (ex.steam_min || 0)) ex.steam_min = pm;
      if (lp) ex.last_played = Math.max(ex.last_played || 0, lp);
      continue;
    }
    n++;
    const g = {
      id: rid(),
      name: a.name || 'App ' + a.appid,
      appid: a.appid,
      platform: 'Steam',
      family: true,
      genres: [],
      status: '',
      review: '',
      exe: '',
      steam_min: pm,
      tracked_s: 0,
      manual_s: 0,
      last_played: lp,
      finished: null,
      added: now()
    };
    by.set(a.appid, g);
    data.games.push(g);
  }
  save();
  return n;
}

const EXCL = n => (data.exclP || []).includes(n);
async function steamSync() {
  const c = data.config;
  if (EXCL('Steam')) return;
  if (!c.key || !c.steamid) return; // sem API: so os instalados (steamLocalImport)
  try {
    const sid = await steamId64(c.key, c.steamid);
    if (!sid) throw new Error('SteamID não reconhecido');
    const q = new URLSearchParams({ key: c.key, steamid: sid, include_appinfo: 1, include_played_free_games: 1 });
    const rsp = (await J('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?' + q)).response || {};
    if (typeof rsp.game_count !== 'number') {
      msg =
        'Steam API: a biblioteca veio vazia ("Detalhes dos jogos" do perfil não estão Públicos). Os jogos vêm do cache local da Steam; as horas da API ficam de fora até liberar.';
      return;
    }
    const games = rsp.games || [];
    const by = new Map(data.games.filter(g => g.appid).map(g => [g.appid, g]));
    let added = 0;
    for (const s of games) {
      const g = by.get(s.appid);
      if (g) {
        g.steam_min = s.playtime_forever || 0;
        if (s.rtime_last_played) g.last_played = Math.max(g.last_played || 0, s.rtime_last_played);
      } else {
        added++;
        data.games.push({
          id: rid(),
          name: s.name,
          appid: s.appid,
          platform: 'Steam',
          genres: [],
          status: '',
          review: '',
          exe: '',
          steam_min: s.playtime_forever || 0,
          tracked_s: 0,
          manual_s: 0,
          last_played: s.rtime_last_played || 0,
          finished: null,
          added: now()
        });
      }
    }
    if (games.length && !(data.sidePlats || []).includes('Steam') && !(data.sideOff || []).includes('Steam'))
      data.sidePlats = [...(data.sidePlats || []), 'Steam'];
    save();
    msg = `Biblioteca: ${games.length} jogos, ${added} novos.`;
  } catch (e) {
    msg = 'Erro: confira a chave, o SteamID e se o perfil está público (' + e.message + ')';
    return;
  }
  if (c.famOn && c.fam) {
    try {
      msg += ` Família Steam: ${await importFamily(c)} novos.`;
    } catch {} // token da Familia Steam vence em ~24 h: ignora em silencio
  }
  msg += ' Gêneros, notas e datas chegam aos poucos.';
  fillInfo();
}

// Jogos da Steam instalados: le libraryfolders.vdf e os appmanifest (StateFlags com bit 4 = instalado)
let steamApps = new Set(),
  steamNames = new Map(),
  steamRoot = '',
  steamDirs = new Map();
function scanSteam() {
  if (process.platform !== 'win32') return Promise.resolve();
  return new Promise(done =>
    cp.exec('reg query "HKCU\\Software\\Valve\\Steam" /v SteamPath', { windowsHide: true }, (err, out) => {
      const m = !err && out.match(/SteamPath\s+REG_SZ\s+(.+)/);
      const root = m ? m[1].trim().replace(/\//g, '\\') : 'C:\\Program Files (x86)\\Steam';
      steamRoot = root;
      const libs = new Set([root]);
      try {
        const v = fs.readFileSync(path.join(root, 'steamapps', 'libraryfolders.vdf'), 'utf8');
        for (const x of v.matchAll(/"path"\s+"([^"]+)"/g)) libs.add(x[1].replace(/\\\\/g, '\\'));
        for (const x of v.matchAll(/"\d+"\s+"([A-Za-z]:[^"]+)"/g)) libs.add(x[1].replace(/\\\\/g, '\\'));
      } catch {}
      const s = new Set(),
        names = new Map(),
        dirs = new Map();
      for (const l of libs) {
        const dir = path.join(l, 'steamapps');
        let files = [];
        try {
          files = fs.readdirSync(dir);
        } catch {}
        for (const f of files) {
          const a = f.match(/^appmanifest_(\d+)\.acf$/);
          if (!a) continue;
          try {
            const t = fs.readFileSync(path.join(dir, f), 'utf8'),
              fl = t.match(/"StateFlags"\s+"(\d+)"/),
              nm = t.match(/"name"\s+"([^"]+)"/),
              idr = t.match(/"installdir"\s+"([^"]+)"/);
            if (fl && +fl[1] & 4) {
              s.add(+a[1]);
              if (nm) names.set(+a[1], nm[1]);
              if (idr) dirs.set(+a[1], path.join(dir, 'common', idr[1]));
            }
          } catch {}
        }
      }
      const novos = [...s].filter(x => !steamApps.has(x));
      steamApps = s;
      steamNames = names;
      steamDirs = dirs;
      done();
      if (novos.length && data.games.some(g => g.appid && novos.includes(g.appid) && !g.exe)) setTimeout(() => steamExeFill(), 3000);
    })
  );
}
// Steam sem chave da API: importa os jogos instalados (lidos dos appmanifest). Com a API configurada, o steamSync completa o resto.
// Preenche pasta e .exe dos jogos da Steam instalados (a partir das opcoes de inicializacao do cache da Steam).
// O .exe serve para reconhecer o jogo rodando e para o botao Parar; o jogo continua abrindo pela Steam.
let steamExeInfo = '';
function steamExeFill() {
  const st = { comAppid: 0, instalados: 0, semInfo: [], semArq: [], ok: 0 };
  try {
    st.comAppid = data.games.filter(g => g.appid).length;
    st.instalados = data.games.filter(g => g.appid && steamDirs.has(g.appid)).length;
    const want = data.games.filter(g => g.appid && steamDirs.has(g.appid) && (!g.exe || g.exeAuto)).map(g => g.appid);
    if (!want.length || !steamRoot) {
      steamExeInfo = `jogos com appid: ${st.comAppid}, instalados (com pasta): ${st.instalados}, para preencher: 0, pasta da Steam: ${steamRoot || '(não achei)'}`;
      return 0;
    }
    const info = STL.steamLaunchInfo(steamRoot, want);
    let n = 0;
    for (const g of data.games) {
      if (!g.appid || !want.includes(g.appid)) continue;
      const dir = steamDirs.get(g.appid),
        li = info.get(g.appid);
      if (!dir || !li) {
        st.semInfo.push(g.name);
        continue;
      }
      const exe = path.join(dir, li.exe);
      if (!fs.existsSync(exe)) {
        st.semArq.push(g.name + ' -> ' + exe);
        continue;
      }
      st.ok++;
      if (g.exe !== exe) {
        g.exe = exe;
        g.exeAuto = 1;
        g.instDir = dir;
        n++;
      }
    }
    if (n) save();
    steamExeInfo = `jogos com appid: ${st.comAppid}, instalados: ${st.instalados}, .exe ok: ${st.ok}, sem opção de inicialização: ${st.semInfo.length} ${st.semInfo.slice(0, 5).join('; ')}, .exe não encontrado: ${st.semArq.length} ${st.semArq.slice(0, 5).join('; ')}`;
    return n;
  } catch (e) {
    steamExeInfo = 'ERRO ' + ((e && e.stack) || e);
    return 0;
  }
}
// Depois que um jogo da Steam fecha, a Steam grava o tempo novo no localconfig.vdf: puxa de la (sem contar em dobro)
function steamPlayRefresh(ids) {
  try {
    const pt = STL.steamLocalPlaytime(steamRoot);
    let ch = 0;
    for (const g of data.games) {
      if (!ids.includes(g.id) || !g.appid) continue;
      const p = pt[String(g.appid)] || {};
      const mm = +p.playtime || 0,
        lp = +p.lastplayed || 0;
      if (mm > (g.steam_min || 0)) {
        g.steam_min = mm;
        ch++;
      }
      if (lp > (g.last_played || 0)) {
        g.last_played = lp;
        ch++;
      }
    }
    if (ch) save();
  } catch {}
}
let steamLocalInfo = '';
async function steamLocalImport() {
  if (EXCL('Steam')) return 0;
  await scanSteam();
  const have = new Set(data.games.filter(g => g.appid).map(g => g.appid)),
    ign = new Set(data.lIgnored || []);
  let novos = 0;
  for (const [appid, name] of steamNames) {
    if (
      have.has(appid) ||
      ign.has('steam:' + appid) ||
      appid === 228980 ||
      /redistributable|steamworks common|steamvr|proton|steam linux runtime|dedicated server|sdk$/i.test(name)
    )
      continue;
    data.games.push({
      id: rid(),
      name,
      appid,
      platform: 'Steam',
      genres: [],
      status: '',
      review: '',
      exe: '',
      steam_min: 0,
      tracked_s: 0,
      manual_s: 0,
      last_played: 0,
      finished: null,
      added: now()
    });
    novos++;
  }
  // biblioteca completa (instalada ou nao) pelo cache local da Steam: nao depende da API nem da privacidade do perfil
  try {
    const r = STL.steamOwnedLocal(steamRoot);
    steamLocalInfo = r.why || `${r.games.length} jogo(s) na conta ${r.sid || ''}`;
    const by = new Map(data.games.filter(g => g.appid).map(g => [g.appid, g]));
    for (const s of r.games) {
      const g = by.get(s.appid);
      if (g) {
        if (!data.config.key && s.minutes > (g.steam_min || 0)) g.steam_min = s.minutes;
        if (s.last > (g.last_played || 0)) g.last_played = s.last;
        continue;
      }
      if (ign.has('steam:' + s.appid)) continue;
      const ng = {
        id: rid(),
        name: s.name,
        appid: s.appid,
        platform: 'Steam',
        genres: [],
        status: '',
        review: '',
        exe: '',
        steam_min: s.minutes || 0,
        tracked_s: 0,
        manual_s: 0,
        last_played: s.last || 0,
        finished: null,
        added: now()
      };
      data.games.push(ng);
      by.set(s.appid, ng);
      novos++;
    }
    if (r.games.length && !(data.sidePlats || []).includes('Steam') && !(data.sideOff || []).includes('Steam'))
      data.sidePlats = [...(data.sidePlats || []), 'Steam'];
    save();
  } catch (e) {
    steamLocalInfo = 'erro ao ler o cache da Steam: ' + e.message;
  }
  if (steamNames.size && !(data.sidePlats || []).includes('Steam') && !(data.sideOff || []).includes('Steam'))
    data.sidePlats = [...(data.sidePlats || []), 'Steam'];
  if (novos) save();
  steamExeFill(); // de novo: inclui os jogos que acabaram de entrar (instalacao limpa)
  return novos;
}

// Outros launchers: importa os jogos instalados (sem duplicar) e guarda quais estao instalados agora
let launcherInst = new Set(),
  lchBusy = false;
const coverQ = [];
async function launchersImport(opt = {}) {
  if (lchBusy) return { counts: {}, msg: 'Já estou procurando...' };
  lchBusy = true;
  try {
    const force = !!opt.force,
      side = data.sidePlats || LCH.SIDE_DEF;
    const want = (opt.only ? LCH.NAMES.filter(x => x === opt.only) : force || opt.discover ? LCH.NAMES : side).filter(n => !EXCL(n));
    const found = await LCH.scanAll(want),
      counts = {},
      inst = new Set();
    if (force) {
      const ks = new Set();
      for (const n of want) for (const f of found[n] || []) ks.add(f.key);
      data.lIgnored = (data.lIgnored || []).filter(k => !ks.has(k));
    }
    const ign = new Set(data.lIgnored || []);
    const nzk = s => nzn(s);
    for (const n of LCH.NAMES.filter(x => want.includes(x))) {
      let novos = 0;
      for (const f of found[n] || []) {
        if (f.installed !== false) inst.add(f.key);
        let g =
          data.games.find(x => x.lkey === f.key) ||
          data.games.find(x => !x.lkey && !x.appid && x.platform === n && nzk(x.name) === nzk(f.name));
        if (!g) {
          if (ign.has(f.key)) continue;
          g = {
            id: rid(),
            name: f.name,
            platform: n,
            genres: [],
            status: '',
            review: '',
            exe: '',
            steam_min: 0,
            tracked_s: 0,
            manual_s: 0,
            last_played: 0,
            finished: null,
            added: now()
          };
          if (f.cover) coverQ.push([g.id, f.cover]);
          data.games.push(g);
          novos++;
        }
        if (f.minutes && f.minutes > (g.steam_min || 0)) g.steam_min = f.minutes;
        if (f.last && f.last > (g.last_played || 0)) g.last_played = f.last;
        g.lkey = f.key;
        if (f.uri) g.uri = f.uri;
        if (f.installed !== false && g.cat) delete g.cat; // reinstalou: volta para a barra lateral
        if (f.exe && (!g.exe || !fs.existsSync(g.exe))) g.exe = f.exe;
      }
      if (
        (force || (opt.discover && !(data.sideOff || []).includes(n))) &&
        data.games.some(g => g.platform === n && !g.hidden) &&
        !(data.sidePlats || []).includes(n)
      )
        data.sidePlats = [...(data.sidePlats || []), n];
      counts[n] = { total: (found[n] || []).length, novos, err: (found[n] && found[n].err) || found[n + '_err'] || '' };
    }
    launcherInst = inst;
    save();
    (async () => {
      while (coverQ.length) {
        const [id, u] = coverQ.shift(),
          g = data.games.find(x => x.id === id);
        if (g && !g.cover) {
          try {
            await wallSave(g, u, 'cover');
            if (g.cover) g.sgc = 1;
            save();
          } catch {}
        }
      }
    })();
    const novos = Object.values(counts).reduce((a, c) => a + c.novos, 0),
      total = Object.values(counts).reduce((a, c) => a + c.total, 0);
    const errs = Object.values(counts)
      .map(c => c.err)
      .filter(Boolean)
      .join(' ');
    return {
      counts,
      novos,
      msg:
        (total
          ? `Encontrei ${total} jogo(s) nos launchers (instalados ou não); ${novos} novo(s) na biblioteca.`
          : 'Não encontrei jogos nesses launchers.') + (errs ? ' ' + errs : '')
    };
  } finally {
    lchBusy = false;
  }
}

// Verificacao leve (a cada 90 s): so atualiza quais jogos ja cadastrados estao instalados. Sem biblioteca, sem PowerShell,
// sem Game Pass; so salva/avisa a tela quando algo realmente mudou.
async function launcherInstCheck() {
  if (lchBusy || refreshing) return;
  lchBusy = true;
  try {
    const want = (data.sidePlats || LCH.SIDE_DEF).filter(n => LCH.NAMES.includes(n) && n !== 'Game Pass' && !EXCL(n));
    const found = await LCH.scanAll(want, { light: true }),
      inst = new Set([...launcherInst].filter(k => /^xbox:/.test(k)));
    let changed = false;
    for (const n of want)
      for (const f of found[n] || []) {
        if (f.installed === false) continue;
        const g = data.games.find(x => x.lkey === f.key);
        if (!g) continue;
        inst.add(f.key);
        if (f.exe && (!g.exe || !fs.existsSync(g.exe))) {
          g.exe = f.exe;
          changed = true;
        }
        if (f.uri && !g.uri) {
          g.uri = f.uri;
          changed = true;
        }
        if (g.cat) {
          delete g.cat;
          changed = true;
        }
      }
    const same = inst.size === launcherInst.size && [...inst].every(k => launcherInst.has(k));
    if (!same) launcherInst = inst;
    if (changed) save();
  } catch {
  } finally {
    lchBusy = false;
  }
}

const sgRaw = async p => {
  const r = await fetch('https://www.steamgriddb.com/api/v2' + p, { headers: { Authorization: 'Bearer ' + data.config.sgdb } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
};
const sg = async p => (await sgRaw(p)).data || [];
const sgBase = {};
// Uma pagina de capas 600x900 do SteamGridDB (50 por pagina)
async function sgPage(g, page, kind, anim) {
  const L = kind === 'logo',
    H = kind === 'hero',
    Q = kind === 'square',
    I = kind === 'icon',
    pre = L ? '/logos' : H ? '/heroes' : I ? '/icons' : '/grids';
  const key = g.id + '|' + g.name + '|' + (g.appid || '') + '|' + (L ? 'L' : H ? 'H' : I ? 'I' : 'G');
  // capas verticais: 600x900 e tambem 342x482 / 660x930 (o site mostra todas); humor e epilepsia incluidos, NSFW fica de fora
  const get = b =>
    sgRaw(
      `${b}?${L || H || I ? '' : Q ? 'dimensions=512x512,1024x1024&' : 'dimensions=600x900,342x482,660x930&'}${anim ? 'types=animated&' : ''}humor=any&epilepsy=any&nsfw=false&page=${page}`
    );
  let base = sgBase[key],
    j = null;
  if (base === undefined) {
    base = null;
    if (g.appid) {
      try {
        const x = await get(pre + '/steam/' + g.appid);
        if ((x.data || []).length) {
          base = pre + '/steam/' + g.appid;
          j = x;
        }
      } catch {}
    }
    if (!base) {
      const s = await sg('/search/autocomplete/' + encodeURIComponent(g.name));
      if (s.length) {
        const hit = s.find(x => nzn(x.name || '') === nzn(g.name)) || s[0];
        base = pre + '/game/' + hit.id;
        j = await get(base);
      }
    }
    sgBase[key] = base;
  }
  if (!base) return { items: [], page, total: 0, pages: 0, more: false };
  if (!j) j = await get(base);
  const d = j.data || [],
    limit = j.limit || 50,
    total = typeof j.total === 'number' ? j.total : null,
    pages = total != null ? Math.ceil(total / limit) : null;
  return {
    items: d.map(x => ({ url: x.url, thumb: x.thumb || x.url, w: +x.width || 0, h: +x.height || 0, anim: !!anim })),
    page,
    total,
    pages,
    more: pages != null ? page + 1 < pages : d.length >= limit
  };
}
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp' };

// Wallpaper escolhido na janela do Google Imagens
async function wallSave(g, src, kind = 'wall') {
  let buf,
    ext = '.jpg';
  if (src.startsWith('data:image')) {
    buf = Buffer.from(src.split(',')[1] || '', 'base64');
    if (/^data:image\/png/.test(src)) ext = '.png';
  } else {
    let u;
    try {
      u = new URL(src);
    } catch {
      return { error: 'Link inválido.' };
    }
    const hn = u.hostname.toLowerCase();
    if (
      (u.protocol !== 'https:' && u.protocol !== 'http:') ||
      hn === 'localhost' ||
      hn.includes(':') ||
      /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hn)
    )
      return { error: 'Link não permitido.' };
    try {
      const r = await fetch(u.href, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36',
          Referer: u.origin + '/',
          Accept: 'image/*'
        },
        signal: AbortSignal.timeout(45000)
      });
      if (!r.ok) return { error: 'Esse site não deixou baixar a imagem (' + r.status + '). Tente outra.' };
      const ct = (r.headers.get('content-type') || '').toLowerCase();
      if (!ct.startsWith('image/')) return { error: 'Esse link não é uma imagem. Tente outra.' };
      buf = Buffer.from(await r.arrayBuffer());
      ext = ct.includes('png') ? '.png' : ct.includes('webp') ? '.webp' : '.jpg';
    } catch {
      return { error: 'Não consegui baixar essa imagem. Tente outra.' };
    }
  }
  if (!buf || buf.length < (kind === 'logo' ? 800 : 5000) || buf.length > 250e6) return { error: 'Imagem inválida ou grande demais.' };
  fs.mkdirSync(COVERS(), { recursive: true });
  if (kind === 'cover') {
    rmCover(g);
    g.cover = `${g.id}-${Date.now()}${ext}`;
    fs.writeFileSync(path.join(COVERS(), g.cover), buf);
  } else if (kind === 'sq') {
    rmSq(g);
    g.sq = `${g.id}-sq-${Date.now()}${ext}`;
    fs.writeFileSync(path.join(COVERS(), g.sq), buf);
  } else if (kind === 'logo') {
    rmLogo(g);
    g.logo = `${g.id}-lg-${Date.now()}${ext}`;
    fs.writeFileSync(path.join(COVERS(), g.logo), buf);
  } else {
    wpKeep(g);
    rmWall(g);
    g.wall = `${g.id}-wp-${Date.now()}${ext}`;
    fs.writeFileSync(path.join(COVERS(), g.wall), buf);
    wpKeep(g);
  }
  save();
  return { ok: true, file: kind === 'sq' ? g.sq : kind === 'logo' ? g.logo : kind === 'cover' ? g.cover : g.wall };
}

// "Atualizar": datas de todos os jogos da Steam (em lote); jogos manuais, de outros launchers ou removidos da Steam (sem data) buscam data/nota pelo nome no Metacritic.
// Datas editadas a mao (rel_manual) nunca sao trocadas; jogo sem resposta so e tentado de novo depois de 7 dias.
async function refreshAllInfo() {
  await batchRelease(data.games.filter(x => x.appid));
  const wk = 7 * 864e5,
    list = data.games.filter(
      g =>
        g.name &&
        (g.appid ? g.info4 && !g.released && !g.rel_manual : !g.released && !g.rel_manual) &&
        !(g.mtry && Date.now() - g.mtry < wk)
    );
  let n = 0;
  for (const g of list) {
    if (stopRefresh) break;
    msg = `Buscando datas de lançamento dos jogos adicionados... (${++n}/${list.length})`;
    try {
      let r = null;
      try {
        r = await mcInfo(g);
      } catch {}
      let rel = r && r.released;
      if (!rel && isPC(g.platform)) {
        try {
          const id = await steamSearchId(g.name, true);
          if (id) {
            const d = (await steamDetails(id)).data || {};
            if (d.release_date) rel = parseRel(d.release_date.date);
          }
        } catch {}
      }
      if (rel && !g.released && !g.rel_manual) {
        g.released = rel;
        delete g.rel_why;
      }
      if (!(rel || g.released)) g.mtry = Date.now();
      else delete g.mtry;
      save();
    } catch {}
    await sleep(500);
  }
}

// ---------- Emuladores (PCSX2) ----------
let emuBusy = false;
const PS2 = 'PlayStation 2';
const EMU_DEF_FLAGS = ['-batch', '-fullscreen', '-nogui'],
  EMU_DEF_EXTS = ['.iso', '.chd'];
const emuOf = id => (data.emus || []).find(x => x.id === id);
const emuArgs = (rom, flags, pos) =>
  pos === 'before' && flags.length ? `${flags.join(' ')} "${rom}"` : `"${rom}"${flags.length ? ' ' + flags.join(' ') : ''}`;
const normExts = a => [
  ...new Set(
    (a || [])
      .map(
        x =>
          '.' +
          String(x)
            .trim()
            .toLowerCase()
            .replace(/^\.+/, '')
            .replace(/[^a-z0-9]/g, '')
      )
      .filter(x => x.length > 1)
  )
];
function emuMigrate() {
  if (data.emu && !data.emus)
    data.emus = [
      {
        id: 'pcsx2',
        name: 'PCSX2',
        platform: PS2,
        exe: data.emu.pcsx2 || '',
        roms: data.emu.roms || '',
        flags: Array.isArray(data.emu.flags) ? data.emu.flags : EMU_DEF_FLAGS,
        exts: Array.isArray(data.emu.exts) && data.emu.exts.length ? data.emu.exts : EMU_DEF_EXTS
      }
    ];
  if (data.emus) for (const g of data.games || []) if (g.rom && !g.emu) g.emu = (data.emus[0] || {}).id || '';
}
const romTitle = f => {
  const n = path
    .basename(f)
    .replace(new RegExp(path.extname(f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'), '')
    .replace(/[\[(][^\])]*[\])]/g, ' ')
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*$/, '')
    .trim();
  return n || path.basename(f).replace(/\.(iso|chd)$/i, '');
};
function walkRoms(dir, depth, out, exts) {
  let es = [];
  try {
    es = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of es) {
    const p = path.join(dir, e.name);
    if (e.isFile() && exts.includes(path.extname(e.name).toLowerCase())) out.push(p);
    else if (e.isDirectory() && depth < 4 && !/^(\$recycle\.bin|system volume information)$/i.test(e.name))
      walkRoms(p, depth + 1, out, exts);
  }
  return out;
}
async function emuEnrich(g) {
  try {
    const r = await mcInfo(g);
    if (r) {
      if (r.released && !g.rel_manual) g.released = r.released;
    }
  } catch {}
  if (data.config.sgdb) {
    try {
      if (!g.cover) {
        const p = await sgPage(g, 0, 'cover');
        if (p.items[0]) await wallSave(g, p.items[0].url, 'cover');
        g.sgc = 1;
      }
    } catch {}
    try {
      if (!g.logo) {
        const p = await sgPage(g, 0, 'logo');
        if (p.items[0]) await wallSave(g, p.items[0].url, 'logo');
        g.sgl = 1;
      }
    } catch {}
  }
}
async function emuImport(id) {
  const c = emuOf(id);
  if (!c) return;
  if (EXCL(c.platform)) {
    msg = `${c.platform} está na lista de exclusão (Configurações).`;
    return;
  }
  if (!c.exe || !fs.existsSync(c.exe)) {
    msg = `${c.name}: escolha o executável do emulador primeiro.`;
    return;
  }
  if (!c.roms || !isDirP(c.roms)) {
    msg = `${c.name}: escolha a pasta das ROMs primeiro.`;
    return;
  }
  if (!c.exts || !c.exts.length) {
    msg = `${c.name}: adicione pelo menos um formato de ROM.`;
    return;
  }
  emuBusy = true;
  try {
    const have = new Set(data.games.filter(g => g.rom).map(g => g.rom.toLowerCase()));
    const files = walkRoms(c.roms, 0, [], c.exts).filter(f => !have.has(f.toLowerCase()));
    const fresh = [];
    for (const f of files) {
      const g = {
        id: rid(),
        name: romTitle(f),
        platform: c.platform,
        genres: [],
        status: '',
        review: '',
        exe: c.exe,
        cwd: path.dirname(c.exe) + path.sep,
        args: emuArgs(f, c.flags || [], c.pos),
        rom: f,
        emu: c.id,
        steam_min: 0,
        tracked_s: 0,
        manual_s: 0,
        last_played: 0,
        finished: null,
        added: now()
      };
      data.games.push(g);
      fresh.push(g);
    }
    if (fresh.length) {
      data.sideCons = data.sideCons || [];
      if (!data.sideCons.includes(c.platform)) data.sideCons.push(c.platform);
    }
    save();
    let n = 0;
    for (const g of fresh) {
      msg = `${c.name}: buscando dados dos jogos... (${++n}/${fresh.length}) ${g.name}`;
      await emuEnrich(g);
      save();
      await sleep(400);
    }
    msg = fresh.length ? `${c.name}: ${fresh.length} jogo(s) importado(s).` : `${c.name}: nenhum jogo novo encontrado na pasta.`;
  } catch (e) {
    msg = `${c.name}: erro ao importar (${e.message})`;
  } finally {
    emuBusy = false;
  }
}

// Preenche capa e logo do SteamGridDB so nos jogos que ainda nao tem (nao mexe nos ja definidos nem refaz os ja tentados)
async function sgFill(only) {
  if (!data.config.sgdb) return;
  const todo = (only || data.games).filter(g => (!g.cover && !g.sgc) || (!g.logo && !g.sgl) || (!g.wall && !g.sgh));
  let n = 0;
  for (const g of todo) {
    if (stopRefresh) break;
    try {
      msg = `Buscando capas, logos e papéis de parede no SteamGridDB... (${++n}/${todo.length})`;
      if (!g.cover && !g.sgc) {
        const r = await sgPage(g, 0, 'cover');
        if (r.items[0]) await wallSave(g, r.items[0].url, 'cover');
        g.sgc = 1;
      }
      if (!g.logo && !g.sgl) {
        const r = await sgPage(g, 0, 'logo');
        if (r.items[0]) await wallSave(g, r.items[0].url, 'logo');
        g.sgl = 1;
      }
      if (!g.wall && !g.sgh) {
        const r = await sgPage(g, 0, 'hero');
        if (r.items[0]) await wallSave(g, r.items[0].url, 'wall');
        g.sgh = 1;
      }
      save();
      await sleep(250);
    } catch (e) {
      if (/401|403/.test(e.message || '')) break;
    }
  }
  save();
}
// So aceita pedidos das paginas do proprio app (file:// dentro da pasta do app); sites abertos em outras janelas nao conseguem usar a API
const APPDIR = path.resolve(__dirname).toLowerCase();
function fromApp(e) {
  try {
    const u = e.senderFrame && e.senderFrame.url;
    if (!u || !u.startsWith('file:')) return false;
    return path.resolve(require('url').fileURLToPath(u)).toLowerCase().startsWith(APPDIR);
  } catch {
    return false;
  }
}
const fromWall = e => !!(wpWin && !wpWin.isDestroyed() && e.sender === wpWin.webContents);
ipcMain.on('wall-close', e => {
  if (!fromWall(e)) return;
  if (wpWin && !wpWin.isDestroyed()) wpWin.close();
  if (win && !win.isDestroyed()) {
    win.show();
    win.focus();
  }
});
ipcMain.on('wall-pick', async (e, p) => {
  if (!fromWall(e) || !p || typeof p.src !== 'string' || !/^(https?:|data:image\/)/i.test(p.src)) return;
  const g = data.games.find(x => x.id === wpGame) || (wpGame === 'novo' ? { id: 'tmp' } : null);
  if (!g || !p || typeof p.src !== 'string') return;
  const r = await wallSave(g, p.src);
  if (r.error) {
    dialog.showMessageBox(wpWin && !wpWin.isDestroyed() ? wpWin : win, { type: 'warning', message: r.error });
    return;
  }
  if (wpWin && !wpWin.isDestroyed()) wpWin.close();
  if (win && !win.isDestroyed()) {
    win.webContents.executeJavaScript('wallDone(' + JSON.stringify(wpGame === 'novo' ? r.file || '' : '') + ')').catch(() => {});
    win.show();
    win.focus();
  }
});

ipcMain.handle('api', async (_e, p, b) => {
  if (!fromApp(_e)) return { error: 'Pedido recusado.' };
  b = b || {};
  const g = find(b.id);
  switch (p) {
    case 'grp_set':
      data.grpOn = !!b.on;
      grpSync();
      save();
      return { ok: true };
    case 'grp_link': {
      const a = data.games.find(x => x.id === b.id),
        w = data.games.find(x => x.id === b.with);
      if (!a || !w || a === w) return { error: 'Jogo não encontrado.' };
      data.grpNo = (data.grpNo || []).filter(i => i !== a.id && i !== w.id);
      data.grpLink = data.grpLink || {};
      data.grpLink[a.id] = 'id:' + w.id;
      grpSync(w.id);
      save();
      return { ok: true };
    }
    case 'grp_split': {
      const a = data.games.find(x => x.id === b.id);
      if (!a) return {};
      if (data.grpLink) delete data.grpLink[a.id];
      data.grpNo = [...new Set([...(data.grpNo || []), a.id])];
      save();
      return { ok: true };
    }
    case 'state':
      return {
        grpOn: data.grpOn !== false,
        grp: grpMap(),
        version: app.getVersion(),
        musicDir: MUSDIR(),
        videoDir: VIDDIR(),
        games: data.games,
        lists: data.lists,
        running: [...running],
        inst: data.games.filter(g => (g.appid && steamApps.has(g.appid)) || (g.lkey && launcherInst.has(g.lkey))).map(g => g.id),
        coversDir: COVERS(),
        updNew: data.updNotify === false ? null : UPDNEW,
        top5: (data.top5 || []).filter(id => data.games.some(g => g.id === id)).slice(0, 5),
        profile: profOut(),
        config: {
          ovlPause: data.ovlPause !== false,
          intro: data.introMode || 'def',
          introUrl: data.introFile && fs.existsSync(U(data.introFile)) ? pathToFileURL(U(data.introFile)).href : '',
          introName: data.introName || '',
          stNames: data.stNames || {},
          updNotify: data.updNotify !== false,
          autoRefresh: data.autoRefresh !== false,
          key: data.config.key || '',
          steamid: data.config.steamid || '',
          sgdb: data.config.sgdb || '',
          fam: data.config.fam || '',
          famOn: !!data.config.famOn,
          gh: data.config.gh || '',
          emus: data.emus || [],
          emuBusy,
          startup: (() => {
            try {
              return !!app.getLoginItemSettings({ args: ['--startup'] }).openAtLogin;
            } catch {
              return false;
            }
          })(),
          startMin: data.startMin !== false,
          ghRepo: data.config.ghRepo || ''
        },
        dataDir: app.getPath('userData'),
        platforms: data.platforms || [],
        plHidden: data.plHidden || [],
        gHidden: data.gHidden || [],
        sidePlats: data.sidePlats || LCH.SIDE_DEF,
        sideCons: data.sideCons || [],
        plNames: data.plNames || {},
        keys: keysAll(),
        padKeys: padKeysAll(),
        shotSnd: data.shotSnd || '',
        shotVol: data.shotVol ?? 80,
        shotsDir: SHOTS(),
        plIcons: data.plIcons || {},
        exclP: data.exclP || [],
        gExtra: data.gExtra || [],
        pending: busy ? data.games.filter(needInfo).length : 0,
        refreshing,
        msg
      };
    case 'save': {
      let x = g;
      if (x && 'exe' in b && b.exe !== x.exe) delete x.exeAuto; // .exe escolhido a mao: o app nao mexe mais
      if (!x) {
        x = { id: rid(), steam_min: 0, tracked_s: 0, manual_s: 0, last_played: 0, finished: null, added: now() };
        data.games.push(x);
      }
      for (const k of [
        'name',
        'platform',
        'genres',
        'status',
        'score',
        'replays',
        'review',
        'exe',
        'meta',
        'meta_url',
        'tracked_s',
        'manual_s',
        'hidden',
        'cat',
        'finished',
        'released',
        'sortname',
        'fav',
        'proc',
        'cwd',
        'args',
        'rom',
        'emu',
        'logoSize',
        'logoX',
        'logoY',
        'logoHide',
        'wallFlip',
        'recHide',
        'bpLogoSize',
        'bpLogoX',
        'bpLogoY',
        'bpLogoW'
      ])
        if (k in b) x[k] = b[k];
      if ('released' in b) x.rel_manual = b.released != null;
      if (data.gHidden && b.genres) data.gHidden = data.gHidden.filter(n => !b.genres.includes(n));
      if (x.score == null) delete x.score;
      if (!Array.isArray(x.replays) || !x.replays.length) delete x.replays;
      const fin = x.status === 'Zerado' || x.status === 'Completado';
      if (fin && !x.finished && b.finished === undefined) x.finished = now();
      grpSync(x.id);
      save();
      return { ok: true, id: x.id };
    }

    case 'delete':
      if (g) {
        rmCover(g);
        rmWall(g);
        rmLogo(g);
        rmSq(g);
        rmBgm(g);
        if (g.lkey) data.lIgnored = [...new Set([...(data.lIgnored || []), g.lkey])];
        if (g.appid) data.lIgnored = [...new Set([...(data.lIgnored || []), 'steam:' + g.appid])];
      }
      data.games = data.games.filter(x => x.id !== b.id);
      data.lists.forEach(l => (l.ids = l.ids.filter(i => i !== b.id)));
      save();
      return { ok: true };
    case 'config':
      data.config = {
        key: String(b.key || '').trim(),
        steamid: String(b.steamid || '').trim(),
        sgdb: b.sgdb || '',
        fam: b.fam || '',
        famOn: !!b.famOn,
        gh: b.gh || '',
        ghRepo: (b.ghRepo || '').trim()
      };
      save();
      return { ok: true };
    case 'sync':
      if (!data.config.key || !data.config.steamid) {
        msg = 'Preencha a chave da API e o SteamID da Steam.';
        return { ok: true };
      }
      msg = 'Sincronizando...';
      steamSync();
      return { ok: true };
    case 'refresh_stop':
      if (refreshing || busy) {
        stopRefresh = true;
        msg = 'Parando...';
      }
      return { ok: true };
    case 'refresh': {
      stopRefresh = false;
      if (b.full) for (const x of data.games) x.info4 = false;
      save();
      msg = 'Atualizando...';
      refreshing = true;
      steamSync().finally(async () => {
        try {
          const lr = await launchersImport({ discover: true });
          msg = lr && lr.novos ? `${lr.novos} jogo(s) novo(s) encontrado(s) nos launchers.` : 'Atualizando...';
        } catch {}
        try {
          const sn = await steamLocalImport();
          if (sn) msg += ` Steam: ${sn} jogo(s) instalado(s) novo(s).`;
        } catch {}
        try {
          await sgFill();
        } catch {}
        try {
          await fillInfo();
        } catch {}
        try {
          await refreshAllInfo();
        } catch {}
        refreshing = false;
        if (stopRefresh) msg = 'Atualização interrompida.';
        stopRefresh = false;
      });
      return { ok: true };
    }
    case 'side_set': {
      const ok = new Set(LCH.CATALOG),
        prev = data.sidePlats || [];
      data.sidePlats = [...new Set((b.list || []).filter(x => ok.has(x)))];
      const off = new Set(data.sideOff || []);
      for (const x of prev) if (!data.sidePlats.includes(x)) off.add(x);
      for (const x of data.sidePlats) off.delete(x);
      data.sideOff = [...off];
      save();
      return { ok: true };
    }
    case 'pl_rename': {
      const n = String(b.name || '').slice(0, 60),
        l = String(b.label || '')
          .trim()
          .slice(0, 40);
      if (!n) return { ok: false };
      data.plNames = data.plNames || {};
      if (!l || l === n) delete data.plNames[n];
      else data.plNames[n] = l;
      save();
      return { ok: true };
    }
    case 'side_set2': {
      data.sideCons = [...new Set((b.list || []).filter(x => typeof x === 'string' && x.length && x.length < 40))];
      save();
      return { ok: true };
    }
    case 'steam_test':
      try {
        return await steamTest(b.key, b.steamid);
      } catch (e) {
        return { ok: false, lines: ['✗ ' + e.message] };
      }
    case 'diag':
      try {
        const f = await diagReport();
        shell.showItemInFolder(f);
        return { ok: true, file: f };
      } catch (e) {
        return { error: e.message };
      }
    case 'launch_scan':
      try {
        return await launchersImport({ force: !!b.force, only: b.only || null });
      } catch (e) {
        return { counts: {}, msg: 'Erro ao procurar: ' + e.message };
      }
    case 'upd_check':
      try {
        return await updCheck();
      } catch (e) {
        return { ok: false, msg: 'Sem conexão com o GitHub: ' + e.message };
      }
    case 'upd_prog':
      return UPD;
    case 'upd_install':
      try {
        return await updInstall();
      } catch (e) {
        return { ok: false, msg: 'Erro: ' + e.message };
      }
    case 'open_data':
      shell.openPath(app.getPath('userData'));
      return { ok: true };
    case 'pick': {
      const r = await dialog.showOpenDialog(win, {
        properties: ['openFile'],
        filters: [
          { name: 'Executável ou script', extensions: ['exe', 'bat', 'cmd'] },
          { name: 'Todos', extensions: ['*'] }
        ]
      });
      return { path: r.canceled ? '' : r.filePaths[0] };
    }
    case 'emu_save': {
      data.emus = data.emus || [];
      let c = emuOf(b.id),
        old = null,
        oldPos = null;
      if (!c) {
        c = { id: rid(), name: 'Novo emulador', platform: PS2, exe: '', roms: '', flags: [], exts: [] };
        data.emus.push(c);
      } else {
        old = [...(c.flags || [])];
        oldPos = c.pos;
      }
      const q = v =>
        String(v || '')
          .replace(/^"+|"+$/g, '')
          .trim();
      if ('name' in b) c.name = String(b.name || '').trim() || c.name;
      if ('platform' in b && b.platform) c.platform = String(b.platform);
      if ('exe' in b) c.exe = q(b.exe);
      if ('roms' in b) c.roms = q(b.roms);
      if (b.pos === 'before' || b.pos === 'after') c.pos = b.pos;
      if (Array.isArray(b.flags)) c.flags = b.flags.map(x => String(x).trim()).filter(Boolean);
      if (Array.isArray(b.exts)) c.exts = normExts(b.exts);
      // jogos importados que ainda usam o comando padrao antigo acompanham a mudanca
      if (old && (JSON.stringify(old) !== JSON.stringify(c.flags) || oldPos !== c.pos))
        for (const g of data.games)
          if (g.rom && g.emu === c.id && g.args === emuArgs(g.rom, old, oldPos)) g.args = emuArgs(g.rom, c.flags, c.pos);
      save();
      return { ok: true, id: c.id };
    }
    case 'profile_set':
      data.profile = data.profile || {};
      if ('name' in b)
        data.profile.name = String(b.name || '')
          .trim()
          .slice(0, 40);
      // ordem e seções visíveis da tela de perfil
      if (Array.isArray(b.secs)) data.profile.secs = b.secs.map(String).slice(0, 300);
      if (Array.isArray(b.secOff)) data.profile.secOff = b.secOff.map(String).slice(0, 300);
      if (typeof b.avBorder === 'boolean') data.profile.avBorder = b.avBorder;
      if ('t5c' in b) data.profile.t5c = /^#[0-9a-f]{6}$/i.test(String(b.t5c || '')) ? String(b.t5c).toLowerCase() : '';
      if (Array.isArray(b.shotPick))
        data.profile.shotPick = b.shotPick
          .map(String)
          .filter(f => shotPath(f))
          .slice(0, 6);
      if (b.shotSpd != null) data.profile.shotSpd = Math.max(1, Math.min(10, Math.round(+b.shotSpd) || 5));
      save();
      return { ok: true };
    case 'profile_img': {
      // guarda a imagem recortada (usada na tela) e a original + posição/zoom, para poder ajustar de novo depois
      const k = b.kind === 'banner' ? 'banner' : 'avatar',
        P = (data.profile = data.profile || {}),
        rm = f => {
          if (f)
            try {
              fs.unlinkSync(U(f));
            } catch {}
        },
        put = (d, name) => {
          const m = /^data:image\/(png|jpe?g|webp|gif);base64,/.exec(String(d || ''));
          if (!m) throw new Error('Imagem inválida.');
          const buf = Buffer.from(String(d).split(',')[1] || '', 'base64');
          // animadas (WebP/APNG/GIF) do SteamGridDB passam fácil de 30 MB
          if (buf.length < 100) throw new Error('Imagem inválida.');
          if (buf.length > 250e6) throw new Error('Imagem grande demais (mais de 250 MB).');
          fs.mkdirSync(U('perfil'), { recursive: true });
          const f = `perfil/${name}-${Date.now()}.${m[1] === 'png' ? 'png' : m[1] === 'webp' ? 'webp' : m[1] === 'gif' ? 'gif' : 'jpg'}`;
          fs.writeFileSync(U(f), buf);
          return f;
        };
      try {
        if (!b.data) {
          rm(P[k]);
          rm(P[k + 'Src']);
          rm(P[k + 'A']);
          delete P[k];
          delete P[k + 'Src'];
          delete P[k + 'St'];
          delete P[k + 'A'];
        } else {
          const nf = put(b.data, k);
          rm(P[k]);
          P[k] = nf;
          // banner animado: a animação fica à parte e o arquivo acima é o quadro parado
          if (!b.keep) {
            rm(P[k + 'A']);
            delete P[k + 'A'];
          }
          if (b.anim) P[k + 'A'] = put(b.anim, k + '-anim');
          if (b.src) {
            const ns = put(b.src, k + '-orig');
            rm(P[k + 'Src']);
            P[k + 'Src'] = ns;
          } else if (!b.keep) {
            rm(P[k + 'Src']);
            delete P[k + 'Src'];
          }
          const st = b.st || {};
          if (P[k + 'Src'] && [st.z, st.cx, st.cy].every(v => Number.isFinite(+v))) P[k + 'St'] = { z: +st.z, cx: +st.cx, cy: +st.cy };
          else delete P[k + 'St'];
        }
      } catch (e) {
        return { error: e.message };
      }
      save();
      return { ok: true };
    }
    case 'top5_set': {
      const ok = new Set(data.games.map(g => g.id));
      data.top5 = [...new Set((b.ids || []).filter(id => ok.has(id)))].slice(0, 5);
      save();
      return { ok: true };
    }
    case 'emu_del': {
      data.emus = (data.emus || []).filter(x => x.id !== b.id);
      save();
      return { ok: true };
    }
    case 'emu_import': {
      if (emuBusy) return { ok: true };
      const c = emuOf(b.id);
      msg = (c ? c.name : 'Emulador') + ': procurando ROMs...';
      emuImport(b.id);
      return { ok: true };
    }
    case 'pick_rom': {
      const c = emuOf(b.id) || {};
      const r = await dialog.showOpenDialog(win, {
        properties: ['openFile'],
        defaultPath: c.roms && isDirP(c.roms) ? c.roms : undefined,
        filters: [
          { name: 'ROM', extensions: (c.exts && c.exts.length ? c.exts : EMU_DEF_EXTS).map(x => x.slice(1)) },
          { name: 'Todos', extensions: ['*'] }
        ]
      });
      return { path: r.canceled ? '' : r.filePaths[0] };
    }
    case 'st_names': {
      const o = {};
      for (const [k, v] of Object.entries(b.names || {}))
        if (['Backlog', 'Jogando', 'Zerado', 'Completado', 'Pausado', 'Abandonado'].includes(k) && typeof v === 'string' && v.trim())
          o[k] = v.trim().slice(0, 24);
      data.stNames = o;
      save();
      return { ok: true };
    }
    case 'auto_refresh_set':
      data.autoRefresh = !!b.on;
      save();
      return { ok: true };
    case 'upd_notify_set':
      data.updNotify = !!b.on;
      if (!b.on) UPDNEW = null;
      save();
      if (b.on) updWatch();
      return { ok: true };
    case 'startup_set': {
      data.startMin = b.min !== false;
      save();
      try {
        app.setLoginItemSettings({ openAtLogin: !!b.on, args: ['--startup'] });
      } catch {}
      return { ok: true };
    }
    case 'pick_dir': {
      const r = await dialog.showOpenDialog(win, {
        properties: ['openDirectory'],
        defaultPath: b.start && fs.existsSync(b.start) ? b.start : undefined
      });
      return { path: r.canceled ? '' : r.filePaths[0] };
    }
    case 'play': {
      if (!g) return {};
      LASTPLAY = { id: g.id, t: Date.now() };
      if (!b.install) {
        LAUNCHED.set(g.id, { t: Date.now(), seen: false });
        keysSync();
      }
      if (b.install && g.appid && !steamApps.has(g.appid)) {
        await shell.openExternal('steam://install/' + g.appid);
        return { ok: true };
      }
      if (b.install && g.lkey && !launcherInst.has(g.lkey)) {
        const id = g.lkey.split(':')[1] || '';
        if (g.platform === 'GOG' && /^\d+$/.test(id)) {
          await shell.openExternal('goggalaxy://openGameView/' + id);
          return { ok: true };
        }
        if (g.uri) {
          if (/^shell:/i.test(g.uri)) cp.spawn('explorer.exe', [g.uri], { detached: true, stdio: 'ignore' }).unref();
          else await shell.openExternal(g.uri);
          return { ok: true };
        }
        return { error: 'Abra o launcher dele para instalar.' };
      }
      if (g.lkey && !g.appid && !launcherInst.has(g.lkey) && !(g.exe && fs.existsSync(g.exe)) && !g.uri) {
        const id = g.lkey.split(':')[1] || '';
        if (g.platform === 'GOG' && /^\d+$/.test(id)) {
          try {
            await shell.openExternal('goggalaxy://openGameView/' + id);
          } catch {}
          return { ok: true };
        }
        return { error: 'Instale o jogo antes de jogar (ele ainda não está instalado no launcher).' };
      }
      if (g.uri && g.lkey && (launcherInst.has(g.lkey) || !g.exe || !fs.existsSync(g.exe))) {
        if (/^shell:/i.test(g.uri)) cp.spawn('explorer.exe', [g.uri], { detached: true, stdio: 'ignore' }).unref();
        else await shell.openExternal(g.uri);
      } else if (g.appid && (g.exeAuto || !g.exe)) {
        const a = String(g.args || '').trim();
        await shell.openExternal(a ? `steam://run/${g.appid}//${encodeURIComponent(a)}/` : 'steam://rungameid/' + g.appid);
      } else if (g.exe && fs.existsSync(g.exe)) {
        const cwd = g.cwd && isDirP(g.cwd) ? g.cwd : '',
          args = parseArgs(g.args);
        if (args.length || (cwd && cwd.replace(/[\\/]+$/, '').toLowerCase() !== path.dirname(g.exe).toLowerCase())) {
          const ok = await new Promise(res => {
            try {
              const bat = /\.(bat|cmd)$/i.test(g.exe);
              const c = bat
                ? cp.spawn('cmd.exe', ['/c', '"' + g.exe + '"', ...args.map(a => (/\s/.test(a) ? '"' + a + '"' : a))], {
                    cwd: cwd || path.dirname(g.exe),
                    detached: true,
                    stdio: 'ignore',
                    windowsVerbatimArguments: true
                  })
                : cp.spawn(g.exe, args, { cwd: cwd || path.dirname(g.exe), detached: true, stdio: 'ignore' });
              c.once('error', () => res(false));
              c.once('spawn', () => {
                c.unref();
                res(true);
              });
            } catch {
              res(false);
            }
          });
          if (!ok) {
            const e = await shell.openPath(g.exe);
            if (e) return { error: e };
          }
        } else {
          const e = await shell.openPath(g.exe);
          if (e) return { error: e };
        }
      } else if (g.appid) await shell.openExternal('steam://rungameid/' + g.appid);
      else return { error: 'Vincule o executável (.exe) do jogo para poder jogar por aqui.' };
      // Com .exe/processo vinculado, 'Ultimo jogo' e o status so mudam quando o jogo realmente abrir (o track() detecta)
      if (!(g.proc || (g.exe && !/\.(bat|cmd)$/i.test(g.exe)))) {
        if (!g.status || g.status === 'Backlog' || g.status === 'Pausado') g.status = 'Jogando';
        g.last_played = now();
      }
      save();
      setTimeout(track, 4000);
      return { ok: true };
    }
    case 'shots':
      // capturas escolhidas à mão para o perfil (na ordem escolhida; as que sumiram são ignoradas)
      if (Array.isArray(b.files)) {
        const want = b.files.map(shotPath).filter(Boolean);
        const all = shotsList(null, 3000).items;
        return { items: want.map(f => all.find(x => x.f.toLowerCase() === f.toLowerCase())).filter(Boolean) };
      }
      return shotsList(b.id, b.lim);
    case 'shot_del': {
      const f = shotPath(b.f);
      if (!f) return { error: 'Arquivo inválido.' };
      try {
        await shell.trashItem(f);
      } catch {
        try {
          fs.unlinkSync(f);
        } catch (e) {
          return { error: 'Não consegui apagar a captura.' };
        }
      }
      return { ok: true };
    }
    case 'shot_wall': {
      const f = shotPath(b.f),
        gg = data.games.find(x => x.id === b.id);
      if (!f || !gg) return { error: 'Não encontrei o jogo dessa captura.' };
      let im = nativeImage.createFromPath(f);
      if (im.isEmpty()) return { error: 'Não consegui abrir a imagem.' };
      const sz = im.getSize();
      if (sz.width > 2560) im = im.resize({ width: 2560, quality: 'best' });
      const r = await wallSave(gg, 'data:image/jpeg;base64,' + im.toJPEG(92).toString('base64'), 'wall');
      if (r && r.error) return r;
      save();
      return { ok: true };
    }
    case 'shot_show': {
      const f = shotPath(b.f);
      if (f) shell.showItemInFolder(f);
      return { ok: true };
    }
    case 'shots_open': {
      const d = b.id ? shotDir(data.games.find(x => x.id === b.id)) : SHOTS();
      try {
        fs.mkdirSync(d, { recursive: true });
      } catch {}
      shell.openPath(d);
      return { ok: true };
    }

    case 'keys_set': {
      const k = {};
      for (const n of Object.keys(KEYS_DEF)) {
        const v = String((b.keys || {})[n] ?? KEYS_DEF[n]).slice(0, 40);
        k[n] = v;
      }
      data.keys = k;
      delete data.keyAlways; // os atalhos só valem com jogo aberto pelo launcher
      save();
      REG = null;
      keysSync();
      return { ok: true, fail: REGFAIL };
    }
    case 'ovl_info': {
      const g = data.games.find(x => x.id === OVLG) || null,
        pick = x =>
          x && {
            id: x.id,
            name: x.name,
            platform: x.platform,
            cover: x.cover || '',
            capsule: x.capsule || '',
            appid: x.appid,
            last_played: x.last_played || 0,
            secs: ownSecs(x),
            session: RUNAT[x.id] ? Math.floor((Date.now() - RUNAT[x.id]) / 1000) : 0
          };
      return {
        game: pick(g),
        coversDir: COVERS(),
        keys: keysAll(),
        padOvl: padKeysAll().ovl || [],
        shots: shotsList(g ? g.id : null).items.slice(0, 200)
      };
    }
    case 'ovl_kill': {
      const pid = OVLPID;
      if (!pid) return { error: 'Não encontrei o processo do jogo.' };
      await ovlResume(); // jogo congelado nao consegue fechar sozinho
      const alive = () => {
        try {
          process.kill(pid, 0);
          return true;
        } catch {
          return false;
        }
      };
      const tk = f =>
        new Promise(r => cp.execFile('taskkill', [...(f ? ['/F'] : []), '/T', '/PID', String(pid)], { windowsHide: true }, () => r()));
      await tk(false);
      for (let i = 0; i < 8 && alive(); i++) await new Promise(r => setTimeout(r, 400));
      if (alive()) {
        await tk(true);
        await new Promise(r => setTimeout(r, 1000));
      }
      if (alive()) return { error: 'Não consegui fechar o jogo (ele pode estar protegido por anticheat).' };
      OVLPID = 0;
      OVLHWND = '';
      if (ovlVisible()) ovlWin.hide();
      // volta o launcher/Big Picture para a frente (sem isso a barra de tarefas do Windows ficava por cima)
      if (win && !win.isDestroyed() && win.isVisible()) {
        win.show();
        win.focus();
        setTimeout(() => {
          if (!win || win.isDestroyed()) return;
          fgFocus(hwndOf(win)).catch(() => {});
          if (win.isFullScreen()) {
            // por um instante fica acima de tudo, para a barra de tarefas sair da frente
            win.setAlwaysOnTop(true, 'screen-saver');
            setTimeout(() => {
              if (win && !win.isDestroyed()) win.setAlwaysOnTop(false);
            }, 600);
          }
        }, 250);
      }
      setTimeout(track, 500);
      return { ok: true };
    }

    case 'shots_del': {
      let n = 0;
      for (const x of (b.fs || []).slice(0, 2000)) {
        const f = shotPath(x);
        if (!f) continue;
        try {
          await shell.trashItem(f);
          n++;
        } catch {
          try {
            fs.unlinkSync(f);
            n++;
          } catch {}
        }
      }
      return { ok: true, n };
    }
    case 'shot_snd': {
      if ('v' in b) data.shotSnd = String(b.v || '').slice(0, 2000);
      if ('vol' in b) data.shotVol = Math.max(0, Math.min(100, +b.vol || 0));
      save();
      return { ok: true };
    }
    case 'ovl_close':
      await ovlHide();
      return { ok: true };
    case 'win_ctl':
      if (win && !win.isDestroyed()) {
        if (b.a === 'min') win.minimize();
        else if (b.a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
        else if (b.a === 'close') win.close();
      }
      return { ok: true };
    case 'tb': {
      const ok = c => /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(String(c || ''));
      if (ok(b.color) && ok(b.symbol)) {
        data.tbColor = b.color;
        data.tbSym = b.symbol;
        try {
          win.setTitleBarOverlay({ color: b.color, symbolColor: b.symbol, height: Math.max(32, Math.min(48, +b.height || 44)) });
        } catch {}
      }
      return { ok: true };
    }
    case 'bp_full':
      if (win) {
        if (b.on) {
          if (!BPF) BPPREV = win.isFullScreen();
          BPF = true;
          win.setFullScreen(true);
        } else {
          BPF = false;
          win.setFullScreen(!!BPPREV);
        }
      }
      return { ok: true };
    case 'pad_keys': {
      const k = {};
      for (const n of Object.keys(PADK_DEF)) {
        const v = (b.keys || {})[n];
        k[n] = Array.isArray(v)
          ? v
              .map(String)
              .filter(x => PADBTN.includes(x))
              .slice(0, 4)
          : PADK_DEF[n];
      }
      data.padKeys = k;
      save();
      return { ok: true };
    }
    case 'pad_rec':
      PADREC = !!b.on;
      return { ok: true };
    case 'pad_info':
      return { ok: PAD.ok, err: PAD.err, sdl: PAD.sdl, pads: PAD.pads };
    case 'stop': {
      if (!g || !g.exe) return { error: 'Esse jogo não tem .exe vinculado.' };
      const pn = (g.proc || path.win32.basename(g.exe)).replace(/"/g, '');
      const vivo = () =>
        new Promise(r =>
          cp.execFile('tasklist', ['/fi', `IMAGENAME eq ${pn}`, '/fo', 'csv', '/nh'], { windowsHide: true }, (e, o) =>
            r(
              !e &&
                String(o)
                  .toLowerCase()
                  .includes('"' + pn.toLowerCase() + '"')
            )
          )
        );
      const kill = f =>
        new Promise(r => cp.execFile('taskkill', [...(f ? ['/F'] : []), '/T', '/IM', pn], { windowsHide: true }, () => r()));
      await kill(false);
      for (let i = 0; i < 10 && (await vivo()); i++) await new Promise(r => setTimeout(r, 500));
      if (await vivo()) {
        await kill(true);
        await new Promise(r => setTimeout(r, 1200));
      }
      if (await vivo()) return { error: 'Não consegui fechar o jogo (ele pode estar protegido por anticheat).' };
      setTimeout(track, 500);
      return { ok: true };
    }
    case 'list_save': {
      const l = data.lists.find(x => x.id === b.id);
      if (l) {
        if (b.name) l.name = b.name;
        if ('ranked' in b) l.ranked = !!b.ranked;
      } else data.lists.push({ id: rid(), name: b.name, ids: b.ids || [], ranked: true });
      save();
      return { ok: true };
    }
    case 'list_delete':
      data.lists = data.lists.filter(x => x.id !== b.id);
      save();
      return { ok: true };
    case 'list_order': {
      const l = data.lists.find(x => x.id === b.id);
      if (!l) return {};
      const set = new Set(l.ids),
        ord = (b.ids || []).filter(i => set.has(i));
      l.ids = [...ord, ...l.ids.filter(i => !ord.includes(i))];
      save();
      return { ok: true };
    }
    case 'list_toggle': {
      const l = data.lists.find(x => x.id === b.list);
      if (!l) return {};
      // jogo agrupado: tirar da lista tira todas as versoes; colocar coloca so a principal
      const gm = grpMap(),
        grp = Object.values(gm).find(a => a.includes(b.game)) || [b.game];
      if (grp.some(i => l.ids.includes(i))) l.ids = l.ids.filter(i => !grp.includes(i));
      else l.ids = [...l.ids, grp[0]];
      save();
      return { ok: true };
    }
    case 'bt_batt': {
      if (process.platform !== 'win32') return { list: [] };
      if (BTB.t && Date.now() - BTB.t < 20000 && !b.force) return { list: BTB.list };
      if (!BTB.p)
        BTB.p = new Promise(res => {
          const ps =
            "$k='{104EA319-6EE2-4701-BD47-8DDBF425BBE5} 2';$o=@();Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue | Where-Object { $_.InstanceId -match '^(BTHENUM|BTHLE|BTHLEDEVICE|BTHHFENUM)' } | ForEach-Object { $d=$_; $b=(Get-PnpDeviceProperty -InstanceId $d.InstanceId -KeyName $k -ErrorAction SilentlyContinue).Data; if ($b -ne $null) { $o += [pscustomobject]@{n=$d.FriendlyName;b=[int]$b;c=[string]$d.Class;s=[string]$d.Status} } }; ConvertTo-Json -Compress -InputObject @($o)";
          cp.execFile(
            'powershell.exe',
            ['-NoProfile', '-NonInteractive', '-Command', ps],
            { windowsHide: true, timeout: 25000, maxBuffer: 4e6 },
            (e, out) => {
              let list = [];
              try {
                const j = JSON.parse(String(out || '').trim() || '[]');
                list = (Array.isArray(j) ? j : [j]).filter(x => x && x.n && x.s === 'OK');
              } catch {}
              const clean = n =>
                String(n)
                  .replace(/\s+(Hands-?Free( AG)?( Audio)?|Stereo|Avrcp Transport|A2DP|LE|AG Audio)\s*$/i, '')
                  .trim();
              const by = new Map();
              for (const x of list) {
                const n = clean(x.n),
                  k = n.toLowerCase();
                const cur = by.get(k);
                if (!cur || (x.b > 0 && cur.b === 0)) by.set(k, { name: n, battery: x.b, cls: x.c });
              }
              BTB.list = [...by.values()];
              BTB.t = Date.now();
              BTB.p = null;
              res();
            }
          );
        });
      await BTB.p;
      return { list: BTB.list };
    }
    case 'snd_pick': {
      const ev =
        String(b.ev || '')
          .replace(/[^a-z]/g, '')
          .slice(0, 12) || 'som';
      const r = await dialog.showOpenDialog(win, {
        title: 'Escolher som',
        properties: ['openFile'],
        filters: [{ name: 'Áudio', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'opus', 'webm'] }]
      });
      if (r.canceled || !r.filePaths[0]) return {};
      const src = r.filePaths[0];
      if (fs.statSync(src).size > 15e6) return { error: 'Arquivo grande demais (máx. 15 MB).' };
      const dir = path.join(app.getPath('userData'), 'sons');
      fs.mkdirSync(dir, { recursive: true });
      for (const f of fs.readdirSync(dir))
        if (f.startsWith(ev + '-'))
          try {
            fs.unlinkSync(path.join(dir, f));
          } catch {}
      const dst = path.join(dir, `${ev}-${Date.now()}-${path.basename(src).replace(/[^\w.\- ]+/g, '_')}`);
      fs.copyFileSync(src, dst);
      return { url: require('url').pathToFileURL(dst).href };
    }
    case 'pick_img': {
      const r = await dialog.showOpenDialog(win, {
        properties: ['openFile'],
        filters: [{ name: 'Imagens', extensions: Object.keys(MIME) }]
      });
      if (r.canceled) return {};
      const f = r.filePaths[0];
      return {
        data: `data:${MIME[path.extname(f).slice(1).toLowerCase()] || 'image/png'};base64,${fs.readFileSync(f).toString('base64')}`
      };
    }
    case 'img_b64': {
      try {
        const u = String(b.url || '');
        let buf,
          ct = 'image/jpeg';
        if (/^file:/i.test(u)) {
          const p = path.resolve(require('url').fileURLToPath(u));
          const dn = path.dirname(p).toLowerCase();
          if (dn !== COVERS().toLowerCase() && dn !== U('perfil').toLowerCase()) return { error: 'x' };
          buf = fs.readFileSync(p);
          ct = /\.png$/i.test(p) ? 'image/png' : /\.webp$/i.test(p) ? 'image/webp' : 'image/jpeg';
        } else {
          const r = await fetch(u);
          if (!r.ok) throw 0;
          ct = r.headers.get('content-type') || ct;
          buf = Buffer.from(await r.arrayBuffer());
        }
        return { data: `data:${ct};base64,${buf.toString('base64')}` };
      } catch {
        return { error: 'img' };
      }
    }

    case 'save_imgs': {
      // Varias imagens de uma vez (lista exportada em partes): escolhe o lugar da primeira e salva as outras na mesma pasta
      const ext = b.ext === 'jpg' ? 'jpg' : 'png',
        clean = n =>
          String(n || 'lista')
            .replace(/[\\/:*?"<>|]+/g, ' ')
            .trim()
            .slice(0, 90) || 'lista',
        its = (b.items || []).slice(0, 200);
      if (!its.length) return { error: 'Nada para salvar.' };
      const r = await dialog.showSaveDialog(win, {
        defaultPath: path.join(app.getPath('pictures'), clean(its[0].name) + '.' + ext),
        filters: [{ name: ext === 'jpg' ? 'JPEG' : 'PNG', extensions: [ext] }]
      });
      if (r.canceled || !r.filePath) return { canceled: true };
      const dir = path.dirname(r.filePath),
        out = [];
      its.forEach((it, i) => {
        let f = i === 0 ? r.filePath : path.join(dir, clean(it.name) + '.' + ext),
          k = 2;
        while (i > 0 && fs.existsSync(f)) f = path.join(dir, `${clean(it.name)} (${k++}).${ext}`);
        fs.writeFileSync(f, Buffer.from(String(it.data).split(',')[1] || '', 'base64'));
        out.push(f);
      });
      shell.showItemInFolder(out[0]);
      return { ok: true, paths: out };
    }
    case 'fetch_img': {
      try {
        const r = await fetch(b.url);
        if (!r.ok) throw 0;
        return {
          data: `data:${r.headers.get('content-type') || 'image/jpeg'};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`
        };
      } catch {
        return { error: 'Falha ao baixar a imagem.' };
      }
    }
    case 'cover_data': {
      if (!g) return {};
      fs.mkdirSync(COVERS(), { recursive: true });
      rmCover(g);
      g.cover = `${g.id}-${Date.now()}.jpg`;
      fs.writeFileSync(path.join(COVERS(), g.cover), Buffer.from(b.data.split(',')[1], 'base64'));
      // capa animada: o .jpg acima é o quadro parado (usado quando o app não está em foco); a animação fica à parte
      const an = animBuf(b.anim);
      if (an) {
        g.coverA = `${g.id}-${Date.now()}-anim.${an.ext}`;
        fs.writeFileSync(path.join(COVERS(), g.coverA), an.buf);
      }
      g.sgc = 1;
      save();
      return { ok: true };
    }
    case 'wall_open': {
      if (!g && b.id !== 'novo') return { error: 'Salve o jogo primeiro.' };
      const R = { 1080: '1920x1080', 1440: '2560x1440', 2160: '3840x2160', uw1080: '2560x1080', uw1440: '3440x1440', uw2160: '5120x2160' };
      const q = String(b.q || (g && g.name) || '').trim() + ' wallpaper imagesize:' + (R[b.res] || R['1080']);
      wpGame = g ? g.id : 'novo';
      if (!wpWin || wpWin.isDestroyed()) {
        wpWin = new BrowserWindow({
          width: 1280,
          height: 860,
          title: 'Google Imagens - escolha o wallpaper',
          autoHideMenuBar: true,
          webPreferences: {
            preload: path.join(__dirname, 'wallpre.js'),
            contextIsolation: true,
            sandbox: true,
            partition: 'persist:google'
          }
        });
        wpWin.webContents.setUserAgent(wpWin.webContents.getUserAgent().replace(/\s?(Electron|registrando-games)\/\S+/gi, ''));
        wpWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
        // so navega dentro do Google (sites de terceiros nao abrem nessa janela)
        const gOk = u => {
          try {
            const x = new URL(u);
            return x.protocol === 'https:' && /(^|\.)(google\.[a-z.]{2,8}|gstatic\.com|googleusercontent\.com)$/i.test(x.hostname);
          } catch {
            return false;
          }
        };
        wpWin.webContents.on('will-navigate', (ev, u) => {
          if (!gOk(u)) ev.preventDefault();
        });
        wpWin.webContents.on('will-redirect', (ev, u) => {
          if (!gOk(u)) ev.preventDefault();
        });
        wpWin.on('closed', () => {
          wpWin = null;
        });
      }
      wpWin.loadURL('https://www.google.com/search?tbm=isch&hl=pt-BR&q=' + encodeURIComponent(q));
      if (b.bp) wpWin.setFullScreen(true);
      wpWin.show();
      wpWin.focus();
      return { ok: true };
    }
    case 'logo_set': {
      if (!g) return { error: 'Salve o jogo primeiro.' };
      try {
        if (!/^https:\/\/[a-z0-9.-]*steamgriddb\.com\//i.test(String(b.url))) return { error: 'Link não permitido.' };
      } catch {}
      return await wallSave(g, b.url, 'logo');
    }
    case 'wall_attach': {
      if (!g || !/^tmp-wp-\d+\.\w+$/.test(String(b.file || ''))) return { ok: false };
      const src = path.join(COVERS(), b.file);
      if (!fs.existsSync(src)) return { ok: false };
      wpKeep(g);
      rmWall(g);
      g.wall = `${g.id}-wp-${Date.now()}${path.extname(b.file)}`;
      fs.renameSync(src, path.join(COVERS(), g.wall));
      wpKeep(g);
      save();
      return { ok: true };
    }

    case 'img_local': {
      if (!g) return { error: 'Salve o jogo primeiro.' };
      if (!/^data:image\//.test(String(b.data || '')) || !['logo', 'wall', 'sq'].includes(b.kind)) return { error: 'Imagem inválida.' };
      return await wallSave(g, b.data, b.kind);
    }
    case 'abyss': {
      const q = String(b.q || (g && (g.wpname || g.name)) || '').trim();
      if (!q) return { error: 'Digite o nome do jogo.' };
      if (g && b.q) {
        if (nzn(b.q) !== nzn(g.name)) g.wpname = b.q;
        else delete g.wpname;
        save();
      }
      const pg = (b.page || 0) + 1,
        UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
      let h = '';
      try {
        const r = await fetch('https://wall.alphacoders.com/search.php?search=' + encodeURIComponent(q) + (pg > 1 ? '&page=' + pg : ''), {
          headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', Accept: 'text/html' },
          signal: AbortSignal.timeout(20000)
        });
        if (!r.ok) return { error: 'O Wallpaper Abyss não respondeu (' + r.status + ').' };
        h = await r.text();
      } catch (e) {
        return { error: 'Não consegui acessar o Wallpaper Abyss: ' + e.message };
      }
      const seen = new Set(),
        items = [];
      for (const m of h.matchAll(
        /https?:\/\/(?:images\d*|mfiles|initiate)\.alphacoders\.com\/([\w\/]+?)\/thumb(?:big|-\d+)?-(\d+)\.(jpe?g|png|webp)/gi
      )) {
        const id = m[2];
        if (seen.has(id)) continue;
        seen.add(id);
        const host = m[0].match(/^https?:\/\/[^/]+/)[0];
        items.push({ thumb: m[0], url: `${host}/${m[1]}/${id}.${m[3].toLowerCase()}` });
      }
      const more = new RegExp('[?&]page=' + (pg + 1) + '\\b').test(h) || /rel=["']next["']/i.test(h);
      if (!items.length && pg === 1 && /cloudflare|captcha|challenge/i.test(h))
        return { error: 'O Wallpaper Abyss bloqueou a busca agora. Tente de novo em alguns minutos ou use o SteamGridDB.' };
      return { items, page: b.page || 0, more: more && items.length > 0, total: null, pages: null };
    }
    case 'wall_url': {
      const t = g || (b.id === 'novo' ? { id: 'tmp' } : null);
      if (!t) return { error: 'Jogo não encontrado.' };
      const u = String(b.url || '');
      if (!/^https:\/\/[a-z0-9.-]*(steamgriddb|alphacoders)\.com\//i.test(u)) return { error: 'Link não permitido.' };
      const alts = /alphacoders/i.test(u)
        ? [u, ...['jpg', 'jpeg', 'png', 'webp'].map(x => u.replace(/\.\w+$/, '.' + x)).filter(x => x !== u)]
        : [u];
      let r = { error: 'Não consegui baixar essa imagem.' };
      for (const x of alts) {
        r = await wallSave(t, x, 'wall');
        if (!r.error) break;
      }
      if (r.error) return r;
      if (t.id === 'tmp') {
        const f = path.join(COVERS(), r.file),
          n = `tmp-wp-${Date.now()}${path.extname(r.file)}`;
        try {
          fs.renameSync(f, path.join(COVERS(), n));
        } catch {}
        return { ok: true, tmp: n };
      }
      return r;
    }
    case 'sq_sgdb': {
      if (!g) return { error: 'Jogo não encontrado.' };
      if (!/^https:\/\/[a-z0-9.-]*steamgriddb\.com\//i.test(String(b.url))) return { error: 'Link não permitido.' };
      return await wallSave(g, b.url, 'sq');
    }
    case 'sq_clear':
      if (g) {
        rmSq(g);
        save();
      }
      return { ok: true };

    case 'logo_clear':
      if (g) {
        rmLogo(g);
        g.sgl = 1;
        save();
      }
      return { ok: true };
    case 'bgm_search': {
      const q = String(b.q || '')
        .trim()
        .slice(0, 150);
      if (!q) return { items: [] };
      try {
        const j = JSON.parse(await ytRun(['--flat-playlist', '-J', 'ytsearch24:' + q], null, 90000));
        return {
          items: (j.entries || [])
            .filter(e => e && e.id && e.live_status !== 'is_live' && e.live_status !== 'is_upcoming' && !/\/shorts\//.test(e.url || ''))
            .map(e => ({ id: e.id, t: e.title || '', ch: e.channel || e.uploader || '', d: Math.round(e.duration || 0) }))
        };
      } catch (e) {
        return { error: e.message };
      }
    }
    case 'bgm_get': {
      const id = String(b.vid || '');
      if (!/^[\w-]{6,20}$/.test(id)) return { error: 'Vídeo inválido.' };
      try {
        const f = await bgmGet(id);
        return { ok: true, file: f, url: pathToFileURL(path.join(BGM_TMP(), f)).href };
      } catch (e) {
        bgmProg('', -1);
        if (e.message === '__cancel') return { canceled: true };
        return { error: 'Não consegui baixar: ' + e.message };
      }
    }
    case 'bgm_set': {
      if (!g) return { error: 'Salve o jogo primeiro.' };
      const src = path.join(BGM_TMP(), path.basename(String(b.file || '')));
      if (!b.file || !fs.existsSync(src)) return { error: 'Baixe a música de novo.' };
      rmBgm(g);
      const nm = bgmFile(g, b.name, (path.extname(src) || '.m4a').toLowerCase().slice(0, 6));
      try {
        fs.copyFileSync(src, path.join(MUSDIR(), nm));
      } catch (e) {
        return { error: 'Não consegui salvar a música: ' + e.message };
      }
      g.bgm = nm;
      g.bgmName = String(b.name || '').slice(0, 200);
      if (b.vid) g.bgmVid = String(b.vid);
      save();
      return { ok: true };
    }
    case 'bgm_pick': {
      if (!g) return { error: 'Salve o jogo primeiro.' };
      const r = await dialog.showOpenDialog(win, {
        title: 'Escolher música de fundo',
        properties: ['openFile'],
        filters: [
          { name: 'Áudio', extensions: ['mp3', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'wav', 'flac', 'webm', 'mp4'] },
          { name: 'Todos os arquivos', extensions: ['*'] }
        ]
      });
      if (r.canceled || !r.filePaths[0]) return { canceled: true };
      const src = r.filePaths[0];
      rmBgm(g);
      const nm = bgmFile(g, path.basename(src, path.extname(src)), (path.extname(src) || '.mp3').toLowerCase().slice(0, 6));
      try {
        fs.copyFileSync(src, path.join(MUSDIR(), nm));
      } catch (e) {
        return { error: 'Não consegui copiar: ' + e.message };
      }
      g.bgm = nm;
      g.bgmName = path.basename(src, path.extname(src));
      save();
      return { ok: true };
    }
    case 'bgm_vol':
      if (g) {
        g.bgmVol = Math.max(0, Math.min(100, Math.round(+b.v || 0)));
        save();
      }
      return { ok: true };
    case 'wp_list':
      if (!g) return { items: [] };
      {
        const it = wpList(g);
        return { items: it, cur: (g.wall && g.wallLib) || '' };
      }
    case 'wp_use': {
      if (!g) return { error: 'Salve o jogo primeiro.' };
      const a = wpFile(b.file);
      if (!a) return { error: 'Papel de parede não encontrado.' };
      wpKeep(g);
      rmWall(g);
      fs.mkdirSync(COVERS(), { recursive: true });
      const n = `${g.id}-wp-${Date.now()}${path.extname(a).toLowerCase()}`;
      try {
        fs.copyFileSync(a, path.join(COVERS(), n));
      } catch (e) {
        save();
        return { error: 'Não consegui usar esse papel de parede: ' + e.message };
      }
      g.wall = n;
      g.wallLib = String(b.file);
      save();
      return { ok: true, file: n };
    }
    case 'wp_del': {
      if (!g) return { ok: false };
      const f = String(b.file || ''),
        a = wpFile(f);
      if (!a) return { ok: false };
      try {
        fs.unlinkSync(a);
      } catch (e) {
        return { error: 'Não consegui apagar: ' + e.message };
      }
      // o que estava em uso sai do jogo também (igual ao wallpaper animado)
      for (const x of data.games) if (x.wallLib === f) rmWall(x);
      save();
      return { ok: true };
    }
    case 'wp_folder': {
      if (!g) return { ok: false };
      if (g.wall && !wpFile(g.wallLib)) wpKeep(g);
      const dir = path.join(WPDIR(), wvDir(g));
      fs.mkdirSync(dir, { recursive: true });
      save();
      shell.openPath(dir);
      return { ok: true };
    }
    case 'wv_list':
      if (!g) return { items: [] };
      {
        const it = wvList(g);
        return { items: it, cur: g.wallv || '', dir: wvDir(g) };
      }
    case 'wv_get': {
      if (!g) return { error: 'Salve o jogo primeiro.' };
      const id = String(b.vid || '');
      if (!/^[\w-]{6,20}$/.test(id)) return { error: 'Vídeo inválido.' };
      try {
        const f = await wvGet(g, id, b.name, b.h);
        return { ok: true, file: f };
      } catch (e) {
        wvProg('', -1, id);
        if (e.message === '__cancel') return { canceled: true };
        return { error: 'Não consegui baixar: ' + e.message };
      }
    }
    case 'wv_formats': {
      // resoluções que o vídeo tem no YouTube
      const id = String(b.vid || '');
      if (!/^[\w-]{6,20}$/.test(id)) return { error: 'Vídeo inválido.' };
      try {
        const j = JSON.parse(await ytRun(['-J', 'https://www.youtube.com/watch?v=' + id], null, 120000));
        const M = new Map();
        for (const f of j.formats || []) {
          if (!f.height || !f.vcodec || f.vcodec === 'none' || /storyboard|mhtml/i.test(f.format_note || '') || f.ext === 'mhtml') continue;
          const h = f.height,
            x = M.get(h) || { h, fps: 0, size: 0, codec: '' };
          x.fps = Math.max(x.fps, Math.round(f.fps || 0));
          const sz = f.filesize || f.filesize_approx || 0;
          if (sz > x.size) x.size = sz;
          if (/^avc1/.test(f.vcodec)) x.codec = 'H.264';
          else if (!x.codec && /^vp0?9/.test(f.vcodec)) x.codec = 'VP9';
          else if (!x.codec) x.codec = /^av01/.test(f.vcodec) ? 'AV1' : f.vcodec.split('.')[0];
          M.set(h, x);
        }
        return { items: [...M.values()].filter(x => x.h >= 360).sort((a, b) => b.h - a.h), d: j.duration || 0 };
      } catch (e) {
        return { error: 'Não consegui ver as resoluções: ' + e.message };
      }
    }
    case 'ovl_pause_set':
      data.ovlPause = !!b.on;
      save();
      if (!b.on) ovlResume();
      return { ok: true };
    case 'yt_cancel': {
      const k = String(b.key || '');
      ytKill(YT_RUN.get(k));
      return { ok: true };
    }
    case 'wv_use': {
      if (!g) return { error: 'Salve o jogo primeiro.' };
      const f = String(b.file || '');
      if (!f || f.includes('..') || !fs.existsSync(path.join(VIDDIR(), f))) return { error: 'Vídeo não encontrado.' };
      g.wallv = f;
      save();
      return { ok: true };
    }
    case 'wv_off':
      if (g) {
        delete g.wallv;
        save();
      }
      return { ok: true };
    case 'wv_del': {
      if (!g) return { ok: false };
      const f = String(b.file || '');
      if (!f || f.includes('..')) return { ok: false };
      try {
        fs.unlinkSync(path.join(VIDDIR(), f));
      } catch (e) {
        return { error: 'Não consegui apagar: ' + e.message };
      }
      for (const x of data.games) if (x.wallv === f) delete x.wallv;
      save();
      return { ok: true };
    }
    case 'wv_pick': {
      if (!g) return { error: 'Salve o jogo primeiro.' };
      const r = await dialog.showOpenDialog(win, {
        title: 'Escolher vídeo para o papel de parede',
        properties: ['openFile'],
        filters: [
          { name: 'Vídeos', extensions: ['mp4', 'm4v', 'webm', 'mkv', 'mov', 'ogv'] },
          { name: 'Todos os arquivos', extensions: ['*'] }
        ]
      });
      if (r.canceled || !r.filePaths[0]) return { canceled: true };
      const src = r.filePaths[0],
        d = wvDir(g),
        ext = (path.extname(src) || '.mp4').toLowerCase().slice(0, 6),
        base = bgmCl(path.basename(src, path.extname(src))) || 'Vídeo';
      fs.mkdirSync(path.join(VIDDIR(), d), { recursive: true });
      let n = base + ext,
        i = 2;
      while (fs.existsSync(path.join(VIDDIR(), d, n))) n = `${base} (${i++})${ext}`;
      try {
        fs.copyFileSync(src, path.join(VIDDIR(), d, n));
      } catch (e) {
        return { error: 'Não consegui copiar o vídeo: ' + e.message };
      }
      save();
      return { ok: true, file: d + '/' + n };
    }
    case 'wv_folder': {
      if (!g) return { ok: false };
      const dir = path.join(VIDDIR(), wvDir(g));
      fs.mkdirSync(dir, { recursive: true });
      save();
      shell.openPath(dir);
      return { ok: true };
    }
    case 'bgm_folder': {
      fs.mkdirSync(MUSDIR(), { recursive: true });
      const f = g && g.bgm && path.join(MUSDIR(), g.bgm);
      if (f && fs.existsSync(f)) shell.showItemInFolder(f);
      else shell.openPath(MUSDIR());
      return { ok: true };
    }
    case 'intro_set': {
      const m = ['def', 'off', 'custom'].includes(b.mode) ? b.mode : 'def';
      if (m === 'custom' && !(data.introFile && fs.existsSync(U(data.introFile)))) return { error: 'Escolha um vídeo primeiro.' };
      data.introMode = m;
      save();
      return { ok: true };
    }
    case 'intro_pick': {
      const r = await dialog.showOpenDialog(win, {
        title: 'Escolher vídeo da intro do Big Picture',
        properties: ['openFile'],
        filters: [
          { name: 'Vídeos', extensions: ['mp4', 'm4v', 'webm', 'mkv', 'mov', 'ogv'] },
          { name: 'Todos os arquivos', extensions: ['*'] }
        ]
      });
      if (r.canceled || !r.filePaths[0]) return { canceled: true };
      const src = r.filePaths[0],
        nm = 'intro-' + Date.now() + (path.extname(src) || '.mp4').toLowerCase().slice(0, 6);
      try {
        fs.copyFileSync(src, U(nm));
      } catch (e) {
        return { error: 'Não consegui copiar o vídeo: ' + e.message };
      }
      if (data.introFile && data.introFile !== nm)
        try {
          fs.unlinkSync(U(data.introFile));
        } catch {}
      data.introFile = nm;
      data.introName = path.basename(src);
      data.introMode = 'custom';
      save();
      return { ok: true, url: pathToFileURL(U(nm)).href };
    }
    case 'intro_clear': {
      if (data.introFile)
        try {
          fs.unlinkSync(U(data.introFile));
        } catch {}
      delete data.introFile;
      delete data.introName;
      if (data.introMode === 'custom') data.introMode = 'def';
      save();
      return { ok: true };
    }
    case 'bgm_clear':
      if (g) {
        rmBgm(g);
        save();
      }
      return { ok: true };
    case 'wall_clear':
      if (g) {
        rmWall(g);
        save();
      }
      return { ok: true };
    case 'cover_clear':
      if (g) {
        rmCover(g);
        g.sgc = 1;
        save();
      }
      return { ok: true };
    case 'sgdb': {
      if (!g && !(b.id === 'novo' && (b.q || '').trim())) return {};
      if (!data.config.sgdb) return { error: 'Cole sua chave do SteamGridDB em Configurações.' };
      try {
        if (!g) {
          if (!data.config.sgdb) return { error: 'Cole sua chave do SteamGridDB em Configurações.' };
          return await sgPage({ id: 'novo', name: (b.q || '').trim() }, b.page || 0, b.kind, b.anim);
        }
        let t = g;
        const q = (b.q || '').trim();
        if (q && nzn(q) !== nzn(g.name)) {
          t = { ...g, name: q, appid: null };
          if (!b.page) {
            g.sgname = q;
            save();
          }
        } else if (!b.page && g.sgname) {
          delete g.sgname;
          save();
        }
        return await sgPage(t, b.page || 0, b.kind, b.anim);
      } catch (e) {
        return {
          error: e.message.includes('401') ? 'Chave do SteamGridDB inválida. Confira em Configurações.' : 'SteamGridDB: ' + e.message
        };
      }
    }

    case 'genre_add': {
      const n = (b.name || '').trim();
      if (!n) return { ok: false };
      data.gExtra = data.gExtra || [];
      if (!data.gExtra.some(x => x.toLowerCase() === n.toLowerCase())) data.gExtra.push(n);
      data.gHidden = (data.gHidden || []).filter(x => x.toLowerCase() !== n.toLowerCase());
      save();
      return { ok: true };
    }
    case 'genre_del': {
      const n = (b.name || '').trim();
      if (!n) return { ok: false };
      data.gHidden = [...new Set([...(data.gHidden || []), n])];
      data.gExtra = (data.gExtra || []).filter(x => x !== n);
      for (const g of data.games) if ((g.genres || []).includes(n)) g.genres = g.genres.filter(x => x !== n);
      save();
      return { ok: true };
    }
    case 'pl_icon': {
      const n = String(b.name || '').trim();
      if (!n) return { ok: false };
      data.plIcons = data.plIcons || {};
      const v = String(b.icon || '');
      if (!v) delete data.plIcons[n];
      else if (/^data:image\//.test(v) ? v.length < 400000 : /^[\w-]{1,40}$/.test(v)) data.plIcons[n] = v;
      save();
      return { ok: true };
    }
    case 'platform_purge': {
      const n = String(b.name || '').trim();
      if (!n) return { ok: false };
      const ids = new Set((b.ids || []).map(String));
      for (const x of data.games)
        if (ids.has(x.id)) {
          rmCover(x);
          rmWall(x);
          rmLogo(x);
          rmSq(x);
          rmBgm(x);
        }
      data.games = data.games.filter(x => !ids.has(x.id));
      data.lists.forEach(l => (l.ids = l.ids.filter(i => !ids.has(i))));
      data.exclP = [...new Set([...(data.exclP || []), n])];
      data.sidePlats = (data.sidePlats || LCH.SIDE_DEF).filter(x => x !== n);
      data.sideCons = (data.sideCons || []).filter(x => x !== n);
      save();
      return { ok: true, n: ids.size };
    }
    case 'excl_set': {
      data.exclP = (b.list || []).map(String);
      save();
      return { ok: true };
    }
    case 'meta_refresh': {
      if (refreshing) return { error: 'Já tem uma atualização em andamento.' };
      const ids = new Set((b.ids || []).map(String)),
        gs = data.games.filter(x => ids.has(x.id));
      if (!gs.length) return { ok: true };
      for (const x of gs) {
        delete x.sgc;
        delete x.sgl;
        delete x.sgh;
        delete x.mtry;
        if (x.appid) x.info4 = false;
      }
      refreshing = true;
      stopRefresh = false;
      msg = `Atualizando ${b.name || 'jogos'}...`;
      (async () => {
        try {
          await batchRelease(gs.filter(x => x.appid));
        } catch {}
        try {
          await sgFill(gs);
        } catch {}
        try {
          await fillInfo();
        } catch {}
        try {
          await refreshAllInfo();
        } catch {}
        refreshing = false;
        msg = stopRefresh ? 'Atualização interrompida.' : `${b.name || 'Jogos'}: metadados atualizados.`;
        stopRefresh = false;
        save();
      })();
      return { ok: true };
    }

    case 'sgdb_test': {
      if (!data.config.sgdb) return { msg: 'Cole a chave primeiro.' };
      try {
        await sg('/search/autocomplete/zelda');
        return { msg: 'Chave válida ✔' };
      } catch (e) {
        return { msg: e.message.includes('401') ? 'Chave inválida.' : 'Falha ao testar: ' + e.message };
      }
    }
    case 'meta': {
      try {
        const r = await scoreFor({ ...(g || {}), name: b.name || (g || {}).name, platform: b.platform || (g || {}).platform });
        if (r.score != null) return { meta: r.score, url: r.url, note: r.note };
        return { error: 'Não achei a nota do Metacritic para esse jogo. Você pode digitar manualmente.' };
      } catch (e) {
        return { error: 'Falha ao buscar: ' + e.message };
      }
    }
    case 'reldate': {
      try {
        const t = { ...(g || {}), name: b.name || (g || {}).name, platform: b.platform || (g || {}).platform };
        let r = null;
        try {
          r = await mcInfo(t);
        } catch {}
        if (r && r.released) return { released: r.released, from: 'Metacritic' };
        let id = t.appid;
        if (!id && isPC(t.platform)) id = await steamSearchId(t.name, true);
        if (id) {
          const d = (await steamDetails(id)).data || {},
            x = d.release_date && parseRel(d.release_date.date);
          if (x) return { released: x, from: 'loja Steam (o Metacritic não respondeu)' };
        }
        return { error: 'Não achei a data de lançamento para esse jogo.' };
      } catch (e) {
        return { error: 'Falha ao buscar: ' + e.message };
      }
    }
    case 'lookup': {
      try {
        const o = await lookup({ name: b.name, platform: b.platform });
        return o.meta != null || o.released || o.cover ? o : { error: 'Não encontrei dados para esse nome.' };
      } catch (e) {
        return { error: 'Falha ao buscar: ' + e.message };
      }
    }
    case 'list_add': {
      const l = data.lists.find(x => x.id === b.id);
      if (!l) return {};
      for (const i of b.ids || []) if (!l.ids.includes(i)) l.ids.push(i);
      save();
      return { ok: true };
    }
  }
});

// ---- Controles (SDL3 num processo separado) ----
const BTB = { t: 0, list: [], p: null };
const PAD = { ok: false, err: '', sdl: '', pads: [], proc: null, tries: 0 };
function padStart() {
  try {
    const pr = utilityProcess.fork(path.join(__dirname, 'pad.js'), [], { serviceName: 'Registrando Games - Controles', stdio: 'ignore' });
    PAD.proc = pr;
    pr.on('message', m => {
      if (!m || !m.t) return;
      if (m.t === 'ok') {
        PAD.ok = true;
        PAD.sdl = m.sdl || '';
        return;
      }
      if (m.t === 'fail') {
        PAD.ok = false;
        PAD.err = m.err || 'falhou';
        PAD.tries = 99;
        return;
      }
      if (m.t === 'conn') {
        PAD.pads = PAD.pads
          .filter(x => x.id !== m.id)
          .concat({ id: m.id, name: m.name, type: m.type, south: m.south, power: m.power || null });
      }
      if (m.t === 'pow') {
        const x = PAD.pads.find(y => y.id === m.id);
        if (x) x.power = m.power;
      }
      if (m.t === 'disc') {
        PAD.pads = PAD.pads.filter(x => x.id !== m.id);
      }
      if (padCombo(m)) return;
      if (!win || win.isDestroyed()) return;
      // Janela do Google Imagens (wallpaper) aberta pelo Big Picture: o controle navega nela
      if ((m.t === 'down' || m.t === 'up') && wpWin && !wpWin.isDestroyed() && wpWin.isFocused()) {
        wpWin.webContents.send('pad', m);
        return;
      }
      // Big Picture com um jogo aberto: o botao Home do controle abre/fecha a sobreposicao (igual a Steam)
      if ((m.t === 'down' || m.t === 'up') && ovlVisible()) {
        ovlWin.webContents.send('pad', m);
        return;
      }
      // So repassa os botoes (inclusive o Home) quando o app esta em primeiro plano
      // gravando um atalho: entrega mesmo sem foco (o botão Xbox pode abrir a Game Bar e tirar o foco do app no meio da gravação)
      if ((m.t === 'down' || m.t === 'up') && !win.isFocused() && !PADREC) return;
      win.webContents.send('pad', m);
    });
    pr.on('exit', () => {
      PAD.ok = false;
      PAD.proc = null;
      PAD.pads = [];
      if (++PAD.tries <= 3 && !quitting) setTimeout(padStart, 3000);
    });
  } catch (e) {
    PAD.err = String((e && e.message) || e);
  }
}

// Lembra se a janela estava maximizada / em tela cheia (e o tamanho), para abrir igual na proxima vez.
// A tela cheia do Big Picture nao conta: ela e do modo, nao da janela.
let BPF = false,
  BPPREV = false,
  wsT = null;
function winStSave() {
  if (!win || win.isDestroyed() || win.isMinimized() || BPF) return;
  clearTimeout(wsT);
  wsT = setTimeout(() => {
    try {
      if (!win || win.isDestroyed() || win.isMinimized() || BPF) return;
      data.winSt = { max: win.isMaximized(), fs: win.isFullScreen(), b: win.getNormalBounds() };
      save();
    } catch {}
  }, 600);
}
function winStBounds() {
  const w = data.winSt && data.winSt.b;
  if (!w || !(w.width > 300 && w.height > 200)) return {};
  try {
    const { screen } = require('electron');
    const a = screen.getDisplayMatching(w).workArea;
    if (w.x + 80 > a.x + a.width || w.y + 40 > a.y + a.height || w.x + w.width < a.x + 80 || w.y < a.y - 10)
      return { width: w.width, height: w.height };
    return { x: w.x, y: w.y, width: w.width, height: w.height };
  } catch {
    return {};
  }
}
// ---------- Agrupar jogos com o mesmo nome (ex.: Assassin's Creed II na Steam e na Ubisoft) ----------
// O card mostra um jogo so; status, nota, review etc. sao compartilhados; o tempo de cada launcher fica separado.
const grpNorm = n =>
  String(n || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '');
function grpKey(g) {
  return 'k:' + grpNorm(g.name);
}
const grpYear = g => (g.released ? new Date(g.released * 1000).getUTCFullYear() : null);
// Mesmo nome mas lancamentos distantes (ex.: Resident Evil 4 de 2005 e o remake de 2023) NAO agrupam.
// Diferenca de ate 2 anos ainda agrupa (portes de PC costumam sair um pouco depois).
function grpGroups() {
  const no = new Set(data.grpNo || []),
    L = data.grpLink || {},
    byId = new Map(data.games.map(g => [g.id, g])),
    m = new Map(),
    linked = [];
  for (const g of data.games) {
    if (no.has(g.id) || g.cat) continue;
    if (L[g.id] && String(L[g.id]).startsWith('id:') && byId.has(String(L[g.id]).slice(3))) {
      linked.push(g);
      continue;
    }
    const k = grpKey(g);
    if (k === 'k:') continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(g);
  }
  const out = [];
  for (const arr of m.values()) {
    const dated = arr.filter(grpYear).sort((x, y) => grpYear(x) - grpYear(y)),
      undated = arr.filter(g => !grpYear(g)),
      parts = [];
    for (const g of dated) {
      const last = parts[parts.length - 1];
      if (last && grpYear(g) - grpYear(last[last.length - 1]) <= 2) last.push(g);
      else parts.push([g]);
    }
    if (parts.length <= 1) out.push([...(parts[0] || []), ...undated]);
    else {
      out.push(...parts);
    }
  }
  // agrupados a mao ("Agrupar com..."): entram no grupo do jogo escolhido
  for (const g of linked) {
    const t = byId.get(String(L[g.id]).slice(3));
    let grp = out.find(a => a.includes(t));
    if (!grp) {
      grp = [t];
      out.push(grp);
    }
    if (!grp.includes(g)) grp.push(g);
  }
  return out.filter(a => a.length > 1);
}
const instIds = () =>
  new Set(
    data.games
      .filter(g => (g.appid && steamApps.has(g.appid)) || (g.lkey && launcherInst.has(g.lkey)) || (g.exe && !g.appid && !g.lkey))
      .map(g => g.id)
  );
const ownSecs = g => Math.max(0, (g.steam_min || 0) * 60 + (g.tracked_s || 0) + (g.manual_s || 0) - (g.idle_s || 0));
function grpPrimary(a, inst) {
  return (
    a.find(g => g.appid || canonPl(g.platform) === 'steam') ||
    a.find(g => (inst || instIds()).has(g.id)) ||
    [...a].sort((x, y) => ownSecs(y) - ownSecs(x))[0]
  );
}
const canonPl = p =>
  String(p || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
function grpMap() {
  if (data.grpOn === false) return {};
  const inst = instIds(),
    out = {};
  for (const a of grpGroups()) {
    const p = grpPrimary(a, inst);
    out[p.id] = [p.id, ...a.filter(g => g !== p).map(g => g.id)];
  }
  return out;
}
const GRP_SHARED = ['status', 'finished', 'score', 'review', 'fav', 'hidden', 'genres', 'replays', 'released', 'rel_manual'];
const emptyV = v => v == null || v === '' || (Array.isArray(v) && !v.length) || v === false;
// src: jogo que acabou de ser editado (vira a fonte). Sem src: junta o que estiver vazio na principal e copia para todos.
function grpSync(src) {
  if (data.grpOn === false) return;
  for (const a of grpGroups()) {
    const from = src ? a.find(g => g.id === src) : null;
    if (src && !from) continue;
    const p = from || grpPrimary(a);
    if (!from)
      for (const g of a)
        if (g !== p) for (const k of GRP_SHARED) if (emptyV(p[k]) && !emptyV(g[k])) p[k] = JSON.parse(JSON.stringify(g[k]));
    for (const g of a)
      if (g !== p)
        for (const k of GRP_SHARED) {
          if (p[k] === undefined) delete g[k];
          else g[k] = JSON.parse(JSON.stringify(p[k]));
        }
    // listas: se uma versao esta numa lista, a principal tambem fica
    const pr = grpPrimary(a);
    for (const l of data.lists || []) if (a.some(g => l.ids.includes(g.id)) && !l.ids.includes(pr.id)) l.ids.push(pr.id);
  }
}

// ---------- Capturas de tela, atalhos globais e sobreposicao (Shift+Tab) ----------
// As capturas ficam em Imagens\RG Capturas\<nome do jogo>. Os atalhos so ficam "presos" no Windows enquanto
// um jogo esta aberto (assim F12 / Shift+Tab continuam funcionando normalmente nos outros programas).
const SHOTS = () => path.join(app.getPath('pictures'), 'RG Capturas');
const THUMBS = () => path.join(app.getPath('userData'), 'capturas-mini');
const KEYS_DEF = { bp: 'F11', shot: 'F9', ovl: 'F10' };
const keysAll = () => ({ ...KEYS_DEF, ...(data.keys || {}) });
const RUNAT = {};
// Jogos abertos pelo launcher: só eles podem usar a sobreposição e o atalho de captura
const LAUNCHED = new Map();
function launchedOk(g) {
  const L = g && LAUNCHED.get(g.id);
  if (!L) return false;
  if (running.has(g.id)) return true;
  if (L.seen) return false; // já foi detectado aberto e fechou
  // ainda não apareceu nos processos: espera um pouco (o .exe conhecido) ou o dia (jogo sem .exe conhecido, ex.: pela Steam)
  return Date.now() - L.t < (pnOf(g) ? 15 * 60e3 : 12 * 3600e3);
}
const launchedNow = () =>
  [...LAUNCHED.keys()]
    .map(id => data.games.find(g => g.id === id))
    .filter(launchedOk)
    .sort((a, b) => LAUNCHED.get(b.id).t - LAUNCHED.get(a.id).t);
let LASTPLAY = null,
  REG = null,
  REGFAIL = [],
  SHOTBUSY = false,
  ovlWin = null,
  toastWin = null,
  toastT = 0,
  ovlAt = 0;
const fsafe = s =>
  String(s || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/[. ]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'Sem nome';
function shotGame() {
  const ids = [...running].filter(id => data.games.some(g => g.id === id));
  if (ids.length) return data.games.find(g => g.id === ids.sort((a, b) => (RUNAT[b] || 0) - (RUNAT[a] || 0))[0]);
  if (LASTPLAY && Date.now() - LASTPLAY.t < 12 * 3600e3) return data.games.find(g => g.id === LASTPLAY.id) || null;
  return null;
}
function shotDir(g) {
  if (!g) return path.join(SHOTS(), 'Outros');
  data.shotDirs = data.shotDirs || {};
  let n = Object.keys(data.shotDirs).find(k => data.shotDirs[k] === g.id);
  if (!n) {
    n = fsafe(g.name);
    if (data.shotDirs[n] && data.shotDirs[n] !== g.id) n = fsafe(g.name + ' (' + String(g.id).slice(0, 4) + ')');
    data.shotDirs[n] = g.id;
  }
  return path.join(SHOTS(), n);
}
function shotPath(f) {
  try {
    const r = path.resolve(String(f || ''));
    return r.toLowerCase().startsWith(path.resolve(SHOTS()).toLowerCase() + path.sep) && fs.existsSync(r) ? r : null;
  } catch {
    return null;
  }
}
// orientação EXIF de um JPEG (1 = normal). A miniatura gerada ignora a rotação, então fotos giradas usam o arquivo original
function exifOri(f) {
  if (!/\.jpe?g$/i.test(f)) return 1;
  let fd;
  try {
    fd = fs.openSync(f, 'r');
    const b = Buffer.alloc(65536),
      n = fs.readSync(fd, b, 0, b.length, 0);
    if (b.readUInt16BE(0) !== 0xffd8) return 1;
    let o = 2;
    while (o + 4 < n) {
      if (b[o] !== 0xff) return 1;
      const mk = b[o + 1],
        len = b.readUInt16BE(o + 2);
      if (mk === 0xe1 && b.toString('latin1', o + 4, o + 10) === 'Exif\0\0') {
        const t = o + 10,
          le = b.toString('latin1', t, t + 2) === 'II',
          r16 = x => (le ? b.readUInt16LE(x) : b.readUInt16BE(x)),
          r32 = x => (le ? b.readUInt32LE(x) : b.readUInt32BE(x)),
          ifd = t + r32(t + 4),
          cnt = r16(ifd);
        for (let i = 0; i < cnt; i++) {
          const e = ifd + 2 + i * 12;
          if (e + 12 > n) break;
          if (r16(e) === 0x0112) return r16(e + 8) || 1;
        }
        return 1;
      }
      if (mk === 0xda) return 1;
      o += 2 + len;
    }
  } catch {
  } finally {
    if (fd !== undefined)
      try {
        fs.closeSync(fd);
      } catch {}
  }
  return 1;
}
function shotThumb(f, st, img) {
  try {
    if (exifOri(f) > 1) return '';
    const t = path.join(
      THUMBS(),
      crypto
        .createHash('sha1')
        .update(f + '|' + st.mtimeMs + '|' + st.size)
        .digest('hex')
        .slice(0, 20) + '.jpg'
    );
    if (!fs.existsSync(t)) {
      const im = img || nativeImage.createFromPath(f);
      if (im.isEmpty()) return '';
      fs.mkdirSync(THUMBS(), { recursive: true });
      fs.writeFileSync(t, im.resize({ width: 480, quality: 'good' }).toJPEG(82));
    }
    return pathToFileURL(t).href;
  } catch {
    return '';
  }
}
function shotsList(id, lim) {
  const root = SHOTS(),
    out = [],
    map = data.shotDirs || {};
  let dirs = [];
  try {
    dirs = fs
      .readdirSync(root, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name);
  } catch {}
  for (const d of dirs) {
    const gid = map[d] || (data.games.find(g => fsafe(g.name) === d) || {}).id || null;
    if (id && gid !== id) continue;
    const gn = gid ? (data.games.find(g => g.id === gid) || {}).name || d : d;
    let fl = [];
    try {
      fl = fs.readdirSync(path.join(root, d)).filter(n => /\.(png|jpe?g|webp|bmp)$/i.test(n));
    } catch {}
    for (const n of fl) {
      const f = path.join(root, d, n);
      let st;
      try {
        st = fs.statSync(f);
      } catch {
        continue;
      }
      out.push({ f, st, gid, game: gn });
    }
  }
  out.sort((a, b) => b.st.mtimeMs - a.st.mtimeMs);
  return {
    dir: root,
    items: out.slice(0, Math.max(1, Math.min(3000, +lim || 3000))).map(x => ({
      f: x.f,
      url: pathToFileURL(x.f).href + '?v=' + Math.round(x.st.mtimeMs),
      thumb: shotThumb(x.f, x.st) || pathToFileURL(x.f).href,
      t: Math.round(x.st.mtimeMs / 1000),
      gid: x.gid,
      game: x.game,
      name: path.basename(x.f)
    }))
  };
}
// Tira a imagem da tela (rapido); salvar/redimensionar vem depois
async function grabScreen(d) {
  const sz = { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) };
  const src = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: sz });
  const s = src.find(x => String(x.display_id) === String(d.id)) || src[0];
  return s && !s.thumbnail.isEmpty() ? s.thumbnail : null;
}
async function capture(fromUi, fg, pre) {
  if (SHOTBUSY) return { error: 'Aguarde a captura anterior.' };
  SHOTBUSY = true;
  try {
    const d = (fg && fg.disp) || (fromUi ? screen.getPrimaryDisplay() : screen.getDisplayNearestPoint(screen.getCursorScreenPoint()));
    const img = pre && pre.d.id === d.id && pre.img ? pre.img : await grabScreen(d);
    const s = { thumbnail: img };
    if (!img || img.isEmpty()) throw new Error('A captura veio vazia.');
    const g = fg ? fg.g : fromUi ? data.games.find(x => x.id === OVLG) || shotGame() : shotGame(),
      dir = shotDir(g);
    fs.mkdirSync(dir, { recursive: true });
    const z = n => String(n).padStart(2, '0'),
      t = new Date(),
      stamp = `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())} ${z(t.getHours())}-${z(t.getMinutes())}-${z(t.getSeconds())}`;
    const base = (g ? fsafe(g.name) : 'Captura') + ' ' + stamp;
    let f = path.join(dir, base + '.png'),
      i = 2;
    while (fs.existsSync(f)) f = path.join(dir, `${base} (${i++}).png`);
    fs.writeFileSync(f, s.thumbnail.toPNG());
    save();
    const th = shotThumb(f, fs.statSync(f), s.thumbnail);
    shotToast(th, g ? g.name : 'Sem jogo');
    if (ovlVisible()) ovlWin.webContents.send('pad', { t: 'ovl_refresh' });
    return { ok: true, f };
  } catch (e) {
    if (!fromUi) shotToast('', 'Não consegui capturar a tela');
    return { error: 'Não consegui capturar a tela: ' + ((e && e.message) || e) };
  } finally {
    SHOTBUSY = false;
  }
}
// ---- Janela em primeiro plano (para saber se um jogo esta na frente e em qual monitor) ----
// Um PowerShell fica aberto em segundo plano respondendo na hora (sem custo de abrir um processo a cada consulta).
const FGQ = [];
let FGP = null,
  FGBUF = '';
function fgStart() {
  if (FGP || process.platform !== 'win32') return;
  const ps = `Add-Type @"
using System; using System.Runtime.InteropServices;
public class RGFG { [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
[StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
[DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
[DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool on);
[DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
[DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
[DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
[DllImport("kernel32.dll")] public static extern IntPtr OpenProcess(uint a, bool i, uint pid);
[DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr h);
[DllImport("ntdll.dll")] public static extern int NtSuspendProcess(IntPtr h);
[DllImport("ntdll.dll")] public static extern int NtResumeProcess(IntPtr h); }
"@
[void][RGFG]::SetProcessDPIAware()
while ($true) { $l = [Console]::In.ReadLine(); if ($l -eq $null) { break }
 if ($l.StartsWith('s ') -or $l.StartsWith('r ')) { $rc = -1; try { $hp = [RGFG]::OpenProcess(0x0800, $false, [uint32]$l.Substring(2)); if ($hp -ne [IntPtr]::Zero) { if ($l[0] -eq 's') { $rc = [RGFG]::NtSuspendProcess($hp) } else { $rc = [RGFG]::NtResumeProcess($hp) }; [void][RGFG]::CloseHandle($hp) } } catch {}
  [Console]::Out.WriteLine("0|x$rc|0|0|0|0|0"); [Console]::Out.Flush(); continue }
 if ($l.StartsWith('p ')) { $o = @(); $x = [uint32]$l.Substring(2)
  for ($i = 0; $i -lt 8; $i++) { $w = $null; try { $w = Get-CimInstance Win32_Process -Filter "ProcessId=$x" -ErrorAction Stop } catch {}; if (-not $w) { break }
   if ($i -gt 0) { $o += $w.Name }; $x = [uint32]$w.ParentProcessId; if ($x -eq 0) { break } }
  [Console]::Out.WriteLine("0|" + ($o -join ',') + "|0|0|0|0|0"); [Console]::Out.Flush(); continue }
 if ($l.StartsWith('f ')) { $t = [IntPtr][long]$l.Substring(2); $ok = $false
  if ([RGFG]::IsWindow($t)) { $fw = [RGFG]::GetForegroundWindow(); $x = 0; $ft = [RGFG]::GetWindowThreadProcessId($fw, [ref]$x); $ct = [RGFG]::GetCurrentThreadId()
   [void][RGFG]::AttachThreadInput($ct, $ft, $true); [void][RGFG]::BringWindowToTop($t); $ok = [RGFG]::SetForegroundWindow($t); [void][RGFG]::AttachThreadInput($ct, $ft, $false)
   if (-not $ok -or [RGFG]::GetForegroundWindow() -ne $t) { [RGFG]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [RGFG]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); $ok = [RGFG]::SetForegroundWindow($t) } }
  [Console]::Out.WriteLine("0|f$ok|0|0|0|0|0"); [Console]::Out.Flush(); continue }
 $h = [RGFG]::GetForegroundWindow(); $p = 0; [void][RGFG]::GetWindowThreadProcessId($h, [ref]$p); $r = New-Object RGFG+RECT; [void][RGFG]::GetWindowRect($h, [ref]$r)
 $n = ''; try { $n = (Get-Process -Id $p -ErrorAction Stop).ProcessName } catch {}
 $z = [int][RGFG]::IsZoomed($h); [Console]::Out.WriteLine("$p|$n|$($r.L)|$($r.T)|$($r.R)|$($r.B)|$($h.ToInt64())|$z"); [Console]::Out.Flush() }`;
  try {
    FGP = cp.spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }
    );
    FGP.stdout.on('data', d => {
      FGBUF += d;
      let i;
      while ((i = FGBUF.indexOf('\n')) >= 0) {
        const l = FGBUF.slice(0, i).trim();
        FGBUF = FGBUF.slice(i + 1);
        const q = FGQ.shift();
        if (q) {
          clearTimeout(q.t);
          const [pid, name, L, T, Rr, B, H, Z] = l.split('|');
          q.r({ pid: +pid, name: name || '', L: +L, T: +T, R: +Rr, B: +B, hwnd: H || '', zoom: Z === '1' });
        }
      }
    });
    FGP.on('exit', () => {
      FGP = null;
      while (FGQ.length) {
        const q = FGQ.shift();
        clearTimeout(q.t);
        q.r(null);
      }
    });
  } catch {
    FGP = null;
  }
}
// Devolve o foco para a janela do jogo (como a Steam faz ao fechar a sobreposicao)
function fgFocus(hwnd) {
  if (!FGP || !/^-?\d+$/.test(String(hwnd || ''))) return Promise.resolve(false);
  return new Promise(r => {
    const q = {
      r: x => r(!!(x && /True/i.test(x.name))),
      t: setTimeout(() => {
        const i = FGQ.indexOf(q);
        if (i >= 0) FGQ.splice(i, 1);
        r(false);
      }, 1500)
    };
    FGQ.push(q);
    try {
      FGP.stdin.write('f ' + hwnd + '\n');
    } catch {
      r(false);
    }
  });
}
// Processos "pais" da janela da frente (ex.: o jogo de verdade aberto por um launcher próprio, como o Longshot.exe)
function fgAnc(pid) {
  if (!FGP || !(pid > 0)) return Promise.resolve([]);
  return new Promise(r => {
    const q = {
      r: x => r(x && x.name ? x.name.toLowerCase().split(',').filter(Boolean) : []),
      t: setTimeout(() => {
        const i = FGQ.indexOf(q);
        if (i >= 0) FGQ.splice(i, 1);
        r([]);
      }, 3000)
    };
    FGQ.push(q);
    try {
      FGP.stdin.write('p ' + pid + '\n');
    } catch {
      r([]);
    }
  });
}
function hwndOf(w) {
  try {
    const h = w.getNativeWindowHandle();
    return String(h.length >= 8 ? h.readBigUInt64LE(0) : h.readUInt32LE(0));
  } catch {
    return '';
  }
}
function fgInfo() {
  fgStart();
  if (!FGP) return Promise.resolve(null);
  return new Promise(r => {
    const q = {
      r,
      t: setTimeout(() => {
        const i = FGQ.indexOf(q);
        if (i >= 0) FGQ.splice(i, 1);
        r(null);
      }, 4000)
    };
    FGQ.push(q);
    try {
      FGP.stdin.write('q\n');
    } catch {
      r(null);
    }
  });
}
const NOGAME = new Set([
  'explorer',
  'searchhost',
  'searchapp',
  'startmenuexperiencehost',
  'shellexperiencehost',
  'applicationframehost',
  'textinputhost',
  'lockapp',
  'chrome',
  'msedge',
  'firefox',
  'opera',
  'brave',
  'vivaldi',
  'vlc',
  'mpc-hc64',
  'mpc-be64',
  'potplayermini64',
  'wmplayer',
  'video.ui',
  'microsoft.media.player',
  'discord',
  'steam',
  'steamwebhelper',
  'epicgameslauncher',
  'code',
  'obs64',
  'taskmgr',
  'powershell',
  'cmd',
  'windowsterminal'
]);
const pnOf = g => (g.proc || (g.exe && !/\.(bat|cmd)$/i.test(g.exe) ? path.win32.basename(g.exe) : '')).toLowerCase();
// Devolve { g, pid } se a janela da frente for um jogo no monitor principal; senao null
async function fgGame(anyMon) {
  const f = await fgInfo();
  if (!f || !f.pid || f.pid === process.pid || !f.name) return null;
  const pd = screen.getPrimaryDisplay(),
    sf = pd.scaleFactor || 1,
    B = pd.bounds;
  const onPrim = [1, sf].some(k => {
    const cx = (f.L + f.R) / 2,
      cy = (f.T + f.B) / 2;
    return cx >= B.x * k && cx < (B.x + B.width) * k && cy >= B.y * k && cy < (B.y + B.height) * k;
  });
  if (!onPrim && !anyMon) return null;
  const n = f.name.toLowerCase(),
    exe = n + '.exe';
  const games = data.games.filter(g => pnOf(g) === exe);
  let g = games.find(launchedOk);
  // jogo da biblioteca aberto por fora do launcher: sem sobreposição e sem captura
  if (!g && games.length) return null;
  // o .exe cadastrado abre outro processo (o jogo de verdade): vale se a janela da frente for "filha" de um jogo aberto pelo launcher
  if (!g && !NOGAME.has(n)) {
    const run = launchedNow().filter(x => pnOf(x) && running.has(x.id));
    if (run.length) {
      const anc = await fgAnc(f.pid);
      g = run.find(x => anc.includes(pnOf(x))) || null;
    }
  }
  const dip = (() => {
    try {
      return screen.screenToDipPoint({ x: Math.round((f.L + f.R) / 2), y: Math.round((f.T + f.B) / 2) });
    } catch {
      return null;
    }
  })();
  const disp = dip ? screen.getDisplayNearestPoint(dip) : null;
  if (g) return { g, pid: f.pid, disp, hwnd: f.hwnd };
  if (NOGAME.has(n)) return null;
  const D = disp ? disp.bounds : B,
    sd = disp ? disp.scaleFactor || 1 : sf;
  // Tela cheia de verdade: a janela cobre o monitor exatamente (uma janela comum maximizada passa alguns pixels da borda e nao conta)
  const near = (a, b) => Math.abs(a - b) <= 2;
  const full =
    !f.zoom &&
    [1, sd].some(k => near(f.L, D.x * k) && near(f.T, D.y * k) && near(f.R, (D.x + D.width) * k) && near(f.B, (D.y + D.height) * k));
  if (!full) return null;
  // tela cheia de um processo que não conhecemos: só conta se for um jogo aberto pelo launcher sem .exe conhecido (ex.: pela Steam)
  const lg = launchedNow().find(x => !pnOf(x) || !running.has(x.id));
  if (!lg) return null;
  return { g: lg, pid: f.pid, disp, hwnd: f.hwnd };
}
// ---- Janelinhas por cima do jogo (aviso da captura e bloco de notas fixado) ----
function hudWin(mode) {
  const w = new BrowserWindow({
    width: 340,
    height: 100,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: { contextIsolation: true }
  });
  w.setAlwaysOnTop(true, 'screen-saver');
  w.setIgnoreMouseEvents(true);
  w.loadFile(path.join(__dirname, 'hud.html'), { hash: mode });
  return w;
}
const hudJs = (w, js) => {
  const run = () => w.webContents.executeJavaScript(js).catch(() => null);
  return w.webContents.isLoading() ? new Promise(r => w.webContents.once('did-finish-load', () => r(run()))) : run();
};
function shotToast(thumb, txt) {
  try {
    const a = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea,
      W = 340,
      H = 96;
    if (!toastWin || toastWin.isDestroyed()) toastWin = hudWin('toast');
    toastWin.setBounds({ x: a.x + a.width - W - 24, y: a.y + 24, width: W, height: H });
    hudJs(
      toastWin,
      `toast(${JSON.stringify(thumb || '')},${JSON.stringify(txt)},${thumb ? 1 : 0},${JSON.stringify(data.shotSnd || '')},${(data.shotVol ?? 80) / 100})`
    ).then(() => {
      try {
        toastWin.showInactive();
      } catch {}
    });
    clearTimeout(toastT);
    toastT = setTimeout(() => {
      try {
        toastWin.hide();
      } catch {}
    }, 2600);
  } catch {}
}
const ovlVisible = () => !!(ovlWin && !ovlWin.isDestroyed() && ovlWin.isVisible());
let OVLG = null,
  OVLPID = 0,
  OVLBUSY = false,
  OVLHWND = '';
// Pausa o jogo (congela o processo) enquanto a sobreposicao esta aberta; volta ao fechar
let OVLSUSP = 0;
function fgCmd(line) {
  fgStart();
  if (!FGP) return Promise.resolve(null);
  return new Promise(r => {
    const q = {
      r: x => r(x ? x.name : null),
      t: setTimeout(() => {
        const i = FGQ.indexOf(q);
        if (i >= 0) FGQ.splice(i, 1);
        r(null);
      }, 3000)
    };
    FGQ.push(q);
    try {
      FGP.stdin.write(line + '\n');
    } catch {
      r(null);
    }
  });
}
async function ovlSuspend() {
  if (data.ovlPause === false || OVLSUSP || !OVLPID || OVLPID === process.pid) return;
  const pid = OVLPID;
  const r = await fgCmd('s ' + pid);
  if (r === 'x0') OVLSUSP = pid;
}
async function ovlResume() {
  if (!OVLSUSP) return;
  const pid = OVLSUSP;
  OVLSUSP = 0;
  await fgCmd('r ' + pid);
}
function ovlResumeSync() {
  if (!OVLSUSP || process.platform !== 'win32') return;
  const pid = OVLSUSP;
  OVLSUSP = 0;
  const ps = `Add-Type -Name N -Namespace R -MemberDefinition '[DllImport("ntdll.dll")] public static extern int NtResumeProcess(IntPtr h); [DllImport("kernel32.dll")] public static extern IntPtr OpenProcess(uint a, bool i, uint p);'; $h=[R.N]::OpenProcess(0x0800,$false,${pid}); if ($h -ne [IntPtr]::Zero) { [void][R.N]::NtResumeProcess($h) }`;
  try {
    cp.spawnSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')],
      { windowsHide: true, timeout: 8000 }
    );
  } catch {}
}
// Fecha a sobreposicao e devolve o controle ao jogo sem precisar clicar
async function ovlHide() {
  if (!ovlVisible()) return;
  ovlAt = Date.now();
  await ovlResume();
  await fgFocus(OVLHWND).catch(() => false);
  if (ovlVisible()) ovlWin.hide();
}
async function ovlToggle() {
  if (ovlVisible()) {
    await ovlHide();
    return;
  }
  if (OVLBUSY) return;
  OVLBUSY = true;
  try {
    const r = await fgGame();
    if (!r) return;
    OVLG = r.g ? r.g.id : null;
    OVLPID = r.pid;
    OVLHWND = r.hwnd || '';
    ovlShow();
  } finally {
    OVLBUSY = false;
  }
}
function ovlShow() {
  const d = screen.getPrimaryDisplay();
  if (!ovlWin || ovlWin.isDestroyed()) {
    ovlWin = new BrowserWindow({
      ...d.bounds,
      frame: false,
      transparent: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      hasShadow: false,
      backgroundColor: '#00000000',
      title: 'Registrando Games - Sobreposição',
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
    });
    ovlWin.setAlwaysOnTop(true, 'screen-saver');
    ovlWin.setMenu(null);
    ovlWin.loadFile(path.join(__dirname, 'overlay.html'));
    ovlWin.on('blur', () => {
      if (Date.now() - ovlAt > 600 && ovlVisible()) {
        ovlWin.hide();
      }
    });
    ovlWin.on('hide', () => {
      ovlResume();
    });
    ovlWin.on('show', () => {
      setTimeout(() => {
        if (ovlVisible()) ovlSuspend();
      }, 150);
    });
  } else ovlWin.setBounds(d.bounds);
  const go = () => {
    ovlAt = Date.now();
    ovlWin.show();
    ovlWin.focus();
    // jogo em tela cheia segura o foco: força a sobreposição para a frente (teclado e mouse funcionam na hora)
    setTimeout(() => {
      if (ovlVisible() && !ovlWin.isFocused()) fgFocus(hwndOf(ovlWin)).catch(() => {});
    }, 120);
    ovlWin.webContents.send('pad', { t: 'ovl_open' });
  };
  if (ovlWin.webContents.isLoading()) ovlWin.webContents.once('did-finish-load', go);
  else go();
}
// ---- Combinacoes no controle (padrao: R3+Select = sobreposicao, R3+R2 = captura) ----
const PADBTN = [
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
  'touchpad',
  'guide'
];
const PADK_DEF = { ovl: ['guide'], shot: ['rightStick', 'rt'] };
const padKeysAll = () => ({ ...PADK_DEF, ...(data.padKeys || {}) });
const HELD = new Map();
let PADREC = false;
function padCombo(m) {
  if (m.t === 'disc') {
    HELD.delete(m.id);
    return false;
  }
  if (m.t !== 'down' && m.t !== 'up') return false;
  let h = HELD.get(m.id);
  if (!h) {
    h = new Set();
    HELD.set(m.id, h);
  }
  if (m.t === 'up') {
    h.delete(m.b);
    return false;
  }
  h.add(m.b);
  if (PADREC || (win && !win.isDestroyed() && win.isFocused() && !ovlVisible())) return false; // dentro do app o controle continua normal
  for (const [k, c] of Object.entries(padKeysAll())) {
    if (c && (c.length >= 2 || (c.length === 1 && c[0] === 'guide')) && c.includes(m.b) && c.every(x => h.has(x))) {
      if (k === 'ovl') ovlToggle();
      else shotKey();
      return true;
    }
  }
  return false;
}
// Atalho de captura: so tira o print se um jogo estiver em primeiro plano
// Atalho de captura: a foto e tirada NA HORA do aperto (em paralelo com a checagem do jogo na frente);
// se nao for um jogo, a foto e descartada.
async function shotKey() {
  if (SHOTBUSY) return;
  let d0;
  try {
    d0 = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  } catch {}
  const pre = d0
    ? grabScreen(d0)
        .then(img => ({ d: d0, img }))
        .catch(() => null)
    : Promise.resolve(null);
  const r = await fgGame(true).catch(() => null);
  const p = await pre;
  if (r) capture(false, r, p);
}
function keysSync() {
  if (!app.isReady()) return;
  const k = keysAll(),
    on = launchedNow().length > 0 || ovlVisible();
  const want = on
    ? [
        [k.shot, shotKey],
        [k.ovl, ovlToggle]
      ].filter(x => x[0])
    : [];
  const sig = want.map(x => x[0]).join('|');
  if (sig === REG) return;
  REG = sig;
  REGFAIL = [];
  try {
    globalShortcut.unregisterAll();
  } catch {}
  for (const [acc, fn] of want) {
    let ok = false;
    try {
      ok = globalShortcut.register(acc, fn);
    } catch {}
    if (!ok) REGFAIL.push(acc);
  }
}
app.on('will-quit', () => {
  ovlResumeSync();
  try {
    globalShortcut.unregisterAll();
  } catch {}
  try {
    if (FGP) FGP.kill();
  } catch {}
});

function show() {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }
}
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', show);
// paginas do app nunca navegam para fora (ex.: um link arrastado para a janela)
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-navigate', (ev, u) => {
    if (wpWin && !wpWin.isDestroyed() && wc === wpWin.webContents) return;
    if (!String(u).startsWith('file:')) ev.preventDefault();
  });
  wc.on('will-attach-webview', ev => ev.preventDefault());
});
app.whenReady().then(() => {
  load();
  bgmMig();
  wvMig();
  win = new BrowserWindow({
    width: 1240,
    height: 800,
    ...winStBounds(),
    minWidth: 760,
    minHeight: 520,
    title: 'Registrando Games',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    // Barra de titulo integrada ao layout: os botoes minimizar/maximizar/fechar sao do proprio app (no cabecalho),
    // assim eles acompanham o cabecalho translucido (os botoes nativos do Windows sempre ficam solidos)
    titleBarStyle: 'hidden',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
  });
  win.setMenu(null);
  const wst = () =>
    win && !win.isDestroyed() && win.webContents.send('pad', { t: 'winst', max: win.isMaximized(), fs: win.isFullScreen() });
  ['maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen', 'restore'].forEach(ev => win.on(ev, wst));
  win.webContents.on('did-finish-load', wst);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  setTimeout(updWatch, 8000);
  setInterval(updWatch, 30 * 60 * 1000);
  const fromStartup = process.argv.includes('--startup');
  const ws = data.winSt || {};
  win.once('ready-to-show', () => {
    if (fromStartup && data.startMin !== false) {
      if (ws.max || ws.fs) win.maximize();
      return;
    } // ao ligar o PC: fica so na bandeja
    if (ws.max) win.maximize();
    win.show();
    win.focus();
    if (ws.fs) win.setFullScreen(true);
  });
  // garantia: abrindo normalmente (nao pelo Windows ao ligar), a janela tem que aparecer
  // Quando o instalador reabre o app, o Windows pode mandar a primeira "mostrar janela" como oculta.
  // Por isso, abrindo normalmente (nao pelo Windows ao ligar), tenta mostrar de novo se a janela nao apareceu.
  if (!fromStartup)
    for (const t of [900, 2500, 5000])
      setTimeout(() => {
        try {
          if (win && !win.isDestroyed() && !win.isVisible()) {
            win.show();
            win.focus();
          }
        } catch {}
      }, t);
  for (const ev of ['maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen', 'resized', 'moved']) win.on(ev, winStSave);
  // X fecha para a bandeja (icones ocultos do Windows), igual a Steam; sair de verdade e pelo menu do icone
  // Alt+F4 no Big Picture: so sai do BP e volta ao launcher normal
  win.on('close', e => {
    if (!quitting) {
      e.preventDefault();
      if (Date.now() - (win._bpx || 0) < 1500) return;
      if (BPF && win.isVisible() && !win.isMinimized()) {
        win._bpx = Date.now();
        win.webContents.send('pad', { t: 'bp_exit' });
        return;
      }
      win.hide();
    }
  });
  win.webContents.on('before-input-event', (e, i) => {
    if (BPF && i.type === 'keyDown' && i.alt && i.key === 'F4') {
      e.preventDefault();
      win._bpx = Date.now();
      win.webContents.send('pad', { t: 'bp_exit' });
    }
  });
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 }));
  tray.setToolTip('Registrando Games');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Abrir', click: show },
      {
        label: 'Sair',
        click: () => {
          quitting = true;
          save();
          app.quit();
        }
      }
    ])
  );
  tray.on('click', show);
  setInterval(track, 5000);
  padStart();
  keysSync();
  setTimeout(fgStart, 4000);
  // aquece a captura de tela (a primeira chamada costuma ser lenta)
  setTimeout(() => {
    desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 8, height: 8 } }).catch(() => {});
  }, 6000);
  scanSteam();
  setInterval(scanSteam, 60000);
  setInterval(launcherInstCheck, 90000);

  fillInfo();
});
app.on('before-quit', () => {
  quitting = true;
  try {
    if (tray) {
      tray.destroy();
      tray = null;
    }
  } catch {}
  try {
    if (PAD.proc) PAD.proc.kill();
  } catch {}
  try {
    save();
  } catch {}
});
