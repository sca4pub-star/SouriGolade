const crypto = require('crypto');
class GameError extends Error {}
const need = (c, m) => { if (!c) throw new GameError(m); };
const clean = v => String(v ?? '').replace(/[<>&"'\x00-\x1f]/g, '').trim().slice(0, 16);

function addPlayer(room, name, avatar) {
  name = clean(name);
  need(name, 'Choisissez un prénom');
  need(!room.locked && room.phase === 'lobby', 'Inscriptions fermées');
  need(room.players.length < room.settings.max, 'Salle complète');
  const p = { id: crypto.randomUUID(), token: crypto.randomBytes(24).toString('hex'), name, avatar: clean(avatar).slice(0, 4) || '🕵️', score: 0 };
  room.players.push(p);
  return p;
}
function createRoom(code, name, avatar) {
  const room = { code, players: [], phase: 'lobby', round: 0, used: [], locked: false, timer: { left: 0, end: null },
    settings: { max: 12, debate: 120, vote: 60, self: false, tie: 'imposter', reveal: true, category: 'Général' } };
  room.hostId = addPlayer(room, name, avatar).id;
  return room;
}
function start(room, pairs) {
  need(room.players.length >= 3, 'Il faut au moins 3 joueurs');
  const list = pairs[room.settings.category] || Object.values(pairs)[0];
  let free = list.filter(p => !room.used.includes(p.join('|')));
  if (!free.length) { room.used = []; free = list; }
  const pair = [...free[crypto.randomInt(free.length)]];
  room.used.push(pair.join('|'));
  if (crypto.randomInt(2)) pair.reverse();
  Object.assign(room, { phase: 'cards', round: room.round + 1, words: pair, seen: [], votes: {}, result: null, candidates: null,
    imposterId: room.players[crypto.randomInt(room.players.length)].id, timer: { left: 0, end: null } });
}
const setTimer = (room, s, run) => { room.timer = { left: s * 1000, end: run && s ? Date.now() + s * 1000 : null }; };
function openVote(room) { room.phase = 'vote'; room.votes = {}; setTimer(room, room.settings.vote, true); }
function closeVote(room) {
  const n = {};
  Object.values(room.votes).forEach(v => n[v] = (n[v] || 0) + 1);
  const max = Math.max(0, ...Object.values(n));
  const top = Object.keys(n).filter(k => n[k] === max);
  if (top.length > 1 && room.settings.tie === 'revote' && !room.candidates) { openVote(room); room.candidates = top; return; }
  const suspect = top.length === 1 ? top[0] : null;
  const caught = suspect === room.imposterId;
  const points = {};
  room.players.forEach(p => {
    points[p.id] = caught ? (p.id === room.imposterId ? 0 : 3) : (p.id === room.imposterId ? 5 : 0);
    p.score += points[p.id];
  });
  room.result = { suspect, caught, points, imposterId: room.imposterId, words: room.words, tally: n };
  room.phase = 'result';
  room.timer = { left: 0, end: null };
}
function act(room, me, type, d = {}, pairs) {
  const host = () => need(me.id === room.hostId, 'Réservé à l’organisateur');
  const at = (...p) => need(p.includes(room.phase), 'Action impossible maintenant');
  if (type === 'seen') { at('cards'); if (!room.seen.includes(me.id)) room.seen.push(me.id); if (room.seen.length === room.players.length) { room.phase = 'debate'; setTimer(room, room.settings.debate, false); } }
  else if (type === 'vote') {
    at('vote');
    need(!room.votes[me.id], 'Vote déjà enregistré');
    need(room.players.some(p => p.id === d.target) && (!room.candidates || room.candidates.includes(d.target)), 'Choix invalide');
    need(room.settings.self || d.target !== me.id, 'Vote contre soi-même interdit');
    room.votes[me.id] = d.target;
    if (Object.keys(room.votes).length === room.players.length) closeVote(room);
  }
  else if (type === 'start') { host(); at('lobby', 'result'); start(room, pairs); }
  else if (type === 'debate') { host(); at('cards'); room.phase = 'debate'; setTimer(room, room.settings.debate, false); }
  else if (type === 'timer') {
    host(); at('debate');
    const t = room.timer, left = t.end ? Math.max(0, t.end - Date.now()) : t.left;
    if (d.op === 'run') room.timer = { left, end: left ? Date.now() + left : null };
    else if (d.op === 'pause') room.timer = { left, end: null };
    else setTimer(room, room.settings.debate, false);
  }
  else if (type === 'openVote') { host(); at('debate'); room.candidates = null; openVote(room); }
  else if (type === 'closeVote') { host(); at('vote'); closeVote(room); }
  else if (type === 'abort') { host(); room.phase = 'lobby'; room.timer = { left: 0, end: null }; }
  else if (type === 'reset') { host(); at('lobby', 'result'); room.phase = 'lobby'; room.round = 0; room.players.forEach(p => p.score = 0); }
  else if (type === 'lock') { host(); room.locked = !room.locked; }
  else if (type === 'kick') { host(); at('lobby'); need(d.target !== room.hostId, 'Impossible'); room.players = room.players.filter(p => p.id !== d.target); }
  else if (type === 'set') {
    host(); at('lobby', 'result');
    const ok = { max: [...Array(10)].map((_, i) => i + 3), debate: [0, 30, 60, 120, 180], vote: [0, 30, 60, 120], self: [true, false], tie: ['imposter', 'revote'], reveal: [true, false], category: Object.keys(pairs) };
    need(ok[d.key]?.includes(d.value), 'Réglage invalide');
    room.settings[d.key] = d.value;
  }
  else need(false, 'Action inconnue');
}
// Vue personnelle : seule la carte du destinataire sort du serveur.
function view(room, me, online) {
  const playing = ['cards', 'debate', 'vote'].includes(room.phase);
  return { code: room.code, phase: room.phase, round: room.round, locked: room.locked, settings: room.settings,
    me: me.id, host: me.id === room.hostId,
    players: room.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, online: online.has(p.id) })),
    timer: { left: room.timer.end ? Math.max(0, room.timer.end - Date.now()) : room.timer.left, running: !!room.timer.end },
    card: playing ? { word: room.words[me.id === room.imposterId ? 1 : 0], imposter: room.settings.reveal ? me.id === room.imposterId : null } : null,
    seen: playing && room.seen.includes(me.id),
    voted: room.phase === 'vote' && !!room.votes[me.id],
    votes: room.phase === 'vote' ? Object.keys(room.votes).length : 0,
    candidates: room.candidates, result: room.phase === 'result' ? room.result : null };
}
module.exports = { createRoom, addPlayer, act, view, closeVote, GameError, need };
