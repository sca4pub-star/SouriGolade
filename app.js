const $ = id => document.getElementById(id);
let token = localStorage.getItem('imp'), S = null, show = false, events, deadline = 0, offline = false;
const toast = m => { $('toast').textContent = m; $('toast').className = 'toast show'; setTimeout(() => $('toast').className = 'toast', 2500); };
const btn = (label, act, cls = 'primary', data = '') => `<button class="btn btn-${cls}" data-a="${act}" data-v="${data}">${label}</button>`;
const logo = '<img class="logo-img" src="logo.png" alt="SouriGolade"><small style="display:block;text-align:center">version 20</small>';
const select = (key, label, opts) => `<label>${label}<select data-set="${key}">${opts.map(([v, t]) => `<option value='${JSON.stringify(v)}' ${S.settings[key] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const secs = [[0, 'Sans limite'], [30, '30 s'], [60, '1 min'], [120, '2 min']];

async function api(body) {
  try {
    const r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Token': token || '' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (j.error) toast(j.error);
    else if (j.token) { token = j.token; localStorage.setItem('imp', token); connect(); }
  } catch { toast('Serveur injoignable'); }
}
function forget() { events?.close(); localStorage.removeItem('imp'); token = S = null; home(); }
function connect() {
  events?.close();
  events = new EventSource('/events?token=' + token);
  events.onmessage = e => {
    const n = JSON.parse(e.data);
    if (n.gone) return forget();
    if (!S || n.phase !== S.phase || n.round !== S.round) show = false;
    S = n; offline = false; deadline = Date.now() + n.timer.left; render();
  };
  events.onerror = () => { offline = true; toast('Connexion perdue, reconnexion…'); };
}
function home() {
  if ($('who')) $('who').innerHTML = $('board').innerHTML = '';
  const code = location.hash.slice(1).replace(/\D/g, '');
  $('ui').innerHTML = logo + `<a class="btn btn-secondary" href="classic.html">📱 L’Imposteur sur un seul téléphone</a>
    <input class="player-input" id="name" maxlength="16" placeholder="Ton prénom">
    ${avatarPicker()}
    <input class="player-input" id="code" inputmode="numeric" maxlength="6" placeholder="Code de la partie" value="${code}">
    ${btn('🚪 Rejoindre la partie', 'join', 'success')}${btn('📡 Créer une partie (téléphone serveur)', 'create')}`;
}
const games = [['imposteur', '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#2B2440" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="#FFB3C7" d="M5 15q19-9 38 0-1 22-12 19-4-7-7-7t-7 7C6 37 5 15 5 15z"/><path d="M13 20h5M30 20h5"/></svg>', 'L’Imposteur', 'Bluff et vote secret'], ['cadavre', '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#2B2440" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="#FFE66D" d="M9 6h22l9 9v27H9z"/><path d="M31 6v9h9M16 23h17M16 31h11"/></svg>', 'Petits papiers', 'Des histoires pliées'], ['dessin', '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#2B2440" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="#A8E6FF" d="M8 40l3-11L32 8l8 8-21 21z"/><path d="M27 13l8 8M25 41q8-7 17 0"/></svg>', 'Dessin pourri', 'Dessine, décris, déforme']];
const table = () => `<div class="table"><img class="titre" src="titre.jpg" alt="SouriGolade"><div>${games.map(([id, , name], i) => `<button class="pcard ${S.settings.game === id ? 'on' : ''}" ${S.host ? `data-a="game" data-v="${id}"` : 'disabled'}><img src="c${i + 1}.jpg" alt="${name}"></button>`).join('')}</div></div>`;
const row = (p, extra = '') => `<div class="score-row"><div class="sm-avi c${S.players.indexOf(p)}">${face(p.avatar)}</div><div class="score-name">${p.name}${p.online ? '' : ' (déconnecté)'}</div>${extra}</div>`;
function render() {
  if (S.cad) return cadRender();
  if (S.dd) return ddRender();
  theme();
  const h = S.host, all = S.players;
  let x = `<div class="topbar"><div class="topbar-title">Salle ${S.code}</div><div class="badge">${S.round ? 'Manche ' + S.round : all.length + ' joueur(s)'}</div></div>`;
  if (S.phase === 'lobby') {
    x += table() + `<div class="card" style="text-align:center"><img class="qr" src="${qrSrc(S.code)}" alt="" onerror="this.remove()"><b style="user-select:text">${S.url}</b></div>${h ? btn('🔗 Copier l’adresse', 'copy', 'secondary') : ''}`;
    x += all.map(p => row(p, h && p.id !== S.me ? btn('✕', 'kick', 'danger btn-sm btn-icon', p.id) : '')).join('');
    x += h ? btn('🤖 Ajouter un robot (pour tester)', 'bot', 'secondary') + btn(S.locked ? '🔒 Inscriptions verrouillées' : '🔓 Inscriptions ouvertes', 'lock', 'secondary') + btn('🎮 Lancer ' + games.find(g => g[0] === S.settings.game)[2], 'start') : '<p>En attente de l’organisateur…</p>';
  } else if (S.phase === 'cards' || S.phase === 'debate' || S.phase === 'vote') {
    if (S.phase === 'debate') x += `<span class="debate-ico">🗣️</span><div class="card" style="text-align:center"><b>Temps de débattre !</b><div class="word-text" id="clock"></div></div>`;
    if (S.phase === 'vote') {
      x += `<div class="section-label">🎯 Vote secret : ${S.votes}/${all.length} <span id="clock"></span></div>`;
      x += S.voted ? '<div class="card">✅ Vote enregistré et définitif.</div>' : all.filter(p => (S.settings.self || p.id !== S.me) && (!S.candidates || S.candidates.includes(p.id))).map(p => btn(face(p.avatar, 28) + ' ' + p.name, 'vote', 'secondary', p.id)).join('');
    }
    x += show ? `<div class="word-shown role-ok"><div class="word-label">Ton mot secret</div><div class="word-text">${S.card.word}</div>${S.card.imposter === null ? '' : `<div class="role-pill">${S.card.imposter ? '😈 Tu es l’IMPOSTEUR' : '🟢 Tu es innocent'}</div>`}</div>${btn('🙈 Masquer mon mot', 'hide', 'secondary')}` : btn('🔍 Voir mon mot secret', 'show');
    if (S.phase === 'cards') x += S.seen ? '<p>En attente des autres joueurs…</p>' : btn('✅ J’ai vu ma carte', 'seen', 'success');
    if (h && S.phase === 'cards') x += btn('Passer au débat', 'debate', 'secondary');
    if (h && S.phase === 'debate') x += (S.settings.debate ? btn(S.timer.running ? '⏸ Pause' : '▶ Chronomètre', 'timer', 'secondary', S.timer.running ? 'pause' : 'run') + btn('⏹ Réinitialiser', 'timer', 'secondary', 'stop') : '') + btn('🗳️ Ouvrir le vote', 'openVote', 'gold');
    if (h && S.phase === 'vote') x += btn('Clore le vote (absents)', 'closeVote', 'secondary');
  } else {
    const r = S.result, name = id => all.find(p => p.id === id)?.name || 'personne (égalité ou aucun vote)';
    x += `<div class="result-banner ${r.caught ? 'win' : 'lose'}"><div class="res-title">${r.caught ? '🎉 Imposteur démasqué !' : '😈 L’imposteur s’en est sorti !'}</div><div class="res-sub">Suspect désigné : ${name(r.suspect)}<br>Imposteur : ${name(r.imposterId)}</div></div>
      <div class="word-pair-row"><div class="wpbox wpbox-a">Innocents<div class="wpbox-word">${r.words[0]}</div></div><div class="wpbox wpbox-b">Imposteur<div class="wpbox-word">${r.words[1]}</div></div></div><div class="section-label">🏆 Classement général</div>`;
    x += [...all].sort((a, b) => b.score - a.score).map(p => row(p, `<span class="delta dpos">+${r.points[p.id] || 0}</span><div class="score-pts">${p.score}</div>`)).join('');
    if (h) x += btn('🔄 Manche suivante', 'start', 'gold') + btn('🏠 Nouvelle partie (scores à zéro)', 'reset', 'secondary');
  }
  if (h && (S.phase === 'lobby' || S.phase === 'result')) x += settingsHtml();
  if (h && S.round && S.phase !== 'lobby') x += btn('🃏 Changer de jeu (retour au salon)', 'abort', 'danger');
  if (S.phase === 'lobby') x += '<small style="display:block;text-align:center;opacity:.5">version 14</small>';
  $('ui').innerHTML = x;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, v = b.dataset.v;
  if (a === 'join' || a === 'create') return api({ type: a, name: $('name').value, avatar: $('avatar').value, code: $('code').value });
  if (a === 'custom') { const q = prompt('Vos questions, séparées par /', (S.settings.custom || []).join(' / ') || 'Quand ? / Qui ? / Fait quoi ?'); return q && api({ type: 'set', key: 'custom', value: q }); }
  if (a === 'mine') { const q = prompt('Vos mots, noms ou lieux, séparés par /', (S.settings.mine || []).join(' / ')); return q !== null && api({ type: 'set', key: 'mine', value: q }); }
  if (a === 'game') return api({ type: 'set', key: 'game', value: v });
  if (a === 'show' || a === 'hide') { show = a === 'show'; return render(); }
  if (a === 'copy') return navigator.share ? navigator.share({ url: S.url }) : toast('Appuyez longuement sur l’adresse');
  if (['vote', 'kick', 'abort', 'reset'].includes(a) && !confirm(a === 'vote' ? 'Confirmer ce vote définitif ?' : 'Confirmer ?')) return;
  api({ type: a, target: v, op: v });
});
document.addEventListener('change', e => { const k = e.target.dataset.set; if (k) api({ type: 'set', key: k, value: JSON.parse(e.target.value) }); });
setInterval(() => { const c = $('clock'); if (!c || !S || offline) return; const s = Math.ceil((S.timer.running ? Math.max(0, deadline - Date.now()) : S.timer.left) / 1000); c.textContent = s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : ''; }, 250);
document.addEventListener('visibilitychange', () => { if (document.hidden && show) { show = false; render(); } });
history.pushState(0, '');
addEventListener('popstate', () => { if (token) { history.pushState(0, ''); toast('Retour bloqué pendant la partie'); } });
addEventListener('beforeunload', e => { if (token) e.preventDefault(); });
home(); if (token) connect();
