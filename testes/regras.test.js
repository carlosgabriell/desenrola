const test = require('node:test'), assert = require('node:assert/strict');
const J = require('../src/jogo.js'), B = require('../src/cartas.js'), P = require('../src/progresso.js');

let now = 1e6, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const A = (s, from, type, x = {}) => J.act(s, Object.assign({ from, type, seq: s.seq }, x), B, now, rnd);
function local(cfg = {}, extra) {
  const s = J.create(B, 'LOCAL', 'local', null, 'local', rnd);
  assert.ok(A(s, 'local', 'cfg', { patch: cfg })); if (cfg.time || cfg.rounds || cfg.target) A(s, 'local', 'cfg', { patch: cfg });
  if (extra) extra(s);
  assert.ok(A(s, 'local', 'start')); return s;
}
function online(n, cfg = {}) {
  const s = J.create(B, 'ABCD', 'p0', 'P0', 'online', rnd);
  for (let i = 1; i < n; i++) A(s, 'p' + i, 'join', { name: 'P' + i });
  A(s, 'p0', 'cfg', { patch: cfg }); return s;
}
const fimDoTempo = s => { now += 400000; assert.ok(J.tick(s, now)); };
function rodada(s, hits, vistas) {
  assert.ok(A(s, s.hostId, 'begin')); assert.equal(s.phase, 'turn');
  for (let i = 0; i < hits; i++) { vistas && vistas.push(s.card.w); const who = s.format === 'trio' ? s.players.find(p => p.id !== s.passer).id : undefined; assert.ok(A(s, s.passer || s.hostId, 'hit', { who })); }
  vistas && vistas.push(s.card.w); fimDoTempo(s);
}
const pontos = s => J.unidades(s).map(u => J.placar(s)[u.key].score);
const unicas = v => new Set(v.map(J.chave)).size === v.length;

test('banco: IDs únicos, sem palavra repetida, 5 proibidas e toda categoria com 25+ palavras', () => {
  assert.equal(new Set(B.palavras.map(x => x.id)).size, B.palavras.length);
  assert.ok(unicas(B.palavras.map(x => x.w)));
  assert.ok(B.palavras.every(x => x.f.length === 5 && [1, 2, 3].includes(x.l)));
  for (const c of B.categorias) assert.ok(B.palavras.filter(x => x.c === c.id).length >= 25, c.id);
});
test('banco: 320 originais (50 + 9 x 30) e 50 a mais no Clássico', () => {
  const n = p => B.palavras.filter(x => x.p === p).length / 2;
  const nove = ['bichos', 'comidas', 'brasil', 'telas', 'musica', 'geek', 'retro', 'futebol', 'extremo'];
  nove.forEach(p => assert.equal(n(p), 30, p)); assert.equal(n('classico'), 100);
  assert.equal(50 + 9 * 30, 320); assert.equal(n('classico') + nove.reduce((a, p) => a + n(p), 0), 370);
});

