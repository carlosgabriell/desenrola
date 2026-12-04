/* Aplicativo: estado, eventos, conexão entre aparelhos, salvamento e cronômetro. */
(function () {
  const J = window.Jogo, B = window.BANCO, P = window.Progresso, T = window.Telas, E = window.Efeitos, CFG = window.DESENROLA_CONFIG || {};
  const $ = s => document.querySelector(s), app = $('#app');
  const params = new URLSearchParams(location.search);
  const ONLINE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_KEY), TESTE = params.has('teste');

  /* ---------- armazenamento ---------- */
  let semDisco = false;
  const area = nome => { try { return window[nome]; } catch (e) { return null; } };
  const ler = (k, a = 'localStorage') => { try { return JSON.parse(area(a).getItem(k)); } catch (e) { return null; } };
  const gravar = (k, v, a = 'localStorage') => { try { if (v === null) area(a).removeItem(k); else area(a).setItem(k, JSON.stringify(v)); return true; } catch (e) { semDisco = true; return false; } };
  gravar('des2_teste', 1); gravar('des2_teste', null);
  const AREA_ID = TESTE ? 'sessionStorage' : 'localStorage';
  const novoId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  let myId = ler('des2_id', AREA_ID) || novoId(); gravar('des2_id', myId, AREA_ID);
  const lerDb = () => P.carregar(JSON.stringify(ler('des2_dados')));
  function gravarDb(db) { while (!gravar('des2_dados', db) && db.partidas.length > 5) db.partidas.length = Math.floor(db.partidas.length * .7); memDb = db; }
  let memDb = lerDb();

  const reduzMovimento = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const prefs = Object.assign({ som: true, alerta: 'auto', favoritas: [] }, ler('des2_prefs') || {});
  const modoAlerta = () => prefs.alerta === 'auto' ? (reduzMovimento() ? 'suave' : 'piscar') : prefs.alerta;
  const calmo = () => modoAlerta() === 'suave';
  function aplicarPrefs() { E.ligarSom(prefs.som); document.documentElement.dataset.alerta = modoAlerta(); gravar('des2_prefs', prefs); }

  /* ---------- estado ---------- */
  let H = null, S = null, net = null, isHost = false, viewAs = null, timers = [];
  let tela = 'inicio', veioDaPartida = false;
  const ui = { abertos: { equipes: false }, confirma: null, detalheId: null, filtro: 'todos', passo: 0, quiz: null, treinoPontos: [0, 0], treinoMsg: '', n: 0, nome: ler('des2_nome') || '', salaLink: (params.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) };
  let localEnd = 0, lastSec = null, lastEv = 0, lastReact = 0, lastSeq = null, lastState = 0, seen = {}, assinatura = '', registroAtual = null, novas = [], cartaNova = false;
  const eu = () => H && H.kind === 'treino' ? viewAs : H && H.kind === 'local' ? 'local' : myId;
  const souHost = () => !!S && eu() === S.hostId;

  /* ---------- avisos e efeitos ---------- */
  let avisoT = 0;
  function aviso(t) { const a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => a.hidden = true, 4000); }
  const narrar = t => { const n = $('#narrador'); n.textContent = ''; setTimeout(() => n.textContent = t, 30); };
  /* Visual sem emojis: tira os emojis dos textos da interface (as reações rápidas continuam, de propósito). */
  const EMOJI = /[\u{1F000}-\u{1FFFF}\u23E9-\u23FA\u2600-\u2604\u2614-\u2615\u26A1\u26BD-\u26FF\u2705\u270B\u2728\u2B50\u2764\uFE0F\u200D]/gu;
  function limparEmojis(raiz) {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), lista = [];
    while (w.nextNode()) { const n = w.currentNode; if (!n.parentElement.closest('.reacoes,.voa')) lista.push(n); }
    lista.forEach(n => { if (EMOJI.test(n.nodeValue)) { EMOJI.lastIndex = 0; n.nodeValue = n.nodeValue.replace(EMOJI, '').replace(/^\s+/, ''); } EMOJI.lastIndex = 0; });
  }
  function carimbo(txt, cls) { const c = $('#carimbo'); c.innerHTML = `<span class="${cls}">${T.esc(txt)}</span>`; clearTimeout(c._t); c._t = setTimeout(() => c.innerHTML = '', 1300); }
  function festa(n) { if (!calmo()) E.confete(n); }
  let alarmeT = 0;
  function alarme() {
    const a = $('#alarme'); a.hidden = false; E.som('alarme'); E.vibrar([300, 90, 300, 90, 500]); narrar('Tempo esgotado!');
    clearTimeout(alarmeT); alarmeT = setTimeout(fecharAlarme, 3200);
  }
  function fecharAlarme() { $('#alarme').hidden = true; clearTimeout(alarmeT); }
  /* Alerta final: "piscar" acende uma vez por segundo; "suave" deixa uma moldura fixa. */
  function alertaFinal(seg) {
    const el = $('#pisca');
    if (!seg) { el.className = ''; return; }
    el.className = 'ligado' + (seg <= 5 ? ' forte' : '');
    if (!calmo()) { void el.offsetWidth; el.classList.add('bate'); }
  }
  let testeT = 0;
  function testarAlerta() { let n = 6; clearInterval(testeT); const passo = () => { if (n < 3) { clearInterval(testeT); alertaFinal(0); return; } alertaFinal(n); E.som(n <= 5 ? 'urgente' : 'tique'); n--; }; passo(); testeT = setInterval(passo, 1000); }
  let wake = null;
  async function acordado() { try { if (navigator.wakeLock && document.visibilityState === 'visible' && (!wake || wake.released)) wake = await navigator.wakeLock.request('screen'); } catch (e) { } }

  /* ---------- cronômetro ---------- */
  function relogio() {
    if (!S || S.phase !== 'turn' || tela === 'inicio') { if (lastSec !== null) { alertaFinal(0); lastSec = null; } return; }
    const ms = S.paused ? S.left : Math.max(0, localEnd - performance.now()), seg = Math.ceil(ms / 1000), fim = seg <= 10 && seg > 0;
    const el = $('#relogio');
    if (el) { el.style.setProperty('--p', Math.min(1, ms / S.cur.limit)); el.firstElementChild.textContent = seg; el.classList.toggle('fim', fim); el.classList.toggle('critico', fim && seg <= 5); el.classList.toggle('parado', !!S.paused); }
    if (S.paused) { alertaFinal(0); lastSec = null; return; }
    if (seg !== lastSec) {
      if (fim) { alertaFinal(seg); E.som(seg <= 5 ? 'urgente' : 'tique'); if (seg <= 5) E.vibrar(70); if (seg === 10 || seg === 5) narrar(`Faltam ${seg} segundos`); const m = $('#mascote-turno'); if (m && !m.dataset.relogio) { m.dataset.relogio = 1; m.innerHTML = E.mascote('relogio', { pq: true }); } }
      else alertaFinal(0);
      lastSec = seg;
    }
  }
  setInterval(relogio, 100);

  /* ---------- salvamento ---------- */
  function salvar() {
    if (!isHost || !H || H.kind === 'treino') return;
    gravar('des2_partida', J.paraSalvar(H, Date.now()), TESTE ? 'sessionStorage' : 'localStorage');
    const w = Object.keys(H.used); if (w.length) { const db = memDb; P.lembrar(db, w); gravarDb(db); }
  }
  const partidaSalva = () => { const s = ler('des2_partida', TESTE ? 'sessionStorage' : 'localStorage'); return s && J.recuperar(s) ? s : null; };
  const apagarSalva = () => gravar('des2_partida', null, TESTE ? 'sessionStorage' : 'localStorage');

  /* ---------- conexão ---------- */
  function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  let sb = null;
  async function conectar(sala, onMsg) {
    if (ONLINE && !TESTE) {
      if (!window.supabase) await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js');
      sb = sb || window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);
      const ch = sb.channel('desenrola2-' + sala, { config: { broadcast: { self: false } } });
      ch.on('broadcast', { event: 'm' }, x => onMsg(x.payload));
      await new Promise((ok, no) => { const t = setTimeout(no, 10000); ch.subscribe(st => { if (st === 'SUBSCRIBED') { clearTimeout(t); ok(); } }); });
      return { send: m => ch.send({ type: 'broadcast', event: 'm', payload: m }), close: () => sb.removeChannel(ch) };
    }
    const bc = new BroadcastChannel('desenrola2-' + sala); bc.onmessage = e => onMsg(e.data);
    return { send: m => bc.postMessage(m), close: () => bc.close() };
  }
  const every = (ms, fn) => timers.push(setInterval(fn, ms));

  function desligar() {
    timers.forEach(clearInterval); timers = [];
    if (net) { try { if (!isHost) net.send({ k: 'bye', from: myId }); net.close(); } catch (e) { } }
    net = null; H = S = null; isHost = false; assinatura = ''; lastSeq = lastSec = null; registroAtual = null; novas = []; ui.confirma = null; alertaFinal(0); fecharAlarme();
  }
  function irInicio() { desligar(); tela = 'inicio'; ui.n++; render(true); }

  function espalhar() {
    const p = J.publico(H, B, Date.now()); if (net) net.send({ k: 's', s: p });
    receber(JSON.parse(JSON.stringify(p)));
  }
  function mudou() { H.v++; salvar(); espalhar(); }
  function hostMsg(m) {
    if (!H || !m) return;
    if (m.k === 'bye') { const p = H.players.find(x => x.id === m.from); if (p && p.id !== H.hostId) { p.online = false; mudou(); } return; }
    if (m.k !== 'a' || !m.a || m.a.from === H.hostId) return; /* ações de quem comanda só valem neste aparelho */
    seen[m.a.from] = Date.now();
    if (m.a.type === 'ping') { const p = H.players.find(x => x.id === m.a.from); if (p && !p.online) { p.online = true; mudou(); } return; }
    if (J.act(H, m.a, B, Date.now())) mudou(); else if (m.a.type === 'join') espalhar();
  }
  function enviar(type, extra) {
    if (!S) return;
    const a = Object.assign({ type, from: eu(), seq: S.seq }, extra);
    if (type === 'start') a.recent = memDb.recentes.slice();
    if (isHost) { if (H && J.act(H, a, B, Date.now())) mudou(); }
    else if (net) net.send({ k: 'a', a });
  }
  function ligarHost() {
    every(150, () => { if (H && J.tick(H, Date.now())) mudou(); });
    every(1000, () => { if (H && H.phase === 'turn' && !H.paused) salvar(); });
    every(2000, () => {
      if (!H || H.kind !== 'online') return; let m = false;
      H.players.forEach(p => { if (p.id !== H.hostId && p.online && Date.now() - (seen[p.id] || 0) > 12000) { p.online = false; m = true; } });
      if (m) mudou(); else espalhar();
    });
  }
  function assumir(estado) {
    H = estado; isHost = true; S = null; tela = 'jogo'; ligarHost(); acordado();
  }

  function novaLocal() { desligar(); apagarSalva(); const s = J.create(B, 'LOCAL', 'local', null, 'local'); const u = ler('des2_cfg'); if (u) J.act(s, { type: 'cfg', from: 'local', patch: u }, B, Date.now()); assumir(s); mudou(); }
  async function criarSala(nome, anterior) {
    desligar(); const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const estado = anterior || J.create(B, Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''), myId, nome, 'online');
    if (anterior) { myId = anterior.hostId; anterior.players.forEach(p => seen[p.id] = Date.now()); anterior.v += 1000; }
    try { net = await conectar(estado.code, hostMsg); } catch (e) { irInicio(); return aviso('Não consegui conectar. Confira a internet e o config.js.'); }
    assumir(estado); mudou();
  }
  async function entrarSala(sala, nome) {
    desligar(); tela = 'jogo'; lastState = 0; let ultimoV = 0, anfitriao = null;
    app.innerHTML = `<section class="painel centro">${E.mascote('espera', { pq: true })}<h1>Procurando a sala ${T.esc(sala)}…</h1><button data-do="sair">Cancelar</button></section>`;
    try {
      net = await conectar(sala, m => {
        if (!m || m.k !== 's' || !m.s || m.s.code !== sala || m.s.schema !== J.SCHEMA) return;
        if (anfitriao === m.s.hostId && m.s.v < ultimoV) return;
        anfitriao = m.s.hostId; ultimoV = m.s.v; lastState = Date.now();
        if (m.s.players.some(p => p.id === myId)) receber(m.s); else if (S) { irInicio(); aviso('Você saiu da sala.'); }
      });
    } catch (e) { irInicio(); return aviso('Não consegui conectar. Confira sua internet.'); }
    gravar('des2_sala', { sala, nome }, AREA_ID);
    const join = () => net && net.send({ k: 'a', a: { type: 'join', from: myId, name: nome } });
    join(); const ini = Date.now();
    every(2000, () => { if (!S) { if (Date.now() - ini > 12000) { irInicio(); aviso('Sala não encontrada. Confira o código e se o jogo está aberto no celular de quem criou.'); } else join(); } else if (Date.now() - lastState > 7000) { aviso('Sem sinal de quem comanda. Reconectando…'); join(); } });
    every(3000, () => net && S && net.send({ k: 'a', a: { type: 'ping', from: myId } }));
    acordado();
  }
  function treino() {
    desligar(); const s = J.create(B, 'TREINO', myId, 'Você', 'treino');
    ['Bia', 'Vô Zé', 'Duda'].forEach((n, i) => J.act(s, { type: 'join', from: 'bot' + i, name: n }, B, Date.now()));
    viewAs = myId; assumir(s); mudou();
  }

  /* ---------- estado recebido ---------- */
  function receber(s) {
    const primeiro = !S; S = s;
    localEnd = performance.now() + s.left;
    if (primeiro) { lastEv = s.ev ? s.ev.n : 0; lastReact = s.react ? s.react.n : 0; }
    if (s.phase === 'end') finalizar(); else { registroAtual = null; novas = []; }
    const sig = s.v + '|' + eu();
    if (sig !== assinatura || primeiro) { assinatura = sig; render(); }
    efeitos(); relogio();
  }
  /* Registra o resultado uma única vez por partida (o id evita duplicar ao recarregar). */
  function finalizar() {
    if (registroAtual && registroAtual.id === S.matchId) return;
    registroAtual = J.registro(S);
    const db = memDb; P.lembrar(db, registroAtual.cards.map(c => c.w));
    novas = P.registrar(db, registroAtual); gravarDb(db);
    if (novas.length) setTimeout(() => { E.som('conquista'); aviso('Conquista: ' + novas.map(c => c.nome).join(', ')); }, 1600);
  }
  function efeitos() {
    if (S.ev && S.ev.n > lastEv) {
      lastEv = S.ev.n; const t = S.ev.type, esp = S.card && S.card.esp;
      if (t === 'hit') { const q = S.ev.streak; if (q && q % 3 === 0) { carimbo(q + ' SEGUIDAS!', 'bom'); festa(45); } else carimbo(S.ev.extra ? '+10 SEGUNDOS!' : 'ACERTOU!', 'bom'); E.som('acerto'); E.vibrar(60); narrar('Acertou'); }
      if (t === 'foul') { carimbo('NÃO PODE!', ''); E.som('erro'); E.vibrar([180, 60, 180]); narrar('Não pode'); }
      if (t === 'skip') { carimbo('PASSOU', 'neutro'); E.som('pular'); narrar('Carta passada'); }
      if (t === 'begin') { carimbo('DESENROLA!', 'neutro'); E.som('inicio'); }
      if (t === 'timeup') alarme();
      if (t === 'out') { E.som('derrota'); carimbo('FIM DA RODADA', ''); narrar('Rodada encerrada'); }
      if (t === 'exhausted') { E.som('surpresa'); narrar('Todas as cartas já saíram'); }
      if (t === 'newcycle') carimbo('NOVO CICLO', 'neutro');
      if (['hit', 'skip', 'foul', 'begin'].includes(t) && esp && T.papel(S, eu()) !== 'adivinha') setTimeout(() => E.som('surpresa'), 350);
      if (t === 'end') {
        fecharAlarme(); const r = registroAtual;
        const meu = S.kind === 'online' && S.players.find(p => p.id === eu());
        const minha = meu && (S.format === 'teams' ? 't' + meu.team : 'p' + meu.uid);
        const perdi = r && minha && r.winners.length === 1 && !r.units.some(u => u.key === minha && u.name === r.winners[0]);
        if (r && !r.early) { if (perdi) E.som('derrota'); else { E.som('vitoria'); festa(150); } }
      }
    }
    if (S.react && S.react.n > lastReact) { lastReact = S.react.n; const e = document.createElement('div'); e.className = 'voa'; e.style.left = (8 + Math.random() * 70) + 'vw'; e.innerHTML = `${T.esc(S.react.e)}<small>${T.esc(S.react.name)}</small>`; document.body.appendChild(e); setTimeout(() => e.remove(), 2100); }
  }

  /* ---------- desenho ---------- */
  function contexto() {
    return Object.assign({}, ui, { S, eu: S ? eu() : null, host: souHost(), demo: !!H && H.kind === 'treino', db: memDb, prefs, favoritas: prefs.favoritas, alerta: modoAlerta(), reduz: reduzMovimento(), online: ONLINE || TESTE, semDisco, salva: tela === 'inicio' ? partidaSalva() : null, ultima: ler('des2_sala', AREA_ID), registro: registroAtual, novas, cartaNova, restam: S && S.restam !== undefined ? S.restam : null });
  }
  function barraTreino() {
    if (!H || H.kind !== 'treino') return '';
    const rot = { passador: 'passa', juiz: 'juiz', rival: 'rival', adivinha: 'adivinha' };
    return `<div class="demo"><b>Treino: veja a tela de cada papel</b><label for="ver">Os outros jogadores são de mentirinha e nada é registrado.</label><select id="ver">${S.players.map(p => `<option value="${T.esc(p.id)}" ${p.id === viewAs ? 'selected' : ''}>${T.esc(p.name)}${S.cur && ['ready', 'turn'].includes(S.phase) ? ' — ' + rot[T.papel(S, p.id)] : ''}</option>`).join('')}</select><button class="mini" data-do="sair">Sair do treino</button></div>`;
  }
  let telaAnterior = '';
  /* A carta que sai vira uma "cópia" que voa para fora enquanto a nova gira para dentro (acerto = direita, não pode = treme, passar = esquerda). */
  function fantasma(tipo) {
    const velha = app.querySelector('.carta'); if (!velha) return;
    const r = velha.getBoundingClientRect(); if (!r.width) return;
    const g = velha.cloneNode(true); g.removeAttribute('id'); g.classList.remove('nova'); g.classList.add('fantasma', 'f-' + (tipo === 'hit' ? 'hit' : tipo === 'foul' ? 'foul' : 'skip'));
    g.setAttribute('aria-hidden', 'true'); g.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:30;pointer-events:none`;
    document.body.appendChild(g); setTimeout(() => g.remove(), 480);
  }
  function ligarArrastoCarta() {
    const carta = app.querySelector('.carta');
    if (!carta || reduzMovimento()) return;
    let inicio = null;
    carta.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      inicio = { x: e.clientX, y: e.clientY, id: e.pointerId };
      carta.setPointerCapture(e.pointerId);
      carta.classList.add('arrastando');
    });
    carta.addEventListener('pointermove', e => {
      if (!inicio || e.pointerId !== inicio.id) return;
      const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
      carta.style.transform = `perspective(900px) translate3d(${dx}px,${dy * .12}px,0) rotateZ(${dx / 28}deg) rotateY(${dx / 18}deg)`;
      carta.style.boxShadow = `${-dx / 8}px 18px 28px #1b083c55`;
    });
    carta.addEventListener('pointerup', e => {
      if (!inicio || e.pointerId !== inicio.id) return;
      const dx = e.clientX - inicio.x;
      carta.classList.remove('arrastando');
      carta.style.transform = '';
      carta.style.boxShadow = '';
      inicio = null;
      if (dx >= 70) ACOES.hit();
      else if (dx <= -70) { if (S.cfg.skip || S.cfg.game === 'relampago' || S.cfg.game === 'sobrevivencia') ACOES.skip(); else ACOES.hit && aviso('Deslize para a direita para acertar.'); }
    });
    carta.addEventListener('pointercancel', () => {
      carta.classList.remove('arrastando');
      carta.style.transform = '';
      carta.style.boxShadow = '';
      inicio = null;
    });
  }
  function render(topo) {
    const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fk : null;
    const digitado = {}; app.querySelectorAll('input[id]').forEach(i => { if (/^(add\d|nome|codigo)$/.test(i.id)) digitado[i.id] = i.value; });
    const y = window.scrollY;
    let nome = tela, html;
    if (tela === 'jogo' && S) {
      if (S.phase === 'turn') { cartaNova = S.seq !== lastSeq; lastSeq = S.seq; }
      const fn = { lobby: 'config', ready: 'pronto', turn: 'turno', summary: 'resumo', exhausted: 'esgotado', end: 'final' }[S.phase];
      nome = fn; html = barraTreino() + T[fn](contexto());
    } else if (tela === 'jogo') return;
    else html = T[tela](contexto());
    const mudouTela = nome !== telaAnterior; telaAnterior = nome;
    if (cartaNova && tela === 'jogo' && S && S.phase === 'turn' && !reduzMovimento()) fantasma((S.ev && S.ev.type) || 'skip');
    app.innerHTML = html; app.dataset.tela = nome; limparEmojis(app);
    ligarArrastoCarta();
    for (const [id, v] of Object.entries(digitado)) { const i = document.getElementById(id); if (i && !mudouTela) i.value = v; }
    window.scrollTo(0, mudouTela || topo ? 0 : y);
    if (mudouTela) { const h = app.querySelector('h1[tabindex]'); if (h) h.focus({ preventScroll: true }); }
    else if (foco) { const el = app.querySelector(`[data-fk="${CSS.escape(foco)}"]`); if (el) el.focus({ preventScroll: true }); }
    const q = $('#qr'); if (q && window.QRCode && ONLINE && !TESTE) new window.QRCode(q, { text: convite(), width: 140, height: 140 });
    relogio();
  }
  const convite = () => location.origin + location.pathname + '?sala=' + S.code;

  /* ---------- eventos ---------- */
  let confirmaT = 0;
  function confirmar(chave) { if (ui.confirma === chave) { ui.confirma = null; return true; } ui.confirma = chave; render(); clearTimeout(confirmaT); confirmaT = setTimeout(() => { if (ui.confirma === chave) { ui.confirma = null; render(); } }, 4000); return false; }
  function mudarCfg(patch) {
    enviar('cfg', { patch });
    if (H && H.kind === 'local') gravar('des2_cfg', H.cfg);
  }
  const alterna = (lista, v) => lista.includes(v) ? lista.filter(x => x !== v) : lista.concat(v);

  const ACOES = {
    inicio() { irInicio(); },
    sair() { if (H && H.kind === 'local' && S && S.phase !== 'lobby' && S.phase !== 'end') salvar(); else if (isHost) apagarSalva(); gravar('des2_sala', null, AREA_ID); irInicio(); },
    menu() { if (!confirmar('menu')) return aviso(isHost ? 'Toque de novo para ir ao menu. A partida fica salva e pausada.' : 'Toque de novo para sair da sala.'); if (isHost && H.kind !== 'treino') { if (H.phase === 'turn' && !H.paused) J.act(H, { type: 'pause', from: H.hostId }, B, Date.now()); salvar(); } irInicio(); },
    tela(v) { tela = v; ui.passo = 0; ui.quiz = null; ui.treinoPontos = [0, 0]; ui.treinoMsg = ''; render(true); },
    voltarhist() { tela = 'historico'; render(true); },
    fecharajustes() { tela = 'jogo'; render(true); },
    ajustesjogo() { if (H && H.phase === 'turn' && !H.paused) enviar('pause'); veioDaPartida = true; tela = 'ajustes'; render(true); },
    local() { if (partidaSalva() && !confirmar('local')) return; novaLocal(); },
    continuar() { const s = partidaSalva(); if (!s) return render(); const r = J.recuperar(s); if (r.kind === 'online') return criarSala(null, r); desligar(); assumir(r); mudou(); if (r.phase === 'turn') aviso('Partida recuperada e pausada. Toque em Continuar.'); },
    descartar() { if (!confirmar('descartar')) return; apagarSalva(); render(); },
    criar() { const n = lerNome(); if (n) criarSala(n); },
    entrar() { const n = lerNome(); if (!n) return; const c = $('#codigo').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) return aviso('O código tem 4 letras.'); entrarSala(c, n); },
    voltarsala() { const a = ler('des2_sala', AREA_ID); if (a) entrarSala(a.sala, a.nome); },
    treino() { treino(); },
    cfg(v) { const [k, val] = JSON.parse(v); mudarCfg({ [k]: val }); },
    nivel(v) { const l = alterna(S.cfg.levels, +v); if (!l.length) return aviso('Deixe pelo menos uma dificuldade.'); mudarCfg({ levels: l }); },
    pacote(v) { mudarCfg({ packs: alterna(S.cfg.packs, v) }); },
    pacotes(v) { mudarCfg({ packs: v === 'todos' ? B.pacotes.map(p => p.id) : ['classico'] }); },
    cat(v) { mudarCfg({ cats: alterna(S.cfg.cats, v) }); },
    cats(v) {
      const todas = B.categorias.map(c => c.id);
      const lista = v === 'todas' ? todas : v === 'nenhuma' ? [] : v === 'fav' ? prefs.favoritas : todas.map(c => [Math.random(), c]).sort().slice(0, 5).map(x => x[1]);
      mudarCfg({ cats: lista }); if (v === 'sorteio') aviso('Sorteadas: ' + lista.map(i => B.categorias.find(c => c.id === i).nome).join(', '));
    },
    fav(v) { prefs.favoritas = alterna(prefs.favoritas, v); aplicarPrefs(); render(); },
    sugestao(v) { const o = J.sugestoes(B, S.cfg)[+v]; if (o) mudarCfg(o.patch); },
    mudatime(v) { const p = S.players.find(x => x.id === v); if (p) enviar('team', { id: v, t: (p.team + 1) % S.teams.length }); },
    kick(v) { enviar('kick', { id: v }); },
    sortear() { enviar('shuffle'); }, nomes() { enviar('names'); if (H && H.kind === 'local') salvar(); },
    start() { enviar('start'); window.scrollTo(0, 0); },
    revanche() { enviar('start'); }, lobby() { enviar('lobby'); },
    begin() { enviar('begin'); }, swap() { enviar('swap'); }, hit(v) { enviar('hit', { who: v }); }, foul() { enviar('foul'); }, skip() { enviar('skip'); },
    undo() { enviar('undo'); }, pause() { enviar('pause'); }, resume() { enviar('resume'); }, next() { enviar('next'); }, newcycle() { enviar('newcycle'); }, finishnow() { enviar('finish'); },
    encerrar() { if (confirmar('encerrar')) enviar('finish'); },
    react(v) { enviar('react', { e: v }); },
    convite() { const t = ONLINE && !TESTE ? convite() : S.code; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => aviso('Convite copiado!'), () => aviso(t)); },
    detalhe(v) { ui.detalheId = v; tela = 'detalhe'; render(true); },
    filtro(v) { ui.filtro = v; render(true); },
    limpar() { if (!confirmar('limpar')) return; const d = P.novo(); d.recentes = memDb.recentes; gravarDb(d); render(); },
    pref(v) { const [k, val] = v.split(':'); if (k === 'som') prefs.som = val === '1'; else prefs.alerta = val; aplicarPrefs(); render(); },
    testarsom() { if (!prefs.som) return aviso('O som está desligado.'); E.som('vitoria'); },
    testaralerta() { testarAlerta(); },
    passo(v) { ui.passo = Math.max(0, Math.min(5, ui.passo + +v)); ui.quiz = null; ui.treinoMsg = ''; render(true); },
    quiz(v) { ui.quiz = v; E.som(v === 'sim' ? 'acerto' : 'erro'); render(); },
    praticar(v) { if (v === 'hit') ui.treinoPontos[0]++; if (v === 'foul') ui.treinoPontos[1]++; ui.treinoMsg = { hit: 'Acertou: +1 para o seu time.', foul: 'Não pode: +1 para os rivais (no Clássico).', skip: 'Passou: no Clássico o placar não muda.' }[v]; E.som({ hit: 'acerto', foul: 'erro', skip: 'pular' }[v]); render(); },
    fecharalarme() { fecharAlarme(); }
  };
  function lerNome() { const v = ($('#nome').value || '').trim().slice(0, 14); if (!v) { aviso('Escreva seu nome primeiro.'); $('#nome').focus(); return null; } ui.nome = v; gravar('des2_nome', v); return v; }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
    E.destravar(); if (S) acordado();
    const f = ACOES[b.dataset.do]; if (f) f(b.dataset.v);
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-add]'); if (!f) return; e.preventDefault();
    const i = f.querySelector('input'), nome = i.value.trim(); if (!nome) return; i.value = ''; enviar('addp', { name: nome, t: +f.dataset.add });
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'ver') { viewAs = t.value; lastSeq = null; assinatura = ''; receber(S); }
    else if (t.dataset.time !== undefined) enviar('teamname', { t: +t.dataset.time, name: t.value });
    else if (t.dataset.num) { const n = Math.round(+t.value); if (n) mudarCfg({ [t.dataset.num]: n }); }
  });
  document.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.bloco) ui.abertos[d.dataset.bloco] = d.open; }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharAlarme(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { if (S) acordado(); return; }
    /* Com um celular só, sair da tela (ligação, outra conversa) pausa o jogo. */
    if (isHost && H && H.kind === 'local' && H.phase === 'turn' && !H.paused) enviar('pause');
    salvar();
  });
  window.addEventListener('pagehide', () => { salvar(); if (net && !isHost) net.send({ k: 'bye', from: myId }); });

  aplicarPrefs();
  if (ui.salaLink && (ONLINE || TESTE)) tela = 'sala';
  render(true);
  if ('serviceWorker' in navigator && window.DESENROLA_PWA && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
