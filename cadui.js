document.head.insertAdjacentHTML('beforeend', `<style>
.slip{position:relative;color:#2b2440;border-radius:4px;padding:22px 16px;font:22px/1.4 cursive;box-shadow:0 10px 24px #0008;transform:rotate(-1.2deg);animation:fly .5s ease-out;overflow-wrap:anywhere}
.gold{background:linear-gradient(120deg,#b8860b,#fff3a0,#daa520,#fff3a0);box-shadow:0 0 24px #ffd700}
.p0{background:#ffe66d}.p1{background:#ffb3c7}.p2{background:#a8e6ff}.p3{background:#c5f5a0}.p4{background:#ffcf99}
.fold{height:16px;margin:-6px 8px 0;filter:brightness(.85);box-shadow:0 3px 6px #0006}
.line{border-bottom:2px dashed #0003;transform-origin:top;animation:unfold .6s}
.slip textarea{width:100%;min-height:110px;background:none;border:0;outline:0;font:inherit;color:inherit;resize:none}
.folding{animation:away .5s forwards}
@keyframes fly{from{opacity:0;transform:translateX(90%) rotate(8deg)}}
@keyframes unfold{from{opacity:0;transform:rotateX(-90deg)}}
@keyframes away{to{opacity:0;transform:scaleY(.1) translateX(-120%) rotate(-10deg)}}
</style>`);
const STYLES = { classique: 'Classique', fait: 'Fait divers', conte: 'Conte', amour: 'Coup de foudre', enquete: 'Enquête', proces: 'Procès', journal: 'Journal télé', film: 'Bande-annonce', avis: 'Avis en ligne', horoscope: 'Horoscope', repondeur: 'Répondeur', recette: 'Recette', rupture: 'Texto de rupture', sport: 'Commentaire sportif', meteo: 'Bulletin météo', futur: 'Science-fiction', annonce: 'Petite annonce', custom: 'Sur mesure' };
const CUPS = { love: '❤️ J’adore', wtf: '🤪 Absurde', cute: '💘 Romantique', scary: '😱 Inquiétante', lol: '🤣 Mort de rire', shy: '🙈 Gênant' };
const pic = t => t[0] === '~' ? `<svg viewBox="0 0 100 100" style="width:100%;display:block;background:#fff;border-radius:6px" fill="none" stroke-linecap="round" stroke-linejoin="round">${paths(t, true)}</svg>` : t;
const POSTER = { journal: '📰 LA UNE', film: '🎬 AU CINÉMA', conte: '📖 LIVRE DE CONTES', annonce: '📌 PETITE ANNONCE', enquete: '🔎 DOSSIER CLASSÉ', proces: '⚖️ LE VERDICT', recette: '🍳 LA RECETTE', meteo: '⛅ BULLETIN', sport: '🏟️ EN DIRECT', amour: '💘 ROMAN D’AMOUR', futur: '🚀 AN 3000', horoscope: '🔮 VOS ASTRES' };
const cbtn = (label, c, cls = 'primary') => `<button class="btn btn-${cls}" data-c="${c}">${label}</button>`;
function cadRender() {
  theme();
  const c = S.cad, h = S.host, box = $('txt');
  if (S.phase === 'write' && box && box.dataset.step == c.step && !c.sent) { $('count').textContent = c.count + '/' + c.total; return; }
  const draft = box && S.phase === 'write' && box.dataset.step == c.step ? box.value : '';
  let x = `<div class="topbar"><div class="topbar-title">Petits papiers</div><div class="badge" id="clock"></div></div>`;
  if (S.phase === 'write') {
    const color = 'p' + c.step;
    x += `<div class="section-label">${STYLES[c.style]} · Pli ${c.step + 1}/${c.of} · <span id="count">${c.count}/${c.total}</span> pliés</div>`;
    x += (c.prev ? `<div class="card">📺 Précédemment : ${c.prev}<br><b>Écrivez la suite !</b></div>` : '');
    if (c.forced) x += `<div style="background:#d90429;color:#fff;border-radius:10px;padding:10px;text-align:center;font-weight:800">MOT IMPOSÉ : ${c.forced.toUpperCase()}</div>`;
    if (c.ban) x += `<div class="card">🚫 Mot interdit : <b>${c.ban}</b></div>`;
    if (c.peek) x += `<div class="card">👀 Le pli d’avant finit par « ${c.peek} »</div>`;
    if (c.event) x += '<div style="background:#6a2c91;color:#fff;border-radius:10px;padding:10px;text-align:center;font-weight:800">⚡ SECRET : ' + c.event + '</div>';
    if (c.step) x += `<div class="fold ${color}"></div>`;
    x += c.sent ? `<div class="slip ${color}">📨 Ton papier est parti…</div>` : `<div class="slip ${color}" id="slip"><b>${c.q}</b><textarea id="txt" data-step="${c.step}" maxlength="${c.draw ? 12000 : 160}" placeholder="Écris ici…" ${c.draw ? 'hidden' : ''}></textarea>${c.draw ? '<div>🎨 Dessine ta réponse</div>' + pad() : ''}</div>${cbtn('Plier ✨', 'fold')}`;
    if (c.sent) x += nagButton();
    if (stuck()) x += cbtn('Passer les déconnectés', 'force', 'secondary');
  } else if (S.phase === 'read') {
    const who = S.players.find(p => p.id === c.reader), me = c.reader === S.me;
    x += (c.prev ? `<div class="card">📺 Précédemment : ${c.prev}</div>` : '');
    if (c.gold) x += '<div class="section-label">✨ PLI D’OR : trophées doublés ✨</div>';
    x += `<div class="section-label">Histoire ${c.story + 1}/${c.total} · ${c.lines ? 'À toi de lire à voix haute !' : who.name + ' lit…'}</div><div class="slip ${c.gold ? 'gold' : 'p' + c.story % 5}">${c.lines ? c.lines.map(l => `<div class="line">${pic(l)}</div>`).join('') || 'Déplie le papier…' : '🤫 Écoutez bien !'}</div>`;
    if (c.act) x += '<div style="background:#6a2c91;color:#fff;border-radius:10px;padding:10px;text-align:center;font-weight:800">🎭 Lis ' + c.act + '. Les autres devineront !</div>';
    x += '<div style="display:flex;gap:6px;justify-content:center">' + ['🥁', '🎻', '👏', '😮'].map((s, i) => `<button class="btn btn-secondary btn-sm" data-c="sound" data-k="${i}">${s}</button>`).join('') + '</div>';
    if (c.lines?.length) x += cbtn('🔊 Lire à ma place', 'say', 'secondary');
    if (c.title) x += `<div class="section-label">🎬 « ${c.title} »</div>`;
    if (c.quiz) x += `<div class="card">🕵️ Qui a écrit ça ?<br>${pic(c.quiz.line)}<br>${c.quiz.done ? 'Réponse enregistrée' : S.players.map(p => `<button class="btn btn-secondary btn-sm" data-c="guess" data-k="${p.id}">${face(p.avatar, 24)} ${p.name}</button>`).join(' ')}</div>`;
    if (c.open === c.len && (me || h)) x += cbtn('🎬 Donner un titre', 'title', 'secondary');
    if (h) x += cbtn('⏩ Vraiment tout déplier (résultats)', 'all', 'secondary');
    if (c.open < c.len) x += `<div class="fold p${c.story % 5}"></div>` + (me || h ? cbtn('Déplier tout 📜', 'open') : '');
    else x += c.votes.map(([k, n, mine]) => `<button class="btn btn-secondary" data-c="heart" data-k="${k}" ${mine ? 'disabled' : ''}>${CUPS[k]} (${n})</button>`).join('') + (me || h ? cbtn('Suivant ➜', 'next', 'gold') : '');
  } else {
    x += `<div class="section-label">🧟 Le monstre de Frankenstein</div><div class="slip p3">${c.monster} <button data-c="say" data-k="m">🔊</button></div>`;
    x += c.events.map(e => `<div class="card">⚡ ${e.name} : ${e.text}</div>`).join('');
    x += '<div class="card">⭐ Touche ta ligne préférée dans une histoire.' + (c.cult ? '<br><b>Réplique culte :</b>' + pic(c.cult) : '') + '</div>';
    if (c.sleuths.length) x += '<div class="card">🕵️ ' + c.sleuths.map(([n, v]) => `${n} : ${v}`).join(' · ') + '</div>';
    if (c.mara === 3) x += `<div class="section-label">👑 Champion du marathon : ${c.ranking[0][0]}</div>`;
    x += '<div class="section-label">🎖️ Distinctions</div><div class="card">' + c.awards.join('<br>') + '</div>';
    x += '<div class="section-label">📈 Points des petits papiers</div><div class="card">' + c.ranking.map(([n, v]) => `${n} : ${v}`).join('<br>') + '</div>';
    x += '<div class="section-label">🏆 Toutes les histoires</div>' + (c.forced ? `<div class="section-label">🔴 Mot imposé à ${c.forced.name} : ${c.forced.word}</div>` : '') + c.stories.map((s, i) => `<div class="slip ${s.gold ? 'gold' : 'p' + i % 5}"><small>${POSTER[c.style] || '📝 HISTOIRE'}</small>${s.title ? `<div style="font-weight:800;font-size:28px">${s.title}</div>` : ''}
      ${s.lines.map((l, j) => `<div class="line" data-c="cult" data-k="${s.id}-${j}">${c.mine === s.id + '-' + j ? '⭐ ' : ''}${pic(l)}</div>`).join('')}<button data-c="say" data-k="${i}">🔊</button><br><small>❤️ ${s.hearts} ${s.cups.map(k => '🏆 ' + CUPS[k]).join(' ')}${s.act ? `<br>🎭 Lu ${s.act}` : ''}</small></div>`).join('') + cbtn('📸 Enregistrer l’album', 'album', 'success');
    if (h) x += cbtn(c.mara && c.mara < 3 ? `▶ Manche ${c.mara + 1}/3` : '🔄 Nouveaux papiers', 'start', 'gold');
  }
  if (h) x += '<button class="btn btn-danger" data-a="abort">Revenir au salon</button>';
  $('ui').innerHTML = x;
  if ($('txt')) $('txt').value = draft;
  if ($('ink')) ink();
}
function sendFold() {
  const box = $('txt'); if (!box || !box.value.trim()) return;
  const body = { type: 'fold', text: box.value, step: +box.dataset.step };
  $('slip').classList.add('folding');
  setTimeout(() => api(body), 450);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) b.dataset.c === 'fold' ? sendFold() : b.dataset.c === 'album' ? album() : b.dataset.c === 'erase' ? ($('txt').value = '', ink()) : b.dataset.c === 'title' ? api({ type: 'title', value: prompt('Titre de l’histoire ?') || '' }) : b.dataset.c === 'guess' || b.dataset.c === 'cult' ? api({ type: b.dataset.c, target: b.dataset.k }) : b.dataset.c === 'sound' ? sound(+b.dataset.k) : b.dataset.c === 'say' ? say(b.dataset.k === 'm' ? [S.cad.monster] : b.dataset.k ? [S.cad.stories[+b.dataset.k].text] : S.cad.lines) : api({ type: b.dataset.c, kind: b.dataset.k }); });