test('1 e 2. carta sorteada não volta, nem com troca de equipe (30 partidas aleatórias)', () => {
  for (let k = 0; k < 30; k++) {
    const s = local({ rounds: 5, teamCount: 2 + k % 3, side: ['A', 'B', 'AB'][k % 3] }), vistas = [];
    while (s.phase !== 'end' && vistas.length < 250) { rodada(s, 1 + Math.floor(rnd() * 8), vistas); A(s, 'local', 'next'); }
    assert.ok(unicas(vistas), 'repetiu na partida ' + k);
  }
});
test('3. filtros de pacote, categoria, dificuldade, lado e crianças são respeitados até o fim', () => {
  for (const cfg of [{ packs: ['classico', 'bichos'], levels: [2] }, { cats: ['animais', 'lugares'], side: 'AB' }, { kids: true, side: 'B' }, { levels: [1, 3], side: 'AB', packs: ['gente', 'telas'] }]) {
    const s = local(cfg), ok = new Set(J.pool(B, s.cfg).map(x => x.id)); assert.ok(ok.size);
    A(s, 'local', 'begin'); const vistas = [];
    while (s.phase === 'turn') { assert.ok(ok.has(s.card.id)); const x = B.palavras.find(p => p.id === s.card.id); if (s.cfg.kids) assert.ok(x.l === 1 && x.p !== 'extremo'); vistas.push(x.w); A(s, 'local', 'hit'); }
    assert.equal(vistas.length, ok.size);
  }
});
test('4. nova partida começa um baralho novo', () => {
  const s = local(); rodada(s, 5); assert.ok(Object.keys(s.used).length >= 6);
  A(s, 'local', 'finish'); const id = s.matchId; now += 1; assert.ok(A(s, 'local', 'start'));
  assert.deepEqual(s.used, {}); assert.notEqual(s.matchId, id); assert.equal(s.history.length, 0);
  assert.equal(J.publico(s, B, now).restam, J.pool(B, s.cfg).length);
});
test('4b. partida nova prioriza palavras que não saíram nas anteriores', () => {
  const s = J.create(B, 'L', 'local', null, 'local', rnd); A(s, 'local', 'cfg', { patch: { packs: ['bichos'], side: 'AB' } });
  const todas = J.pool(B, s.cfg).map(x => J.chave(x.w)), recentes = todas.slice(0, 40);
  A(s, 'local', 'start', { recent: recentes }); A(s, 'local', 'begin');
  for (let i = 0; i < 20; i++) { assert.ok(!recentes.includes(J.chave(s.card.w))); A(s, 'local', 'hit'); }
});
test('5. os dois lados (e registros duplicados) não repetem a mesma palavra', () => {
  const dup = { categorias: B.categorias, pacotes: B.pacotes, palavras: B.palavras.concat([{ id: 'classico-999-A', w: 'ZÉBRA', f: ['a', 'b', 'c', 'd', 'e'], l: 1, p: 'classico', c: 'animais' }]) };
  const cfg = Object.assign(J.cfgPadrao(dup), { side: 'AB' }), w = J.pool(dup, cfg).map(x => J.chave(x.w));
  assert.equal(new Set(w).size, w.length);
});
test('6. recuperar a partida mantém cartas usadas, pontos e tempo, sem duplicar', () => {
  const s = local({ rounds: 2 }), vistas = []; rodada(s, 4, vistas); A(s, 'local', 'next');
  A(s, 'local', 'begin'); vistas.push(s.card.w); A(s, 'local', 'hit'); vistas.push(s.card.w); now += 20000;
  const texto = JSON.stringify(J.paraSalvar(s, now)); now += 999999;
  const r = J.recuperar(JSON.parse(texto));
  assert.equal(r.phase, 'turn'); assert.ok(r.paused); assert.equal(r.left, 40000); assert.deepEqual(r.used, s.used); assert.deepEqual(pontos(r), pontos(s)); assert.equal(r.card.id, s.card.id);
  assert.ok(!J.tick(r, now), 'tempo parado não acaba sozinho'); assert.ok(!A(r, 'local', 'hit'), 'pausado não pontua');
  A(r, 'local', 'resume'); A(r, 'local', 'hit'); vistas.push(r.card.w);
  while (r.phase === 'turn' && vistas.length < 60) { A(r, 'local', 'hit'); vistas.push(r.card.w); }
  assert.ok(unicas(vistas));
  assert.equal(J.recuperar({ schema: 1 }), null);
});
test('7. baralho esgotado avisa, não reembaralha sozinho e permite novo ciclo', () => {
  const s = local({ packs: ['games'], side: 'A' }), total = J.pool(B, s.cfg).length, vistas = [];
  assert.equal(total, 10); A(s, 'local', 'begin');
  while (s.phase === 'turn') { vistas.push(s.card.w); now += 100; A(s, 'local', 'hit'); }
  assert.equal(s.phase, 'exhausted'); assert.equal(vistas.length, 10); assert.ok(unicas(vistas)); assert.equal(s.card, null);
  assert.ok(!A(s, 'local', 'hit')); now += 99999; assert.ok(!J.tick(s, now), 'relógio parado no aviso');
  const antes = pontos(s); assert.ok(A(s, 'local', 'newcycle')); assert.equal(s.cycle, 2); assert.equal(s.phase, 'turn'); assert.ok(s.paused); assert.equal(s.left, 59000); assert.deepEqual(pontos(s), antes);
  assert.notEqual(s.card.w, vistas[9]);
  const t = local({ packs: ['games'] }); rodada(t, 9); A(t, 'local', 'next'); A(t, 'local', 'begin'); assert.equal(t.phase, 'exhausted'); A(t, 'local', 'newcycle'); assert.equal(t.phase, 'ready');
});
test('sugestões para ampliar mostram ganho real', () => {
  const cfg = Object.assign(J.cfgPadrao(B), { packs: ['games'], levels: [1] });
  const s = J.sugestoes(B, cfg); assert.ok(s.length >= 2);
  for (const o of s) assert.equal(J.pool(B, Object.assign({}, cfg, o.patch)).length, J.pool(B, cfg).length + o.ganho);
});
test('desfazer não devolve carta ao sorteio nem perde carta', () => {
  const s = local(), vistas = []; A(s, 'local', 'begin'); const c1 = s.card.id; A(s, 'local', 'hit'); const c2 = s.card.id;
  A(s, 'local', 'undo'); assert.equal(s.card.id, c1); assert.deepEqual(pontos(s), [0, 0]);
  A(s, 'local', 'hit'); assert.equal(s.card.id, c2);
  for (let i = 0; i < 40; i++) { vistas.push(s.card.id); A(s, 'local', 'hit'); } assert.equal(new Set(vistas.concat(c1)).size, 41);
  fimDoTempo(s); const p = pontos(s)[0]; A(s, 'local', 'undo'); assert.equal(pontos(s)[0], p - 1); assert.equal(s.phase, 'summary');
});

