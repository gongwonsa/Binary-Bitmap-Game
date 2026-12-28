'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), bin = n => (+n).toString(2).padStart(3, '0');
const store = { get(k) { try { return JSON.parse(localStorage.getItem('bm:' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('bm:' + k, JSON.stringify(v)); } catch (e) { toast('이 창에서는 자동 저장이 안 돼요. 일반 창으로 열어 주세요.'); } } };
let S = null, G = null, scr = 'login', off = 0, sel = 1, tool = 'paint', bits = false, ref = null, busy = false, net = '저장됨', lastFetch = 0, stopGame = null;
const PX = 16; // 그림판 한 변의 칸 수. 서버 save_의 그림 검사와 맞아야 함
const up16 = p => p.length === 144 ? Array.from({ length: PX * PX }, (_, i) => { const x = i % PX - 2, y = (i / PX | 0) - 2; return x < 0 || y < 0 || x > 11 || y > 11 ? 0 : p[y * 12 + x]; }).join('') : p; // 예전 12칸 그림은 가운데에 옮김
const now = () => Date.now() + off, T = () => S && S.role === 'T';
const save = () => S && store.set('u:' + S.id, S);
function blank(id, name) { return { id, name, role: /^\d{5}$/.test(id) ? 'S' : 'T', cls: /^\d{5}$/.test(id) ? id[0] + '-' + +id.slice(1, 3) : '', k: null, w: null, pal: Array(8).fill(null), px: '0'.repeat(PX * PX), title: '', deco: [], sub: false, full: false, code: null, gate: false, got: [], puz: [], cul: 0, rounds: 0, best: 0, seen: {}, start: Date.now(), need: false, scores: [], re: {}, mine: {}, step: 'today', to: 'all' }; }

/* 화면 도구 */
const app = h => { stopGame && stopGame(); stopGame = null; if (typeof music === 'function') music('calm'); $('#app').innerHTML = h; scrollTo(0, 0); paint(); };
// 선생님은 어느 화면에서든 바로 옮겨 다닐 수 있음(게임을 하는 중에는 숨김)
const MENU = [['teacher', '선생님 안내'], ['draw', '그림 그리기'], ['games', '미니게임'], ['gallery', '전시회']], draws = ['palette', 'draw', 'done', 'deco'];
const menu = () => `<nav class="menu">${MENU.map(([v, n]) => `<button class="${v === scr || v === 'draw' && draws.includes(scr) ? 'on' : ''}" onclick="go('${v}')">${n}</button>`).join('')}</nav>`;
const win = (t, body, nav = true) => `<div class="win"><div class="bar"><span>${t}</span><span class="row">${sndBtn()}${S && S.code ? '<button onclick="showCode()">내 입장 코드</button>' : ''}<small id="net">${netText()}</small></span></div>${nav && T() ? menu() : ''}<div class="in">${body}</div></div>`;
const modal = (t, body, wide) => { $('#modal').innerHTML = `<div class="win ${wide ? 'wide' : ''}" role="dialog"><div class="bar">${t}</div><div class="in stack">${body}</div></div>`; paint(); }, close = () => { $('#modal').innerHTML = ''; };
let toastT; function toast(m, ms = 2500) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', ms); }
const say = (t, m, b = '알겠어요') => modal(t, `<div>${m}</div><button class="go" onclick="close_()">${b}</button>`); window.close_ = close;
function netText() { return API ? net : '체험 모드 (저장 안 됨)'; } function setNet(t) { net = t; const n = $('#net'); if (n) n.textContent = netText(); }
function full12(a) { return a.split(' ').map(r => r.length === 12 ? r : r + [...r].reverse().join('')).map(r => r.slice(0, 12).padEnd(12, r.slice(-1))); }
// 도안(12칸)을 그림판 크기로: 가장자리의 배경색만 바깥으로 이어서 채움
function art(a) { const g = full12(a), m = (PX - 12) / 2, at = (y, x) => [g[y][x === 0 ? 1 : 10], g[y === 0 ? 1 : 10][x]].includes(g[y][x]) ? g[y][x] : null, top = [at(0, 0), at(0, 11)], bot = [at(11, 0), at(11, 11)]; return Array.from({ length: PX * PX }, (_, i) => { const x = i % PX - m, y = (i / PX | 0) - m, cx = Math.max(0, Math.min(11, x)), cy = Math.max(0, Math.min(11, y)), c = g[cy][cx], cor = y < 0 ? top : y > 11 ? bot : [...top, ...bot]; if (cx === x && cy === y || cor.includes(c)) return c; for (let d = 1; d < 12; d++) for (const q of cx !== x ? [g[cy - d]?.[cx], g[cy + d]?.[cx]] : [g[cy][cx - d], g[cy][cx + d]]) if (cor.includes(q)) return q; return c; }); }
function pic(cells, n) { return `<canvas class="p" width="${n}" height="${n}" data-c="${cells.join(',')}"></canvas>`; }
function paint() { $$('canvas[data-c]').forEach(c => { const x = c.getContext('2d'), n = c.width; c.dataset.c.split(',').forEach((v, i) => { x.fillStyle = v; x.fillRect(i % n, i / n | 0, 1, 1); }); }); $$('canvas[data-title]').forEach(logo); }
const artPic = a => pic(art(a).map(c => INK[c] || '#fff'), PX), myPic = () => pic([...S.px].map(v => '#' + (S.pal[v] || 'ffffff')), PX);
function logo(c) { const t = document.createElement('canvas'); t.width = 90; t.height = 18; const x = t.getContext('2d'); x.font = 'bold 13px Gulim,"Malgun Gothic",sans-serif'; x.fillText('비트맵 대모험', 0, 14); const d = x.getImageData(0, 0, 90, 18).data, y = c.getContext('2d'); for (let p = 0; p < 2; p++) for (let i = 0; i < 1620; i++) if (d[i * 4 + 3] > 110) { y.fillStyle = p ? '#fff' : '#003c3c'; y.fillRect(i % 90 * 5 + (p ? 0 : 4), (i / 90 | 0) * 5 + (p ? 0 : 4), 5, 5); } }

/* 작품 그리기(SVG): 그림은 80~320 자리, 둘레는 꾸미는 벽 */
const sprite = k => { const r = SPR[k]; if (!r) return `<text x="5.5" y="8" text-anchor="middle" font-size="5" font-weight="900" fill="${k === 'g1' ? '#d92b3a' : '#1d3f8a'}">${ITEM.g[k[1]]}</text>`; return r.split(' ').map((l, y) => [...l].map((c, x) => c === '.' ? '' : `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${INK[c]}"/>`).join('')).join(''); };
function defs() { $('#defs').innerHTML = '<defs>' + ['s0','s1','s2','s3','s4','s5','s6','s7','s8','s9','s10','g0','g1','g2','g3','t1'].map(k => `<symbol id="${k}" viewBox="0 0 11 11">${sprite(k)}</symbol>`).join('') + '<pattern id="pf1" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#fff"/><path d="M0 0h8v8H0zM8 8h8v8H8z" fill="#000080"/></pattern><pattern id="pf3" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="20" height="20" fill="#ffd400"/><rect width="10" height="20" fill="#111"/></pattern><pattern id="pt2" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#fff"/><path d="M0 0h6v6H0zM6 6h6v6H6z" fill="#c9302c"/></pattern><pattern id="pt3" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#fff"/><rect width="8" height="16" fill="#2d7fb8"/></pattern></defs>'; }
const frame = n => [`<path d="M68 68h264l-12 12H80v240l-12 12z" fill="#a97043"/><path d="M332 332H68l12-12h240V80l12-12z" fill="#6e4425"/>`, '<rect x="68" y="68" width="264" height="264" fill="url(#pf1)"/>', '<rect x="66" y="66" width="268" height="268" fill="#7a5a00"/><rect x="69" y="69" width="262" height="262" fill="#ffd02e"/><rect x="75" y="75" width="250" height="250" fill="#a8841a"/>', '<rect x="68" y="68" width="264" height="264" fill="url(#pf3)"/>'][n];
function thing(k, s) { if (k[0] === 't' && k !== 't1') return `<rect x="${-36 * s}" y="${-10 * s}" width="${72 * s}" height="${20 * s}" fill="${{ t0: '#ffd400', t2: 'url(#pt2)', t3: 'url(#pt3)' }[k]}"/>`; const z = (k[0] === 'g' ? 66 : 48) * s; return `<use href="#${k}" x="${-z / 2}" y="${-z / 2}" width="${z}" height="${z}"/>`; }
function stage(px, pal, deco, o = {}) {
  const n = Math.sqrt(px.length), z = 240 / n; let a = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n;) { const v = px[y * n + x]; let e = x; while (e < n && px[y * n + e] === v) e++; a += `<rect x="${80 + x * z}" y="${80 + y * z}" width="${(e - x) * z + .4}" height="${z + .4}" fill="#${pal[v]}"/>`; x = e; }
  if (o.bits) a = [...px].map((v, i) => `<rect x="${80 + i % n * z}" y="${80 + (i / n | 0) * z}" width="${z}" height="${z}" fill="#fff" stroke="#bbb" stroke-width=".5"/><text x="${80 + (i % n + .5) * z}" y="${80 + ((i / n | 0) + .66) * z}" font-size="${z * .47}" text-anchor="middle" font-family="Consolas,monospace">${bin(v)}</text>`).join('');
  const f = deco.find(d => d[0][0] === 'f');
  return `<svg class="${o.id ? 'stage' : ''}" ${o.id ? `id="${o.id}"` : ''} viewBox="${o.edit || deco.length ? '0 0 400 400' : '50 50 300 300'}" shape-rendering="crispEdges">${f ? frame(f[0][1]) : '<rect x="74" y="74" width="252" height="252" fill="#fff"/>'}${a}${deco.map((d, i) => d[0][0] === 'f' ? '' : `<g data-i="${i}" transform="translate(${d[1]} ${d[2]}) rotate(${d[4]})">${thing(d[0], d[3] / 10)}${o.on === i ? `<rect x="${-30 * d[3] / 10}" y="${-30 * d[3] / 10}" width="${60 * d[3] / 10}" height="${60 * d[3] / 10}" fill="none" stroke="#ffd400" stroke-width="4" stroke-dasharray="8 5"/>` : ''}</g>`).join('')}</svg>`;
}
const decoIn = s => s ? s.split(';').map(x => { const p = x.split(','); return [p[0], ...p.slice(1).map(Number)]; }) : [], decoOut = d => d.map(x => x.join(',')).join(';');

/* 서버 통신: 기기에 먼저 저장하고, 될 때까지 조금씩 늦춰 가며 다시 보냄 */
async function api(b) { const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b), signal: c.signal }), j = JSON.parse(await r.text()); if (j.now) off = j.now - Date.now(); if (!j.ok && j.error === 'server') throw 0; return j; } finally { clearTimeout(t); } }
let tries = 0, again;
async function sync() {
  if (!S) return; if (!API) { if (S.need) { S.need = false; if (S.full && !S.code) S.code = '123456'; save(); codeCame(); } S.scores = []; return; }
  if (busy || S.out) return; busy = true; clearTimeout(again); const me = S;
  try {
    while (S === me) {
      let job, r;
      if (!S.k) { job = 'login'; r = await api({ a: 'login', id: S.id, name: S.name }); }
      else if (S.need) { job = 'save'; setNet('전송 중'); const v = S.ver; r = await api({ a: 'save', k: S.k, title: S.title, px: S.subPx, pal: S.subPal, deco: decoOut(S.deco), ver: v, late: S.late, cls: S.to }); if (r.ok) { if (S.ver === v) S.need = false; if (r.code) S.code = r.code; } }
      else if (S.scores.length) { job = 'score'; setNet('전송 중'); r = await api({ a: 'score', k: S.k, ...S.scores[0] }); if (r.ok || r.error === 'bad_score') { S.scores.shift(); r.ok = true; } }
      else if (Object.keys(S.re).length && Date.now() - (S.reAt || 0) > 29000) { job = 're'; const sent = S.re; r = await api({ a: 'react', k: S.k, react: sent, ver: Math.floor(now()) }); if (r.ok) for (const w in sent) if (S.re[w] === sent[w]) delete S.re[w]; }
      else break;
      if (S !== me) break;
      if (!r.ok) { if (denied(r.error, job)) break; continue; }
      if (job === 'login') Object.assign(S, { k: r.k, w: r.w, cls: r.cls || S.cls, role: r.role, classes: r.classes, ok: true });
      tries = 0; save(); if (job === 'save') codeCame();
    }
    if (S === me && !S.need && !S.scores.length) setNet('저장됨');
  } catch (e) { setNet(navigator.onLine === false ? '연결 끊김, 계속해도 돼요' : '전송 중'); again = setTimeout(sync, Math.min(16000, 2000 * 2 ** tries++) * (.5 + Math.random())); }
  busy = false;
}
function denied(e, job) {
  if (e === 'login_again') { S.k = null; save(); return false; }
  if (e === 'other_device') { S.out = true; S.k = null; const s = S; S = null; s.out = false; store.set('u:' + s.id, s); store.set('last', null); login(); say('로그아웃', '다른 기기에서 로그인했어요.'); return true; }
  if (e === 'no_match') { fixLogin(); return true; }
  const m = { bad_word: '제목에 쓸 수 없는 말이 있어요. 제목을 바꿔 다시 제출해 주세요.', bad_title: '제목을 1~15자로 써 주세요.' }[e] || '제출하지 못했어요. 다시 제출해 주세요.';
  if (job === 'save') { S.need = false; S.sub = !!S.code; save(); go('draw'); say('다시 제출해 주세요', m); } else S.re = {}; return true;
}
function codeCame() { if (scr === 'done') go('done'); if (!G) setTimeout(() => S && loadG().catch(() => {}), 20000 + Math.random() * 70000); }
addEventListener('online', () => { tries = 0; sync(); }); setInterval(() => { sync(); clock(); }, 10000);