let autoStep = '';
setInterval(() => {
  if (S?.phase !== 'write' || !S.timer.running || deadline - Date.now() > 1500) return;
  const key = S.round + '-' + S.cad.step;
  if (autoStep !== key) { autoStep = key; sendFold(); }
}, 300);

function album() {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), colors = ['#ffe66d', '#ffb3c7', '#a8e6ff', '#c5f5a0', '#ffcf99'];
  const wrap = t => { g.font = '34px cursive'; const lines = ['']; for (const ch of t) { if (g.measureText(lines.at(-1) + ch).width > 920) { const i = lines.at(-1).lastIndexOf(' '), rest = i > 0 ? lines.at(-1).slice(i + 1) : ''; if (i > 0) lines[lines.length - 1] = lines.at(-1).slice(0, i); lines.push(rest); } lines[lines.length - 1] += ch; } return lines; };
  const arts = S.cad.stories.map(s => s.lines.find(l => l[0] === '~'));
  const all = S.cad.stories.map(s => wrap((s.title ? s.title.toUpperCase() + ' : ' : '') + s.text));
  cv.width = 1080; cv.height = 140 + all.reduce((h, l) => h + l.length * 46 + 90, 0) + arts.filter(Boolean).length * 330;
  g.fillStyle = '#0d3b27'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#fff'; g.font = 'bold 52px sans-serif'; g.fillText('SouriGolade : nos petits papiers', 40, 90);
  let y = 130;
  all.forEach((lines, i) => { g.fillStyle = colors[i % 5]; g.fillRect(40, y, 1000, lines.length * 46 + 60); g.fillStyle = '#2b2440'; g.font = '34px cursive'; lines.forEach((l, j) => g.fillText(l, 80, y + 60 + j * 46)); y += lines.length * 46 + 90;
    if (arts[i]) { g.save(); g.translate(390, y - 20); g.scale(3, 3); g.fillStyle = '#fff'; g.fillRect(0, 0, 100, 100); g.strokeStyle = '#2b2440'; for (const m of arts[i].slice(1).matchAll(/(?:C(\d)(\d))?(M[^MC]*)/g)) { g.strokeStyle = COL[m[1] || 0]; g.lineWidth = WID[m[2] || 1]; g.stroke(new Path2D(m[3])); } g.restore(); y += 330; } });
  const url = cv.toDataURL('image/png');
  if (window.Android) return toast(Android.save(url.split(',')[1]) ? 'Album dans vos photos' : 'Enregistrement impossible');
  const a = document.createElement('a'); a.href = url; a.download = 'sourigolade.png'; a.click();
}

