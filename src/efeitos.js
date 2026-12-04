/* Mascote, sons e efeitos visuais. Para trocar o mascote, mexa só em FALAS, na imagem e no CSS ".mascote". */
(function (root) {
  /* O mascote é o cachorro de óculos da logo oficial. A arte é uma só: o humor vem de animação, adesivo e fala. */
  const FALAS = {
    oi: ['👋', ['E aí, bora desenrolar?', 'Chega mais, a casa é sua!', 'Hoje tem resenha!']],
    espera: ['☕', ['Calma que o povo já vem…', 'Passa um cafezinho enquanto isso.']],
    pronto: ['👀', ['Prepara o gogó!', 'Respira e desenrola!']],
    festa: ['🎉', ['Aí sim! Desenrolou bonito!', 'Mandou bem demais!', 'Brabo!']],
    erro: ['🙈', ['Vish… enrolou!', 'Ih, rapaz…', 'Quase, hein!']],
    surpresa: ['😲', ['Eita! Olha isso!', 'Segura essa!', 'Oxe! Surpresa!']],
    relogio: ['⏰', ['Corre, corre, corre!', 'Desenrola logo!']],
    vitoria: ['🏆', ['É campeão!', 'Pode soltar o grito!']],
    empate: ['🤝', ['Deu empate! Quero revanche.']]
  };
  /* Cada humor usa uma pose do kit de adesivos (marca/expr). Se faltar a pose, cai na arte principal. */
  const POSE = { oi: 'pisca', espera: 'dorme', pronto: 'pronto', festa: 'festa', erro: 'pensa', surpresa: 'rindo', relogio: 'aponta', vitoria: 'festa', empate: 'pisca' };
  function mascote(humor, opts = {}) {
    const [selo, falas] = FALAS[humor] || FALAS.oi;
    const fala = opts.fala || falas[(opts.n || 0) % falas.length];
    return `<div class="mascote m-${humor}${opts.pq ? ' pq' : ''}">${opts.mudo ? '' : `<p class="fala">${fala}</p>`}</div>`;
  }

  let actx = null, ligado = true;
  function destravar() { try { if (!actx) { const A = root.AudioContext || root.webkitAudioContext; if (A) actx = new A(); } if (actx && actx.state === 'suspended') actx.resume(); } catch (e) { } }
  function tom(f, dur, quando = 0, tipo = 'square', vol = .12, ate) {
    if (!ligado || !actx) return;
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + quando;
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
  }
  const melodia = (ns, passo, dur, tipo, vol) => ns.forEach((f, i) => tom(f, dur, i * passo, tipo, vol));
  const SONS = {
    inicio: () => melodia([392, 523, 784], .09, .14, 'triangle', .2),
    acerto: () => { tom(660, .1); tom(990, .18, .09); },
    erro: () => { tom(160, .45, 0, 'sawtooth', .18); tom(116, .45, .07, 'sawtooth', .18); },
    pular: () => tom(520, .22, 0, 'triangle', .16, 220),
    tique: () => tom(880, .09),
    urgente: () => { tom(1245, .08, 0, 'square', .16); tom(1245, .08, .17, 'square', .16); },
    alarme: () => { for (let i = 0; i < 28; i++) tom(i % 2 ? 1560 : 1250, .055, i * .07, 'square', .13); },
    surpresa: () => melodia([523, 622, 740, 932], .07, .12, 'triangle', .18),
    vitoria: () => melodia([523, 659, 784, 1046, 784, 1046, 1318], .13, .22, 'triangle', .2),
    derrota: () => { melodia([392, 370, 349], .28, .26, 'sawtooth', .1); tom(311, .7, .84, 'sawtooth', .1, 262); },
    conquista: () => melodia([784, 988, 1175, 1568], .1, .3, 'sine', .22)
  };
  const tocados = [];
  function som(nome) { tocados.push(nome); if (tocados.length > 60) tocados.shift(); SONS[nome] && SONS[nome](); }
  const vibrar = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };

  function confete(n = 90) {
    const cores = ['#ffd028', '#ff3d71', '#19d3c5', '#ffffff', '#a855f7'];
    for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'confete'; e.setAttribute('aria-hidden', 'true'); e.style.cssText = `left:${Math.random() * 100}vw;background:${cores[i % 5]};animation-duration:${1.8 + Math.random() * 2}s;animation-delay:${Math.random() * .6}s`; document.body.appendChild(e); setTimeout(() => e.remove(), 4800); }
  }
  root.Efeitos = { mascote, som, destravar, vibrar, confete, tocados, ligarSom: v => ligado = v };
})(this);
