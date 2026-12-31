// Remplace le serveur : le téléphone organisateur exécute le moteur, les autres s’y relient en pair à pair.
(() => {
  const PREFIX = 'sourigolade-jeu-', LOCAL = 'local', nativeFetch = window.fetch.bind(window);
  const base = location.origin + location.pathname;
  const conns = {}, seen = {}, waiting = {};
  let engine, peer, link, source, reqId = 0;
  const store = (k, v) => v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v);
  const note = m => window.toast && toast(m);
  const scanned = (location.hash || '').slice(1);
  if (/^\d{6}$/.test(scanned) && store('sg-code') && store('sg-code') !== scanned)
    ['imp', 'sg-code', 'sg-host', 'sg-save'].forEach(k => localStorage.removeItem(k));
  const remember = code => { store('sg-code', code); window.history?.replaceState(null, '', location.pathname + '#' + code); };
  const why = type => ({ 'peer-unavailable': 'Partie introuvable. L’organisateur doit garder SouriGolade ouvert à l’écran.',
    timeout: 'La liaison entre les deux téléphones est bloquée. Mettez-les sur le même Wi-Fi, sans VPN.',
    'browser-incompatible': 'Ce navigateur ne convient pas. Ouvrez l’adresse dans Chrome ou Safari.' }[type] || 'Service de connexion injoignable (' + type + ').');
  window.qrSrc = code => { const q = qrcode(0, 'M'); q.addData(base + '#' + code); q.make(); return q.createDataURL(5, 8); };

  function deliver(r) {
    if (r.save) try { store('sg-save', r.save); } catch { note('Sauvegarde impossible'); }
    for (const [cid, data] of r.out) {
      if (cid === LOCAL) setTimeout(() => source?.onmessage?.({ data }));
      else if (conns[cid]?.open) conns[cid].send({ t: 'ev', data });
    }
    return r.res;
  }
  // Prévient les invités que la salle est fermée.
  window.closeRoom = () => Object.values(conns).forEach(c => c.open && c.send({ t: 'ev', data: '{"gone":true}' }));
  async function loadEngine() {
    if (engine) return;
    const frame = document.createElement('iframe');
    frame.hidden = true; frame.src = 'engine.html';
    await new Promise(ok => { frame.onload = ok; document.body.append(frame); });
    const words = await (await nativeFetch('word-pairs.json')).json();
    engine = frame.contentWindow;
    engine.init(words, JSON.parse(store('sg-save') || 'null'), base);
    setInterval(() => {
      deliver(engine.tick(base));
      for (const id in seen) if (Date.now() - seen[id] > 15000) conns[id].close(), gone(id);
    }, 500);
    navigator.wakeLock?.request('screen').catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); });
  }
  function gone(id) { if (conns[id]) { delete conns[id]; delete seen[id]; deliver(engine.drop(id)); } }
  let warned = false;
  function serve(code, tries = 0) {
    peer?.destroy();
    peer = new Peer(PREFIX + code);
    peer.on('connection', c => {
      c.on('data', m => {
        conns[c.peer] = c; seen[c.peer] = Date.now();
        if (m.t === 'api') c.send({ t: 'res', id: m.id, res: deliver(engine.api(m.body, m.token, c.peer, false)) });
        if (m.t === 'sub') deliver(engine.connect(c.peer, m.token));
      });
      c.on('close', () => gone(c.peer));
    });
    let retry = null;
    const mine = peer;
    // Nouvel essai espacé (5 s, puis de plus en plus, 30 s au maximum), un seul à la fois.
    const later = () => {
      if (retry || mine !== peer) return;
      retry = setTimeout(() => {
        retry = null;
        if (mine !== peer) return;
        if (mine.destroyed) serve(code, tries + 1);
        else if (mine.disconnected) mine.reconnect();
      }, Math.min(30000, 5000 * (tries + 1)));
      tries++;
    };
    mine.on('open', () => { if (warned) note('Connexion rétablie'); warned = false; tries = 0; });
    mine.on('disconnected', later);
    mine.on('error', e => {
      if (!warned) note('Service de connexion injoignable (' + e.type + '). Vérifiez Internet, nouvel essai automatique…');
      warned = true;
      later();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && engine && peer?.disconnected && !peer.destroyed) peer.reconnect();
  });
  // Côté invité : une liaison vers l’organisateur.
  let opening;
  function dial(code) {
    if (link?.open && link.code === code) return Promise.resolve(link);
    return opening ||= new Promise((ok, ko) => {
      peer?.destroy();
      peer = new Peer();
      const fail = e => { clearTimeout(timer); ko(new Error(why(e?.type || 'timeout'))); };
      const timer = setTimeout(() => fail(), 20000);
      peer.on('error', fail);
      peer.on('open', () => {
        const c = peer.connect(PREFIX + code, { reliable: true });
        c.on('open', () => { clearTimeout(timer); link = c; link.code = code; ok(c); });
        c.on('data', m => {
          if (m.t === 'ev') source?.onmessage?.({ data: m.data });
          else { waiting[m.id]?.(m.res); delete waiting[m.id]; }
        });
        c.on('close', () => { link = null; source?.retry(); });
      });
    }).finally(() => opening = null);
  }
  setInterval(() => link?.open && link.send({ t: 'ping' }), 4000);

  async function call(body, token) {
    if (body.type === 'create') {
      await loadEngine();
      const res = deliver(engine.api(body, token, LOCAL, true));
      if (res.token) { store('sg-host', res.token); remember(res.code); serve(res.code); }
      return res;
    }
    if (engine && token === store('sg-host') && body.type !== 'join') return deliver(engine.api(body, token, LOCAL, true));
    const c = await dial(body.type === 'join' ? body.code : store('sg-code'));
    const res = await new Promise((ok, ko) => { const id = ++reqId; waiting[id] = ok; c.send({ t: 'api', id, body, token }); setTimeout(() => ko(new Error('délai')), 10000); });
    if (body.type === 'join' && res.token) remember(body.code);
    return res;
  }
  window.fetch = async (url, opts) => {
    if (url !== '/api') return nativeFetch(url, opts);
    const body = JSON.parse(opts.body);
    let res;
    try { res = await call(body, opts.headers['X-Token']); }
    catch (e) { res = { error: e.message }; if (body.type === 'join') window.alert?.(e.message); }
    return { json: async () => res };
  };
  window.EventSource = class {
    constructor(url) { this.token = url.split('token=')[1]; source = this; this.open(); }
    async open() {
      if (source !== this) return;
      try {
        if (this.token === store('sg-host')) { await loadEngine(); serve(store('sg-code')); deliver(engine.connect(LOCAL, this.token)); }
        else (await dial(store('sg-code'))).send({ t: 'sub', token: this.token });
      } catch { this.retry(); }
    }
    retry() { if (source !== this) return; this.onerror?.(); setTimeout(() => this.open(), 3000); }
    close() { if (source === this) source = null; }
  };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();

// Sortie complète : l’organisateur efface la partie, un invité quitte la sienne.
if (document.querySelector) {
  const button = document.createElement('button');
  button.className = 'btn btn-danger';
  button.style.cssText = 'display:none;flex:none;margin:12px 18px 24px';
  document.querySelector('.screen').append(button);
  const isHost = () => localStorage.getItem('sg-host') && localStorage.getItem('sg-host') === localStorage.getItem('imp');
  setInterval(() => {
    button.style.display = localStorage.getItem('imp') || localStorage.getItem('sg-host') ? 'block' : 'none';
    button.textContent = isHost() ? '🗑️ Réinitialiser complètement' : '🚪 Quitter la partie';
  }, 500);
  button.onclick = () => {
    const host = isHost() || !localStorage.getItem('imp');
    if (!confirm(host ? 'Effacer la partie, les joueurs et le classement ?' : 'Quitter la partie ?')) return;
    window.closeRoom?.();
    ['imp', 'sg-code', ...(host ? ['sg-host', 'sg-save'] : [])].forEach(k => localStorage.removeItem(k));
    token = null; // évite l’alerte « quitter la page »
    setTimeout(() => location.replace(location.pathname), 400);
  };
}