function say(lines) {
  const list = lines.map(t => [(t[0] === '~' ? 'un dessin' : t).replace(/\u0336/g, '').replace(/⬛+/g, 'mystère'), 0.6 + Math.random()]);
  if (window.Android) return list.forEach(([t, p], i) => Android.speak(t, p, !i) || toast('Voix française indisponible'));
  if (!window.speechSynthesis) return toast('Lecture non disponible ici');
  speechSynthesis.cancel();
  list.forEach(([t, p]) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.pitch = p; u.rate = 0.8 + Math.random() * 0.4; speechSynthesis.speak(u); });
}
let audio;
// Bruitages synthétisés : roulement, violon, applaudissements, « ooooh ».
function sound(k) {
  audio ||= new AudioContext();
  const now = audio.currentTime;
  const note = (type, from, to, at, len) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(from, now + at); o.frequency.linearRampToValueAtTime(to, now + at + len); g.gain.setValueAtTime(0.25, now + at); g.gain.exponentialRampToValueAtTime(0.001, now + at + len); o.connect(g).connect(audio.destination); o.start(now + at); o.stop(now + at + len); };
  if (k === 0) for (let i = 0; i < 24; i++) note('triangle', 140, 60, i * 0.05, 0.08);
  if (k === 1) [440, 415, 392, 330].forEach((f, i) => note('sawtooth', f, f - 6, i * 0.4, 0.5));
  if (k === 2) for (let i = 0; i < 60; i++) note('square', 900 + Math.random() * 2000, 200, Math.random() * 1.5, 0.02);
  if (k === 3) [220, 277, 330].forEach(f => note('sine', f, f * 1.5, 0, 1.2));
}

