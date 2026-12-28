'use strict';
/* 입장 */
function gate() {
  if (T() || S.gate) return true;
  if (!S.sub || !S.full) { say('아직 열리지 않았어요', '그림을 30칸 이상, 3색 이상 칠해서 제출하면 미니게임이 열려요.'); return false; }
  if (S.hidden) { say('그림을 고쳐 주세요', '내 작품이 전시회에서 내려갔어요. 그림을 고쳐서 다시 제출하면 게임을 할 수 있어요.'); return false; }
  if (!S.code) { toast('코드가 오기 전이라 임시로 입장했어요.'); return true; }
  let v = ''; const show = () => { $('#kc').textContent = v.padEnd(6, '·'); };
  window.key = k => { v = k === 'x' ? v.slice(0, -1) : (v + k).slice(0, 6); show(); if (v.length === 6) { if (v === S.code) { S.gate = true; save(); go('games'); } else { v = ''; show(); toast('내 입장 코드와 달라요.'); } } };
  window.pasteCode = async () => { let t = copied; if (!t) try { t = await navigator.clipboard.readText(); } catch (e) { } const c = String(t || '').replace(/\D/g, ''); if (!$('#kc')) return; if (c.length !== 6) return toast('복사한 입장 코드가 없어요. [내 입장 코드]에서 [복사하기]를 먼저 눌러요.', 3500); v = ''; key(c); };
  modal('미니게임 입장 코드', `<div id="kc" class="mono" style="font-size:46px;text-align:center;background:#fff">······</div><div class="g3" style="gap:8px">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button onclick="key('${n}')">${n}</button>`).join('')}<button onclick="close_()">닫기</button><button onclick="key('0')">0</button><button onclick="key('x')">지우기</button></div><div class="g2"><button onclick="pasteCode()">붙여넣기</button><button onclick="toast('내 입장 코드: '+S.code,5000)">내 입장 코드 보기</button></div>`); return false;
}
const start = (k, f) => S.seen[k] ? f() : how(k, f);
const gcard = (cls, no, name, pic, text, state, btns) => `<section class="gc ${cls}"><h3><i>${no}</i>${name}</h3><div class="gp">${pic}</div><div class="gb"><div>${text}</div><b>${state}</b><div class="gk">${btns}</div></div></section>`;
function games() {
  const heart = [...half(PUZ[0][1])], left = 3 - S.rounds;
  app(win('미니게임', `<div class="stack"><div class="gl">
  ${gcard('g-a', 1, '이진수 팡!', [[6, '110'], [3, '011'], [7, '111']].map(([v, t]) => `<div class="ball mono" style="background:#${FIXED[v]}"><span>${t}</span></div>`).join(''), '풍선이 떨어지기 전에 이진수를 맞춰 터뜨려요.', T() ? '선생님은 랭킹에 나오지 않아요.' : `랭킹전 ${left}판 남음<br>내 최고 ${S.best.toLocaleString()}점`, `<button class="go" ${!T() && left < 1 ? 'disabled' : ''} onclick="start('pang',()=>pang(S.tryP?'rank':'try'))">랭킹전</button><div class="g2"><button onclick="start('pang',()=>pang(S.tryP?'free':'try'))">연습하기</button><button onclick="ranking()">랭킹</button></div>`)}
  ${gcard('g-b', 2, '암호 그림 해독', pic(heart.map((v, i) => '#' + (i % 6 < 3 ? FIXED[v] : v === '0' ? 'ffffff' : 'c6c6c6')), 6), '이진수를 색으로 바꿔 숨은 그림을 찾아요.', `12개 중 ${S.puz.length}개 완성`, ['쉬움', '보통', '어려움'].map((d, l) => `<div class="gr"><span>${d}</span>${[0, 1, 2, 3].map(i => { const n = l * 4 + i, ok = S.puz.includes(n); return `<button class="${ok ? 'ok' : ''}" aria-label="${d} ${i + 1}번${ok ? ' 완성' : ''}" onclick="start('puz',()=>S.tryU?puzzle(${n}):puzzle(-1))">${i + 1}${ok ? '✓' : ''}</button>`; }).join('')}</div>`).join(''))}
  ${gcard('g-c', 3, '범인 픽셀을 찾아라', '<svg viewBox="0 0 11 11"><use href="#s10"/></svg>', '두 그림을 비교해 색이 바뀐 칸을 찾아요.', `5단계 중 ${S.cul}단계 완료`, `<button class="go" onclick="start('cul',()=>culprit(S.tryC?S.cul+1:0))">시작</button>`)}
  </div><div class="row"><span>2번과 3번 게임을 깨면 꾸미기 아이템을 얻어요.</span></div><div class="row"><button onclick="go(S.sub?'done':'draw')">내 작품으로</button><button class="end" onclick="go('gallery')">전시회 가기</button></div></div>`));
}
function prize(k) { if (S.got.includes(k)) return ''; S.got.push(k); save(); return `<div class="paper row"><div style="width:110px" class="item">${icon(k)}</div><b>${ITEM[k[0]][k.slice(1)]} 아이템을 얻었어요!</b></div>`; }

/* 8비트 소리: 음원 파일 없이 기기에서 바로 만듦(내려받는 용량 없음). 곡은 직접 만든 것.
   처음에 소리를 꺼 두려면 아래 true를 false로 */
const SOUND_START = true;
let snd = store.get('snd') ?? SOUND_START, ac = null, out = null, song = null, songT = 0, songG = null, tempo = 1, lastFx = 0;
const SONG = { // 숫자는 음 높이(60=도), 0은 쉼. bass는 여덟 박마다 바뀜. calm은 게임이 아닌 화면용
  calm: [76, [48, 45, 41, 43, 48, 40, 41, 43, 45, 40, 41, 48, 41, 43, 48, 48], '76 0 0 72 0 0 67 0 69 0 72 0 76 0 0 0 77 0 0 72 0 69 0 0 74 0 71 0 67 0 0 0 72 0 76 0 79 0 0 76 71 0 0 67 0 71 0 0 69 0 72 0 77 0 0 76 74 0 0 0 71 0 0 0 72 0 0 76 0 0 81 0 79 0 76 0 71 0 0 0 77 0 0 76 0 72 0 0 76 0 72 0 67 0 0 0 69 0 72 0 69 0 0 0 71 0 74 0 79 0 74 0 76 0 0 72 0 0 0 0 72 0 0 0 0 0 0 0'],
  pang: [150, [48, 43, 45, 41], '76 0 79 76 72 0 74 76 74 0 79 74 71 0 72 74 72 0 76 72 69 0 71 72 77 76 74 72 74 0 79 0 79 0 81 79 76 0 72 76 74 76 74 71 67 0 71 74 76 0 81 76 72 0 76 81 77 0 72 77 79 77 74 71'],
  puz: [104, [45, 48, 41, 43], '69 0 72 0 76 0 74 72 72 0 69 0 67 0 69 0 65 0 69 0 72 0 74 72 71 0 67 0 71 0 74 0 76 0 0 74 72 0 69 0 67 0 72 0 76 0 0 0 77 0 76 0 72 0 69 0 74 0 71 0 67 0 0 0'],
  cul: [126, [40, 40, 45, 47], '64 0 0 67 0 66 64 0 64 0 0 71 0 70 67 0 69 0 0 72 0 71 69 0 66 67 66 63 64 0 0 0 71 0 70 71 0 67 64 0 71 0 70 71 0 74 71 0 72 0 71 72 0 69 64 0 63 0 66 0 71 0 63 0']
};
function audio() {
  if (!snd) return null; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  try { if (!ac) { ac = new A(); out = ac.createGain(); out.gain.value = .85; const c = ac.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 8; out.connect(c); c.connect(ac.destination); try { navigator.audioSession.type = 'playback'; } catch (e) { } } if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); return ac; } catch (e) { return null; }
}
function note(m, t, d, type, v, to, dest) { const o = ac.createOscillator(), g = ac.createGain(), f = x => 440 * 2 ** ((x - 69) / 12); o.type = type; o.frequency.setValueAtTime(f(m), t); if (to) o.frequency.exponentialRampToValueAtTime(f(to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.setValueAtTime(v, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + d + .02); }
function fx(k, n = 0) {
  if (!audio()) return; const t = ac.currentTime + .01, run = (a, gap, d, v = .26) => a.forEach((m, i) => note(m, t + i * gap, i === a.length - 1 ? d * 2 : d, 'square', v));
  if (k === 'bit') note(69 + n * 5, t, .06, 'square', .22);
  if (k === 'pop') run([72, 76, 79, 84].map(m => m + Math.min(n, 12)), .045, .06);
  if (k === 'paint') { if (t - lastFx < .04) return; lastFx = t; note([60, 62, 64, 67, 69][n % 5] + 12 * (1 + (n / 5 | 0) % 2), t, .07, 'square', .24); }
  if (k === 'bad') note(48, t, .22, 'sawtooth', .28, 38);
  if (k === 'miss') note(64, t, .35, 'square', .28, 40);
  if (k === 'up') run([67, 72, 76, 79, 84], .07, .08);
  if (k === 'win') run([72, 72, 72, 76, 79, 76, 79, 84], .1, .1);
  if (k === 'over') run([67, 64, 60, 55], .16, .16);
}
function music(name) { // 이름이 없으면 멈춤. 같은 곡이 나오는 중이면 끊지 않고 이어감
  if (name && name === song && songG) return;
  clearInterval(songT); if (songG) { songG.disconnect(); songG = null; } song = name || null; tempo = 1; if (!song || !audio()) return;
  const [bpm, bass, s] = SONG[song], lead = s.split(' ').map(Number); let i = 0, t = ac.currentTime + .1; const g = songG = ac.createGain(); const soft = song === 'calm'; g.gain.value = soft ? .5 : .8; g.connect(out);
  songT = setInterval(() => { if (ac.state !== 'running') return; if (t < ac.currentTime) t = ac.currentTime + .05; while (t < ac.currentTime + .25) { const d = 30 / bpm / tempo, m = lead[i % lead.length], b = bass[(i / 8 | 0) % bass.length]; if (soft) { if (m) note(m, t, d * 2.4, 'triangle', .3, 0, g); if (i % 4 === 0) note(b + (i % 8 ? 19 : 12), t, d * 3.6, 'triangle', .2, 0, g); t += d; i++; continue; } if (m) note(m, t, d * .9, 'square', .24, 0, g); note(b + (i % 2 ? 24 : 12), t, d * .8, 'triangle', .35, 0, g); if (i % 4 === 2) note(110, t, .02, 'square', .06, 0, g); t += d; i++; } }, 60);
}
const sndBtn = () => `<button class="sb" onclick="sound()">${snd ? '소리 끄기' : '소리 켜기'}</button>`;
function sound() { snd = !snd; store.set('snd', snd); $$('.sb').forEach(b => b.textContent = snd ? '소리 끄기' : '소리 켜기'); const k = song; if (snd) { music(k); fx('up'); } else { music(); song = k; if (ac) ac.suspend().catch(() => {}); } }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else if (snd) ac.resume().catch(() => {}); });

// 기기가 소리를 멈춰 둔 경우, 화면을 누를 때 다시 켬
for (const k of ['click', 'touchend', 'pointerup']) document.addEventListener(k, () => { if (snd && ac && ac.state !== 'running') ac.resume().catch(() => {}); }, true);

/* 화면 효과: 네모 조각이 튐. 기기에서 움직임 줄이기를 켜면 나오지 않음 */
const still = matchMedia('(prefers-reduced-motion:reduce)');
function fly(box, css, text, frames, ms) { if (still.matches || !box || !box.animate) return; const e = document.createElement('i'); e.className = 'fly'; e.style.cssText = css; e.textContent = text; box.append(e); const a = e.animate(frames, { duration: ms, easing: 'ease-out', fill: 'forwards' }); a.onfinish = a.oncancel = () => e.remove(); }
function burst(box, x, y, c, n = 10) { for (let i = 0; i < n; i++) { const a = i / n * 6.28, r = 60 + Math.random() * 50; fly(box, `left:${x}px;top:${y}px;width:14px;height:14px;background:${c};border:1px solid #111`, '', [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px)`, opacity: 0 }], 500); } }
function confetti() { const b = $('#modal'); for (let i = 0; i < 36; i++) fly(b, `position:fixed;left:${Math.random() * 100}%;top:-20px;width:14px;height:14px;background:#${FIXED[2 + i % 6]};border:1px solid #111`, '', [{ transform: 'translateY(0)' }, { transform: `translate(${Math.random() * 120 - 60}px,${innerHeight + 40}px)` }], 1200 + Math.random() * 1200); }
const cheer = () => { music(); fx('win'); confetti(); };