/* 로그인 */
function login() {
  scr = 'login'; S = null;
  app(`<div class="login"><div class="l stack"><canvas data-title width="470" height="100" style="width:100%;max-width:470px"></canvas><h2>0과 1로 그려라!</h2><div class="row" style="align-items:flex-start;flex-wrap:nowrap"><div class="paper" style="width:260px;padding:6px">${artPic(ART.동물.고양이)}</div><button onclick="qrView()">접속 QR<br>코드 보기</button></div><div>그림을 제출하면 <b>미니게임 3개</b>가 열려요.<br>이진수 팡! / 암호 그림 해독 / 범인 픽셀을 찾아라</div></div>
  <div class="win"><div class="bar">로그인 <span class="row">${sndBtn()}<small>${API ? '' : '체험 모드 (저장 안 됨)'}</small></span></div><form class="in" id="lf"><label><b>아이디</b><input name="i" autocomplete="off" maxlength="20" placeholder="10203"></label><div style="margin:4px 0 12px">아이디는 <b>학번</b>이에요. 예) 1학년 2반 3번은 10203</div><label><b>이름</b><input name="n" autocomplete="off" maxlength="20"></label>
  <div class="warn" style="margin:14px 0"><b>꼭 내 아이디로 로그인하세요.</b><br>다른 친구의 아이디를 쓰면 안 돼요.</div><button class="go" style="width:100%">시작하기</button><p class="fine" style="margin-top:10px">학번과 이름은 본인 확인, 작품 전시, 랭킹 표시에만 사용하며 암호화하여 보관합니다. 작품, 반응, 게임 점수도 함께 저장되며 같은 반 학생과 선생님만 볼 수 있습니다. 모든 정보는 방학식 날에 삭제합니다.</p></form></div></div>`);
  $('#lf').onsubmit = e => { e.preventDefault(); enter($('#lf').i.value, $('#lf').n.value); };
}
const cl = s => s.normalize('NFC').replace(/\s/g, '');
async function enter(id, name) {
  id = cl(id); name = cl(name); if (!id || !name) return toast('아이디와 이름을 모두 써 주세요.');
  const old = store.get('u:' + id), student = /^\d{5}$/.test(id);
  if (student && (!old || old.name === name)) S = old || blank(id, name), S.px = up16(S.px);
  else { // 선생님이거나 이 기기에 남은 이름과 다르면 확인이 끝나야 들어감
    if (API) { toast('확인하고 있어요...', 30000); let r; try { r = await api({ a: 'login', id, name }); } catch (e) { return toast('연결이 느려요. 다시 눌러 주세요.'); } $('#toast').style.display = 'none'; if (!r.ok) return say('다시 확인해 주세요', '아이디나 이름이 명단과 달라요. 다시 입력해 주세요.'); S = old && old.name === name ? old : blank(id, name); S.px = up16(S.px); Object.assign(S, { k: r.k, w: r.w, role: r.role, cls: r.cls || S.cls, classes: r.classes }); }
    else { S = blank(id, name); S.classes = ['1-1', '1-2']; }
  }
  if (T()) S.name = student ? S.name : name; if (Date.now() - S.start > 7200000) S.start = Date.now();
  save(); store.set('last', id); G = null; go(T() ? 'teacher' : 'today'); sync();
}
function fixLogin() {
  modal('아이디를 확인해 주세요', `<div>아이디나 이름이 명단과 달라요. 다시 입력해 주세요.<br>하던 그림은 그대로 있어요.</div><label><b>아이디 (학번)</b><input id="fi" value="${esc(S.id)}"></label><label><b>이름</b><input id="fn" value="${esc(S.name)}"></label><button class="go" onclick="fixed()">다시 확인하기</button>`);
}
function fixed() { const id = cl($('#fi').value), n = cl($('#fn').value); if (!/^\d{5}$/.test(id) || !n) return toast('학번 5자리와 이름을 써 주세요.'); const was = store.get('u:' + id); localStorage.removeItem('bm:u:' + S.id); S = was && was.name === n && was.sub ? was : Object.assign(S, { id, name: n, cls: id[0] + '-' + +id.slice(1, 3), k: null }); save(); store.set('last', id); close(); sync(); }
function logout() { if (T() && !S.need) localStorage.removeItem('bm:u:' + S.id); else save(); S = null; G = null; store.set('last', null); login(); }