test('pontuação clássica, juiz, toque repetido e tempo esgotado', () => {
  const s = online(4, { rounds: 1 }); A(s, 'p0', 'start'); A(s, s.passer, 'begin');
  const seq = s.seq; assert.ok(A(s, s.judge, 'foul')); assert.ok(!J.act(s, { from: s.judge, type: 'foul', seq }, B, now, rnd));
  assert.deepEqual(pontos(s), [0, 1]); assert.ok(!A(s, s.passer, 'foul')); assert.ok(!A(s, s.judge, 'hit')); assert.ok(!A(s, s.passer, 'skip'));
  assert.ok(A(s, s.passer, 'hit')); assert.deepEqual(pontos(s), [1, 1]);
  now = s.endsAt; assert.ok(!A(s, s.passer, 'hit'));
});
test('3 e 4 equipes alternam; infração pontua a equipe que julga; mesmo nº de rodadas', () => {
  const s = local({ teamCount: 4, rounds: 2 }), ordem = [];
  while (s.phase !== 'end') { ordem.push(s.active); A(s, 'local', 'begin'); if (s.active === 3) A(s, 'local', 'foul'); for (let i = 0; i < s.active; i++) A(s, 'local', 'hit'); fimDoTempo(s); A(s, 'local', 'next'); }
  assert.deepEqual(ordem, [0, 1, 2, 3, 0, 1, 2, 3]); assert.deepEqual(pontos(s), [2, 2, 4, 6]);
  assert.deepEqual(J.registro(s).winners, [s.teams[3].name]);
});
test('meta de pontos espera a volta fechar; empate leva a desempate', () => {
  const s = local({ endType: 'target', target: 2 }); rodada(s, 3); A(s, 'local', 'next'); assert.equal(s.phase, 'ready');
  rodada(s, 3); A(s, 'local', 'next'); assert.equal(s.phase, 'ready'); assert.ok(s.tiebreak);
  rodada(s, 1); A(s, 'local', 'next'); rodada(s, 0); A(s, 'local', 'next'); assert.equal(s.phase, 'end');
});
test('Sobrevivência: erro encerra, vale a melhor sequência e desfazer reabre a rodada', () => {
  const s = local({ game: 'sobrevivencia', rounds: 2 }); assert.equal(s.cfg.time, 90);
  A(s, 'local', 'begin'); for (let i = 0; i < 3; i++) A(s, 'local', 'hit'); now += 5000; A(s, 'local', 'foul');
  assert.equal(s.phase, 'summary'); assert.equal(s.cur.end, 'erro'); assert.deepEqual(pontos(s), [3, 0]);
  const usadas = Object.keys(s.used).length; A(s, 'local', 'undo'); assert.equal(s.phase, 'turn'); assert.ok(s.paused); assert.equal(s.left, 85000); assert.equal(Object.keys(s.used).length, usadas);
  A(s, 'local', 'resume'); A(s, 'local', 'skip'); assert.equal(s.phase, 'summary'); A(s, 'local', 'next');
  rodada(s, 4); A(s, 'local', 'next'); rodada(s, 2); A(s, 'local', 'next'); rodada(s, 1); A(s, 'local', 'next');
  assert.equal(s.phase, 'end'); assert.deepEqual(pontos(s), [3, 4]); assert.equal(J.registro(s).units[0].hits, 5);
});
test('Relâmpago: bônus a cada 3 seguidos, infração tira ponto sem negativar', () => {
  const s = local({ game: 'relampago' }); assert.equal(s.cfg.time, 20); A(s, 'local', 'begin');
  A(s, 'local', 'foul'); assert.deepEqual(pontos(s), [0, 0]);
  for (let i = 0; i < 6; i++) A(s, 'local', 'hit'); assert.equal(pontos(s)[0], 8);
  assert.ok(A(s, 'local', 'skip')); A(s, 'local', 'foul'); assert.deepEqual(pontos(s), [7, 0]);
});
test('Festa: regra e surpresa em toda volta, iguais para as duas equipes', () => {
  for (let k = 0; k < 40; k++) {
    const s = local({ game: 'festa', rounds: 3 }); const visto = {};
    while (s.phase !== 'end') {
      const c = s.cur; assert.ok(c.regra && c.surprise && c.surprise !== 'desafio');
      const sig = c.regra + c.surprise + c.limit; if (visto[c.volta]) assert.equal(sig, visto[c.volta]); else visto[c.volta] = sig;
      rodada(s, 2); A(s, 'local', 'next'); if (s.tiebreak && s.history.length > 6) break;
    }
  }
});
test('cartas especiais: nunca seguidas, respeitam o modo e a regra da volta; desligadas não aparecem', () => {
  const contagem = {};
  for (const game of Object.keys(J.MODOS)) for (let k = 0; k < 8; k++) {
    const s = local({ game, specials: true, surprises: true, side: 'AB' }); A(s, 'local', 'begin'); let anterior = s.card.esp; assert.equal(anterior, null);
    for (let i = 0; i < 80 && s.phase === 'turn'; i++) {
      A(s, 'local', 'hit'); if (s.phase !== 'turn') break; const e = s.card.esp;
      if (e) { contagem[e] = 1; assert.ok(!anterior, 'duas seguidas'); assert.ok(!(J.ESPECIAIS[e].fora || []).includes(game)); if (s.cur.regra) assert.ok(!J.ESPECIAIS[e].estilo); }
      anterior = e;
    }
  }
  assert.deepEqual(Object.keys(contagem).sort(), Object.keys(J.ESPECIAIS).sort());
  const s = local({ side: 'AB' }); A(s, 'local', 'begin'); for (let i = 0; i < 100; i++) { assert.equal(s.card.esp, null); A(s, 'local', 'hit'); }
});
test('efeitos de pontos: dobro, correria, cabeludo, bônus e tempo extra (com estorno)', () => {
  const s = local(); A(s, 'local', 'begin');
  s.card.esp = 'dobro'; A(s, 'local', 'hit'); assert.equal(pontos(s)[0], 2);
  s.cur.surprise = 'correria'; s.card.esp = null; A(s, 'local', 'hit'); assert.equal(pontos(s)[0], 4);
  s.cur.surprise = 'bonus'; s.card.esp = null; A(s, 'local', 'hit'); assert.equal(pontos(s)[0], 5);
  s.card.esp = 'tempo'; const fim = s.endsAt; A(s, 'local', 'hit'); assert.equal(s.endsAt, fim + 10000); A(s, 'local', 'undo'); assert.equal(s.endsAt, fim); A(s, 'local', 'hit');
  fimDoTempo(s); assert.equal(pontos(s)[0], 8, '4 acertos + dobro + correria + bônus 2'); A(s, 'local', 'next'); assert.equal(pontos(s)[0], 8);
});
test('trio pontua quem acertou; dupla não tem placar', () => {
  const s = online(3, { rounds: 1 }); A(s, 'p0', 'start'); assert.equal(s.format, 'trio');
  for (const h of [2, 0, 0]) { rodada(s, h); A(s, 'p0', 'next'); } assert.equal(s.phase, 'end'); assert.equal(Math.max(...pontos(s)), 2);
  const d = online(2, { rounds: 1 }); A(d, 'p0', 'start'); rodada(d, 2); A(d, 'p0', 'next'); rodada(d, 1); A(d, 'p0', 'next');
  assert.equal(d.phase, 'end'); assert.deepEqual(pontos(d), [0, 0]); assert.deepEqual(J.registro(d).winners, []);
});
test('permissões, nomes, e dados privados fora da mensagem pública', () => {
  const s = online(4); assert.ok(!A(s, 'p1', 'start')); assert.ok(!A(s, 'intruso', 'react', { e: '🔥' })); assert.ok(!A(s, 'p1', 'cfg', { patch: { kids: true } }));
  A(s, 'p0', 'cfg', { patch: { time: 'x', game: 'nada', teamCount: 9 } }); assert.equal(s.cfg.time, 60);
  A(s, 'p0', 'teamname', { t: 0, name: '  Família Silva ' }); assert.equal(s.teams[0].name, 'Família Silva'); assert.ok(!A(s, 'p0', 'teamname', { t: 1, name: 'familia silva' }));
  A(s, 'p0', 'cfg', { patch: { teamCount: 3 } }); assert.match(J.problem(s, B), /pelo menos 2/);
  A(s, 'p0', 'cfg', { patch: { teamCount: 2 } }); A(s, 'p0', 'start'); const p = J.publico(s, B, now); assert.ok(!('used' in p) && !('recent' in p) && !('next' in p));
});