let pen = null;
function draw(e, start) {
  const r = $('pad').getBoundingClientRect(), x = Math.round(Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100))), y = Math.round(Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100)));
  if (!start && Math.hypot(x - pen[0], y - pen[1]) < 1.5) return;
  const box = $('txt'), next = (box.value || '~') + (start ? `C${col}${wid}M${x} ${y}L${x} ${y}` : `L${x} ${y}`);
  pen = [x, y];
  if (next.length > 12000) toast('Dessin plein : annulez un trait'); else { box.value = next; ink(); }
}
document.addEventListener('pointerdown', e => { if (e.target.closest('#pad')) draw(e, true); });
document.addEventListener('pointermove', e => { if (pen && $('pad')) draw(e); });
document.addEventListener('pointerup', () => pen = null);
document.addEventListener('pointercancel', () => pen = null);

let ddMode = 'draw';
function ddRender() {
  theme();
  const c = S.dd, box = $('ui').innerHTML ? $('txt') : null;
  if (S.phase === 'dd' && box && box.dataset.step == c.step && !c.sent) { $('count').textContent = c.count + '/' + S.players.length; return; }
  let x = `<div class="topbar"><div class="topbar-title">Dessin pourri</div><div class="badge" id="clock"></div></div>`;
  if (S.phase === 'dd') {
    const mode = c.want || ddMode;
    x += `<div class="section-label">Tour ${c.step + 1}/${c.total} · <span id="count">${c.count}/${S.players.length}</span></div>`;
    if (c.sent) x += '<div class="slip p2">📨 Envoyé…</div>';
    else {
      if (c.prev) x += `<div class="slip p0"><b>${mode === 'draw' ? 'Dessine ceci :' : 'Décris ce dessin :'}</b><div>${pic(c.prev)}</div></div>`;
      else x += `<button class="btn btn-secondary" data-d="mode">${mode === 'draw' ? '✍️ Je préfère écrire' : '🎨 Je préfère dessiner'}</button>`;
      x += `<div class="slip p4" id="slip"><textarea id="txt" data-step="${c.step}" maxlength="${mode === 'draw' ? 12000 : 100}" placeholder="Écris ici…" ${mode === 'draw' ? 'hidden' : ''}></textarea>${mode === 'draw' ? pad() : ''}</div><button class="btn btn-primary" data-d="send">Envoyer ✨</button>`;
    }
    if (c.sent) x += nagButton();
    if (stuck()) x += '<button class="btn btn-secondary" data-d="force">Passer les déconnectés</button>';
  } else {
    const cats = [['best', '🏆 La meilleure'], ['fun', '🤣 La plus drôle'], ['twist', '🤯 La plus déformée']];
    x += c.sheets.map((s, i) => `<div class="slip p${i % 5}"><b>Papier de ${s[0].by}</b>${s.map(e => `<div class="line"><small>${e.by}</small><div>${pic(e.v)}</div></div>`).join('')}${cats.map(([k, label]) => `<button class="btn btn-secondary btn-sm" data-d="vote" data-k="${k}" data-i="${i}">${c.mine[k] === i ? '✅ ' : ''}${label} (${c.tally[k][i]})${c.tally[k][i] && c.tally[k][i] === Math.max(...c.tally[k]) ? ' 👑' : ''}</button>`).join('')}</div>`).join('');
    if (c.fast) x += `<div class="card">⚡ Le plus rapide : ${c.fast} (+2 points)</div>`;
    if (S.host) x += '<button class="btn btn-gold" data-a="start">🔄 Rejouer</button>';
  }
  if (S.host) x += '<button class="btn btn-danger" data-a="abort">Revenir au salon</button>';
  $('ui').innerHTML = x;
}
function ddSend() {
  const box = $('txt'); if (box && box.value.trim()) api({ type: 'dd', text: box.value, step: +box.dataset.step });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-d]'); if (!b) return;
  const a = b.dataset.d;
  if (a === 'send') ddSend();
  else if (a === 'nag') api({ type: 'nag' });
  else if (a === 'zero') { if (confirm('Effacer le classement ?')) api({ type: 'zero' }); }
  else if (a === 'force') api({ type: 'ddforce' });
  else if (a === 'vote') api({ type: 'ddvote', cat: b.dataset.k, target: +b.dataset.i });
  else { ddMode = ddMode === 'draw' ? 'text' : 'draw'; $('ui').innerHTML = ''; ddRender(); }
});
let ddAuto = '';
setInterval(() => {
  if (S?.phase !== 'dd' || !S.timer.running || deadline - Date.now() > 1500) return;
  const key = S.round + '-' + S.dd.step;
  if (ddAuto !== key) { ddAuto = key; ddSend(); }
}, 300);