/* 이동과 하는 방법 */
const chip = (c, t) => `<div class="paper" style="padding:8px;text-align:center"><div style="width:62px;height:62px;background:#${c}"></div><span class="mono">${t}</span></div>`;
const mini = (n, f) => `<div style="width:140px;border:2px solid #111">${pic(Array.from({ length: n * n }, (_, i) => f(i)), n)}</div>`;
const HOW = {
  palette: ['나만의 색상표', [[chip('fff3a6', '101'), '노란 칸을 봐요', '이진수마다 색을 하나씩 넣어요.'], [chip('22a475', '색') + chip('1b5a94', '색'), '색을 골라요', '아래에서 마음에 드는 색을 눌러요.'], [chip('f45b03', '010') + chip('22a475', '101'), '8개를 다 채우면 끝!', '이 색으로 그림을 그려요.']], '색 고르러 가기'],
  draw: ['그림 그리기', [[chip('f45b03', '010') + chip('1b5a94', '110'), '색을 눌러요', '내가 만든 색상표에서 골라요.'], [mini(3, i => [1, 3, 4].includes(i) ? '#f45b03' : '#fff'), '칸을 누르거나 드래그해요', '지나간 칸에 색과 이진수가 나타나요.'], ['<span class="b">지우개</span>' + mini(3, i => i === 8 ? '#fff' : '#f45b03'), '잘못 칠했으면 지우개', '[지우개]를 누르고 칸을 누르거나 드래그해요. 다시 칠하려면 색을 눌러요.']], '그리러 가기'],
  deco: ['작품 꾸미기', [['<svg viewBox="0 0 11 11"><use href="#s0"/></svg>', '아이템을 눌러요', '작품 위에 나타나요.'], ['<svg viewBox="-3 0 17 11"><use href="#s1" width="8" height="11"/><path d="M8 5h5m-2-2 2 2-2 2" stroke="#111" fill="none"/></svg>', '손가락으로 옮겨요', '버튼으로 크기와 각도도 바꿔요.'], ['<span class="b" style="background:#ffd400">저장하기</span>', '저장을 눌러요', '전시회에 그대로 걸려요.']], '꾸미러 가기'],
  gallery: ['우리 반 전시회', [[mini(12, i => INK[full12(ART.물건.하트)[i / 12 | 0][i % 12]] || '#fff'), '[작품 자세히 보기]를 눌러요', '그림을 크게 볼 수 있어요.'], ['<span style="font-size:44px">😍 👏</span>', '작품 아래 반응을 눌러요', '다시 누르면 취소돼요.'], ['<span class="b" style="background:#ffd400">새 작품 보기</span>', '새 작품을 확인해요', '버튼을 누르면 새로 걸린 그림이 나와요.']], '구경하러 가기'],
  pang: ['이진수 팡!', [['<div class="ball t" style="position:static;transform:none;background:#1b5a94">' + mark(6) + '</div>', '풍선의 색과 모양을 봐요', '노란 테두리가 있는 풍선부터예요.'], [chip('b11513', '011') + chip('1b5a94', '110'), '색상표에서 찾아요', '예를 들어 파란색이 110이면'], ['<span class="b mono">1</span><span class="b mono">1</span><span class="b mono">0</span>', '숫자를 똑같이 맞춰요', '맞으면 풍선이 저절로 터져요.']], '10초 연습하기'],
  puz: ['암호 그림 해독', [[mini(2, () => '#fff') + '<b class="mono">010</b>', '칸의 이진수를 봐요', '칸마다 이진수가 적혀 있어요.'], [chip('f45b03', '010'), '색상표에서 눌러요', '똑같은 이진수를 찾아요.'], [mini(2, i => i ? '#fff' : '#f45b03'), '칸을 누르거나 드래그해요', '다른 이진수 칸에서는 멈춰요. 다 칠하면 숨은 그림이 나와요.']], '10초 연습하기'],
  cul: ['범인 픽셀을 찾아라', [[mini(3, i => i % 2 ? '#fff' : '#d92b3a') + mini(3, i => i === 4 ? '#2d7fb8' : i % 2 ? '#fff' : '#d92b3a'), '두 그림을 비교해요', '왼쪽이 원본이에요.'], ['<svg viewBox="0 0 11 11"><use href="#s10"/></svg>', '다른 칸을 찾아요', '색이 바뀐 칸이 범인이에요.'], [mini(3, i => i === 4 ? '#ffd400' : i % 2 ? '#fff' : '#d92b3a'), '오른쪽에서 눌러요', '범인을 모두 잡으면 성공!']], '10초 연습하기'],
};
function how(k, next) { const h = HOW[k]; window.howNext = () => { S.seen[k] = 1; save(); close(); next && next(); }; modal(h[0] + ', 이렇게 해요', `<div class="g3 how">${h[1].map((p, i) => `<div class="paper"><div class="pv">${p[0]}</div><b style="font-size:20px">${i + 1}. ${p[1]}</b><div>${p[2]}</div></div>`).join('')}</div>${k === 'pang' ? '<div><b>우리 반 1~3위에게는 정보 선생님이 아주 작은 간식을 드려요!</b><br>동점이면 먼저 달성한 사람이 이겨요.</div>' : ''}<button class="go end" onclick="howNext()">${next ? h[2] : '알겠어요'}</button>`, true); }
const VIEW = { today, palette, draw, done, deco, games: () => games(), gallery, teacher, trash };
function go(v) {
  if (v === 'gallery' && !S.sub && !T()) return say('아직 열리지 않았어요', '그림을 제출하면 전시회에 들어갈 수 있어요.');
  if (v === 'games' && !gate()) return; close(); scr = v; if (['palette', 'draw', 'done', 'deco', 'games', 'gallery'].includes(v)) S.step = v; save(); VIEW[v]();
  if (HOW[v] && !S.seen[v]) how(v, () => {});
}
function today() {
  const c = [['나만의 색상표', '000부터 111까지, 이진수마다 마음에 드는 색을 넣어요.', ART.자연.선인장], ['그림 그리기', `내 색상표로 ${PX}칸×${PX}칸에 그림을 그려요.`, ART.동물.물고기], ['꾸미기와 미니게임', '그림을 제출하면 열려요. 게임을 깨면 꾸미기 아이템을 얻어요.', ART.자연.버섯], ['우리 반 전시회', '친구들 작품을 보고 반응을 남겨요.', ART.물건.하트]], more = S.step !== 'today';
  app(win('오늘 할 일', `<div class="stack"><h2>${esc(S.name)}님, 0과 1로 그림을 그려서 우리 반 전시회에 걸어 봐요.</h2><div class="g4">${c.map((x, i) => `<div class="paper">${artPic(x[2])}<b style="font-size:20px">${i + 1}. ${x[0]}</b><div>${x[1]}</div></div>`).join('')}</div><div>단계마다 하는 방법을 먼저 보여 줘요. 다시 보려면 <b>[하는 방법]</b>을 누르세요.</div><div class="row"><button onclick="logout()">로그아웃</button>${!S.sub && API ? '<button onclick="restore()">전에 제출한 작품 불러오기</button>' : ''}<button class="go end" onclick="go('${more ? S.step : 'palette'}')">${more ? '이어서 하기' : '1번부터 시작'}</button></div></div>`));
}
async function restore() { try { if (!S.k) { toast('명단을 확인하고 있어요. 잠시 뒤 다시 눌러 주세요.'); return sync(); } const r = await api({ a: 'me', k: S.k }); if (!r.ok || !r.work) return toast('제출한 작품이 없어요.'); Object.assign(S, { px: up16(r.work.px), pal: r.work.pal.split(','), title: r.work.title, deco: decoIn(r.work.deco), sub: true, full: !!r.code, code: r.code, rounds: new Set(r.rounds).size, subPx: r.work.px, subPal: r.work.pal, hidden: r.hidden }); go('done'); } catch (e) { toast('연결이 느려요. 다시 눌러 주세요.'); } }

