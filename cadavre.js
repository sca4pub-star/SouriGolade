var C = (() => {
  const G = module.exports, rnd = require();
  const Q = ['Qui ?', 'Avec qui ?', 'Où ?', 'Ce qu’ils font', 'Comment ça finit ?'];
  const S = { classique: Q, fait: ['Quand ?', 'Qui ?', 'Fait quoi ?', 'Avec qui ?', 'Avec quelle conséquence ?'],
    conte: ['Il était une fois qui ?', 'Qui rencontre qui ?', 'Où ?', 'Que dit le héros ?', 'La morale'],
    enquete: ['Qui est le coupable ?', 'Avec quelle arme ?', 'Dans quelle pièce ?', 'Pour quel motif ?', 'Le détective conclut…'],
    futur: ['En quelle année ?', 'Quel robot ou alien ?', 'Sur quelle planète ?', 'Quelle mission ?', 'Et l’humanité…'],
    annonce: ['Vends quoi ?', 'Dans quel état ?', 'Pour quelle raison ?', 'À quel prix ?', 'Contacter qui, et comment ?'],
    proces: ['Qui est sur le banc des accusés ?', 'De quoi est-il accusé ?', 'Que dit le témoin ?', 'Quelle est la preuve ?', 'Le verdict'],
    journal: ['Le gros titre', 'Le reporter sur place voit…', 'Un témoin raconte…', 'L’expert explique…', 'Le mot de la fin'],
    film: ['La phrase d’accroche', 'Le héros', 'La menace', 'Le rebondissement', 'Le slogan final'],
    avis: ['Quel produit ?', 'Note sur 5', 'Son plus gros défaut', 'Ce qui est arrivé', 'La conclusion du client'],
    horoscope: ['Quel signe ?', 'Ce matin, vous…', 'En amour', 'Au travail', 'Le conseil des astres'],
    repondeur: ['« Allô, c’est… »', 'J’appelle parce que', 'Surtout ne dis pas que', 'Il me faut vite', 'Comment il raccroche'],
    recette: ['Le nom du plat', 'L’ingrédient bizarre', 'L’étape délicate', 'La cuisson', 'Le résultat'],
    rupture: ['« Coucou… »', 'Le prétexte', 'Le reproche', 'Ce que je garde', 'La réponse'],
    sport: ['Quel sport ?', 'Quel champion ?', 'L’exploit', 'La catastrophe', 'La réaction du public'],
    meteo: ['Quelle région ?', 'Ce matin', 'L’après-midi', 'Le phénomène rare', 'Le conseil'],
    amour: ['Lui', 'Elle', 'Ils se rencontrent où ?', 'Il lui dit…', 'Elle répond…'] };
  const BONUS = ['Et soudain…', 'Mais ce qu’ils ignoraient…', 'Ce que le chien en pense'];
  const txt = t => t[0] === '~' ? '🎨' : t;
  const EV = ['En 3 mots maximum', 'Sans la lettre E', 'Fais rimer ta ligne', 'Uniquement en émojis', 'Écris comme un SMS', 'Sur un ton très pompeux', 'Comme si tu avais très peur', 'Catastrophe : tout s’effondre !', 'Un témoin gênant sait tout', 'Ajoute un détail totalement inutile', 'Un dinosaure surgit', 'Glisse un énorme mensonge', 'Commence par « Soudain… »', 'Parle comme un pirate', 'Une excuse ridicule', 'Le héros devient le méchant', 'Un malentendu total', 'Fais intervenir un grille-pain', 'Termine par « …et c’est illégal »', 'Une révélation de famille', 'Écris comme un robot déprimé', 'Ça devient un film d’horreur', 'Ça devient une romance', 'Ajoute un prix au centime près', 'Un animal prend la parole'];
  const ACT = ['comme si tu allais pleurer', 'en commentateur sportif', 'en chuchotant un secret', 'avec une colère noire', 'en riant nerveusement', 'en présentateur du journal', 'comme un enfant de 5 ans', 'à la manière d’un opéra', 'en voix de bande-annonce', 'très très lentement', 'comme une déclaration d’amour', 'en robot à court de batterie'];
  const F = [['Un pingouin timide', 'Ma voisine'], ['avec un dragon enrhumé', 'avec le facteur'], ['dans un frigo', 'sur la Lune'], ['dansent le tango', 'comptent les nouilles'], ['et tout le monde applaudit.', 'et personne n’a compris.']];
  const clean = v => String(v ?? '').replace(/[<>&"\x00-\x1f]/g, '').replace(/'/g, '’').trim().slice(0, 160);
  const settings = r => ({ game: 'imposteur', write: 60, style: 'classique', names: false, folie: true, peek: false, draw: true, marathon: false, mine: [], custom: [], ...r.settings });
  function timer(r) { const w = settings(r).write, s = w === 'blitz' ? [60, 45, 30, 20, 10][Math.min(r.cad.step, 4)] : w; r.timer = { left: s * 1000, end: s ? Date.now() + s * 1000 : null }; }
  function fold(r) {
    const t0 = r.cad.t0;
    const c = r.cad, n = c.order.length;
    const strike = t => c.ban ? t.replace(new RegExp(`(?<!\\p{L})${c.ban}(?!\\p{L})`, 'giu'), w => [...w].map(l => l + '\u0336').join('')) : t;
    c.order.forEach((id, i) => c.sheets[(i + c.step) % n].push(strike(c.done[id] || (c.step === c.drawStep ? '~M10 40L50 10L90 40' : null) || (c.style === 'classique' && F[c.step] ? F[c.step][rnd.randomInt(2)] : '…'))));
    c.done = {}; c.step++; c.t0 = Date.now();
    if (c.step < c.qs.length) timer(r);
    else { r.phase = 'read'; r.timer = { left: 0, end: null }; }
  }
  function act(r, me, type, d, pairs) {
    const c = r.cad, host = me.id === r.hostId, mine = ['write', 'read', 'end'];
    if (type === 'set' && ['game', 'write', 'style', 'names', 'folie', 'peek', 'draw', 'marathon', 'mine', 'custom'].includes(d.key)) {
      G.need(host && ['lobby', 'result', 'end', 'ddend'].includes(r.phase), 'Action impossible');
      let v = d.value;
      if (d.key === 'custom') { v = String(v).split('/').map(clean).filter(Boolean).slice(0, 7); G.need(v.length >= 2, 'Au moins 2 questions, séparées par /'); r.settings.style = 'custom'; }
      else if (d.key === 'mine') v = String(v).split('/').map(clean).filter(Boolean).slice(0, 30);
      else G.need({ draw: [true, false], marathon: [true, false], peek: [true, false], game: ['imposteur', 'cadavre', 'dessin'], write: [0, 30, 60, 90, 'blitz'], style: [...Object.keys(S), 'custom', 'random'], names: [true, false], folie: [true, false] }[d.key].includes(v), 'Réglage invalide');
      r.settings[d.key] = v;
      if (d.key === 'game') r.phase = 'lobby';
    } else if (type === 'start' && settings(r).game === 'cadavre') {
      G.need(host && ['lobby', 'end'].includes(r.phase), 'Action impossible');
      G.need(r.players.length >= 3, 'Il faut au moins 3 joueurs');
      const cfg = settings(r), keys = Object.keys(S), go = cfg.marathon && r.phase === 'end' && r.mara > 0 && r.mara < 3,
        pool = keys.filter(k => !go || !r.used2.includes(k)),
        style = cfg.marathon || cfg.style === 'random' ? pool[rnd.randomInt(pool.length)] : cfg.style,
        qs = style === 'custom' ? cfg.custom : S[style];
      G.need(qs.length >= 2, 'Écrivez d’abord vos questions');
      const list = [...qs];
      if (cfg.folie && rnd.randomInt(4) === 0) list.splice(1 + rnd.randomInt(list.length - 1), 0, BONUS[rnd.randomInt(BONUS.length)]);
      const others = p => r.players.filter(o => o !== p);
      r.cad = { t0: Date.now(), times: {}, qs: list, style, surprise: cfg.names ? rnd.randomInt(qs.length) : -1, names: Object.fromEntries(r.players.map(p => [p.id, others(p)[rnd.randomInt(r.players.length - 1)].name])),
         step: 0, order: r.players.map(p => p.id), sheets: r.players.map(() => []), done: {}, story: 0, open: 0, votes: r.players.map(() => ({ love: [], wtf: [], cute: [], scary: [], lol: [], shy: [] })) };
      const humans = r.players.filter(p => !p.bot);
      r.cad.forced = rnd.randomInt(5) === 0 ? { id: humans[rnd.randomInt(humans.length)].id, word: cfg.mine.length && rnd.randomInt(2) ? cfg.mine[rnd.randomInt(cfg.mine.length)] : MOTS[rnd.randomInt(MOTS.length)] } : null;
      r.cad.gold = rnd.randomInt(10) === 0 ? rnd.randomInt(r.players.length) : -1;
      r.cad.prev = r.last && rnd.randomInt(10) === 0 ? r.last : null;
      if (cfg.marathon) { if (!go) { r.used2 = []; r.players.forEach(p => p.papers = 0); } r.used2.push(style); r.mara = go ? r.mara + 1 : 1; } else r.mara = 0;
      Object.assign(r.cad, { drawStep: cfg.draw ? rnd.randomInt(list.length) : -1, quiz: r.players.map(() => rnd.randomInt(list.length)), guesses: r.players.map(() => []), sleuth: {}, titles: [], cult: {} });
      r.cad.ban = rnd.randomInt(4) === 0 ? ['très', 'chat', 'mais', 'avec', 'dans', 'un'][rnd.randomInt(6)] : null;
      r.cad.ink = r.players.map(() => rnd.randomInt(4) === 0 ? rnd.randomInt(list.length) : -1);
      r.cad.stats = Object.fromEntries(r.players.map(p => [p.id, { first: 0, last: 0, chars: 0 }]));
      r.cad.events = [];
      if (cfg.folie) list.forEach((_, step) => { if (rnd.randomInt(3) === 0) { const p = humans[rnd.randomInt(humans.length)]; r.cad.events.push({ step, id: p.id, name: p.name, text: EV[rnd.randomInt(EV.length)] }); } });
      r.cad.acts = r.players.map(() => rnd.randomInt(2) ? ACT[rnd.randomInt(ACT.length)] : null);
      r.phase = 'write'; r.round++; timer(r);
    } else if (type === 'fold') {
      G.need(r.phase === 'write' && d.step === c.step && c.order.includes(me.id), 'Trop tard');
      G.need(!c.done[me.id], 'Papier déjà plié');
      const text = c.step === c.drawStep && /^~(?=[CM])(C\d\d|[ML0-9 ]){1,12000}$/.test(d.text) ? d.text : clean(d.text).replace(/^~+/, '');
      G.need(text, 'Écrivez quelque chose');
      const st = c.stats[me.id];
      if (!Object.keys(c.done).length) st.first++;
      if (Object.keys(c.done).length === c.order.length - 1) st.last++;
      const tm = c.times[me.id] ||= { sum: 0, n: 0 };
      tm.sum += Date.now() - c.t0; tm.n++;
      st.chars += txt(text).length;
      c.done[me.id] = text;
      if (Object.keys(c.done).length === c.order.length) fold(r);
    } else if (type === 'force') { G.need(host && r.phase === 'write', 'Action impossible'); fold(r); }
    else if (type === 'open' || type === 'next') {
      G.need(r.phase === 'read' && (host || me.id === c.order[c.story]), 'Réservé au lecteur');
      if (type === 'open') c.open = c.qs.length;
      else { G.need(c.open === c.qs.length, 'Dépliez tout le papier'); if (c.story + 1 < c.order.length) { c.story++; c.open = 0; } else { r.phase = 'end';
        const score = i => c.votes[i].love.filter(id => id !== c.order[i]).length * (i === c.gold ? 2 : 1);
        c.monster = c.qs.map((_, j) => txt(c.sheets[(j + rnd.randomInt(2) * c.sheets.length) % c.sheets.length][j])).join(' ');
        const n = c.order.length, who = id => r.players.find(p => p.id === id)?.name || '?';
        c.order.forEach((id, i) => { const p = r.players.find(o => o.id === id); if (p) { const k = score(i); p.papers = (p.papers || 0) + k; p.pp = (p.pp || 0) + k; } });
        r.players.forEach(p => p.pp = (p.pp || 0) + 2 * (c.sleuth[p.id] || 0));
        // Le plus rapide en moyenne, parmi les humains ayant écrit tous leurs plis, gagne 2 points.
        const avg = p => c.times[p.id].sum / c.times[p.id].n;
        const quick = r.players.filter(p => !p.bot && c.times[p.id]?.n === c.qs.length).sort((a, b) => avg(a) - avg(b))[0];
        if (quick) { quick.pp += 2; quick.papers = (quick.papers || 0) + 2; }
        const top = (label, f) => `${label} : ${who([...c.order].sort((a, b) => f(b) - f(a))[0])}`;
        c.awards = [quick ? `⚡ Le plus rapide : ${quick.name} (+2 points)` : '⚡ Pas de bonus de rapidité', top('🐌 Dernière seconde', id => c.stats[id].last), top('📚 Plume bavarde', id => c.stats[id].chars),
          top('🤐 Le laconique', id => -c.stats[id].chars), top('💘 Cœur d’artichaut', id => c.votes.filter(v => v.cute.includes(id)).length)];
        r.last = c.sheets[c.order.map((_, i) => i).sort((a, b) => score(b) - score(a))[0]].map(txt).join(' '); } }
    } else if (type === 'heart') {
      const list = r.phase === 'read' && c.open === c.qs.length && ['love', 'wtf', 'cute', 'scary', 'lol', 'shy'].includes(d.kind) && c.votes[c.story][d.kind];
      G.need(list && !list.includes(me.id), 'Impossible');
      list.push(me.id);
    } else if (type === 'guess') {
      const i = c.story, n = c.order.length;
      G.need(r.phase === 'read' && c.open === c.qs.length && !c.guesses[i].includes(me.id), 'Impossible');
      c.guesses[i].push(me.id);
      if (d.target !== me.id && d.target === c.order[((i - c.quiz[i]) % n + n) % n]) c.sleuth[me.id] = (c.sleuth[me.id] || 0) + 1;
    } else if (type === 'title') {
      G.need(r.phase === 'read' && c.open === c.qs.length && (host || me.id === c.order[c.story]), 'Réservé au lecteur');
      c.titles[c.story] = clean(d.value);
    } else if (type === 'cult') {
      G.need(r.phase === 'end' && c.sheets[String(d.target).split('-')[0]]?.[String(d.target).split('-')[1]], 'Impossible');
      c.cult[me.id] = d.target;
    } else if (type === 'bot') {
      G.need(host && r.phase === 'lobby', 'Seulement dans le salon');
      const n = r.players.filter(p => p.bot).length;
      G.addPlayer(r, 'Robot ' + (['Bip', 'Bop', 'Zig', 'Zag'][n] || n + 1), '🤖').bot = true;
    } else { G.act(r, me, type, d, pairs); if (type === 'abort') r.mara = 0; }
  }
  const W = ['un lama en costume', 'une banane géante', 'en pleine tempête', 'avec beaucoup trop d’enthousiasme', 'sous la table', 'à cause d’un fromage'];
  const any = l => l[rnd.randomInt(l.length)];
  // Les robots jouent aussitôt tout ce qu’ils peuvent jouer.
  function bots(r) {
    for (const b of r.players.filter(p => p.bot)) {
      const c = r.cad;
      if (r.phase === 'write' && !c.done[b.id]) act(r, b, 'fold', { step: c.step, text: c.step === c.drawStep ? '~M20 60L50 15L80 60L20 60' : c.style === 'classique' && F[c.step] ? any(F[c.step]) : any(W) });
      else if (r.phase === 'read' && c.open === c.qs.length && !Object.values(c.votes[c.story]).some(l => l.includes(b.id))) c.votes[c.story][any(['love', 'wtf', 'cute', 'scary', 'lol', 'shy'])].push(b.id);
      else if (r.phase === 'cards' && !r.seen.includes(b.id)) G.act(r, b, 'seen');
      else if (r.phase === 'vote' && !r.votes[b.id]) G.act(r, b, 'vote', { target: any((r.candidates || r.players.map(p => p.id)).filter(id => id !== b.id)) });
    }
  }
  function view(r, me, online) {
    online = new Set([...online, ...r.players.filter(p => p.bot).map(p => p.id)]);
    const v = { ...G.view(r, me, online), settings: settings(r) }, c = r.cad;
    if (r.phase === 'write') v.cad = { step: c.step, q: c.qs[c.step] + (c.step === c.surprise ? ` (glisse ${c.names[me.id]} dedans !)` : ''), of: c.qs.length, draw: c.step === c.drawStep, ban: c.ban, peek: settings(r).peek && c.step && c.order.includes(me.id) ? c.sheets[(c.order.indexOf(me.id) + c.step) % c.order.length].at(-1).replace(/^~.*/, '🎨').split(' ').at(-1) : null, event: c.events.find(e => e.step === c.step && e.id === me.id)?.text || null, style: c.style, prev: c.prev, forced: c.forced?.id === me.id ? c.forced.word : null, sent: !!c.done[me.id], count: Object.keys(c.done).length, total: c.order.length };
    if (r.phase === 'read') {
      const reader = c.order[c.story];
      v.cad = { story: c.story, total: c.order.length, reader, open: c.open, len: c.qs.length, prev: c.prev, quiz: c.open === c.qs.length ? { line: c.sheets[c.story][c.quiz[c.story]], done: c.guesses[c.story].includes(me.id) } : null, title: c.titles[c.story] || '', act: me.id === reader || (me.id === r.hostId && r.players.find(p => p.id === reader)?.bot) ? c.acts[c.story] : null, gold: c.story === c.gold,
        votes: Object.entries(c.votes[c.story]).map(([k, l]) => [k, l.length, l.includes(me.id)]),
        lines: me.id === reader || (me.id === r.hostId && r.players.find(p => p.id === reader)?.bot) ? c.sheets[c.story].slice(0, c.open).map((l, j) => j === c.ink[c.story] && l[0] !== '~' ? l.replace(/\S+$/, '⬛⬛⬛') : l) : null };
    }
    if (r.phase === 'end') {
      const pts = (i, k) => c.votes[i][k].length * (i === c.gold ? 2 : 1);
      const best = k => Math.max(1, ...c.votes.map((_, i) => pts(i, k)));
      const f = c.forced;
      v.cad = { forced: f && { word: f.word, name: r.players.find(p => p.id === f.id)?.name || '?' }, monster: c.monster, style: c.style, mara: r.mara, mine: c.cult[me.id],
        cult: Object.values(c.cult).sort((a, b) => Object.values(c.cult).filter(x => x === b).length - Object.values(c.cult).filter(x => x === a).length).slice(0, 1).map(k => c.sheets[k.split('-')[0]][k.split('-')[1]])[0] || null,
        sleuths: Object.entries(c.sleuth).map(([id, v]) => [r.players.find(p => p.id === id)?.name || '?', v]).sort((a, b) => b[1] - a[1]), awards: c.awards, ranking: r.players.map(p => [p.name, p.papers || 0]).sort((a, b) => b[1] - a[1]), events: c.events, stories: c.sheets.map((s, i) => ({ act: c.acts[i], id: i, lines: s, title: c.titles[i] || '', text: s.map(txt).join(' '), gold: i === c.gold, hearts: pts(i, 'love'), cups: ['wtf', 'cute', 'scary', 'lol', 'shy'].filter(k => pts(i, k) === best(k)) })).sort((a, b) => b.hearts - a.hearts) };
    }
    return v;
  }
  return { act: (r, ...a) => { act(r, ...a); bots(r); }, view, bots, expire: fold };
})();