const COL = ['#2B2440', '#D63D2E', '#1D6FD6', '#2F8F4E', '#F2A900', '#FFFFFF'], WID = [1, 2, 4, 8];
let col = 0, wid = 1, lastKey = '', setOpen = false;
const paths = (v, anim) => [...v.slice(1).matchAll(/(?:C(\d)(\d))?(M[^MC]*)/g)].map((m, i) => `<path d="${m[3]}" stroke="${COL[m[1] || 0]}" stroke-width="${WID[m[2] || 1]}" ${anim ? `pathLength="1" class="trace" style="animation-delay:${Math.min(i * 0.25, 8)}s"` : ''}/>`).join('');
const pad = () => `<div style="display:flex;justify-content:space-between">${COL.map((c, i) => `<button aria-label="${i === 5 ? 'Gomme' : 'Couleur'}" data-col="${i}" style="width:40px;height:40px;border-radius:50%;background:${c};border:4px solid ${col === i ? '#888' : '#ddd'}">${i === 5 ? '🧽' : ''}</button>`).join('')}</div>
  <div style="display:flex;gap:6px;margin:8px 0">${WID.map((w, i) => `<button class="btn btn-secondary btn-sm" aria-label="Épaisseur ${w}" data-wid="${i}" style="flex:1;${wid === i ? 'outline:3px solid #D63D2E' : ''}"><span style="display:block;height:${w * 2}px;border-radius:9px;background:#2B2440"></span></button>`).join('')}<button class="btn btn-secondary btn-sm" data-undo>↩️</button><button class="btn btn-secondary btn-sm" data-c="erase">🗑️</button></div>
  <svg id="pad" viewBox="0 0 100 100" style="width:100%;touch-action:none;background:#fff;border-radius:6px" fill="none" stroke-linecap="round" stroke-linejoin="round"><g id="ink"></g></svg>`;