/* 1단계 색상표 */
let slotN = 0;
function palette() {
  if (S.pal.includes(null) && S.pal[slotN]) slotN = S.pal.indexOf(null); const left = S.pal.filter(x => !x).length;
  app(win('1. 나만의 이진수 색상표 만들기', `<div class="stack"><div><h2><span class="mono">${bin(slotN)}</span>에 넣을 색을 골라요.</h2>${slotN ? '컴퓨터는 색 이름 대신 0과 1로 된 번호를 기억해요. 번호마다 어떤 색인지 내가 정해요.' : '000은 그림의 바탕색이 돼요.'}</div><div class="g4">${S.pal.map((c, i) => `<button class="slot ${i === slotN ? 'on' : ''}" onclick="slotN=${i};palette()"><span><span class="mono">${bin(i)}</span>십진수 ${i}</span><i class="${c ? '' : 'e'}" style="${c ? 'background:#' + c : ''}"></i></button>`).join('')}</div><div class="paper board24">${BOARD.map((c, i) => `<button aria-label="${NAMES[i]}" style="background:#${c}" onclick="pick(${i})">${S.pal.includes(c) ? '<span>사용 중</span>' : ''}</button>`).join('')}</div><div class="row"><button onclick="how('palette')">하는 방법</button><button onclick="fillPal()">추천 색으로 채우기</button><button class="${left ? '' : 'go'} end" ${left ? 'disabled' : ''} onclick="go('draw')">${left ? left + '개 더 골라요' : '그림 그리러 가기'}</button></div></div>`));
}
function pick(i) { const c = BOARD[i], at = S.pal.indexOf(c); if (at >= 0 && at !== slotN) return toast(`이미 ${bin(at)}에 쓴 색이에요. 다른 색을 골라요.`); S.pal[slotN] = c; save(); toast(`${bin(slotN)} = ${NAMES[i]}!`, 1500); if (S.pal.includes(null)) slotN = S.pal.indexOf(null); palette(); }
function fillPal() { const f = FIXED.concat(BOARD); S.pal = S.pal.map(c => c); S.pal.forEach((c, i) => { if (!c) S.pal[i] = f.find(x => !S.pal.includes(x)); }); save(); palette(); }

