/* DESENROLA! — motor de regras (sem tela). Roda no aparelho que comanda a partida. */
(function (root) {
  const SCHEMA = 2;
  const NOMES = ['Mangas Falantes', 'Uvas Tagarelas', 'Pitangas Ligeiras', 'Cocos Doidos', 'Jabutis Turbo', 'Tucanos Linguarudos', 'Pamonhas Ninjas', 'Capivaras Zen', 'Brigadeiros Bravos', 'Caldos de Cana'];
  const REACOES = ['😂', '👏', '🔥', '😱', '🤯', '🤙'];
  const REGRA = 'Não vale dizer a palavra principal nem nenhuma das cinco palavras proibidas.';

  const MODOS = {
    classico: { nome: 'Clássico', icone: '🏆', resumo: 'Acerte o máximo de cartas antes do tempo acabar.', tempos: [30, 45, 60, 90], tempo: 60, voltas: [1, 2, 3, 5], volta: 3, metas: [10, 20, 30, 50], meta: 20,
      regras: ['Cada acerto vale 1 ponto.', 'Infração: a equipe que está julgando ganha 1 ponto.', 'Pular (quando ligado) não muda o placar.'] },
    sobrevivencia: { nome: 'Sobrevivência', icone: '🛡️', resumo: 'Acerte em sequência. Um erro encerra a rodada.', tempos: [60, 90, 120], tempo: 90, voltas: [1, 2, 3, 5], volta: 3, metas: [5, 8, 10, 15], meta: 8,
      regras: ['O placar é a maior sequência feita em uma única rodada.', 'Infração ou desistência encerra a rodada na hora.', 'O tempo também encerra a rodada.', 'Empate: ganha quem somar mais acertos.'] },
    relampago: { nome: 'Relâmpago', icone: '⚡', resumo: 'Rodadas curtinhas e muita pressão.', tempos: [15, 20, 30], tempo: 20, voltas: [3, 5, 7], volta: 5, metas: [15, 25, 40], meta: 25,
      regras: ['Cada acerto vale 1 ponto.', 'A cada 3 acertos seguidos, +1 de bônus.', 'Infração tira 1 ponto de quem passa (o placar não fica abaixo de zero).', 'Pular é sempre permitido, mas quebra a sequência.'] },
    mimica: { nome: 'Mímica', icone: '🎭', resumo: 'Sem falar nada: só gestos para o time adivinhar.', tempos: [45, 60, 90], tempo: 60, voltas: [1, 2, 3, 5], volta: 3, metas: [8, 15, 25], meta: 15,
      regras: ['Quem passa não pode falar, cantarolar nem fazer sons: só gestos e expressões.', 'Não vale apontar para objetos nem escrever. A palavra principal é a única que aparece.', 'Falou ou fez som? É "Não pode!": a equipe que está julgando ganha 1 ponto.', 'Cada acerto vale 1 ponto. Pular só se estiver ligado.'] },
    festa: { nome: 'Festa', icone: '🎉', resumo: 'Uma regra maluca e uma surpresa a cada volta.', tempos: [30, 45], tempo: 45, voltas: [2, 3, 5], volta: 3, metas: [10, 20, 30], meta: 20,
      regras: ['Pontos como no Clássico.', 'Cada volta tem uma regra de festa e uma surpresa, iguais para todas as equipes.', 'Quebrou a regra da festa? É "Não pode!".'] }
  };

  /* Carta especial: vale só para a carta em que aparece. "estilo" = regra de como explicar. */
  const ESPECIAIS = {
    tres: { nome: 'Três palavras', icone: '3️⃣', texto: 'Cada dica pode ter no máximo 3 palavras.', estilo: true, fora: ['mimica'] },
    cantando: { nome: 'Explique cantando', icone: '🎤', texto: 'Dê todas as dicas cantando.', estilo: true, fora: ['mimica'] },
    historia: { nome: 'Conte uma história', icone: '📖', texto: 'Explique como se contasse uma história.', estilo: true, fora: ['mimica'] },
    semgestos: { nome: 'Sem gesticular', icone: '🙌', texto: 'Mãos para trás até esta carta acabar.', estilo: true, fora: ['mimica'] },
    dobro: { nome: 'Vale em dobro', icone: '✨', texto: 'Acertando, ganha 1 ponto extra.', fora: ['sobrevivencia'] },
    tempo: { nome: 'Tempo extra', icone: '⏰', texto: 'Acertando, ganha 10 segundos (uma vez por rodada).', fora: ['relampago'] }
  };
  /* Surpresa: dura uma volta inteira, então todas as equipes passam por ela. */
  const SURPRESAS = {
    bonus: { nome: 'Bônus da galera', icone: '🎁', texto: '3 acertos ou mais na rodada valem +2 no final.', fora: ['sobrevivencia'] },
    correria: { nome: 'Correria', icone: '🏃', texto: '25% menos tempo, mas cada acerto ganha +1.', fora: ['sobrevivencia', 'relampago'] },
    dificil: { nome: 'Modo cabeludo', icone: '🌶️', texto: 'Cartas difíceis (enquanto houver) e cada acerto ganha +1.', fora: ['sobrevivencia'] },
    desafio: { nome: 'Desafio surpresa', icone: '🎭', texto: '', estilo: true, fora: ['mimica'] },
    semgestos: { nome: 'Rodada sem gestos', icone: '🙌', texto: 'Mãos para trás a rodada inteira.', estilo: true, fora: ['mimica'] }
  };
  const DESAFIOS = ['Fale como narrador de futebol.', 'Fale como robô.', 'Fale bem baixinho.', 'Fale como apresentador de telejornal.', 'Comece cada dica com "Olha só".', 'Fale como vendedor de feira.', 'Fale como se contasse um segredo.', 'Termine cada dica com "né, minha filha?".', 'Fale em câmera lenta.'];

  const chave = w => String(w).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const sorteia = (a, r) => a[Math.floor(r() * a.length)];
  const mix = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const copia = o => JSON.parse(JSON.stringify(o));

  /* ---------- cartas ---------- */
  function pool(B, cfg) {
    const vistos = new Set();
    return B.palavras.filter(x => {
      if (!cfg.packs.includes(x.p) || !cfg.cats.includes(x.c)) return false;
      if (cfg.side !== 'AB' && !x.id.endsWith(cfg.side)) return false;
      if (cfg.kids ? (x.l !== 1 || x.p === 'extremo') : !cfg.levels.includes(x.l)) return false;
      const k = chave(x.w); if (vistos.has(k)) return false; vistos.add(k); return true;
    });
  }
  const disponiveis = (B, s) => pool(B, s.cfg).filter(x => !s.used[chave(x.w)]);

  /* Maneiras de aumentar um conjunto pequeno, cada uma com o ganho real. */
  function sugestoes(B, cfg) {
    const base = pool(B, cfg).length, op = [];
    const tenta = (texto, patch) => { const ganho = pool(B, Object.assign({}, cfg, patch)).length - base; if (ganho > 0) op.push({ texto, patch, ganho }); };
    if (cfg.side !== 'AB') tenta('Usar os dois lados das cartas', { side: 'AB' });
    if (!cfg.kids && cfg.levels.length < 3) tenta('Liberar todas as dificuldades', { levels: [1, 2, 3] });
    if (cfg.cats.length < B.categorias.length) tenta('Marcar todas as categorias', { cats: B.categorias.map(c => c.id) });
    const packs = B.pacotes.map(p => p.id).filter(id => !(cfg.kids && id === 'extremo'));
    if (packs.some(p => !cfg.packs.includes(p))) tenta('Ativar todos os pacotes', { packs });
    return op.sort((a, b) => b.ganho - a.ganho);
  }

  /* ---------- sala ---------- */
  const cfgPadrao = B => ({ game: 'classico', teamCount: 2, cats: B.categorias.map(c => c.id), packs: B.pacotes.map(p => p.id).filter(p => p !== 'extremo'), levels: [1, 2, 3], side: 'A', kids: false, time: 60, endType: 'rounds', rounds: 3, target: 20, skip: false, specials: false, surprises: false });

  function create(B, code, hostId, nome, kind = 'online', r = Math.random) {
    const n = mix(NOMES.slice(), r);
    const s = { schema: SCHEMA, v: 1, code, hostId, kind, phase: 'lobby', format: 'teams', cfg: cfgPadrao(B), players: [], uid: 0, teams: [{ name: n[0] }, { name: n[1] }], matchId: null, ev: null, evN: 0, react: null };
    limpar(s);
    if (kind !== 'local') addPlayer(s, hostId, nome, 0);
    return s;
  }
  function limpar(s) { Object.assign(s, { history: [], cur: null, used: {}, next: [], recent: {}, cycle: 1, plan: {}, active: 0, rot: [0, 0, 0, 0], jrot: [0, 0, 0, 0], passer: null, judge: null, card: null, seq: s.seq || 0, left: 0, endsAt: 0, paused: false, tiebreak: false, early: false, resumeTo: null, startedAt: 0, endedAt: 0, lastSpecial: false }); }
  function addPlayer(s, id, name, team) { s.players.push({ id, uid: ++s.uid, name, team, online: true, offset: 0 }); }
  const P = (s, id) => s.players.find(p => p.id === id);
  const doTime = (s, t) => s.players.filter(p => p.team === t);
  const emit = (s, type, data) => { s.ev = Object.assign({ n: ++s.evN, type }, data); };

  function formato(s) { if (s.kind === 'local') return 'teams'; const n = s.players.length; return n >= 4 ? 'teams' : n === 3 ? 'trio' : 'duo'; }
  function problem(s, B) {
    if (s.kind !== 'local') {
      if (s.players.length < 2) return 'Chame pelo menos mais 1 pessoa.';
      if (formato(s) === 'teams' && s.teams.some((_, t) => doTime(s, t).length < 2)) return `Cada equipe precisa de pelo menos 2 pessoas (${s.teams.length * 2} no total).`;
    }
    if (!s.cfg.packs.length) return 'Ative pelo menos um pacote.';
    if (!s.cfg.cats.length) return 'Escolha pelo menos uma categoria.';
    if (!pool(B, s.cfg).length) return 'Nenhuma carta combina com esses filtros.';
    return null;
  }

  /* ---------- placar (sempre calculado a partir do registro das rodadas) ---------- */
  function unidades(s) {
    if (s.format === 'teams') return s.teams.map((t, i) => ({ key: 't' + i, name: t.name, members: doTime(s, i).map(p => p.name), offset: 0 }));
    return (s.format === 'duo' ? s.players.slice(0, 2) : s.players).map(p => ({ key: 'p' + p.uid, name: p.name, members: [p.name], offset: p.offset }));
  }
  const bonusDaVez = (turn) => turn.done && turn.surprise === 'bonus' && turn.log.filter(e => e.res === 'hit').length >= 3 ? 2 : 0;

  function placar(s, turnos) {
    turnos = turnos || s.history.concat(s.cur ? [s.cur] : []);
    const T = {};
    const get = k => T[k] || (T[k] = { score: 0, hits: 0, fouls: 0, skips: 0, best: 0, turns: 0 });
    unidades(s).forEach(u => get(u.key));
    for (const t of turnos) {
      const dono = get(t.unit); if (t.done) dono.turns++;
      let seq = 0, melhor = 0;
      for (const e of t.log) {
        if (e.res === 'hit') { seq++; melhor = Math.max(melhor, seq); get(e.credit || t.unit).hits++; }
        else { seq = 0; if (e.res === 'foul') dono.fouls++; else dono.skips++; }
        for (const k in e.pts) get(k).score = Math.max(0, get(k).score + e.pts[k]);
      }
      dono.best = Math.max(dono.best, melhor);
      if (s.cfg.game === 'sobrevivencia') dono.score = Math.max(dono.score, melhor);
      else dono.score += bonusDaVez(t);
    }
    return T;
  }
  function sequencia(log) { let n = 0; for (let i = log.length - 1; i >= 0 && log[i].res === 'hit'; i--) n++; return n; }

  function linhaDoTempo(s) {
    return s.history.map((t, i) => {
      const ate = placar(s, s.history.slice(0, i + 1));
      return { n: i + 1, unit: t.unit, passer: t.passer, hits: t.log.filter(e => e.res === 'hit').length, fouls: t.log.filter(e => e.res === 'foul').length, skips: t.log.filter(e => e.res === 'skip').length, surprise: t.surprise, scores: Object.fromEntries(unidades(s).map(u => [u.key, (ate[u.key] || {}).score || 0])) };
    });
  }

  function lideres(s) {
    const T = placar(s), us = unidades(s);
    const nota = u => [T[u.key].score, s.cfg.game === 'sobrevivencia' ? T[u.key].hits : 0];
    const ord = us.slice().sort((a, b) => nota(b)[0] - nota(a)[0] || nota(b)[1] - nota(a)[1]);
    return ord.filter(u => nota(u)[0] === nota(ord[0])[0] && nota(u)[1] === nota(ord[0])[1]);
  }
  function acabou(s) {
    const T = placar(s), us = unidades(s);
    const vezes = us.map(u => T[u.key].turns + u.offset), min = Math.min(...vezes);
    if (s.format === 'duo') return min >= s.cfg.rounds;
    if (min !== Math.max(...vezes)) return false;
    const chegou = s.cfg.endType === 'rounds' ? min >= s.cfg.rounds : Math.max(...us.map(u => T[u.key].score)) >= s.cfg.target;
    if (!chegou) return false;
    if (lideres(s).length > 1) { s.tiebreak = true; return false; }
    return true;
  }

  /* Resumo imutável da partida, usado no resultado, histórico, ranking e conquistas. */
  function registro(s) {
    const T = placar(s, s.history), us = unidades(s);
    const cartas = s.history.flatMap(t => t.log.map(e => ({ w: e.card.w, c: e.card.c, res: e.res, unit: t.unit, passer: t.passer, esp: e.card.esp || null })));
    const winners = s.format === 'duo' || !s.history.length ? [] : lideres(s).map(u => u.name);
    return {
      id: s.matchId, date: s.endedAt, game: s.cfg.game, format: s.format, kind: s.kind, early: s.early, cycles: s.cycle,
      units: us.map(u => Object.assign({ key: u.key, name: u.name, members: u.members }, T[u.key])),
      winners, packs: s.cfg.packs.slice(), cats: [...new Set(cartas.map(c => c.c))], cards: cartas,
      best: Math.max(0, ...us.map(u => T[u.key].best)), duration: Math.max(0, s.endedAt - s.startedAt), timeline: linhaDoTempo(s)
    };
  }

  /* ---------- andamento ---------- */
  const escolher = (lista, i) => { for (let k = 0; k < lista.length; k++) { const p = lista[(i + k) % lista.length]; if (p.online) return p; } return lista[i % lista.length] || null; };

  function planoDaVolta(s, B, volta, r) {
    if (s.plan[volta]) return s.plan[volta];
    const c = s.cfg, festa = c.game === 'festa';
    const plano = { surprise: null, desafio: null, regra: festa ? sorteia(DESAFIOS, r) : null };
    if (festa || (c.surprises && volta > 0 && r() < .45)) {
      const temDificil = !c.kids && disponiveis(B, s).some(x => x.l === 3);
      const op = Object.keys(SURPRESAS).filter(k => !(SURPRESAS[k].fora || []).includes(c.game) && !(k === 'dificil' && !temDificil) && !(festa && k === 'desafio'));
      plano.surprise = sorteia(op, r);
      if (plano.surprise === 'desafio') plano.desafio = sorteia(DESAFIOS, r);
    }
    return (s.plan[volta] = plano);
  }

  function prepare(s, B, r) {
    s.phase = 'ready'; s.card = null; s.paused = false; s.resumeTo = null;
    const us = unidades(s);
    if (s.format === 'teams') {
      const a = s.active, o = (a + 1) % s.teams.length;
      const p = escolher(doTime(s, a), s.rot[a]), j = escolher(doTime(s, o), s.jrot[o]);
      s.passer = p ? p.id : null; s.judge = j ? j.id : null;
    } else {
      const T = placar(s), vezes = u => T[u.key].turns + u.offset, min = Math.min(...us.map(vezes));
      const cand = us.filter(u => vezes(u) === min).map(u => s.players.find(p => 'p' + p.uid === u.key));
      s.passer = (cand.find(p => p.online) || cand[0]).id; s.judge = null;
    }
    montarVez(s, B, r);
  }
  function montarVez(s, B, r) {
    const p = P(s, s.passer), unit = s.format === 'teams' ? 't' + s.active : 'p' + p.uid;
    const T = placar(s, s.history), u = unidades(s).find(x => x.key === unit);
    const volta = (T[unit] ? T[unit].turns : 0) + (u ? u.offset : 0), plano = planoDaVolta(s, B, volta, r);
    const base = s.cfg.time, limite = plano.surprise === 'correria' ? Math.round(base * .75) : base;
    s.cur = { unit, passer: p ? p.name : s.teams[s.active].name, passerUid: p ? p.uid : 0, volta, log: [], done: false, surprise: plano.surprise, desafio: plano.desafio, regra: plano.regra, limit: limite * 1000, leftAtEnd: 0, tempoUsed: false, end: null };
    s.lastSpecial = true; /* a primeira carta da rodada nunca é especial */
  }

  function especialPara(s, r) {
    const c = s.cfg;
    if (!c.specials || s.lastSpecial || r() >= (c.game === 'festa' ? .25 : .18)) { s.lastSpecial = false; return null; }
    const estiloNaVolta = !!s.cur.regra || !!(s.cur.surprise && SURPRESAS[s.cur.surprise].estilo);
    const op = Object.keys(ESPECIAIS).filter(k => !(ESPECIAIS[k].fora || []).includes(c.game) && !(estiloNaVolta && ESPECIAIS[k].estilo) && !(k === 'tempo' && s.cur.tempoUsed));
    s.lastSpecial = !!op.length;
    return op.length ? sorteia(op, r) : null;
  }

  /* Sorteio sem reposição. Devolve false quando não há mais carta inédita. */
  function draw(s, B, r) {
    let carta = s.next.shift(); /* carta já vista que voltou para a fila por um "desfazer" */
    if (!carta) {
      let c = disponiveis(B, s);
      if (!c.length) { s.card = null; return false; }
      const ineditas = c.filter(x => !s.recent[chave(x.w)]); if (ineditas.length) c = ineditas; /* evita repetir partidas anteriores */
      if (s.cur.surprise === 'dificil') { const d = c.filter(x => x.l === 3); if (d.length) c = d; }
      const x = sorteia(c, r);
      s.used[chave(x.w)] = 1;
      carta = { id: x.id, w: x.w, f: x.f, c: x.c, p: x.p, l: x.l, esp: especialPara(s, r) };
    }
    s.card = carta; s.seq++;
    return true;
  }

  function esgotou(s, now, para) {
    if (para === 'turn') s.left = Math.max(0, s.endsAt - now);
    s.phase = 'exhausted'; s.resumeTo = para; s.paused = false; s.card = null; emit(s, 'exhausted');
  }
  function finishTurn(s, motivo, now) {
    s.cur.leftAtEnd = motivo === 'tempo' ? 0 : Math.max(0, (s.paused ? s.left : s.endsAt - now));
    s.cur.done = true; s.cur.end = motivo; s.phase = 'summary'; s.card = null; s.paused = false; s.left = 0;
    emit(s, motivo === 'tempo' ? 'timeup' : 'out');
  }
  function guardarVez(s) {
    if (!s.cur || !(s.cur.done || s.cur.log.length)) { s.cur = null; return; }
    s.cur.done = true; s.history.push(s.cur);
    if (s.format === 'teams') { const a = +s.cur.unit.slice(1); s.rot[a]++; s.jrot[(a + 1) % s.teams.length]++; }
    s.cur = null;
  }
  function encerrar(s, now, antes) { guardarVez(s); s.early = antes; s.endedAt = now; s.phase = 'end'; s.card = null; s.resumeTo = null; emit(s, 'end'); }

  function iniciar(s, B, a, now, r) {
    const recent = {}; (Array.isArray(a.recent) ? a.recent : []).forEach(k => recent[k] = 1);
    limpar(s); s.recent = recent; s.format = formato(s); s.startedAt = now;
    s.matchId = now.toString(36) + '-' + Math.floor(r() * 1e9).toString(36);
    s.players.forEach(p => p.offset = 0);
    prepare(s, B, r);
  }

  function ajustarCfg(s, B, patch) {
    const c = s.cfg, ok = {};
    const ids = (v, lista) => Array.isArray(v) ? [...new Set(v.filter(x => lista.includes(x)))] : null;
    for (const [k, v] of Object.entries(patch || {})) {
      if (k === 'cats') ok.cats = ids(v, B.categorias.map(x => x.id)) || c.cats;
      else if (k === 'packs') ok.packs = ids(v, B.pacotes.map(x => x.id)) || c.packs;
      else if (k === 'levels') { const l = ids(v, [1, 2, 3]); if (l && l.length) ok.levels = l.sort(); }
      else if (k === 'game' && MODOS[v]) ok.game = v;
      else if (k === 'side' && ['A', 'B', 'AB'].includes(v)) ok.side = v;
      else if (k === 'endType' && ['rounds', 'target'].includes(v)) ok.endType = v;
      else if (['kids', 'skip', 'specials', 'surprises'].includes(k)) ok[k] = !!v;
      else if (['time', 'rounds', 'target'].includes(k) && Number.isInteger(v)) ok[k] = Math.min(k === 'time' ? 300 : 200, Math.max(k === 'time' ? 10 : 1, v));
      else if (k === 'teamCount' && [2, 3, 4].includes(v)) ok.teamCount = v;
    }
    const mudouModo = ok.game && ok.game !== c.game;
    Object.assign(c, ok);
    if (mudouModo) { const m = MODOS[c.game]; c.time = m.tempo; c.rounds = m.volta; c.target = m.meta; }
    if (c.kids) c.packs = c.packs.filter(p => p !== 'extremo');
    while (s.teams.length < c.teamCount) s.teams.push({ name: NOMES.find(n => !s.teams.some(t => t.name === n)) });
    if (s.teams.length > c.teamCount) { s.teams.length = c.teamCount; s.players.forEach((p, i) => { if (p.team >= c.teamCount) p.team = i % c.teamCount; }); }
  }
  const menorTime = s => s.teams.map((_, t) => t).sort((a, b) => doTime(s, a).length - doTime(s, b).length)[0];
  const nomeLivre = (lista, nome) => { let n = nome, i = 2; while (lista.some(x => chave(x) === chave(n))) n = nome + ' ' + i++; return n; };
  const limpaNome = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

  /* Aplica uma ação. Devolve true quando o estado mudou. */
  function act(s, a, B, now, r = Math.random) {
    const host = a.from === s.hostId, local = s.kind === 'local';
    if (a.type === 'join') {
      if (local) return false;
      const me = P(s, a.from), name = limpaNome(a.name, 14);
      if (me) { const era = me.online; me.online = true; return !era; }
      if (!name) return false;
      const antigo = s.players.find(p => !p.online && chave(p.name) === chave(name));
      if (antigo) { for (const k of ['passer', 'judge']) if (s[k] === antigo.id) s[k] = a.from; antigo.id = a.from; antigo.online = true; return true; }
      if (s.players.length >= 20) return false;
      const nm = nomeLivre(s.players.map(p => p.name), name);
      addPlayer(s, a.from, nm, menorTime(s));
      if (s.phase !== 'lobby' && s.format !== 'teams') { const T = placar(s); s.players[s.players.length - 1].offset = Math.min(...unidades(s).slice(0, -1).map(u => T[u.key].turns + u.offset)); }
      emit(s, 'join', { name: nm }); return true;
    }
    if (!host && !P(s, a.from)) return false;
    const noJogo = s.phase === 'turn' && !s.paused && now < s.endsAt && a.seq === s.seq;
    const ehPassador = local ? host : a.from === s.passer;
    const emSala = s.phase === 'lobby';
    switch (a.type) {
      case 'cfg': if (!host || !emSala) return false; ajustarCfg(s, B, a.patch); return true;
      case 'team': { const p = P(s, a.id || a.from); if (!emSala || !p || (!host && p.id !== a.from) || !(a.t >= 0 && a.t < s.teams.length)) return false; p.team = a.t; return true; }
      case 'addp': { const name = limpaNome(a.name, 14); if (!host || !local || !emSala || !name || s.players.length >= 20 || !s.teams[a.t]) return false; addPlayer(s, 'l' + (s.uid + 1), nomeLivre(s.players.map(p => p.name), name), a.t); return true; }
      case 'teamname': { const name = limpaNome(a.name, 22); if (!host || !emSala || !name || !s.teams[a.t] || s.teams.some((t, i) => i !== a.t && chave(t.name) === chave(name))) return false; s.teams[a.t].name = name; return true; }
      case 'shuffle': if (!host || !emSala) return false; mix(s.players.slice(), r).forEach((p, i) => p.team = i % s.teams.length); return true;
      case 'names': { if (!host || !emSala) return false; const n = mix(NOMES.slice(), r); s.teams.forEach((t, i) => t.name = n[i]); return true; }
      case 'kick': {
        if (!host || a.id === s.hostId || !P(s, a.id)) return false;
        s.players = s.players.filter(p => p.id !== a.id);
        if (['ready', 'turn'].includes(s.phase) && (a.id === s.passer || a.id === s.judge)) {
          if (s.phase === 'ready') prepare(s, B, r); else if (a.id === s.judge) { const o = (s.active + 1) % s.teams.length, j = escolher(doTime(s, o), s.jrot[o]); s.judge = j ? j.id : null; } else finishTurn(s, 'manual', now);
        }
        return true;
      }
      case 'start': if (!host || !(emSala || s.phase === 'end') || problem(s, B)) return false; iniciar(s, B, a, now, r); return true;
      case 'swap': {
        if (!host || s.phase !== 'ready') return false;
        if (s.format === 'teams') { const t = s.active, lista = doTime(s, t); if (lista.length < 2) return false; s.rot[t]++; const p = escolher(lista, s.rot[t]); s.passer = p.id; }
        else { const i = s.players.findIndex(p => p.id === s.passer), n = s.format === 'duo' ? 2 : s.players.length; s.passer = s.players[(i + 1) % n].id; }
        montarVez(s, B, r); return true;
      }
      case 'begin': {
        if (s.phase !== 'ready' || !(ehPassador || host)) return false;
        s.left = s.cur.limit;
        if (!draw(s, B, r)) { esgotou(s, now, 'ready'); return true; }
        s.phase = 'turn'; s.endsAt = now + s.cur.limit; emit(s, 'begin'); return true;
      }
      case 'hit': case 'foul': case 'skip': {
        if (!noJogo) return false;
        const c = s.cfg, sobrev = c.game === 'sobrevivencia', unit = s.cur.unit, e = { res: a.type, card: s.card, pts: {} };
        if (a.type === 'hit') {
          if (!ehPassador) return false;
          let alvo = unit;
          if (s.format === 'trio' && !sobrev) { const q = P(s, a.who); if (!q || q.id === s.passer) return false; alvo = 'p' + q.uid; e.credit = alvo; }
          const seq = sequencia(s.cur.log) + 1;
          let v = 1 + (s.card.esp === 'dobro' ? 1 : 0) + (['correria', 'dificil'].includes(s.cur.surprise) ? 1 : 0) + (c.game === 'relampago' && seq % 3 === 0 ? 1 : 0);
          if (!sobrev && s.format !== 'duo') e.pts[alvo] = v;
          if (s.card.esp === 'tempo' && !s.cur.tempoUsed) { s.cur.tempoUsed = true; e.extra = 10000; s.endsAt += e.extra; }
        } else if (a.type === 'foul') {
          const quem = local ? host : s.format === 'teams' ? a.from === s.judge : ehPassador;
          if (!quem) return false;
          if (c.game === 'relampago' && s.format !== 'duo') { const T = placar(s); if (T[unit].score > 0) e.pts[unit] = -1; }
          else if (!sobrev && s.format === 'teams') e.pts['t' + ((s.active + 1) % s.teams.length)] = 1;
        } else if (!ehPassador || !(c.skip || c.game === 'relampago' || sobrev)) return false;
        s.cur.log.push(e);
        emit(s, a.type, { streak: sequencia(s.cur.log), extra: e.extra || 0 });
        if (sobrev && a.type !== 'hit') finishTurn(s, 'erro', now);
        else if (!draw(s, B, r)) esgotou(s, now, 'turn');
        return true;
      }
      case 'undo': {
        const aberto = s.phase === 'turn' || (s.phase === 'exhausted' && s.resumeTo === 'turn');
        if (!host || !s.cur || !s.cur.log.length || !(aberto || s.phase === 'summary')) return false;
        const estavaEm = s.phase, ultimo = s.cur.log[s.cur.log.length - 1];
        const reabre = estavaEm === 'summary' && s.cur.end === 'erro' && s.cur.leftAtEnd > 0;
        s.cur.log.pop();
        if (ultimo.extra) { s.cur.tempoUsed = false; if (estavaEm === 'turn') { if (s.paused) s.left = Math.max(1000, s.left - ultimo.extra); else s.endsAt -= ultimo.extra; } else if (estavaEm === 'exhausted') s.left = Math.max(1000, s.left - ultimo.extra); }
        if (aberto || reabre) {
          if (s.card) s.next.unshift(s.card);
          s.card = ultimo.card; s.seq++;
          if (reabre) { s.cur.done = false; s.cur.end = null; s.left = s.cur.leftAtEnd; }
          if (reabre || estavaEm === 'exhausted') { s.phase = 'turn'; s.paused = true; s.resumeTo = null; }
        } /* rodada já encerrada: só estorna o ponto; a carta continua usada */
        emit(s, 'undo'); return true;
      }
      case 'pause': if (!host || s.phase !== 'turn' || s.paused) return false; s.paused = true; s.left = Math.max(0, s.endsAt - now); return true;
      case 'resume': if (!host || s.phase !== 'turn' || !s.paused) return false; s.paused = false; s.endsAt = now + s.left; return true;
      case 'next': {
        if (!host || s.phase !== 'summary') return false;
        guardarVez(s);
        if (acabou(s)) { s.endedAt = now; s.phase = 'end'; emit(s, 'end'); }
        else { if (s.format === 'teams') s.active = (s.active + 1) % s.teams.length; prepare(s, B, r); }
        return true;
      }
      case 'newcycle': {
        if (!host || s.phase !== 'exhausted') return false;
        const vista = s.cur && s.cur.log.length ? s.cur.log[s.cur.log.length - 1].card : null;
        s.used = {}; s.recent = {}; s.next = []; s.cycle++;
        if (vista && pool(B, s.cfg).length > 1) s.used[chave(vista.w)] = 1; /* a última vista não volta de cara */
        if (s.resumeTo === 'turn') { draw(s, B, r); s.phase = 'turn'; s.paused = true; } else s.phase = 'ready';
        s.resumeTo = null; emit(s, 'newcycle'); return true;
      }
      case 'finish': if (!host || emSala || s.phase === 'end') return false; encerrar(s, now, true); return true;
      case 'lobby': if (!host) return false; limpar(s); s.phase = 'lobby'; s.matchId = null; return true;
      case 'react': { const p = P(s, a.from); if (!p || !REACOES.includes(a.e)) return false; s.react = { n: (s.react ? s.react.n : 0) + 1, e: a.e, name: p.name }; return true; }
    }
    return false;
  }

  function tick(s, now) { if (s.phase === 'turn' && !s.paused && now >= s.endsAt) { finishTurn(s, 'tempo', now); return true; } return false; }

  /* ---------- salvamento ---------- */
  function paraSalvar(s, now) { const c = copia(s); if (c.phase === 'turn' && !c.paused) { c.left = Math.max(0, s.endsAt - now); c.paused = true; } c.savedAt = now; return c; }
  function recuperar(dados) {
    if (!dados || dados.schema !== SCHEMA || !dados.cfg || !Array.isArray(dados.history) || !dados.used) return null;
    const s = copia(dados); s.ev = null; s.react = null;
    if (s.phase === 'turn') { s.paused = true; s.endsAt = 0; }
    return s;
  }

  /* O que os outros aparelhos recebem: sem a lista interna de cartas usadas. */
  function publico(s, B, now) {
    const { used, next, recent, plan, ...p } = s;
    const c = copia(p);
    c.left = s.phase === 'turn' && !s.paused ? Math.max(0, s.endsAt - now) : s.left;
    c.total = pool(B, s.cfg).length; c.restam = disponiveis(B, s).length + s.next.length;
    c.problem = problem(s, B); c.formatoSala = formato(s);
    return c;
  }

  const api = { SCHEMA, MODOS, ESPECIAIS, SURPRESAS, DESAFIOS, REACOES, REGRA, chave, pool, disponiveis, sugestoes, cfgPadrao, create, act, tick, problem, formato, unidades, placar, sequencia, linhaDoTempo, lideres, registro, paraSalvar, recuperar, publico };
  if (typeof module !== 'undefined') module.exports = api; else root.Jogo = api;
})(this);