const ink = () => { if ($('txt')) $('ink').innerHTML = paths($('txt').value); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-col],[data-wid],[data-undo]'); if (!b) return;
  if (b.dataset.col !== undefined) { col = +b.dataset.col; b.parentNode.childNodes.forEach(x => x.style && (x.style.borderColor = x === b ? '#888' : '#ddd')); }
  else if (b.dataset.wid !== undefined) { wid = +b.dataset.wid; b.parentNode.querySelectorAll('[data-wid]').forEach(x => x.style.outline = x === b ? '3px solid #D63D2E' : ''); }
  else { $('txt').value = $('txt').value.replace(/(C\d\d)?M[^MC]*$/, '').replace(/^~$/, ''); ink(); }
});
// Ambiance selon le jeu, et pas d’animation rejouée quand le même écran se rafraîchit.
function theme() {
  const key = [S.phase, S.round, S.cad?.story].join();
  document.body.classList.toggle('seen', key === lastKey);
  if (key !== lastKey) $('ui').animate?.([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], 320);
  lastKey = key; $('who').innerHTML = who(); $('board').innerHTML = boardHtml();
  if (S.nag && S.nag.seq !== lastNag) { lastNag = S.nag.seq; toast('😈 ' + S.nag.text); globalThis.navigator?.vibrate?.(200); }
  document.body.dataset.game = S.settings.game || 'imposteur'; document.body.dataset.phase = S.phase;
}

