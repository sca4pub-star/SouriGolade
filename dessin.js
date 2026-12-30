var D = (() => {
  const G = module.exports, rnd = require(), CATS = ['best', 'fun', 'twist'];
  const clean = v => String(v ?? '').replace(/[<>&"\x00-\x1f]/g, '').replace(/^~+/, '').trim().slice(0, 100);
  const isDraw = t => t[0] === '~';
  function timer(r) { const s = r.settings.dtime ?? 90; r.dd.t0 = Date.now(); r.timer = { left: s * 1000, end: s ? Date.now() + s * 1000 : null }; }
  // Feuille tenue par un joueur à ce tour, et type attendu (null = au choix).
  const held = (d, id) => d.sheets[(d.order.indexOf(id) + d.step) % d.order.length];
  const want = s => s.length ? (isDraw(s.at(-1).v) ? 'text' : 'draw') : null;
  function next(r) {
    const d = r.dd;
    d.order.forEach((id, i) => {
      const sheet = d.sheets[(i + d.step) % d.order.length];
      sheet.push({ by: r.players.find(p => p.id === id)?.name || '?', v: d.done[id] || (want(sheet) === 'draw' ? '~M10 40L50 10L90 40' : 'Un truc indescriptible') });
    });
    d.done = {}; d.step++;
    if (d.step < d.order.length) timer(r);
    else {
      const avg = id => d.times[id].sum / d.times[id].n;
      d.fast = r.players.filter(p => !p.bot && d.times[p.id]?.n === d.order.length).map(p => p.id).sort((a, b) => avg(a) - avg(b))[0] || null;
      r.phase = 'ddend'; r.timer = { left: 0, end: null }; }
  }
  function play(r, me, type, m) {
    const d = r.dd;
    if (type === 'start') {
      G.need(me.id === r.hostId && ['lobby', 'ddend'].includes(r.phase), 'Action impossible');
      G.need(r.players.length >= 3, 'Il faut au moins 3 joueurs');
      r.dd = { times: {}, order: r.players.map(p => p.id), sheets: r.players.map(() => []), step: 0, done: {}, votes: {} };
      r.phase = 'dd'; r.round++; timer(r);
    } else if (type === 'dd') {
      G.need(r.phase === 'dd' && m.step === d.step && d.order.includes(me.id) && !d.done[me.id], 'Trop tard');
      const v = /^~(?=[CM])(C\d\d|[ML0-9 ]){1,12000}$/.test(m.text) ? m.text : clean(m.text);
      G.need(v && (!want(held(d, me.id)) || want(held(d, me.id)) === (isDraw(v) ? 'draw' : 'text')), 'Réponse invalide');
      d.done[me.id] = v;
      const tm = d.times[me.id] ||= { sum: 0, n: 0 };
      tm.sum += Date.now() - d.t0; tm.n++;
      if (Object.keys(d.done).length === d.order.length) next(r);
    } else if (type === 'ddforce') { G.need(me.id === r.hostId && r.phase === 'dd', 'Action impossible'); next(r); }
    else {
      G.need(r.phase === 'ddend' && CATS.includes(m.cat) && d.sheets[m.target], 'Impossible');
      (d.votes[me.id] ||= {})[m.cat] = +m.target;
    }
  }
  function bots(r) {
    for (const b of r.players.filter(p => p.bot)) {
      if (r.phase !== 'dd') return;
      if (r.dd.order.includes(b.id) && !r.dd.done[b.id]) play(r, b, 'dd', { step: r.dd.step, text: want(held(r.dd, b.id)) === 'draw' ? '~M20 60L50 15L80 60L20 60' : ['Un chat à vélo', 'Une maison triste', 'Un volcan poli'][rnd.randomInt(3)] });
    }
  }
  const NAGS = ['Allez, dépêche-toi !', 'Plus vite !', 'On t’attend !', 'Tu écris un roman ?', 'La tortue a fini avant toi', 'Allô ? Il y a quelqu’un ?', 'Mon café refroidit…', 'Tic, tac, tic, tac…', 'Tu dors ou quoi ?', 'Même mon grand-père va plus vite', 'L’inspiration, c’est pour aujourd’hui ?', 'Active tes neurones !', 'On fête le Nouvel An avant que tu finisses ?', 'Pas besoin d’un chef-d’œuvre !', 'Je commence à prendre racine', 'Ton stylo est en grève ?', 'Allez, un petit effort !', 'Les escargots te saluent', 'Sérieusement ? Encore ?', 'Tout le monde te regarde…', 'Envoie, on jugera après !'];
  const running = r => r.phase === 'write' ? r.cad : r.phase === 'dd' ? r.dd : null;
  const nagsLeft = (r, id) => 2 - (r.nags?.[id]?.round === r.round ? r.nags[id].n : 0);
  function nag(r, me) {
    const g = running(r);
    G.need(g && g.done[me.id], 'Termine d’abord ton tour');
    G.need(nagsLeft(r, me.id) > 0, 'Deux fois maximum par manche');
    const to = g.order.filter(id => !g.done[id]);
    r.nags = { ...r.nags, [me.id]: { round: r.round, n: 3 - nagsLeft(r, me.id) } };
    r.nag = { seq: (r.nag?.seq || 0) + 1, to, text: `${me.name} : ${NAGS[rnd.randomInt(NAGS.length)]}` };
  }
  // Déplie toutes les histoires restantes et passe directement aux résultats.
  function unfoldAll(r, me) {
    G.need(me.id === r.hostId && r.phase === 'read', 'Réservé à l’organisateur');
    r.cad.story = r.cad.order.length - 1; r.cad.open = r.cad.qs.length;
    C.act(r, me, 'next', {});
  }
  // Points de la partie de dessin affichée : un vote compte pour chaque auteur du papier.
  const live = (r, p) => r.phase !== 'ddend' ? 0 : (r.dd.fast === p.id ? 2 : 0) + Object.entries(r.dd.votes).reduce((k, [voter, v]) => k + (voter === p.id ? 0 : Object.values(v).filter(t => r.dd.order[t] === p.id).length), 0);
  function zero(r, me) {
    G.need(me.id === r.hostId && ['lobby', 'result', 'end', 'ddend'].includes(r.phase), 'Réservé à l’organisateur');
    r.players.forEach(p => p.score = p.pp = p.dp = 0);
  }
  function act(r, me, type, m, pairs) {
    const wasEnd = r.phase === 'ddend', gains = r.players.map(p => live(r, p));
    handle(r, me, type, m, pairs);
    // En quittant l’écran des résultats, les points du dessin sont mis en banque.
    if (wasEnd && r.phase !== 'ddend') r.players.forEach((p, i) => p.dp = (p.dp || 0) + (gains[i] || 0));
    if (type === 'reset') r.players.forEach(p => p.pp = p.dp = 0);
  }
  function handle(r, me, type, m, pairs) {
    if (type === 'zero') return zero(r, me);
    if (type === 'set' && m.key === 'dtime') {
      G.need(me.id === r.hostId && ['lobby', 'result', 'end', 'ddend'].includes(r.phase) && [0, 45, 90, 135].includes(m.value), 'Réglage invalide');
      r.settings.dtime = m.value; return;
    }
    if (type === 'nag') nag(r, me); else if (type === 'all') unfoldAll(r, me); else
    if (['dd', 'ddforce', 'ddvote'].includes(type) || (type === 'start' && r.settings.game === 'dessin')) play(r, me, type, m);
    else C.act(r, me, type, m, pairs);
    bots(r);
  }
  function view(r, me, online) {
    const v = C.view(r, me, online), d = r.dd;
    const done = { cards: r.seen, vote: r.votes && Object.keys(r.votes), write: r.cad && Object.keys(r.cad.done), dd: d && Object.keys(d.done) }[r.phase];
    v.done = done || null;
    v.settings.dtime ??= 90;
    v.board = r.players.map(p => { const imp = p.score || 0, pap = p.pp || 0, des = (p.dp || 0) + live(r, p); return { id: p.id, name: p.name, avatar: p.avatar, imp, pap, des, total: imp + pap + des }; }).sort((a, b) => b.total - a.total);
    v.nags = nagsLeft(r, me.id);
    v.nag = running(r) && r.nag?.to.includes(me.id) ? { seq: r.nag.seq, text: r.nag.text } : null;
    if (r.phase === 'dd') {
      const s = d.order.includes(me.id) ? held(d, me.id) : [];
      v.dd = { step: d.step, total: d.order.length, sent: !!d.done[me.id], count: Object.keys(d.done).length, want: want(s), prev: s.at(-1)?.v || null };
    }
    if (r.phase === 'ddend') v.dd = { fast: r.players.find(p => p.id === d.fast)?.name || null, sheets: d.sheets, mine: d.votes[me.id] || {}, tally: Object.fromEntries(CATS.map(c => [c, d.sheets.map((_, i) => Object.values(d.votes).filter(x => x[c] === i).length)])) };
    return v;
  }
  return { act, view, expire: r => { next(r); bots(r); } };
})();
