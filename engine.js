const G = module.exports, rnd = require();
let rooms = {}, pairs = {}, host = '', fails = {};
const clients = {};
let out = [], dirty = false;
function done(res) { const r = { res, out, save: dirty ? JSON.stringify(rooms) : null }; out = []; dirty = false; return r; }
function push(room) {
  const mine = Object.entries(clients).filter(([, c]) => c.code === room.code);
  const online = new Set(mine.map(([, c]) => c.id));
  for (const [cid, c] of mine) {
    const me = room.players.find(p => p.id === c.id);
    out.push([cid, JSON.stringify(me ? { ...D.view(room, me, online), url: `${host}#${room.code}`, categories: Object.keys(pairs) } : { gone: true })]);
  }
}
const find = token => { for (const room of Object.values(rooms)) { const me = room.players.find(p => p.token === token); if (me) return { room, me }; } };
function init(words, saved, h) { pairs = words; rooms = saved || {}; host = h; }
function connect(cid, token) {
  const s = find(token);
  if (!s) out.push([cid, '{"gone":true}']);
  else { clients[cid] = { code: s.room.code, id: s.me.id }; push(s.room); }
  return done();
}
function drop(cid) { const c = clients[cid]; delete clients[cid]; if (c && rooms[c.code]) push(rooms[c.code]); return done(); }
function api(b, token, ip, local) {
  try {
    if (b.type === 'create') {
      G.need(local, 'La création se fait sur le téléphone organisateur');
      let code; do code = String(rnd.randomInt(100000, 1000000)); while (rooms[code]);
      rooms[code] = G.createRoom(code, b.name, b.avatar); dirty = true;
      return done({ token: rooms[code].players[0].token, code });
    }
    if (b.type === 'join') {
      const f = fails[ip] && Date.now() < fails[ip].until ? fails[ip] : { n: 0 };
      G.need(f.n < 8, 'Trop d’essais, attendez une minute');
      const room = rooms[b.code];
      if (!room) { fails[ip] = { n: f.n + 1, until: Date.now() + 60000 }; G.need(false, 'Code inconnu'); }
      const p = G.addPlayer(room, b.name, b.avatar); dirty = true; push(room);
      return done({ token: p.token });
    }
    const s = find(token);
    G.need(s, 'Session expirée');
    D.act(s.room, s.me, b.type, b, pairs); dirty = true; push(s.room);
    return done({});
  } catch (e) { return done({ error: e instanceof G.GameError ? e.message : 'Requête invalide' }); }
}
function tick(h) {
  const moved = h !== host; host = h;
  for (const r of Object.values(rooms)) {
    const over = r.timer.end && Date.now() >= r.timer.end;
    if (over) { if (r.phase === 'dd') D.expire(r); else if (r.phase === 'write') C.expire(r); else if (r.phase === 'vote') G.closeVote(r); else r.timer = { left: 0, end: null }; C.bots(r); dirty = true; }
    if (over || moved) push(r);
  }
  return done();
}