test('histórico, ranking e conquistas: sem duplicar, sem treino e sem partida abandonada', () => {
  const db = P.novo();
  const partida = (game, id) => { const s = local({ game, rounds: 1 }); s.teams[0].name = 'Azuis'; s.teams[1].name = 'Verdes'; rodada(s, 11); A(s, 'local', 'next'); rodada(s, 1); A(s, 'local', 'next'); assert.equal(s.phase, 'end'); const r = J.registro(s); r.id = id; return r; };
  const r1 = partida('classico', 'a'); const novas = P.registrar(db, r1).map(c => c.id);
  assert.deepEqual(novas.sort(), ['dez', 'estreia', 'limpo', 'seq10', 'seq5']);
  assert.deepEqual(P.registrar(db, r1), []); assert.equal(db.total, 1); assert.equal(db.partidas.length, 1);
  assert.deepEqual(P.registrar(db, Object.assign({}, r1, { id: 't', kind: 'treino' })), []); assert.equal(db.partidas.length, 1);
  P.registrar(db, Object.assign({}, r1, { id: 'e', early: true })); assert.equal(db.total, 1); assert.equal(P.ranking(db)[0].matches, 1);
  const ganhas = [];
  for (let i = 2; i <= 10; i++) ganhas.push(...P.registrar(db, partida(['sobrevivencia', 'relampago', 'festa'][i % 3], 'm' + i)).map(c => c.id));
  for (const id of ['penta', 'turma']) assert.ok(ganhas.includes(id), id);
  const volta = P.carregar(JSON.stringify(db)); assert.equal(volta.total, 10); assert.equal(P.ranking(volta)[0].name, 'Azuis'); assert.equal(P.ranking(volta)[0].matches, 10);
  assert.ok(P.ranking(volta, 'relampago').length); assert.equal(P.carregar('lixo').total, 0);
});

