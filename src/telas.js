/* Telas: funções que recebem um contexto e devolvem HTML. Não mudam o estado do jogo. */
(function (root) {
  const J = root.Jogo, B = root.BANCO, P = root.Progresso;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CAT = Object.fromEntries(B.categorias.map(c => [c.id, c])), PAC = Object.fromEntries(B.pacotes.map(p => [p.id, p]));
  const NIVEL = { 1: 'Fácil', 2: 'Média', 3: 'Difícil' };
  const M = (h, o) => root.Efeitos.mascote(h, o);
  const pl = (n, um, varios) => `${n} ${n === 1 ? um : (varios !== undefined ? varios : um + 's')}`;
  const data = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const btn = (acao, texto, o = {}) => `<button type="button" data-do="${acao}" class="${o.cls || ''}" data-fk="${esc(acao + (o.v !== undefined ? ':' + o.v : ''))}"${o.v !== undefined ? ` data-v="${esc(o.v)}"` : ''}${o.on !== undefined ? ` aria-pressed="${!!o.on}"` : ''}${o.dis ? ' disabled' : ''}${o.label ? ` aria-label="${esc(o.label)}"` : ''}>${texto}</button>`;
  const cabecalho = (titulo, voltar = 'inicio') => `<header class="barra">${btn(voltar, '← Voltar', { cls: 'mini' })}<h1 tabindex="-1">${titulo}</h1></header>`;
  const MICO = {classico:'<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8.5 20h7"/></svg>',sobrevivencia:'<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/></svg>',relampago:'<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3 5 13h6l-1 8 8-10h-6z"/></svg>',mimica:'<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 11V6a1.5 1.5 0 0 1 3 0v4M11 10V4.5a1.5 1.5 0 0 1 3 0V10M14 10V6a1.5 1.5 0 0 1 3 0v7a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-2.5-4a1.4 1.4 0 0 1 2.3-1.5L8 14"/></svg>',festa:'<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 20 4-12 8 8zM14 4v2M19 8h2M17 3l-1 2M20 13l-2 1"/></svg>'};
  const ICO = {tut:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H20v14H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/></svg>',rank:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-7"/></svg>',hist:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',conq:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',aj:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',pap:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6M9 13h6M9 17h3"/></svg>'};
  const logo = cls => `<img class="logo ${cls || ''}" src="${root.MARCA.logo}" alt="DESENROLA!" width="900" height="468">`;

  /* ---------- menu ---------- */
  function inicio(x) {
    const s = x.salva;
    return `<div class="capa">${logo()}<h1 class="slogan" tabindex="-1">O jogo em que falar é fácil… <b>até não poder!</b></h1></div>
    <div class="menu-grade"><div class="pilha">
    ${s ? `<section class="painel destaque"><h2>Partida salva</h2><p>${J.MODOS[s.cfg.game].nome} · ${s.phase === 'lobby' ? 'na configuração' : esc(s.teams.map(t => t.name).join(' x '))}<br><span class="suave">${data(s.savedAt)}</span></p><div class="linha">${btn('continuar', 'Continuar', { cls: 'b-ok' })}${btn('descartar', x.confirma === 'descartar' ? 'Toque de novo para apagar' : 'Apagar')}</div></section>` : ''}
    ${btn('local', x.confirma === 'local' ? 'Isso apaga a partida salva. Tocar de novo' : 'Jogar em um celular', { cls: 'grande b-manga' })}
    ${x.online ? `${btn('tela', 'Cada um no seu celular', { cls: 'grande b-turq', v: 'sala' })}` : `<div class="aviso-online"><b>Cada um no seu celular:</b> ainda não está ligado. Falta configurar o Supabase e publicar o site.</div>`}
    <nav class="atalhos" aria-label="Mais opções">${btn('tela', `<i>${ICO.tut}</i>Tutorial`, { v: 'tutorial' })}${btn('tela', `<i>${ICO.rank}</i>Ranking`, { v: 'ranking' })}${btn('tela', `<i>${ICO.hist}</i>Histórico`, { v: 'historico' })}${btn('tela', `<i>${ICO.conq}</i>Conquistas`, { v: 'conquistas' })}${btn('tela', `<i>${ICO.aj}</i>Ajustes`, { v: 'ajustes' })}${btn('treino', `<i>${ICO.pap}</i>Ver papéis`)}</nav>
    ${x.semDisco ? '<p class="alerta-box">Este navegador não está deixando salvar. O histórico e a recuperação não vão funcionar nele.</p>' : ''}</div></div>`;
  }
  function sala(x) {
    return `${cabecalho('Cada um no seu celular')}<section class="painel"><label for="nome">Seu nome</label><input id="nome" maxlength="14" autocomplete="nickname" value="${esc(x.nome)}">
    ${btn('criar', 'Criar sala', { cls: 'grande b-manga' })}<label for="codigo">Ou entre com o código</label><input id="codigo" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(x.salaLink)}" placeholder="ABCD">${btn('entrar', 'Entrar na sala', { cls: 'b-turq' })}
    ${x.ultima ? btn('voltarsala', 'Voltar à sala ' + esc(x.ultima.sala)) : ''}<p class="suave">O celular de quem cria a sala comanda a partida e precisa ficar com o jogo aberto.</p></section>`;
  }

  /* ---------- configuração ---------- */
  const bloco = (x, id, titulo, resumo, corpo) => `<details class="painel" data-bloco="${id}"${x.abertos[id] ? ' open' : ''}><summary data-fk="bloco:${id}"><span>${titulo}</span><small>${resumo}</small></summary><div class="pilha">${corpo}</div></details>`;
  const opcoes = (chave, atual, lista, dis) => `<div class="opcoes">${lista.map(([v, t]) => btn('cfg', t, { v: JSON.stringify([chave, v]), on: atual === v, dis })).join('')}</div>`;

  function equipes(x) {
    const S = x.S, local = S.kind === 'local', host = x.host;
    const jog = p => `<li class="jogador${p.online ? '' : ' off'}"><span>${p.id === S.hostId && !local ? '👑 ' : ''}${esc(p.name)}${!local && p.id === x.eu ? ' (você)' : ''}</span><span class="mini-linha">${host || p.id === x.eu ? btn('mudatime', '⇄', { cls: 'mini', v: p.id, label: 'Mudar ' + p.name + ' de equipe' }) : ''}${host && p.id !== S.hostId ? btn('kick', '✕', { cls: 'mini', v: p.id, label: 'Remover ' + p.name }) : ''}</span></li>`;
    return `<div class="rotulo">Quantas equipes?</div>${opcoes('teamCount', S.cfg.teamCount, [[2, '2'], [3, '3'], [4, '4']], !host)}
    <div class="times">${S.teams.map((t, i) => `<div class="time t${i}">${host ? `<label class="so-leitor" for="time${i}">Nome da equipe ${i + 1}</label><input id="time${i}" class="nome-time" data-time="${i}" data-fk="time:${i}" maxlength="22" value="${esc(t.name)}">` : `<h3>${esc(t.name)}</h3>`}<ul>${S.players.filter(p => p.team === i).map(jog).join('')}</ul>
    ${local ? `<form class="add" data-add="${i}"><label class="so-leitor" for="add${i}">Nome de quem vai jogar na equipe ${i + 1}</label><input id="add${i}" data-fk="add:${i}" maxlength="14" placeholder="Participante"><button class="mini" type="submit" aria-label="Adicionar participante">＋</button></form>` : ''}</div>`).join('')}</div>
    ${host ? `<div class="linha">${btn('sortear', '🎲 Sortear equipes', { cls: 'mini', dis: S.players.length < 2 })}${btn('nomes', '✨ Nomes engraçados', { cls: 'mini' })}</div>` : ''}
    ${local ? '<p class="suave">Participantes são opcionais. Com eles, o jogo avisa de quem é a vez.</p>' : (S.players.length < 4 ? `<p class="suave">${S.players.length === 3 ? 'Com 3 pessoas: todos contra o passador.' : 'Com 2 pessoas: revezamento sem placar.'} Equipes valem a partir de 4.</p>` : '')}`;
  }

  function config(x) {
    const S = x.S, c = S.cfg, host = x.host, local = S.kind === 'local', modo = J.MODOS[c.game], total = J.pool(B, c).length;
    const contaCat = id => J.pool(B, Object.assign({}, c, { cats: [id] })).length;
    const contaPac = id => J.pool(B, Object.assign({}, c, { packs: [id] })).length;
    const sug = total < 25 && host ? J.sugestoes(B, c) : [];
    const fmt = local ? 'teams' : J.formato(S), problema = J.problem(S, B);
    return `${local ? cabecalho('Nova partida') : `<header class="barra">${btn('sair', 'Sair', { cls: 'mini' })}<h1 tabindex="-1">Sala ${esc(S.code)}</h1></header>`}
    ${!local ? `<section class="painel centro"><span class="suave">Código da sala</span><div class="codigo-sala">${esc(S.code)}</div>${x.demo ? '' : '<div id="qr"></div>' + btn('convite', 'Copiar convite', { cls: 'mini' })}</section>` : ''}
    ${!host ? `<p class="fala centro">Quem criou a sala escolhe as opções.</p>` : ''}
    <div class="config-grade"><div class="pilha">
    <section class="painel"><h2>Modo</h2><div class="modos">${Object.entries(J.MODOS).map(([k, m]) => btn('cfg', `<i>${MICO[k]}</i><b>${m.nome}</b><small>${m.resumo}</small>`, { cls: 'modo', v: JSON.stringify(['game', k]), on: c.game === k, dis: !host })).join('')}</div><ul class="regrinhas">${modo.regras.map(r => `<li>${r}</li>`).join('')}</ul></section>
    ${bloco(x, 'equipes', '👥 Equipes e participantes', esc(S.teams.map(t => t.name).join(' · ')), equipes(x))}
    ${bloco(x, 'partida', '⏱️ Tempo e vitória', `${c.time}s · ${c.endType === 'rounds' || fmt === 'duo' ? pl(c.rounds, 'volta', 'voltas') : 'meta ' + c.target}`, `
      <div class="rotulo">Tempo por rodada</div>${opcoes('time', c.time, modo.tempos.map(t => [t, t + ' s']), !host)}
      <label class="rotulo" for="tempoLivre">Ou outro tempo (10 a 300 s)</label><input id="tempoLivre" class="num-livre" data-num="time" data-fk="num:time" type="number" inputmode="numeric" min="10" max="300" value="${c.time}"${host ? '' : ' disabled'}>
      ${fmt !== 'duo' ? `<div class="rotulo">A partida acaba por</div>${opcoes('endType', c.endType, [['rounds', 'Número de voltas'], ['target', c.game === 'sobrevivencia' ? 'Meta de sequência' : 'Meta de pontos']], !host)}` : ''}
      ${c.endType === 'rounds' || fmt === 'duo' ? `<div class="rotulo">Rodadas de cada ${fmt === 'teams' ? 'equipe' : 'pessoa'}</div>${opcoes('rounds', c.rounds, modo.voltas.map(v => [v, '' + v]), !host)}` : `<div class="rotulo">Para vencer</div>${opcoes('target', c.target, modo.metas.map(v => [v, '' + v]), !host)}<label class="rotulo" for="metaLivre">Ou outra meta</label><input id="metaLivre" class="num-livre" data-num="target" data-fk="num:target" type="number" inputmode="numeric" min="1" max="200" value="${c.target}"${host ? '' : ' disabled'}>`}
      <p class="suave">Todas as equipes jogam o mesmo número de rodadas. Empate no final vai para o desempate.</p>
      ${c.game === 'classico' || c.game === 'festa' || c.game === 'mimica' ? `<div class="rotulo">Pular carta</div>${opcoes('skip', c.skip, [[false, 'Desligado'], [true, 'Pode pular']], !host)}` : `<p class="suave">${c.game === 'relampago' ? 'No Relâmpago pode pular, mas quebra a sequência.' : 'Na Sobrevivência, desistir encerra a rodada.'}</p>`}`)}
    ${bloco(x, 'efeitos', '🎲 Cartas especiais e surpresas', [c.specials ? 'especiais' : '', c.surprises || c.game === 'festa' ? 'surpresas' : ''].filter(Boolean).join(' e ') || 'desligadas', `
      <div class="rotulo">Cartas especiais</div>${opcoes('specials', c.specials, [[false, 'Desligadas'], [true, 'Ligadas']], !host)}
      <ul class="regrinhas">${Object.values(J.ESPECIAIS).map(e => `<li>${e.icone} <b>${e.nome}:</b> ${e.texto} <small>(só naquela carta)</small></li>`).join('')}</ul>
      <div class="rotulo">Surpresas</div>${c.game === 'festa' ? '<p>No modo Festa elas estão sempre ligadas.</p>' : opcoes('surprises', c.surprises, [[false, 'Desligadas'], [true, 'Ligadas']], !host)}
      <ul class="regrinhas">${Object.values(J.SURPRESAS).map(e => `<li>${e.icone} <b>${e.nome}:</b> ${e.texto || 'Um jeito de falar sorteado para a rodada.'}</li>`).join('')}</ul>
      <p class="suave">Cada surpresa dura uma volta inteira: todas as equipes passam por ela. Alguns efeitos ficam fora de certos modos.</p>`)}
    </div><div class="pilha">
    ${bloco(x, 'pacotes', '📦 Pacotes', `${c.packs.length} de ${B.pacotes.length}`, `${host ? `<div class="linha">${btn('pacotes', 'Todos', { cls: 'mini', v: 'todos' })}${btn('pacotes', 'Só o Clássico', { cls: 'mini', v: 'classico' })}</div>` : ''}<div class="lista-pac">${B.pacotes.map(p => btn('pacote', `<i>${p.icone}</i><span><b>${esc(p.nome)}</b><small>${esc(p.desc)}</small></span><em>${contaPac(p.id)}<small>cartas</small></em>`, { cls: 'pac', v: p.id, on: c.packs.includes(p.id), dis: !host || (c.kids && p.id === 'extremo') })).join('')}</div><p class="suave">O número mostra quantas cartas o pacote entrega com os seus filtros.</p>`)}
    ${bloco(x, 'categorias', '🗂️ Categorias', `${c.cats.length} de ${B.categorias.length}`, `${host ? `<div class="linha">${btn('cats', 'Todas', { cls: 'mini', v: 'todas' })}${btn('cats', 'Nenhuma', { cls: 'mini', v: 'nenhuma' })}${btn('cats', '⭐ Favoritas', { cls: 'mini', v: 'fav', dis: !x.favoritas.length })}${btn('cats', '🎲 Sortear 5', { cls: 'mini', v: 'sorteio' })}</div>` : ''}<div class="cats">${B.categorias.map(k => `<div class="cat" style="--c:${k.cor}">${btn('cat', `<i>${k.icone}</i><span><b>${k.nome}</b><small>${k.desc}</small><small class="qtd">${pl(contaCat(k.id), 'carta', 'cartas')}</small></span>`, { v: k.id, on: c.cats.includes(k.id), dis: !host })}${btn('fav', x.favoritas.includes(k.id) ? '★' : '☆', { cls: 'estrela', v: k.id, on: x.favoritas.includes(k.id), label: 'Favoritar ' + k.nome })}</div>`).join('')}</div>`)}
    ${bloco(x, 'nivel', '🎯 Dificuldade e cartas', c.kids ? 'modo com crianças' : c.levels.map(l => NIVEL[l]).join(', '), `
      <div class="rotulo">Modo com crianças</div>${opcoes('kids', c.kids, [[false, 'Desligado'], [true, '🧒 Ligado']], !host)}${c.kids ? '<p class="suave">Só cartas fáceis, sem o Desafio Extremo.</p>' : ''}
      <div class="rotulo">Dificuldades (pode marcar várias)</div><div class="opcoes">${[1, 2, 3].map(l => btn('nivel', NIVEL[l], { v: l, on: c.kids ? l === 1 : c.levels.includes(l), dis: !host || c.kids })).join('')}</div>
      <div class="rotulo">Lado das cartas</div>${opcoes('side', c.side, [['A', '🟡 Amarelo'], ['B', '🟣 Roxo'], ['AB', '🌗 Os dois']], !host)}`)}
    </div></div>
    <div class="rodape-fixo">${total < 25 ? `<div class="alerta-box" role="status"><b>Só ${pl(total, 'carta', 'cartas')} com esses filtros.</b> Elas não se repetem, mas podem acabar no meio da partida.${sug.map((s, i) => btn('sugestao', `${s.texto} (+${s.ganho})`, { cls: 'mini', v: i })).join('')}</div>` : ''}
    <p class="conta-cartas"><b>${total}</b> cartas diferentes nesta combinação</p>
    ${host ? `${btn('start', 'Começar o jogo', { cls: 'grande b-manga', dis: !!problema })}${problema ? `<p class="alerta-box">${esc(problema)}</p>` : ''}` : '<p class="fala centro">Esperando o jogo começar…</p>'}</div>`;
  }

  /* ---------- partida ---------- */
  const unidade = (S, key) => J.unidades(S).find(u => u.key === key) || { name: '—' };
  const nomeDe = (S, id) => (S.players.find(p => p.id === id) || {}).name;
  function placar(x, atual) {
    const S = x.S; if (S.format === 'duo') return '';
    const T = J.placar(S);
    return `<ul class="placar n${J.unidades(S).length}" aria-label="Placar">${J.unidades(S).map((u, i) => `<li class="t${i % 4}${u.key === atual ? ' vez' : ''}"><small>${u.key === atual ? '▶ ' : ''}${esc(u.name)}</small><b>${T[u.key].score}</b><span>${pl(T[u.key].hits, 'acerto')} · ${pl(T[u.key].fouls, 'falta')}${T[u.key].skips ? ' · ' + pl(T[u.key].skips, 'pulo') : ''}</span></li>`).join('')}</ul>`;
  }
  function papel(S, id) {
    if (S.kind === 'local') return 'tudo';
    if (id === S.passer) return 'passador';
    if (S.format !== 'teams') return 'adivinha';
    if (id === S.judge) return 'juiz';
    const p = S.players.find(q => q.id === id); return p && 't' + p.team === S.cur.unit ? 'adivinha' : 'rival';
  }
  const efeitoBox = (cls, icone, nome, texto, dura) => `<div class="efeito ${cls}"><i aria-hidden="true">${icone}</i><p><b>${nome}</b> ${esc(texto)} <small>${dura}</small></p></div>`;
  function efeitosDaVez(S) {
    const c = S.cur; if (!c) return ''; let h = '';
    if (c.regra) h += efeitoBox('regra', '🎊', 'Regra da festa:', c.regra, 'Vale a rodada toda.');
    if (c.surprise) { const s = J.SURPRESAS[c.surprise]; h += efeitoBox('surpresa', s.icone, s.nome + ':', c.surprise === 'desafio' ? c.desafio : s.texto, 'Vale esta volta, para todas as equipes.'); }
    return h;
  }
  const controles = x => {
    const S = x.S; if (!x.host) return '';
    const podeDesfazer = S.cur && S.cur.log.length && (S.phase === 'turn' || S.phase === 'summary' || (S.phase === 'exhausted' && S.resumeTo === 'turn'));
    return `<div class="linha controles">${S.phase === 'turn' ? btn(S.paused ? 'resume' : 'pause', S.paused ? '▶ Continuar' : '⏸ Pausar', { cls: 'mini' }) : ''}${podeDesfazer ? btn('undo', '↩ Desfazer última', { cls: 'mini' }) : ''}${btn('encerrar', x.confirma === 'encerrar' ? 'Toque de novo para encerrar' : 'Encerrar partida', { cls: 'mini' })}${btn('menu', 'Menu', { cls: 'mini' })}</div>`;
  };
  const reacoes = x => x.S.kind === 'local' ? '' : `<div class="reacoes">${J.REACOES.map(e => btn('react', e, { v: e, label: 'Reagir ' + e })).join('')}</div>`;
  const topo = (x, t) => `<div class="topo"><span class="chip">${J.MODOS[x.S.cfg.game].icone} ${J.MODOS[x.S.cfg.game].nome}</span><span class="chip">${t}</span></div>`;

  function pronto(x) {
    const S = x.S, local = S.kind === 'local', r = papel(S, x.eu), quem = local ? (S.players.length && nomeDe(S, S.passer)) || unidade(S, S.cur.unit).name : nomeDe(S, S.passer);
    const juiz = nomeDe(S, S.judge), rival = S.format === 'teams' ? S.teams[(S.active + 1) % S.teams.length].name : '';
    const txt = { tudo: `Passe o celular para <b>${esc(quem)}</b>. Quem vai adivinhar não pode ver a tela. ${juiz ? `<b>${esc(juiz)}</b>` : `Alguém de <b>${esc(rival)}</b>`} fica do lado, de juiz.`, passador: 'Você é quem passa. Dê as dicas!', juiz: 'Você é o juiz. Olho na carta!', rival: 'Fiscalize junto com o juiz.', adivinha: 'Prepare os palpites e não olhe a tela de quem passa.' }[r];
    const comeca = local || x.host || x.eu === S.passer;
    const rest = x.restam;
    return `${topo(x, S.tiebreak ? '🔥 Desempate' : 'Volta ' + (S.cur.volta + 1))}${placar(x, S.cur.unit)}
    <section class="painel centro">${M(S.cur.surprise || S.cur.regra ? 'surpresa' : 'pronto', { n: S.history.length, pq: true })}${S.format === 'teams' ? `<span class="suave">Vez de ${esc(unidade(S, S.cur.unit).name)}</span>` : ''}<h1 tabindex="-1">${esc(quem)} passa</h1><p>${txt}</p></section>
    ${efeitosDaVez(S)}<p class="regra-ouro">${S.cfg.game === 'mimica' ? 'Modo Mímica: <b>nada de falar nem fazer sons</b>. Só gestos e expressões. Quem adivinha pode falar à vontade.' : J.REGRA + ' Sinônimos e derivadas das proibidas <b>estão liberados</b>. Gestos e mímicas não valem.'}</p>
    ${rest !== null ? `<p class="chip centro">${rest} cartas ainda não saíram</p>` : ''}
    ${comeca ? btn('begin', !local && x.eu !== S.passer ? 'Começar por ' + esc(quem) : 'Desenrola essa!', { cls: 'grande b-manga' }) : reacoes(x)}
    ${x.host && (S.format !== 'teams' || S.players.filter(p => p.team === S.active).length > 1) ? btn('swap', 'Trocar quem passa', { cls: 'mini' }) : ''}${controles(x)}`;
  }

  function carta(S, c, nova) {
    const k = CAT[c.c] || CAT.variedades, esp = c.esp && J.ESPECIAIS[c.esp];
    return `${esp ? efeitoBox('especial', esp.icone, 'Carta especial: ' + esp.nome + '.', esp.texto, 'Só nesta carta.') : ''}<article class="carta lado${c.id.slice(-1)}${nova ? ' nova' : ''}${esp ? ' brilha' : ''}" style="--c:${k.cor}"><div class="selo"><span>${k.icone} ${k.nome}</span><span>${NIVEL[c.l]}</span></div><h2 class="palavra">${esc(c.w)}</h2>${S.cfg && S.cfg.game === 'mimica' ? '<p class="so-mimica">🤐 Só mímica! Nada de falar.</p>' : `<ul aria-label="Palavras proibidas">${c.f.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`}</article>`;
  }

  function turno(x) {
    const S = x.S, r = papel(S, x.eu), local = r === 'tudo';
    const ve = local || r === 'passador' || (S.format === 'teams' && (r === 'juiz' || r === 'rival'));
    const dis = S.paused, sobrev = S.cfg.game === 'sobrevivencia', podePular = S.cfg.skip || S.cfg.game === 'relampago' || sobrev;
    let acoes = '';
    if (local || r === 'passador') {
      if (S.format === 'trio' && !sobrev) acoes += `<p class="rotulo centro">Quem acertou primeiro?</p><div class="acoes">${S.players.filter(p => p.id !== S.passer).map(p => btn('hit', '✔ ' + esc(p.name), { cls: 'b-ok', v: p.id, dis })).join('')}</div>`;
      else acoes += `<div class="acoes">${local ? btn('foul', 'Não pode!', { cls: 'b-pitanga', dis }) : ''}${btn('hit', '✔ Acertou', { cls: 'b-ok', dis })}</div>`;
      if (!local && S.format !== 'teams') acoes += btn('foul', 'Falei o que não podia', { cls: 'b-pitanga', dis });
      if (podePular) acoes += btn('skip', sobrev ? '🏳️ Desistir (encerra a rodada)' : '⏭ Passar carta', { dis });
    } else if (r === 'juiz') acoes = btn('foul', '✋ NÃO PODE!', { cls: 'b-pitanga juizao', dis });
    else acoes = `<p class="fala centro">${r === 'rival' ? 'Ouviu algo proibido? Avise o juiz!' : 'Solta os palpites em voz alta! 📣'}</p>${reacoes(x)}`;
    const ult = S.cur.log[S.cur.log.length - 1], seq = J.sequencia(S.cur.log), quem = S.kind === 'local' ? (S.players.length && nomeDe(S, S.passer)) || unidade(S, S.cur.unit).name : nomeDe(S, S.passer);
    return `<div class="partida"><div class="col-info">${topo(x, esc(quem) + ' está passando')}${placar(x, S.cur.unit)}
      <div class="relogio-linha"><div class="relogio" id="relogio" role="timer" aria-label="Tempo restante"><b></b><small>segundos</small></div><div class="marcador"><b>${S.cur.log.filter(e => e.res === 'hit').length}</b><small>acertos</small>${seq > 1 ? `<span>🔥 ${seq} seguidos</span>` : ''}</div></div>${efeitosDaVez(S)}</div>
    <div class="col-carta">${S.paused ? `<section class="painel centro"><h2>⏸ Jogo pausado</h2><p>A carta fica escondida.</p>${x.host ? btn('resume', '▶ Continuar', { cls: 'grande b-manga' }) : ''}</section>` : ve ? carta(S, S.card, x.cartaNova) : `<div id="mascote-turno">${M('pronto', { pq: true })}</div>`}
      ${!ve && ult ? `<p class="chip centro">Última carta: <b>${esc(ult.card.w)}</b> ${{ hit: '✔', foul: '✋', skip: '⏭' }[ult.res]}</p>` : ''}</div>
    <div class="col-acoes">${acoes}${controles(x)}</div></div>`;
  }

  const listaCartas = (itens) => `<ul class="lista">${itens.map(e => `<li><span>${esc(e.w)}${e.nota ? ` <small class="suave">${esc(e.nota)}</small>` : ''}</span><span class="res r-${e.res}">${{ hit: '✔ acertou', foul: '✋ não pode', skip: '⏭ passou' }[e.res]}</span></li>`).join('')}</ul>`;

  function resumo(x) {
    const S = x.S, c = S.cur, n = r => c.log.filter(e => e.res === r).length, h = n('hit'), bonus = c.surprise === 'bonus' && h >= 3;
    const frase = c.end === 'erro' ? 'Rodada encerrada!' : h >= 5 ? 'Desenrolou demais!' : h >= 2 ? 'Mandou bem!' : h === 1 ? 'Saiu uma!' : 'Essa enrolou…';
    return `${topo(x, 'Fim da rodada')}${placar(x, c.unit)}<section class="painel centro">${M(h >= 2 && c.end !== 'erro' ? 'festa' : 'erro', { n: S.history.length, pq: true })}<h1 tabindex="-1">${frase}</h1><p>${esc(unidade(S, c.unit).name)}: ${pl(h, 'acerto', 'acertos')} · ${pl(n('foul'), 'infração', 'infrações')} · ${pl(n('skip'), 'passada', 'passadas')}${bonus ? ' · 🎁 +2 de bônus' : ''}</p></section>
    ${c.log.length ? `<section class="painel"><h2>Cartas da rodada</h2>${listaCartas(c.log.map(e => ({ w: e.card.w, res: e.res, nota: e.credit ? unidade(S, e.credit).name : '' })))}</section>` : ''}
    ${historicoPontos(J.linhaDoTempo(S), J.unidades(S), S.format)}
    ${x.host ? btn('next', 'Continuar', { cls: 'grande b-manga' }) : '<p class="fala centro">Esperando continuar…</p>'}${reacoes(x)}${controles(x)}`;
  }
  function historicoPontos(linha, us, formato) {
    if (!linha.length || formato === 'duo') return '';
    return `<section class="painel"><h2>Placar rodada a rodada</h2><div class="tabela-rola"><table><thead><tr><th scope="col">Rodada</th>${us.map(u => `<th scope="col">${esc(u.name)}</th>`).join('')}</tr></thead><tbody>${linha.map(t => `<tr><th scope="row">${t.n}</th>${us.map(u => `<td${t.unit === u.key ? ' class="foi"' : ''}>${t.scores[u.key] ?? 0}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  }

  function esgotado(x) {
    return `${topo(x, 'Baralho no fim')}${placar(x, x.S.cur && x.S.cur.unit)}<section class="painel centro">${M('surpresa', { pq: true, fala: 'Eita, acabaram as cartas!' })}<h1 tabindex="-1">Todas as cartas já saíram</h1><p>Nenhuma carta com esses filtros ficou de fora. O relógio está parado.</p><p class="suave">Num novo ciclo as cartas voltam, ou seja, <b>palavras já vistas vão aparecer de novo</b>.</p>
    ${x.host ? `${btn('newcycle', '🔁 Começar um novo ciclo', { cls: 'grande b-manga' })}${btn('finishnow', 'Encerrar a partida')}` : '<p class="fala">Esperando quem comanda decidir…</p>'}</section>${controles(x)}`;
  }

  /* resultado de uma partida (tela final e detalhes do histórico) */
  function detalhes(r) {
    const duo = r.format === 'duo';
    return `${duo ? '' : `<section class="painel"><h2>Pontuação final</h2><ol class="classificacao">${r.units.slice().sort((a, b) => b.score - a.score || b.hits - a.hits).map(u => `<li class="${r.winners.includes(u.name) ? 'campeao' : ''}"><span><b>${r.winners.includes(u.name) ? '🏆 ' : ''}${esc(u.name)}</b><small>✔ ${u.hits} · ✋ ${u.fouls} · ⏭ ${u.skips} · maior sequência ${u.best}${u.members && u.members.length && r.format === 'teams' ? '<br>' + esc(u.members.join(', ')) : ''}</small></span><em>${u.score}</em></li>`).join('')}</ol></section>`}
    <section class="painel"><h2>Estatísticas</h2><div class="numeros">${[['Cartas', r.cards.length], ['Acertos', r.cards.filter(c => c.res === 'hit').length], ['Infrações', r.cards.filter(c => c.res === 'foul').length], ['Passadas', r.cards.filter(c => c.res === 'skip').length], ['Maior sequência', r.best], ['Rodadas', r.timeline.length]].map(([a, b]) => `<div><b>${b}</b><small>${a}</small></div>`).join('')}</div>
    <p class="suave">Duração: ${Math.max(1, Math.round(r.duration / 60000))} min${r.cycles > 1 ? ` · ${r.cycles} ciclos do baralho` : ''}<br>Categorias que saíram: ${r.cats.map(c => CAT[c] ? CAT[c].nome : c).join(', ') || 'nenhuma'}<br>Pacotes: ${r.packs.map(p => PAC[p] ? PAC[p].nome : p).join(', ')}</p></section>
    ${['hit', 'foul', 'skip'].map((res, i) => { const l = r.cards.filter(c => c.res === res); return l.length ? `<details class="painel"><summary><span>${['✔ Cartas acertadas', '✋ Infrações', '⏭ Passadas'][i]}</span><small>${l.length}</small></summary>${listaCartas(l.map(c => ({ w: c.w, res, nota: (r.units.find(u => u.key === c.unit) || {}).name })))}</details>` : ''; }).join('')}
    ${historicoPontos(r.timeline, r.units, r.format)}`;
  }
  function final(x) {
    const r = x.registro, v = r.winners;
    const titulo = r.format === 'duo' ? 'Falou e disse!' : r.early ? 'Partida encerrada' : v.length === 1 ? `${esc(v[0])} venceu!` : v.length ? 'Deu empate!' : 'Fim de jogo';
    const sub = r.early ? `${v.length === 1 ? 'Estava na frente: ' + esc(v[0]) + '. ' : ''}Encerrada antes da hora, não conta para ranking nem conquistas.` : x.S.kind === 'treino' ? 'Partida de treino: nada é registrado.' : r.format === 'duo' ? 'Em dupla ninguém perde.' : 'Falou e disse!';
    const titulos = r.early || r.format === 'duo' ? null : r.units.slice().sort((a, b) => b.best - a.best)[0];
    return `${topo(x, 'Resultado')}<section class="painel centro vitoria">${M(r.early ? 'pronto' : v.length > 1 ? 'empate' : 'vitoria', {})}<h1 tabindex="-1">${r.early || r.format === 'duo' ? '' : '🏆 '}${titulo}</h1><p>${sub}</p>${titulos && titulos.best > 1 ? `<p class="chip-claro">🔥 Maior embalo: ${esc(titulos.name)}, ${titulos.best} seguidas</p>` : ''}</section>
    ${x.novas.length ? `<section class="painel destaque"><h2>Conquista desbloqueada!</h2>${x.novas.map(c => `<p class="medalha-nova"><i>${c.icone}</i><span><b>${c.nome}</b><br><small>${c.desc}</small></span></p>`).join('')}</section>` : ''}
    ${x.host ? `<div class="linha">${btn('revanche', '🔁 Revanche', { cls: 'grande b-manga' })}${btn('lobby', 'Mudar opções')}</div>` : '<p class="fala centro">Quem comanda pode pedir revanche.</p>'}${reacoes(x)}${btn('sair', '🏠 Voltar ao menu')}${detalhes(r)}`;
  }

  /* ---------- progressão ---------- */
  function historico(x) {
    const l = x.db.partidas;
    return `${cabecalho('Histórico')}${l.length ? `<ul class="hist">${l.map(r => `<li>${btn('detalhe', `<small>${data(r.date)} · ${J.MODOS[r.game].icone} ${J.MODOS[r.game].nome}${r.early ? ' · encerrada antes' : ''}</small><b>${r.format === 'duo' ? 'Partida em dupla' : r.winners.length === 1 ? '🏆 ' + esc(r.winners[0]) : r.winners.length ? 'Empate' : 'Sem vencedor'}</b><span>${r.units.map(u => esc(u.name) + (r.format === 'duo' ? '' : ' ' + u.score)).join(' × ')}</span>`, { v: r.id })}</li>`).join('')}</ul>${btn('limpar', x.confirma === 'limpar' ? 'Toque de novo: apaga histórico, ranking e conquistas' : 'Apagar todos os registros', { cls: 'mini' })}<p class="suave claro">Guardado só neste aparelho. São mantidas as 100 partidas mais recentes.</p>` : `<section class="painel centro">${M('espera', { pq: true })}<p>Nenhuma partida registrada ainda. Termine uma e ela aparece aqui.</p></section>`}`;
  }
  function detalhe(x) {
    const r = x.db.partidas.find(p => p.id === x.detalheId); if (!r) return historico(x);
    return `${cabecalho('Detalhes', 'voltarhist')}<section class="painel centro"><span class="suave">${data(r.date)} · ${J.MODOS[r.game].nome}</span><h2>${r.format === 'duo' ? 'Partida em dupla' : r.winners.length === 1 ? '🏆 ' + esc(r.winners[0]) : r.winners.length ? 'Empate' : 'Sem vencedor'}</h2>${r.early ? '<p class="suave">Encerrada antes da hora.</p>' : ''}</section>${detalhes(r)}`;
  }
  function ranking(x) {
    const lista = P.ranking(x.db, x.filtro);
    return `${cabecalho('Ranking deste aparelho')}<div class="centro">${ADES('trofeu')}</div><div class="opcoes filtro">${[['todos', 'Todos']].concat(Object.entries(J.MODOS).map(([k, m]) => [k, m.nome])).map(([k, n]) => btn('filtro', n, { v: k, on: x.filtro === k })).join('')}</div>
    ${lista.length ? `<ol class="rank">${lista.map((t, i) => `<li class="painel"><div class="pos">${['🥇', '🥈', '🥉'][i] || i + 1 + 'º'}</div><div><h2>${esc(t.name)}</h2><div class="numeros">${[['Vitórias', t.wins], ['Partidas', t.matches], ['Maior placar', t.top], ['Maior sequência', t.best]].map(([a, b]) => `<div><b>${b}</b><small>${a}</small></div>`).join('')}</div>${x.filtro === 'todos' ? `<p class="suave">${Object.entries(t.modes).map(([k, m]) => `${J.MODOS[k].nome}: ${m.wins}/${m.matches}`).join(' · ')} <small>(vitórias/partidas)</small></p>` : ''}</div></li>`).join('')}</ol><p class="suave claro">Equipes são reconhecidas pelo nome. Os pontos de modos diferentes não são equivalentes: use o filtro para comparar.</p>` : `<section class="painel centro">${M('espera', { pq: true })}<p>Sem partidas completas ${x.filtro === 'todos' ? '' : 'neste modo '}ainda.</p></section>`}`;
  }
  const ADES = n => { const u = (window.MARCA.expr || {})[n]; return u ? `<img class="adesivo" src="${u}" alt="" aria-hidden="true">` : ''; };
  function conquistas(x) {
    const prog = P.progresso(x.db), n = P.CONQUISTAS.filter(c => x.db.conquistas[c.id]).length;
    return `${cabecalho('Conquistas')}<div class="centro">${ADES('medalha')}</div><p class="chip centro">${n} de ${P.CONQUISTAS.length} desbloqueadas neste aparelho</p><ul class="medalhas">${P.CONQUISTAS.map(c => { const d = x.db.conquistas[c.id]; return `<li class="${d ? 'ok' : 'presa'}"><i aria-hidden="true">${c.icone}</i><div><b>${c.nome}</b><p>${c.desc}</p><small>${d ? '✅ Desbloqueada em ' + data(d) : '🔒 Bloqueada' + (c.alvo > 1 ? ` · ${Math.min(prog[c.id], c.alvo)} de ${c.alvo}` : '')}</small></div></li>`; }).join('')}</ul>`;
  }
  function ajustes(x) {
    const p = x.prefs;
    return `${cabecalho('Ajustes', x.S ? 'fecharajustes' : 'inicio')}<section class="painel"><h2>Som</h2><div class="opcoes">${btn('pref', '🔊 Ligado', { v: 'som:1', on: p.som })}${btn('pref', '🔇 Desligado', { v: 'som:0', on: !p.som })}</div>${btn('testarsom', 'Ouvir um exemplo', { cls: 'mini' })}</section>
    <section class="painel"><h2>Alerta dos 10 segundos finais</h2><div class="opcoes">${btn('pref', '🚨 Piscar', { v: 'alerta:piscar', on: x.alerta === 'piscar' })}${btn('pref', '🟥 Sem piscar', { v: 'alerta:suave', on: x.alerta === 'suave' })}</div><p class="suave">${x.reduz ? '<b>Seu aparelho pede menos movimento.</b> Por isso o padrão aqui é sem piscar: uma moldura vermelha fixa. Se quiser a tela piscando, toque em Piscar.' : 'Piscar acende a tela uma vez por segundo. Sem piscar mostra uma moldura vermelha fixa.'} O alerta visual aparece mesmo com o som desligado.</p>${btn('testaralerta', 'Testar o alerta', { cls: 'mini' })}</section>
    <section class="painel"><h2>Aplicativo</h2><p>Depois que o jogo estiver publicado, use <b>Adicionar à tela inicial</b> no menu do navegador para instalar.</p></section>`;
  }
  const PASSOS = [
    ['Como começar', 'Toque em <b>Jogar em um celular</b>, escolha o modo, dê nome às equipes e toque em <b>Começar o jogo</b>. Com o jogo publicado e conectado, também dá para cada um usar o próprio celular.'],
    ['A carta', 'A palavra grande é o que seu time precisa adivinhar. As cinco de baixo são <b>proibidas</b>. Toque na carta de exemplo: qual destas frases pode?'],
    ['Palavras proibidas', `<b>${J.REGRA}</b> Sinônimos e derivadas das proibidas <b>estão liberados</b>. Se "Barco" é proibida, "embarcação" e "barquinho" podem. Gestos e mímicas não valem.`],
    ['Acertar e passar', 'Marque o resultado de cada carta. <b>Experimente</b> os três botões abaixo.'],
    ['Pontuação', 'No Clássico, acerto vale 1 ponto. Se o juiz marcar "Não pode!", o ponto vai para a equipe dele. Cada modo mostra as próprias regras na tela de configuração.'],
    ['Como vencer', 'Todas as equipes jogam o mesmo número de rodadas. Vence quem tiver mais pontos depois das voltas combinadas, ou ao fim da volta em que alguém bater a meta. Empate vai para o desempate.']
  ];
  function tutorial(x) {
    const i = x.passo, [t, txt] = PASSOS[i], ex = { id: 'exemplo-A', w: 'Jangadeiro', c: 'profissoes', l: 1, f: ['Barco', 'Peixe', 'Mar', 'Vela', 'Ceará'] };
    let pratica = '';
    if (i === 1) pratica = `${carta({}, ex)}<div class="pilha">${btn('quiz', '"Ele pesca no mar."', { v: 'nao', on: x.quiz === 'nao' })}${btn('quiz', '"Trabalha nas águas com uma embarcação de madeira."', { v: 'sim', on: x.quiz === 'sim' })}</div>${x.quiz ? `<p class="fala" role="status">${x.quiz === 'sim' ? '✅ Pode! Nenhuma palavra proibida.' : '✋ Não pode: "mar" é proibida.'}</p>` : ''}`;
    if (i === 3) pratica = `<div class="placar n2"><li class="t0 vez"><small>Seu time</small><b>${x.treinoPontos[0]}</b></li><li class="t1"><small>Rivais</small><b>${x.treinoPontos[1]}</b></li></div><div class="acoes">${btn('praticar', 'Não pode!', { cls: 'b-pitanga', v: 'foul' })}${btn('praticar', '✔ Acertou', { cls: 'b-ok', v: 'hit' })}</div>${btn('praticar', '⏭ Passar carta (quando permitido)', { v: 'skip' })}${x.treinoMsg ? `<p class="fala" role="status">${x.treinoMsg}</p>` : ''}`;
    return `${cabecalho('Tutorial')}<section class="painel"><span class="suave">Passo ${i + 1} de ${PASSOS.length}</span><progress max="${PASSOS.length}" value="${i + 1}" aria-label="Progresso do tutorial"></progress><h2>${t}</h2><p>${txt}</p></section>${pratica}${i === 0 || i === 5 ? M(i ? 'festa' : 'oi', { pq: true }) : ''}<div class="linha">${btn('passo', 'Anterior', { v: -1, dis: i === 0 })}${i < PASSOS.length - 1 ? btn('passo', 'Próximo', { cls: 'b-manga', v: 1 }) : btn('inicio', 'Bora jogar!', { cls: 'b-manga' })}</div>`;
  }

  root.Telas = { esc, papel, inicio, sala, config, pronto, turno, resumo, esgotado, final, historico, detalhe, ranking, conquistas, ajustes, tutorial };
})(this);