// Avatars dessinés : 12 animaux et personnages, plus le robot.
const FACES = [['#FFE66D', 'cat'], ['#FFB3C7', 'bear'], ['#A8E6FF', 'rabbit'], ['#C5F5A0', 'frog'], ['#FFCF99', 'cat'], ['#D9C2FF', 'bear'], ['#FFD6A5', 'hat'], ['#B8F2E6', 'rabbit'], ['#FF9E9E', 'punk'], ['#BFD7FF', 'glasses'], ['#E8E8E8', 'bear'], ['#FDE2A7', 'hat']];
const EARS = { cat: 'M9 20L11 4l12 9zM39 20L37 4 25 13z', bear: 'M8 16a7 7 0 1 1 9-7zM40 16a7 7 0 1 0-9-7z', rabbit: 'M14 16C9-2 19-3 21 13zM34 16C39-2 29-3 27 13z', frog: 'M9 16a6 6 0 1 1 11-4zM39 16a6 6 0 1 0-11-4z', hat: 'M10 15h28l-4-3-3-10H17l-3 10z', punk: 'M14 15l1-11 5 7 4-10 4 10 5-7 1 11z', glasses: '', robot: 'M22 12V5h-3V2h10v3h-3v7z' };
function face(code, size = 40) {
  const robot = code === '🤖', i = /^a\d+$/.test(code) ? +code.slice(1) % 12 : [...String(code)].reduce((n, c) => n + c.codePointAt(0), 0) % 12;
  const [bg, kind] = robot ? ['#C9D1D9', 'robot'] : FACES[i];
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" style="vertical-align:middle;flex:none" stroke="#2B2440" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path fill="${bg}" d="${EARS[kind]}"/>${robot ? `<rect x="7" y="12" width="34" height="32" rx="6" fill="${bg}"/>` : `<circle cx="24" cy="28" r="17" fill="${bg}"/>`}<circle cx="18" cy="25" r="1.8" fill="#2B2440"/><circle cx="30" cy="25" r="1.8" fill="#2B2440"/>${kind === 'glasses' ? '<g fill="none"><circle cx="18" cy="25" r="5.5"/><circle cx="30" cy="25" r="5.5"/></g>' : ''}<path fill="none" d="${['M18 34q6 6 12 0', 'M19 35h10', 'M17 33q7 9 14 0z', 'M20 35a4 3 0 1 0 8 0a4 3 0 1 0-8 0'][i % 4]}"/></svg>`;
}
const avatarPicker = () => `<input type="hidden" id="avatar" value="a0"><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px">${FACES.map((f, i) => `<button aria-label="Avatar ${i + 1}" data-av="a${i}" style="background:none;border:3px solid ${i ? 'transparent' : '#D63D2E'};border-radius:50%;padding:0">${face('a' + i)}</button>`).join('')}</div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-av]'); if (!b) return;
  $('avatar').value = b.dataset.av;
  b.parentNode.querySelectorAll('[data-av]').forEach(x => x.style.borderColor = x === b ? '#D63D2E' : 'transparent');
});
const who = () => !S.done ? '' : `<div style="display:flex;overflow-x:auto;justify-content:safe center;gap:10px;padding:6px 0">${S.players.map(p => { const ok = S.done.includes(p.id); return `<div style="text-align:center;font-size:12px;font-weight:800;opacity:${ok ? 1 : 0.45}">${face(p.avatar, 28)}<br>${ok ? '✓ ' : '… '}${p.name}</div>`; }).join('')}</div>`;
// Barre de temps et grand décompte des 5 dernières secondes.
let total = 0, totalKey = '';
setInterval(() => {
  const bar = $('bar'), big = $('big'); if (!bar) return;
  if (!S?.timer.running) { bar.style.width = big.textContent = ''; return; }
  const left = Math.max(0, deadline - Date.now()), key = [S.phase, S.round, S.cad?.step, S.dd?.step].join();
  if (key !== totalKey) { totalKey = key; total = left; }
  bar.style.width = (100 * left / total) + '%';
  bar.style.background = left < 10000 ? '#D63D2E' : '#2F8F4E';
  const s = Math.ceil(left / 1000), text = s > 0 && s <= 5 ? String(s) : '';
  if (big.textContent !== text) { big.textContent = text; if (text) big.animate([{ transform: 'scale(2)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.5 }], 350); }
}, 200);

const nagButton = () => S.nags ? `<button class="btn btn-gold" data-d="nag">😈 Embête ceux qui n’ont pas fini (${S.nags})</button>` : '<div class="card">😇 Tu as assez embêté pour cette manche.</div>';
const stuck = () => S.host && S.players.some(p => !p.online && !S.done?.includes(p.id));
let lastNag = 0;

// Classement de la soirée, affiché au salon et en fin de partie.
function boardHtml() {
  const b = S.board;
  if (!b || !['lobby', 'result', 'end', 'ddend'].includes(S.phase) || !b.some(p => p.total)) return '';
  return `<div class="card"><b>🏆 Classement de la soirée</b><table style="width:100%;border-collapse:collapse;text-align:center;margin-top:8px"><tr><th style="text-align:left">Joueur</th><th>🕵️</th><th>📝</th><th>🎨</th><th>Total</th></tr>${b.map((p, i) => `<tr style="border-top:1px solid #0002"><td style="text-align:left">${['🥇', '🥈', '🥉'][b.findIndex(o => o.total === p.total)] || ''} ${face(p.avatar, 26)} ${p.name}</td><td>${p.imp}</td><td>${p.pap}</td><td>${p.des}</td><td><b>${p.total}</b></td></tr>`).join('')}</table><small>📝 et 🎨 : seul le lanceur de l’histoire ou du dessin reçoit les ❤️ et les votes (pas les siens). +2 au plus rapide, +2 par auteur deviné.</small></div>${S.host ? '<button class="btn btn-secondary" data-d="zero">Remettre le classement à zéro</button>' : ''}`;
}

// Réglages : une section générale et une par jeu.
const openSet = new Set(['gen']);
function settingsHtml() {
  const yn = [[true, 'Oui'], [false, 'Non']];
  const sec = (id, title, body) => `<details class="card" data-sec="${id}" ${openSet.has(id) ? 'open' : ''}><summary>${title}</summary>${body}</details>`;
  return sec('gen', '⚙️ Général', select('max', 'Joueurs maximum', [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => [n, n])))
    + sec('imp', '🕵️ L’Imposteur', select('debate', 'Débat', [...secs, [180, '3 min']]) + select('vote', 'Vote', secs) + select('self', 'Vote contre soi', [[false, 'Interdit'], [true, 'Autorisé']]) + select('tie', 'Égalité', [['imposter', 'L’imposteur gagne'], ['revote', 'Second vote']]) + select('reveal', 'Imposteur informé', yn) + select('category', 'Catégorie', S.categories.map(c => [c, c])))
    + sec('pap', '📝 Petits papiers', select('style', 'Style de phrases', [['random', '🎲 Au hasard'], ...Object.entries(STYLES)]) + btn('✍️ Écrire mes questions', 'custom', 'secondary') + select('write', 'Temps d’écriture', [[0, 'Sans limite'], [30, '30 s'], [60, '1 min'], [90, '1 min 30'], ['blitz', 'Blitz']]) + select('draw', 'Pli dessin', yn) + select('marathon', 'Marathon 3 manches', yn) + select('folie', 'Grain de folie', yn) + select('names', 'Prénoms surprises', yn) + select('peek', 'Voir le dernier mot', yn) + btn('🧩 Blagues du groupe', 'mine', 'secondary'))
    + sec('des', '🎨 Dessin pourri', select('dtime', 'Temps par tour', [[0, 'Sans limite'], [45, '45 s'], [90, '1 min 30'], [135, '2 min 15']]));
}
document.addEventListener('toggle', e => { const id = e.target.dataset?.sec; if (id) openSet[e.target.open ? 'add' : 'delete'](id); }, true);