test('modo Mímica: pontua como o clássico, infração dá ponto ao juiz e nunca sorteia especial/surpresa de fala', () => {
  assert.ok(J.MODOS.mimica);
  const s = local({ game: 'mimica', specials: true, surprises: true, time: 60, rounds: 3 });
  assert.equal(s.cfg.game, 'mimica'); assert.equal(s.cfg.time, 60);
  for (let v = 0; v < 6; v++) {
    assert.ok(A(s, 'local', 'begin'));
    for (let i = 0; i < 8; i++) {
      if (s.phase !== 'turn') break;
      assert.ok(!s.card.esp || !J.ESPECIAIS[s.card.esp].estilo, 'especial de fala em Mímica');
      assert.ok(A(s, 'local', 'hit'));
    }
    assert.ok(!s.cur.surprise || !J.SURPRESAS[s.cur.surprise].estilo, 'surpresa de fala em Mímica');
    if (s.phase === 'turn') fimDoTempo(s);
    if (s.phase === 'summary') A(s, 'local', 'next');
    if (s.phase === 'over' || s.phase === 'final') break;
  }
  const t = local({ game: 'mimica' }); A(t, 'local', 'begin');
  const antes = pontos(t).reduce((a, b) => a + b, 0);
  assert.ok(A(t, 'local', 'foul'));
  assert.equal(pontos(t).reduce((a, b) => a + b, 0), antes + 1, 'infração dá 1 ponto ao outro lado');
});
