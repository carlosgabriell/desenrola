/* Histórico, ranking, conquistas e memória de cartas, guardados só neste aparelho. */
(function (root) {
  const MAX_HIST = 100, MAX_RECENTES = 400;
  const norm = w => String(w).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const novo = () => ({ v: 2, partidas: [], conquistas: {}, times: {}, total: 0, recentes: [] });

  const CONQUISTAS = [
    { id: 'estreia', icone: '🥇', nome: 'Primeira vitória', desc: 'Terminar uma partida com uma equipe vencedora.', alvo: 1 },
    { id: 'penta', icone: '🔥', nome: 'Ninguém segura', desc: 'O mesmo nome vencer 5 partidas seguidas que disputar.', alvo: 5 },
    { id: 'dez', icone: '🃏', nome: 'Dez desenroladas', desc: 'Uma equipe ou jogador acertar 10 cartas numa partida.', alvo: 10 },
    { id: 'seq5', icone: '⛓️', nome: 'Embalou', desc: '5 acertos seguidos.', alvo: 5 },
    { id: 'seq10', icone: '🚀', nome: 'Língua de foguete', desc: '10 acertos seguidos.', alvo: 10 },
    { id: 'turma', icone: '📅', nome: 'Turma fiel', desc: 'Completar 10 partidas neste aparelho.', alvo: 10 },
    { id: 'sobrevivente', icone: '🛡️', nome: 'Sobrevivente', desc: 'Vencer no modo Sobrevivência.', alvo: 1 },
    { id: 'raio', icone: '⚡', nome: 'Papo relâmpago', desc: 'Vencer no modo Relâmpago.', alvo: 1 },
    { id: 'festa', icone: '🎉', nome: 'A alma da festa', desc: 'Vencer no modo Festa.', alvo: 1 },
    { id: 'limpo', icone: '😇', nome: 'Ficha limpa', desc: 'Vencer sem nenhuma infração, com pelo menos 5 acertos.', alvo: 1 }
  ];

  /* Só partida completa, de verdade (nem treino, nem encerrada antes da hora) conta para progresso. */
  const conta = r => !!r && !r.early && r.kind !== 'treino';
  const venceu = (r, u) => r.winners.length === 1 && r.winners[0] === u.name;

  function registrar(db, r) {
    if (!r || !r.id || r.kind === 'treino' || db.partidas.some(p => p.id === r.id)) return [];
    db.partidas.unshift(JSON.parse(JSON.stringify(r)));
    if (db.partidas.length > MAX_HIST) db.partidas.length = MAX_HIST;
    if (!conta(r)) return [];
    db.total++;
    /* O ranking é acumulado à parte para não diminuir quando o histórico antigo é descartado. */
    if (r.format !== 'duo') for (const u of r.units) {
      const k = norm(u.name), t = db.times[k] || (db.times[k] = { name: u.name, matches: 0, wins: 0, hits: 0, best: 0, top: 0, run: 0, bestRun: 0, modes: {} });
      const g = venceu(r, u), m = t.modes[r.game] || (t.modes[r.game] = { matches: 0, wins: 0, hits: 0, best: 0, top: 0 });
      t.name = u.name;
      for (const x of [t, m]) { x.matches++; x.hits += u.hits; x.best = Math.max(x.best, u.best); x.top = Math.max(x.top, u.score); if (g) x.wins++; }
      t.run = g ? t.run + 1 : 0; t.bestRun = Math.max(t.bestRun, t.run);
    }
    const p = progresso(db, r);
    return CONQUISTAS.filter(c => !db.conquistas[c.id] && p[c.id] >= c.alvo).map(c => { db.conquistas[c.id] = r.date; return c; });
  }

  function progresso(db, r) {
    const T = Object.values(db.times), max = a => Math.max(0, ...a);
    const hist = db.partidas.filter(conta), un = hist.flatMap(x => x.units);
    const vit = r && conta(r) && r.winners.length === 1 ? 1 : 0;
    const campeao = vit ? r.units.find(u => venceu(r, u)) : null;
    return {
      estreia: vit, penta: max(T.map(t => t.bestRun)), dez: max(un.map(u => u.hits)), seq5: max(un.map(u => u.best)), seq10: max(un.map(u => u.best)), turma: db.total,
      sobrevivente: vit && r.game === 'sobrevivencia' ? 1 : 0, raio: vit && r.game === 'relampago' ? 1 : 0, festa: vit && r.game === 'festa' ? 1 : 0,
      limpo: campeao && !campeao.fouls && campeao.hits >= 5 ? 1 : 0
    };
  }

  function ranking(db, modo) {
    return Object.values(db.times).map(t => {
      const x = !modo || modo === 'todos' ? t : t.modes[modo];
      return x ? { name: t.name, matches: x.matches, wins: x.wins, hits: x.hits, best: x.best, top: x.top, modes: t.modes } : null;
    }).filter(Boolean).sort((a, b) => b.wins - a.wins || b.wins / b.matches - a.wins / a.matches || b.best - a.best || b.hits - a.hits);
  }

  function lembrar(db, palavras) {
    for (const w of palavras) { const k = norm(w), i = db.recentes.indexOf(k); if (i >= 0) db.recentes.splice(i, 1); db.recentes.push(k); }
    if (db.recentes.length > MAX_RECENTES) db.recentes.splice(0, db.recentes.length - MAX_RECENTES);
  }

  function carregar(texto) {
    try { const d = JSON.parse(texto); if (d && d.v === 2 && Array.isArray(d.partidas)) return Object.assign(novo(), d); } catch (e) { }
    return novo();
  }

  const api = { CONQUISTAS, novo, registrar, ranking, progresso, lembrar, carregar };
  if (typeof module !== 'undefined') module.exports = api; else root.Progresso = api;
})(this);