/* 이진수 팡! 점수 규칙은 서버의 scoreRange_와 같아야 함 */
const fallMs = l => l <= 5 ? [4200, 4500, 3800, 3300, 2900][l - 1] : Math.max(1800, 2900 - 250 * (l - 5)), gapMs = l => l <= 5 ? [1800, 1600, 1350, 1150, 1000][l - 1] : Math.max(650, 1000 - 80 * (l - 5));
function pang(mode) {
  if (mode === 'rank' && !T()) { if (S.rounds > 2) return games(); S.rounds++; save(); }
  const round = S.rounds, rankOn = mode === 'rank' && !T(); let seed = 20260 + (mode === 'free' ? Math.random() * 1e6 | 0 : round * 7), prev = 0;
  const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, next = () => { let v; do v = 1 + (rnd() * 7 | 0); while (v === prev); return prev = v; };
  const P = S.pal.map((c, i) => c || FIXED[i]); let val = 0, pops = 0, score = 0, combo = 0, life = 3, wait = 300, last = 0, raf, over = false, balls = []; const lv = () => (pops / 6 | 0) + 1;
  app(win('이진수 팡! ' + { rank: '랭킹전', free: '연습', try: '10초 연습' }[mode], `<div class="stack"><div class="sky" id="sky"><div class="lv"><span id="lv"></span><span id="lf"></span><span id="cb" hidden></span></div><div class="score">점수<b id="sc">0</b></div></div><div class="row" style="justify-content:center"><div class="row bits">${[2, 1, 0].map(b => `<button class="mono" data-b="${b}">0</button>`).join('')}</div><div class="mini">${P.map((c, i) => `<div><i style="background:#${c}">${mark(i)}</i><span class="mono">${bin(i)}</span> (${i})</div>`).join('')}</div><button onclick="quitPang()">그만하기</button></div></div>`, false)); music('pang');
  window.playing = true; const sky = $('#sky'), H = () => sky.clientHeight - 116;
  const hud = () => { $('#lv').textContent = '레벨 ' + lv(); $('#lf').textContent = mode === 'try' ? '연습' : '목숨 ' + life; $('#cb').textContent = combo > 1 ? '연속 ' + combo : ''; $('#cb').hidden = combo < 2; $('#sc').textContent = score.toLocaleString(); $$('.bits button').forEach(b => b.textContent = val >> b.dataset.b & 1); };
  const target = () => balls.reduce((a, b) => !a || b.t / b.f > a.t / a.f ? b : a, null);
  const spawn = () => { const v = next(), l = lv(), e = document.createElement('div'); e.className = 'ball mono'; e.style.cssText = `background:#${P[v]};left:${20 + rnd() * 60}%;top:-116px`; e.innerHTML = mark(v) + (l === 1 ? `<span>${bin(v)}</span>` : ''); sky.append(e); balls.push({ v, e, t: 0, f: mode === 'try' ? 20000 : fallMs(l) }); };
  $$('.bits button').forEach(b => b.onpointerdown = e => { e.preventDefault(); if (over) return; val ^= 1 << b.dataset.b; const g = target(); if (!g || g.v !== val) fx('bit', +b.dataset.b); else { combo++; const l = lv(), was = score; score += l * 1000 + Math.max(0, Math.min(fallMs(l), Math.floor(g.f - g.t))) + Math.min(combo, 20) * 100; pops++; { const x = g.e.offsetLeft, y = g.e.offsetTop + 58; burst(sky, x, y, '#' + P[g.v]); fly(sky, `left:${x}px;top:${y}px;font-size:30px;background:#fff;border:2px solid #111;padding:0 8px`, '+' + (score - was).toLocaleString(), [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(-50%,-130%)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-150%)', opacity: 0 }], 700); } if (lv() > l && mode !== 'try') { fx('up'); tempo = Math.min(1.5, 1 + (lv() - 1) * .07); fly(sky, 'left:50%;top:45%;font-size:44px;background:#ffd400;border:3px solid #111;padding:4px 24px', `레벨 ${lv()}!`, [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], 900); } else fx('pop', combo - 1); g.e.remove(); balls = balls.filter(x => x !== g); val = 0; if (!balls.length) wait = Math.min(wait, 150); if (mode === 'try' && pops === 2) { S.tryP = 1; save(); return end(); } } hud(); });
  const end = () => { if (over) return; over = true; window.playing = false; cancelAnimationFrame(raf); stopGame = null; music(); if (mode === 'try') return fx('win'), modal('연습 끝!', `<div>이제 할 수 있어요. 풍선이 바닥에 닿으면 목숨이 1개 줄어요.</div><button class="go" onclick="close_();pang('free')">연습 더 하기</button>${T() || S.rounds < 3 ? `<button class="go" onclick="close_();pang('rank')">랭킹전 시작</button>` : ''}<button onclick="go('games')">게임 고르기</button>`); const best = rankOn && score > S.best; if (rankOn) { if (best) S.best = score; S.scores.push({ score, pops, round, at: Math.floor(now()) }); save(); sync(); lastFetch = 0; } modal(mode === 'rank' ? '랭킹전 결과' : '연습 결과', `<div style="text-align:center">레벨 ${lv()}<div style="font-size:54px;font-weight:700">${score.toLocaleString()}</div>${best ? '<b>내 최고 기록이에요!</b>' : ''}</div>${rankOn ? `<div>랭킹전이 ${3 - S.rounds}판 남았어요.</div>` : ''}<button class="go" onclick="go('games')">확인</button>`); if (best) cheer(); else fx('over'); };
  const tick = t => { const dt = last ? Math.min(100, t - last) : 0; last = t; wait -= dt; if (wait <= 0 && !(mode === 'try' && balls.length)) { spawn(); wait = mode === 'try' ? 600 : gapMs(lv()); } const g = target(); for (const b of balls.slice()) { b.t += dt; b.e.style.top = b.t / b.f * H() + 'px'; b.e.classList.toggle('t', b === g); if (b.t >= b.f) { b.e.remove(); balls = balls.filter(x => x !== b); combo = 0; val = 0; fx('miss'); if (!still.matches && sky.animate) sky.animate([{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], 220); if (mode !== 'try') life--; hud(); if (life <= 0) return end(); if (!balls.length) wait = Math.min(wait, 500); } } raf = requestAnimationFrame(tick); };
  window.quitPang = () => mode === 'try' ? (over = true, window.playing = false, cancelAnimationFrame(raf), go('games')) : end(); stopGame = () => { over = true; window.playing = false; cancelAnimationFrame(raf); }; hud(); raf = requestAnimationFrame(tick);
}

/* 암호 그림 해독 */
const half = s => s.split(' ').map(r => r + [...r].reverse().join('')).join('');
function puzzle(n) {
  const cells = n < 0 ? '2563' : half(PUZ[n][1]), w = Math.sqrt(cells.length), ok = Array(cells.length).fill(false); let c = -1, hint = false; const again = () => n;
  app(win(n < 0 ? '암호 그림 해독 연습' : `암호 그림 해독 ${['쉬움', '보통', '어려움'][n / 4 | 0]} ${n % 4 + 1}번`, `<div class="draw"><div class="grid" id="pz" style="grid-template-columns:repeat(${w},1fr);grid-template-rows:repeat(${w},1fr)">${[...cells].map((v, i) => `<div data-n="${i}" style="background:#fff;font-size:${w > 8 ? 'clamp(9px,1.7vw,19px)' : 'clamp(12px,2.4vw,27px)'}">${bin(v)}</div>`).join('')}</div><div class="stack"><div class="tip"><b>색을 누르고, 같은 이진수 칸을 누르거나 드래그해요.</b></div><b id="pc"></b><div>이 그림의 색상표</div><div class="g2">${FIXED.map((x, i) => `<button class="pal" data-v="${i}"><i style="background:#${x}"></i><span class="mono">${bin(i)}</span><em>십진수 ${i}</em></button>`).join('')}</div><div class="row"><button onclick="how('puz')">하는 방법</button><button id="ph">힌트</button><button onclick="go('games')">그만하기</button></div></div></div>`, false)); music('puz');
  const count = () => { $('#pc').textContent = `${ok.filter(Boolean).length} / ${cells.length}칸`; }; count();
  $$('.pal').forEach(b => b.onclick = () => { c = +b.dataset.v; $$('.pal').forEach(x => x.classList.toggle('on', x === b)); $$('#pz .pop').forEach(x => x.classList.remove('pop')); });
  $('#ph').onclick = () => { if (c < 0 || !ok.some((o, i) => !o && +cells[i] === c)) return toast(`${bin(cells[ok.indexOf(false)])}부터 찾아보세요.`); $$('#pz div').forEach((d, i) => d.classList.toggle('pop', !ok[i] && +cells[i] === c)); };
  // 누르거나 드래그해서 칠하기. 이진수가 다른 칸을 만나면 거기서 멈춤(손을 떼고 다시 시작)
  const pz = $('#pz'); let at = null;
  const hit = (x, y) => { const d = document.elementFromPoint(x, y)?.closest('#pz [data-n]'); return !d || fill(d); };
  pz.onpointerdown = e => { if (!e.target.closest('[data-n]')) return; e.preventDefault(); if (c < 0) return toast('먼저 색상표에서 색을 눌러요.'); at = hit(e.clientX, e.clientY) ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; };
  pz.onpointermove = e => { if (!at || e.pointerId !== at.id) return; if (!e.buttons) return at = null; const { x, y } = at, dx = e.clientX - x, dy = e.clientY - y, k = Math.ceil(Math.hypot(dx, dy) / (pz.clientWidth / w / 3)) || 1; for (let i = 1; i <= k; i++) if (!hit(x + dx * i / k, y + dy * i / k)) return at = null; if (at) { at.x = e.clientX; at.y = e.clientY; } };
  pz.onpointerup = pz.onpointercancel = () => { at = null; };
  const fill = d => { const i = +d.dataset.n; if (ok[i]) return true; if (+cells[i] !== c) { d.classList.remove('no'); void d.offsetWidth; d.classList.add('no'); fx('bad'); toast(`이 칸은 ${bin(cells[i])}이에요.`, 1500); return false; } ok[i] = true; d.style.background = '#' + FIXED[c]; d.textContent = ''; d.classList.remove('pop'); fx('paint', ok.filter(Boolean).length - 1); if (!still.matches && d.animate) d.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], 200); count(); if (ok.every(Boolean)) finish(); return true; };
  const finish = () => { pz.onpointerdown = pz.onpointermove = null; at = null; if (n < 0) { S.tryU = 1; save(); music(); fx('win'); return modal('연습 끝!', '<div>이제 숨은 그림을 찾아봐요.</div><button class="go" onclick="close_();puzzle(0)">쉬움 1번 시작</button>'); } if (!S.puz.includes(n)) S.puz.push(n); save(); modal('해독 성공!', `<div style="width:200px;margin:auto;border:2px solid #111">${pic([...cells].map(v => '#' + FIXED[v]), w)}</div><h2 style="text-align:center">${PUZ[n][0]}</h2>${prize(PUZ_GET[n])}<div class="row"><button onclick="go('games')">게임 고르기</button>${n < 11 ? `<button class="go end" onclick="close_();puzzle(${n + 1})">다음 그림</button>` : ''}</div>`); cheer(); };
}

/* 범인 픽셀 */
function culprit(st) {
  const pool = [[0], [0, 1, 2, 3], [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 2, 3], [4, 5, 6, 7]][Math.min(st, 5)], src = half(PUZ[pool[Math.random() * pool.length | 0]][1]), w = Math.sqrt(src.length), many = Math.max(1, Math.min(st, 5)), code = st >= 4, bad = new Map(), used = [...new Set(src)];
  while (bad.size < many) { const i = Math.random() * src.length | 0; if (!bad.has(i)) { const o = used.filter(v => v !== src[i]); bad.set(i, o[Math.random() * o.length | 0]); } }
  const g = (id, f) => `<div class="grid" ${id} style="grid-template-columns:repeat(${w},1fr);grid-template-rows:repeat(${w},1fr)">${[...src].map(f).join('')}</div>`;
  app(win(st ? st > 5 ? '범인 픽셀을 찾아라 (계속 도전)' : `범인 픽셀을 찾아라 ${st}단계` : '범인 픽셀 연습', `<div class="stack"><div class="tip"><b>${code ? '왼쪽 이진수 표와 다른 색을 오른쪽에서 눌러요.' : '왼쪽과 다른 칸을 오른쪽 그림에서 눌러요.'}</b> <span id="cc"></span></div><div class="g2" style="gap:20px;width:100%;max-width:calc((100vh - 250px)*2);margin:auto"><div><b>원본</b>${g('', v => code ? `<div style="background:#fff;font-size:clamp(11px,1.9vw,21px)">${bin(v)}</div>` : `<div style="background:#${FIXED[v]}"></div>`)}</div><div><b>범인이 숨은 그림</b>${g('id="cu"', (v, i) => `<div data-n="${i}" style="background:#${FIXED[bad.get(i) ?? v]}"></div>`)}</div></div>${code ? `<div class="mini" style="grid-template-columns:repeat(8,1fr)">${FIXED.map((c, i) => `<div><i style="background:#${c}"></i><span class="mono">${bin(i)}</span></div>`).join('')}</div>` : ''}<div class="row"><button onclick="how('cul')">하는 방법</button><button id="ch">힌트</button><button onclick="go('games')">그만하기</button></div></div>`, false)); music('cul');
  const left = () => $('#cc').textContent = `남은 범인 ${bad.size}`; left();
  $('#ch').onclick = () => { const r = [...bad.keys()][0] / w | 0; $$('#cu div').forEach((d, i) => { if ((i / w | 0) === r) { d.classList.add('pop'); setTimeout(() => d.classList.remove('pop'), 1500); } }); };
  $('#cu').onpointerdown = e => { const d = e.target.closest('[data-n]'); if (!d) return; e.preventDefault(); const i = +d.dataset.n; if (!bad.has(i)) { fx('bad'); d.classList.remove('no'); void d.offsetWidth; d.classList.add('no'); return toast('이 칸은 범인이 아니에요.', 1200); } bad.delete(i); fx('pop', many - bad.size); { const r = d.getBoundingClientRect(); burst(document.body, r.left + r.width / 2 + scrollX, r.top + r.height / 2 + scrollY, '#' + FIXED[src[i]]); } d.style.background = '#' + FIXED[src[i]]; toast('범인을 잡았어요!', 1200); left(); if (bad.size) return; if (!st) { S.tryC = 1; save(); music(); fx('win'); return modal('연습 끝!', `<div>이제 진짜 범인을 찾아봐요.</div><button class="go" onclick="close_();culprit(${S.cul + 1})">시작하기</button>`); } if (st <= 5) S.cul = Math.max(S.cul, st); save(); modal('모두 잡았어요!', `${st <= 5 ? prize(CUL_GET[st - 1]) : ''}<div class="row"><button onclick="go('games')">게임 고르기</button><button class="go end" onclick="close_();culprit(${st + 1})">다음 단계</button></div>`); cheer(); };
}