/* 2단계 그리기 */
const cellStyle = v => bits ? 'background:#fff' : `background:#${S.pal[v]}`;
function draw() {
  S.px = up16(S.px); if (S.pal.includes(null)) return go('palette');
  app(win('2. 그림 그리기', `<div class="draw"><div class="grid" id="bd" style="grid-template-columns:repeat(${PX},1fr);grid-template-rows:repeat(${PX},1fr)">${[...S.px].map((v, i) => `<div data-n="${i}" style="${cellStyle(v)}">${bits ? bin(v) : ''}</div>`).join('')}</div><div class="stack"><div class="tip row" style="flex-wrap:nowrap">${ref ? `<div style="width:120px;flex:none">${artPic(ref)}</div><button onclick="ref=null;draw()">도안 치우기</button>` : `<b>${bits ? '내 그림은 컴퓨터에 이렇게 저장돼요.' : '색을 누르고, 칸을 누르거나 드래그해요.'}</b>`}</div><div class="g2">${S.pal.map((c, i) => `<button class="pal ${tool === 'paint' && sel === i ? 'on' : ''}" onclick="sel=${i};tool='paint';bits=false;draw()"><i style="background:#${c}"></i><span class="mono">${bin(i)}</span><em>십진수 ${i}</em></button>`).join('')}</div><div class="g2"><button class="${tool === 'paint' ? 'on' : ''}" onclick="tool='paint';draw()">칠하기</button><button class="${tool === 'erase' ? 'on' : ''}" onclick="tool='erase';bits=false;draw()">지우개</button><button onclick="how('draw')">하는 방법</button><button onclick="arts()">도안 보기</button><button onclick="slotN=0;go('palette')">색 바꾸기</button><button class="${bits ? 'on' : ''}" onclick="bits=!bits;draw()">${bits ? '그림으로 보기' : '0과 1로 보기'}</button></div><button class="go" onclick="submit()">${S.sub ? '다시 제출하기' : '제출하기'}</button></div></div>`));
  // 누르거나 드래그해서 칠하기. 빠르게 움직여도 지나간 칸이 빠지지 않게 사이를 채움
  const bd = $('#bd'); let at = null;
  const put = (d, tap) => { const n = +d.dataset.n, v = tool === 'erase' ? 0 : sel; if (!tap && +S.px[n] === v) return; S.px = S.px.slice(0, n) + v + S.px.slice(n + 1); d.style.background = '#' + S.pal[v]; d.innerHTML = `<span style="background:#fff;padding:0 2px">${bin(v)}</span>`; d.classList.add('pop'); clearTimeout(d.t); d.t = setTimeout(() => { d.textContent = ''; d.classList.remove('pop'); }, 800); };
  bd.onpointerdown = e => { const d = e.target.closest('[data-n]'); if (!d || bits) return bits && toast('[그림으로 보기]를 누르면 다시 칠할 수 있어요.'); e.preventDefault(); try { bd.setPointerCapture(e.pointerId); } catch (x) { } at = { id: e.pointerId, x: e.clientX, y: e.clientY }; put(d, true); save(); };
  bd.onpointermove = e => { if (!at || e.pointerId !== at.id) return; if (!e.buttons) return at = null; const { x, y } = at, dx = e.clientX - x, dy = e.clientY - y, k = Math.ceil(Math.hypot(dx, dy) / (bd.clientWidth / PX / 3)) || 1, was = S.px; for (let i = 1; i <= k; i++) { const d = document.elementFromPoint(x + dx * i / k, y + dy * i / k)?.closest('#bd [data-n]'); if (d) put(d); } at.x = e.clientX; at.y = e.clientY; if (S.px !== was) save(); };
  bd.onpointerup = bd.onpointercancel = e => { if (at && e.pointerId === at.id) at = null; };
}
function arts(cat = '동물') { modal('도안 보기', `<div class="row">${Object.keys(ART).map(k => `<button class="${k === cat ? 'on' : ''}" onclick="arts('${k}')">${k}</button>`).join('')}</div><div class="g3">${Object.keys(ART[cat]).map(k => `<button style="background:#fff" onclick="ref=ART['${cat}']['${k}'];close_();draw()">${artPic(ART[cat][k])}${k}</button>`).join('')}</div><div>도안을 누르면 그림판 옆에 두고 보면서 그릴 수 있어요.</div><button onclick="close_()">닫기</button>`, true); }
function submit(late) {
  const n = S.px.replace(/0/g, '').length, c = new Set(S.px).size, full = n >= 30 && c >= 3;
  if (!full && !late) return say('조금만 더!', n < 30 ? `${30 - n}칸만 더 칠하면 제출할 수 있어요.` : `색을 ${3 - c}개 더 써 보세요.`);
  modal('전시회에 걸기', `<div style="width:220px;margin:auto;border:2px solid #111">${myPic()}</div><label><b>작품 제목 (1~15자)</b><input id="ti" maxlength="15" value="${esc(S.title)}"></label>${T() ? `<label><b>전시할 반</b> <select id="to"><option value="all">모든 반</option>${(S.classes || []).map(x => `<option ${S.to === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>` : ''}<div class="row"><button onclick="close_()">더 그리기</button><button class="go end" onclick="hang(${full})">전시회에 걸기</button></div>`);
}
function hang(full) { const t = $('#ti').value.trim(); if (!t) return toast('제목을 써 주세요.'); if ($('#to')) S.to = $('#to').value; Object.assign(S, { title: t, sub: true, full: full || S.full && !!S.code, late: !full, subPx: S.px, subPal: S.pal.join(','), hidden: false }); queueSave(); go('done'); }
function queueSave() { S.ver = Math.max(Math.floor(now()), (S.ver || 0) + 1); S.need = true; save(); sync(); }
function done() { app(win('전시회에 걸었어요!', `<div class="g2" style="align-items:center"><div class="wall vline">${stage(S.subPx, S.subPal.split(','), S.deco)}</div><div class="stack">${T() ? '' : S.full ? `<div class="paper"><b>내 미니게임 입장 코드</b><div class="mono" style="font-size:52px">${S.code || '받는 중...'}</div>${S.code ? '<button onclick="copyCode()">복사하기</button><br>위쪽 [내 입장 코드]에서 언제든 다시 볼 수 있어요.' : '코드가 늦게 와도 게임은 먼저 할 수 있어요.'}</div>` : '<div class="paper">30칸 이상, 3색 이상 칠해서 다시 제출하면 미니게임이 열려요.</div>'}<button class="go" onclick="go('deco')">작품 꾸미기</button><button class="go" onclick="go('games')">미니게임</button><button class="go" onclick="go('gallery')">전시회 가기</button><button onclick="go('draw')">그림 수정하기</button></div></div>`)); }
function showCode() { modal('내 입장 코드', `<div><div class="mono" style="font-size:56px;text-align:center">${S.code}</div>나만 쓸 수 있는 코드예요.</div><button onclick="copyCode()">복사하기</button><button class="go" onclick="close_()">알겠어요</button>`); }
let copied = ''; // 태블릿이 붙여넣기를 막아도 이 사이트 안에서는 되도록 따로 기억
async function copyCode() {
  copied = String(S.code); try { await navigator.clipboard.writeText(copied); } catch (e) { const t = document.createElement('textarea'); t.value = copied; t.style.cssText = 'position:fixed;top:0;opacity:0;user-select:text;-webkit-user-select:text'; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch (x) { } t.remove(); }
  toast('복사했어요. 미니게임 입장 화면에서 [붙여넣기]를 눌러요.', 3500);
}

/* 꾸미기 */
let tab = 's', on = -1;
const has = k => FREE.includes(k) || S.got.includes(k), whereGet = k => { const p = PUZ_GET.indexOf(k); return p >= 0 ? `암호 그림 해독 ${['쉬움', '보통', '어려움'][p / 4 | 0]} ${p % 4 + 1}번을` : `범인 픽셀 ${CUL_GET.indexOf(k) + 1}단계를`; };
const icon = k => k[0] === 'f' ? `<svg viewBox="60 60 280 280">${frame(k[1])}<rect x="90" y="90" width="220" height="220" fill="#fff"/></svg>` : `<svg viewBox="-38 -26 76 52">${thing(k, 1)}</svg>`;
function deco() {
  if (!S.sub) return go('draw'); const n = S.deco.filter(d => d[0][0] === tab).length;
  app(win('3. 작품 꾸미기', `<div class="draw"><div class="wall vline" id="wl"></div><div class="stack"><div class="tip"><b>아이템을 누르고, 손가락으로 옮겨요.</b></div><div class="row">${Object.keys(KIND).map(k => `<button style="flex:1;padding:4px" class="${k === tab ? 'on' : ''}" onclick="tab='${k}';on=-1;deco()">${KIND[k][0]}</button>`).join('')}</div><b id="cnt">${KIND[tab][0]} ${n} / ${KIND[tab][1]}</b><div class="g4" style="gap:7px">${ITEM[tab].map((x, i) => `<button class="item ${has(tab + i) ? '' : 'lock'}" onclick="addItem('${tab + i}')">${icon(tab + i)}<span>${x}${has(tab + i) ? '' : ' (잠김)'}</span></button>`).join('')}</div><div class="row">${[['크게', 'z', 2], ['작게', 'z', -2], ['돌리기', 'r', 15], ['빼기', 'x', 0]].map(b => `<button style="flex:1;padding:4px" onclick="tweak('${b[1]}',${b[2]})">${b[0]}</button>`).join('')}</div><div style="font-size:15px">정성껏 꾸민 작품 중 추첨을 통해 선생님의 <b>특별한 (아주 작은) 간식</b>을 드려요!</div><div class="row"><button onclick="how('deco')">하는 방법</button><button class="go end" onclick="queueSave();go('done');toast('꾸민 작품을 저장했어요.')">저장하기</button></div></div></div>`)); wall();
}
function wall() {
  $('#wl').innerHTML = stage(S.subPx, S.subPal.split(','), S.deco, { id: 'st', edit: 1, on }); const v = $('#st');
  const at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(v.getScreenCTM().inverse()); return [Math.round(Math.max(5, Math.min(395, p.x))), Math.round(Math.max(5, Math.min(395, p.y)))]; };
  v.onpointerdown = e => { const g = e.target.closest('[data-i]'); if (!g) { on = -1; return wall(); } const i = +g.dataset.i; if (on !== i) { on = i; wall(); } const s = $('#st'), d = S.deco[i], p0 = at(e), x0 = d[1], y0 = d[2]; const mv = m => { const p = at(m); d[1] = Math.max(5, Math.min(395, x0 + p[0] - p0[0])); d[2] = Math.max(5, Math.min(395, y0 + p[1] - p0[1])); $(`#st [data-i="${i}"]`).setAttribute('transform', `translate(${d[1]} ${d[2]}) rotate(${d[4]})`); }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); save(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
}
function addItem(k) { if (!has(k)) return toast(whereGet(k) + ' 깨면 열려요.'); if (k[0] === 'f') { const cur = S.deco.find(d => d[0][0] === 'f'); S.deco = S.deco.filter(d => d[0][0] !== 'f'); if (!cur || cur[0] !== k) S.deco.push([k, 0, 0, 10, 0]); on = -1; } else { if (S.deco.filter(d => d[0][0] === k[0]).length >= KIND[k[0]][1]) return toast(`${KIND[k[0]][0]}은(는) ${KIND[k[0]][1]}개까지 붙일 수 있어요.`); S.deco.push([k, 200, 50, 10, 0]); on = S.deco.length - 1; } save(); deco(); }
function tweak(a, v) { const d = S.deco[on]; if (a === 'x' && tab === 'f') { S.deco = S.deco.filter(d => d[0][0] !== 'f'); save(); return deco(); } if (!d) return toast('먼저 붙인 아이템을 눌러 골라 주세요.'); if (a === 'z') d[3] = Math.max(6, Math.min(20, d[3] + v)); if (a === 'r') d[4] = (d[4] + v) % 360; if (a === 'x') { S.deco.splice(on, 1); on = -1; save(); return deco(); } save(); wall(); }

/* 전시회 */
let cards = [], big = null;
function demo() { const w = Object.entries({ 하트: ART.물건.하트, 오리: ART.동물.오리, 선인장: ART.자연.선인장, 버섯: ART.자연.버섯 }).map(([t, a], i) => { const c = art(a).join('').replace(/\./g, 'w'), u = [...new Set(c)], p = u.map(x => INK[x].replace('#', '').replace(/^fff$/, 'ffffff')); BOARD.forEach(b => p.length < 8 && !p.includes(b) && p.push(b)); return { w: 'demo' + i, r: 'S', n: `1020${i + 1} 예시${i + 1}`, t, p: [...c].map(x => u.indexOf(x)).join(''), c: p.join(','), d: i ? '' : 'f0,0,0,10,0;s0,75,75,10,345', k: [i, 1, 2, 0, 3, 1, 1] }; }); return { ok: true, cls: '1-2', works: w, mine: {}, deleted: [], rank: S.best ? [{ s: S.best, l: 1, n: S.name }] : [], myRank: S.best ? { place: 1, s: S.best, l: 1, n: S.name } : null }; }
async function loadG() {
  if (!API) { G = demo(); return; } if (!S.k) { sync(); throw 0; }
  const sent = { ...S.re }, r = await api({ a: 'gallery', k: S.k, cls: S.view || (S.classes || [])[0], react: Object.keys(sent).length ? sent : undefined, ver: Math.floor(now()) });
  if (!r.ok) { denied(r.error, 'g'); throw 0; } for (const w in sent) if (S.re[w] === sent[w]) delete S.re[w];
  G = r; lastFetch = Date.now(); G.works.forEach(w => { const a = r.mine[w.w] || 0, b = w.w in S.re ? S.re[w.w] : w.w in sent ? sent[w.w] : a; for (let i = 0; i < 7; i++) w.k[i] += (b >> i & 1) - (a >> i & 1); S.mine[w.w] = b; }); if (r.hidden && !S.need) { S.hidden = true; } save();
}
function works() { let a = G ? G.works.slice() : []; if (S.sub && !S.hidden && (!T() || S.to === 'all' || S.to === G?.cls)) { const id = S.w || 'me', i = a.findIndex(w => w.w === id), m = { w: id, r: S.role, n: T() ? S.id + ' 선생님' : S.id + ' ' + S.name, t: S.title, p: S.subPx, c: S.subPal, d: decoOut(S.deco), k: i < 0 ? Array.from({ length: 7 }, (_, j) => (S.mine[id] || 0) >> j & 1) : a[i].k, g: a[i]?.g, own: 1 }; i < 0 ? a.push(m) : a[i] = m; } return a; }
function gallery() { cards = []; shuffleIn(works()); wallView(); if (Date.now() - lastFetch > 20000 || !G) loadG().then(() => { if (scr === 'gallery') { cards = []; shuffleIn(works()); wallView(); } }).catch(() => scr === 'gallery' && !G && toast('작품을 불러오고 있어요. 잠시 뒤 [새 작품 보기]를 눌러 주세요.')); }
function shuffleIn(a) { a = a.slice(); while (a.length) cards.push(a.splice(Math.random() * a.length | 0, 1)[0]); }
const wdeco = w => stage(w.p, w.c.split(','), decoIn(w.d));
function wallView() {
  if (scr !== 'gallery') return; const cls = T() ? (S.view || (S.classes || [])[0]) : S.cls;
  app(`<div class="show wall"><div class="top row"><b style="font-size:22px">${T() ? `<select onchange="S.view=this.value;G=null;lastFetch=0;gallery()">${(S.classes || []).map(c => `<option ${c === cls ? 'selected' : ''}>${c}</option>`).join('')}</select>` : esc(cls)} 전시회</b><span class="row end">${sndBtn()}<button onclick="ranking()">랭킹</button>${T() ? '<button onclick="go(\'trash\')">삭제한 작품</button><button onclick="go(\'teacher\')">선생님 안내</button>' : ''}<button onclick="go('games')">미니게임</button><button onclick="go('${S.sub ? 'done' : 'palette'}')">내 작품</button>${S.code ? '<button onclick="showCode()">내 입장 코드</button>' : ''}</span></div>${S.hidden ? '<div class="warn" style="margin:14px">내 작품이 전시회에서 내려갔어요. 그림을 고쳐서 다시 제출해 주세요.</div>' : ''}<div class="cards">${cards.map((w, i) => `<div class="card" onclick="look(${i})">${wdeco(w)}<div class="plate">${w.fresh ? '<span class="new">새 작품</span> ' : ''}<b>${esc(w.t)}</b> ${esc(w.n)}${reacts(i)}<div class="row pb"><button onclick="look(${i})">작품 자세히 보기</button>${T() && w.g ? `<button onclick="event.stopPropagation();ask(${i})">삭제</button>` : ''}</div></div></div>`).join('') || '<div class="tip">아직 걸린 작품이 없어요.</div>'}</div></div><button class="go fab" onclick="fresh()">새 작품 보기</button>`);
}
async function fresh() { if (Date.now() - lastFetch < 20000) return toast('방금 확인했어요.'); toast('담벼락을 살펴보는 중...', 30000); try { await loadG(); } catch (e) { return S && toast('연결이 느려요. 다시 눌러 주세요.'); } if (scr !== 'gallery') return; const a = works(), had = new Set(cards.map(c => c.w)), nw = a.filter(w => !had.has(w.w)).map(w => ({ ...w, fresh: 1 })); cards = nw.concat(cards.map(c => a.find(w => w.w === c.w)).filter(Boolean)); lastFetch = Date.now(); wallView(); toast(nw.length ? `새 작품 ${nw.length}개가 걸렸어요!` : '아직 새 작품이 없어요.'); }
function look(i, mode) {
  const w = cards[i]; big = i; const pal = mode === 'mine' ? S.pal.map((c, j) => c || FIXED[j]) : w.c.split(',');
  modal(`${esc(w.t)} - ${esc(w.n)}`, `<div class="g2" style="align-items:center"><div class="wall vline">${stage(w.p, pal, decoIn(w.d), { bits: mode === 'bits' })}</div><div class="stack">${mode === 'mine' ? '<div class="tip">같은 번호인데 색이 달라졌어요! 번호의 뜻은 색상표가 정하거든요.</div>' : ''}${reacts(i)}<button onclick="look(${i},'${mode === 'bits' ? '' : 'bits'}')">${mode === 'bits' ? '그림으로 보기' : '0과 1로 보기'}</button><button onclick="look(${i},'${mode === 'mine' ? '' : 'mine'}')">${mode === 'mine' ? '친구 색상표로 보기' : '내 색상표로 보기'}</button><button class="go" onclick="close_()">닫기</button></div></div>`, true);
}
function reacts(i) { const w = cards[i], m = S.mine[w.w] || 0; return `<div class="re" data-w="${i}" onclick="event.stopPropagation()"><p>${w.own ? '내 작품이에요. 나도 반응을 누를 수 있어요' : '반응을 눌러 주세요'}</p>${RE.map((e, j) => `<button class="${m >> j & 1 ? 'on' : ''}" aria-pressed="${!!(m >> j & 1)}" onclick="react(${i},${j})"><span>${e}</span><b>${w.k[j]}</b></button>`).join('')}</div>`; }
function react(i, j) { const w = cards[i]; if (API && w.w === 'me') return toast('작품을 저장하는 중이에요. 잠시 뒤 다시 눌러 주세요.'); let m = S.mine[w.w] || 0; w.k[j] += m >> j & 1 ? -1 : 1; m ^= 1 << j; S.mine[w.w] = m; if (API) { S.re[w.w] = m; S.reAt = Date.now(); } save(); document.querySelectorAll(`.re[data-w="${i}"]`).forEach(x => x.outerHTML = reacts(i)); }
function rankRow(r, p, me) { return `<div class="rk ${me ? 'me' : ''}"><b>${me ? '나 ' : ''}${p}위</b><span>${esc(r.n)}</span><span>레벨 ${r.l}</span><b>${r.s.toLocaleString()}</b></div>`; }
async function ranking() { if (!G || Date.now() - lastFetch > 20000) { toast('랭킹을 불러오는 중...', 30000); try { await loadG(); } catch (e) { } $('#toast').style.display = 'none'; } if (!S) return; const r = G ? G.rank : [], m = G && G.myRank, o = [1, 0, 2]; modal(`${esc(G ? G.cls : S.cls)} 이진수 팡! 랭킹`, `${r.length ? `<div class="pod">${o.map(i => r[i] ? `<div style="padding-bottom:${[46, 26, 10][i]}px"><b style="font-size:24px">${i + 1}위</b><br>${esc(r[i].n)}<br><b>${r[i].s.toLocaleString()}</b></div>` : '<span></span>').join('')}</div>` : '<div class="paper">아직 기록이 없어요. 랭킹전에 도전해 보세요.</div>'}<div class="paper" style="padding:0">${r.slice(3).map((x, i) => rankRow(x, i + 4)).join('')}${m ? rankRow(m, m.place, 1) : ''}</div><div><b>우리 반 1~3위에게는 정보 선생님이 아주 작은 간식을 드려요!</b><br>동점이면 먼저 달성한 사람이 이겨요.</div><button class="go" onclick="close_()">닫기</button>`); }

/* 교사 */
function teacher() { app(win('선생님 안내', `<div class="stack"><h2>학생들은 화면 안내를 보고 스스로 진행해요.</h2><div class="paper"><b>선생님께 부탁드려요</b><br>1. 시작할 때 QR코드를 보여 주세요.<br>2. 끝나기 7분 전에 "작품을 제출하고 전시회에 들어가세요"라고 안내해 주세요.</div><div class="paper"><b>부적절한 그림이나 제목이 보이면</b><br>전시회에서 작품 아래 <b>[삭제]</b>를 눌러 주세요. 잘못 지워도 [삭제한 작품]에서 되돌릴 수 있어요.</div><div class="paper"><b>선생님도 함께해요</b><br>그림을 그려 전시회에 걸고, 미니게임도 할 수 있어요. 랭킹에는 나오지 않아요.</div><div class="g3 tm"><button class="go" onclick="go('draw')">그림 그리기</button><button class="go" onclick="go('games')">미니게임</button><button class="go" onclick="go('gallery')">전시회</button></div><div class="row"><button onclick="logout()">로그아웃</button><button class="end" onclick="qrView()">접속 QR 코드 보기</button></div></div>`, false)); }
function ask(i) { modal('작품 삭제', `<div><b>${esc(cards[i].t)}</b> (${esc(cards[i].n)})<br>이 작품을 내릴까요? 나중에 되돌릴 수 있어요.</div><div class="row"><button onclick="close_()">취소</button><button class="go end" onclick="del('${cards[i].w}','${cards[i].g}')">삭제하기</button></div>`); }
async function del(w, g, undo) { try { const r = API ? await api({ a: 'remove', k: S.k, w, g, undo }) : { ok: 1 }; if (!r.ok) return denied(r.error, 'g'); close(); G = null; lastFetch = 0; toast(undo ? '작품을 다시 걸었어요.' : '작품을 내렸어요.'); go('gallery'); } catch (e) { toast('연결이 느려요. 다시 눌러 주세요.'); } }
function trash() { const d = G ? G.deleted : []; app(win('삭제한 작품', `<div class="stack"><div class="g3">${d.map(w => `<div class="paper">${wdeco(w)}<b>${esc(w.t)}</b> ${esc(w.n)}<br><button onclick="del('${w.w}','${w.g}',true)">다시 걸기</button></div>`).join('') || '삭제한 작품이 없어요.'}</div><button class="go" onclick="go('gallery')">전시회로</button></div>`)); }

/* 접속 QR (버전 4, 오류 수정 L). 외부 서비스 없이 기기에서 만듦 */
function qr(text) {
  const N = 33, d = [...new TextEncoder().encode(text)]; if (d.length > 78) return null; let b = '0100' + d.length.toString(2).padStart(8, '0') + d.map(x => x.toString(2).padStart(8, '0')).join('') + '0000'; b = b.padEnd(Math.ceil(b.length / 8) * 8, '0'); const c = b.match(/.{8}/g).map(x => parseInt(x, 2)); for (let i = 0; c.length < 80; i++) c.push(i % 2 ? 17 : 236);
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >> 7) * 285; z ^= (y >> i & 1) * x; } return z; }; let gen = Array(19).fill(0).concat(1), root = 1; for (let i = 0; i < 20; i++) { for (let j = 0; j < 20; j++) { gen[j] = mul(gen[j], root); if (j < 19) gen[j] ^= gen[j + 1]; } root = mul(root, 2); }
  const ec = Array(20).fill(0); c.forEach(x => { const f = x ^ ec.shift(); ec.push(0); gen.forEach((g, i) => ec[i] ^= mul(g, f)); });
  const m = Array.from({ length: N }, () => Array(N).fill(null)), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) m[y][x] = v ? 1 : 0; };
  [[3, 3], [29, 3], [3, 29]].forEach(([X, Y]) => { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const z = Math.max(Math.abs(i), Math.abs(j)); set(X + i, Y + j, z !== 2 && z !== 4); } }); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) set(26 + i, 26 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1); for (let i = 8; i < 25; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  const F = i => +'111011111000100'[14 - i]; for (let i = 0; i < 6; i++) set(8, i, F(i)); set(8, 7, F(6)); set(8, 8, F(7)); set(7, 8, F(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, F(i)); for (let i = 0; i < 8; i++) set(32 - i, 8, F(i)); for (let i = 8; i < 15; i++) set(8, 18 + i, F(i)); set(8, 25, 1);
  const s = c.concat(ec).map(x => x.toString(2).padStart(8, '0')).join(''); let k = 0; for (let r = 32; r > 0; r -= 2) { if (r === 6) r = 5; for (let v = 0; v < N; v++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? N - 1 - v : v; if (m[y][x] === null) m[y][x] = +(s[k++] || 0) ^ ((x + y) % 2 === 0 ? 1 : 0); } } return m;
}
function qrView() { const u = location.origin + location.pathname.replace(/index\.html$/, ''), web = /^http/.test(u), m = web && qr(u); modal('접속 QR 코드', `<div class="g2" style="align-items:center"><div class="paper">${m ? `<svg viewBox="-4 -4 41 41" shape-rendering="crispEdges" style="width:100%;display:block"><rect x="-4" y="-4" width="41" height="41" fill="#fff"/>${m.map((r, y) => r.map((v, x) => v ? `<path d="M${x} ${y}h1v1h-1z"/>` : '').join('')).join('')}</svg>` : '사이트를 인터넷에 올리면 여기에 QR코드가 나와요.'}</div><div class="stack"><h2>카메라로 QR코드를 비추면 접속돼요.</h2><div>친구에게 이 화면을 보여 줘도 돼요.</div><div class="paper">카메라가 안 되면 주소를 입력해요.<br><b style="word-break:break-all">${web ? esc(u) : '(사이트 주소)'}</b></div><div>접속한 다음에는 <b>꼭 내 아이디로</b> 로그인하세요.</div><button class="go" onclick="close_()">닫기</button></div></div>`, true); }

/* 38분 알림 */
function clock() { if (!S || T() || S.bell || window.playing || $('#modal').innerHTML || scr === 'login' || Date.now() - S.start < 2280000) return; S.bell = 1; save(); if (S.sub) { if (scr !== 'gallery') modal('전시회 시간이에요', '<div>이제 전시회를 구경하러 가요!</div><div class="row"><button onclick="close_()">조금만 더</button><button class="go end" onclick="go(\'gallery\')">전시회 가기</button></div>'); } else if (!S.pal.includes(null)) modal('그림을 걸 시간이에요', '<div>지금까지 그린 그림을 전시회에 걸어요. 건 다음에도 고칠 수 있어요.</div><div class="row"><button onclick="close_()">조금만 더</button><button class="go end" onclick="submit(true)">지금 그대로 걸기</button></div>'); }
addEventListener('beforeunload', e => { if (API && S && (S.need || S.scores.length)) e.preventDefault(); });
addEventListener('DOMContentLoaded', () => { defs(); const id = store.get('last'), s = id && store.get('u:' + id); if (s && Date.now() - s.start < 7200000) { S = s; S.px = up16(S.px); S.out = false; go(T() ? 'teacher' : 'today'); sync(); } else login(); if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); });
