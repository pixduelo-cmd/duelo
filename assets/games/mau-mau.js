(() => {
  'use strict';
  const placar = document.getElementById('placar'), rival = document.getElementById('rival');
  const aviso = document.getElementById('aviso'), acoes = document.getElementById('acoes');
  const maoCpu = document.getElementById('maoCpu'), maoEl = document.getElementById('maoTu');
  const virada = document.getElementById('virada'), monte = document.getElementById('monte'), corAtual = document.getElementById('corAtual');
  const contCpu = document.getElementById('contCpu'), contTu = document.getElementById('contTu'), escolheCor = document.getElementById('escolheCor');
  const SYM = { r: '♥', y: '◆', b: '♣', g: '♠' };
  const CNAME = { r: 'vermelho', y: 'amarelo', b: 'azul', g: 'verde' };
  const VALUES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'J', 'Q', 'K', 'A'];
  const CENTER = { '7': '+2', A: '↻', J: '⊘' };
  let deck, discard, hand, colour, turn, pending2 = 0, busy = false, over = false, score = { me: 0, cpu: 0 }, mauTimer = null, mauProtected = false;

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function freshDeck() { const d = []; for (const c of ['r', 'y', 'b', 'g']) for (const v of VALUES) d.push({ c, v }); d.push({ c: null, v: 'V' }, { c: null, v: 'V' }, { c: null, v: 'V' }, { c: null, v: 'V' }); return shuffle(d); }
  function draw(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      if (!deck.length) {
        const top = discard.pop();
        deck = shuffle(discard.map(c => c.v === 'V' ? { c: null, v: 'V' } : c));
        discard = [top];
      }
      out.push(deck.pop());
    }
    return out;
  }
  const top = () => discard[discard.length - 1];
  function playable(card) {
    if (pending2 > 0) return card.v === '7';
    const t = top();
    return card.v === 'V' || card.c === colour || card.v === t.v;
  }
  function cardEl(card, opts = {}) {
    const d = document.createElement('div');
    d.className = 'card ' + (card.v === 'V' ? 'wild' : 'c-' + card.c) + (opts.extra || '');
    const label = card.v === 'V' ? 'V' : card.v;
    if (card.v === 'V') {
      d.innerHTML = '<span class="corner">V</span><span class="corner small">V</span><span class="wild-badge">COR</span>';
    } else {
      const centre = CENTER[card.v] || SYM[card.c];
      d.innerHTML = `<span class="corner">${label}${SYM[card.c]}</span><span class="corner small">${label}${SYM[card.c]}</span><span class="center">${centre}</span>`;
    }
    return d;
  }
  function render() {
    placar.textContent = `Tu ${score.me} · Computador ${score.cpu}`;
    rival.textContent = over ? '' : (pending2 ? `Montante de +${pending2} pendente` : (turn === 'me' ? 'É a tua vez' : 'Vez do computador'));
    maoCpu.innerHTML = '';
    hand.cpu.forEach(() => { const d = document.createElement('div'); d.className = 'card back'; maoCpu.appendChild(d); });
    contCpu.textContent = `${hand.cpu.length} cartas`;
    contTu.textContent = `${hand.me.length} cartas`;
    maoEl.innerHTML = '';
    const canAct = turn === 'me' && !busy && !over;
    hand.me.forEach((card, i) => {
      const d = cardEl(card, { extra: canAct && playable(card) ? ' jogavel' : '' });
      if (canAct && playable(card)) d.addEventListener('click', () => humanPlay(i));
      maoEl.appendChild(d);
    });
    virada.innerHTML = ''; virada.appendChild(cardEl(top()));
    monte.innerHTML = '';
    for (let i = 0; i < Math.min(3, Math.ceil(deck.length / 10)); i++) { const d = document.createElement('div'); d.className = 'card back'; d.style.left = i * 3 + 'px'; d.style.top = i * 3 + 'px'; monte.appendChild(d); }
    corAtual.style.setProperty('--c', { r: '#d9473b', y: '#e0a92c', b: '#2f6fb5', g: '#2d8a4e' }[colour]);
    corAtual.style.background = { r: '#d9473b', y: '#e0a92c', b: '#2f6fb5', g: '#2d8a4e' }[colour];
    const drawBtn = acoes.querySelector('#comprar');
    const mustDraw = turn === 'me' && !busy && !over && (pending2 > 0 ? !hand.me.some(c => c.v === '7') : !hand.me.some(playable));
    drawBtn.hidden = !mustDraw;
    drawBtn.textContent = pending2 ? `Comprar ${pending2}` : 'Comprar carta';
    const mauBtn = acoes.querySelector('#mau');
    mauBtn.hidden = !(turn === 'me' && !busy && !over && hand.me.length === 1 && !mauProtected && mauTimer);
    escolheCor.hidden = !(turn === 'me' && busy === 'colour');
  }
  function newRound(keepScore = true) {
    clearTimeout(mauTimer); mauTimer = null;
    deck = freshDeck(); discard = []; hand = { me: [], cpu: [] };
    for (let i = 0; i < 5; i++) { hand.me.push(deck.pop()); hand.cpu.push(deck.pop()); }
    let first = deck.pop();
    while (first.v === 'V') { deck.unshift(first); first = deck.pop(); }
    discard.push(first); colour = first.c; turn = 'me'; pending2 = 0; busy = false; over = false; mauProtected = false;
    if (!keepScore) score = { me: 0, cpu: 0 };
    aviso.textContent = 'Joga uma carta da mesma cor ou do mesmo valor. O V é coringa.';
    render();
  }
  function armMau(who) {
    clearTimeout(mauTimer); mauTimer = null;
    if (who === 'me') {
      mauProtected = false;
      mauTimer = setTimeout(() => {
        mauTimer = null;
        if (over || hand.me.length !== 1) return;
        hand.me.push(...draw(2));
        aviso.textContent = 'Não disseste Mau! O computador gritou Mau e compras duas cartas.';
        render();
      }, 4000);
    }
  }
  function finishRound(who) {
    over = true; clearTimeout(mauTimer); mauTimer = null;
    score[who]++;
    aviso.textContent = who === 'me' ? 'Ficaste sem cartas: ganhaste a ronda!' : 'O computador ficou sem cartas e ganhou a ronda.';
    acoes.querySelector('#nova').textContent = 'Nova ronda';
    render();
    setTimeout(() => { if (over) newRound(true); }, 2200);
  }
  function resolveSpecial(card, who) {
    const other = who === 'me' ? 'cpu' : 'me';
    if (card.v === '7') { pending2 += 2; return `+${pending2} para o adversário`; }
    if (card.v === 'A') return 'Ás inverte: o adversário perde a vez';
    if (card.v === 'J') return 'Valete pula: o adversário perde a vez';
    return '';
  }
  function afterPlay(who, card) {
    const other = who === 'me' ? 'cpu' : 'me';
    const note = resolveSpecial(card, who);
    render();
    if (!hand[who].length) { finishRound(who); return; }
    if (hand[who].length === 1) {
      if (who === 'cpu') note ? null : (aviso.textContent = 'O computador diz: Mau!');
      else { armMau('me'); aviso.textContent = 'Ficaste com uma carta! Carrega em Mau! para avisar.'; render(); }
    }
    if (card.v === '7' || card.v === 'A' || card.v === 'J') {
      if (card.v === '7') { turn = other; setTimeout(askForTwo, 500); return; }
      turn = who; setTimeout(() => { if (turn === 'cpu') cpuTurn(); else { aviso.textContent = `${note}. Jogas outra vez.`; render(); } }, 500);
      return;
    }
    turn = other;
    render();
    if (other === 'cpu') setTimeout(cpuTurn, 750);
  }
  function askForTwo() {
    if (over) return;
    if (turn === 'me') {
      aviso.textContent = `Levaste um 7: responde com outro 7 ou compra ${pending2}.`;
      render();
    } else {
      const sevens = hand.cpu.filter(c => c.v === '7');
      setTimeout(() => {
        if (over) return;
        if (sevens.length && Math.random() < 0.8) {
          const idx = hand.cpu.indexOf(sevens[0]);
          const card = hand.cpu.splice(idx, 1)[0];
          discard.push(card);
          aviso.textContent = 'O computador respondeu com outro 7!';
          afterPlay('cpu', card);
        } else {
          const n = pending2; pending2 = 0;
          hand.cpu.push(...draw(n));
          aviso.textContent = `O computador comprou ${n} cartas. A vez é tua.`;
          turn = 'me'; render();
        }
      }, 650);
    }
  }
  function humanPlay(i) {
    if (busy || over || turn !== 'me') return;
    const card = hand.me[i];
    if (!playable(card)) return;
    hand.me.splice(i, 1);
    if (card.v === 'V') {
      busy = 'colour';
      render();
      aviso.textContent = 'Escolheste o coringa: escolhe a cor da mesa.';
      return;
    }
    discard.push(card);
    afterPlay('me', card);
  }
  escolheCor.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const card = { c: null, v: 'V' };
    colour = b.dataset.c; discard.push(card); busy = false;
    aviso.textContent = `Escolheste a cor ${CNAME[colour]}.`;
    afterPlay('me', card);
  });
  function humanDraw() {
    if (turn !== 'me' || busy || over) return;
    const n = pending2 ? pending2 : 1;
    pending2 = 0;
    hand.me.push(...draw(n));
    aviso.textContent = n > 1 ? `Compraste ${n} cartas. A vez passa.` : 'Compraste uma carta. A vez passa.';
    turn = 'cpu'; render();
    setTimeout(cpuTurn, 750);
  }
  function cpuTurn() {
    if (window.DP_ONLINE || over || turn !== 'cpu') return;
    busy = true; render();
    setTimeout(() => {
      busy = false;
      if (over) return;
      const options = hand.cpu.filter(playable);
      if (pending2 > 0 && !options.length) {
        const n = pending2; pending2 = 0; hand.cpu.push(...draw(n));
        aviso.textContent = `O computador comprou ${n} cartas. A vez é tua.`; turn = 'me'; render(); return;
      }
      if (!options.length) {
        hand.cpu.push(...draw(1));
        aviso.textContent = 'O computador comprou uma carta e passou.';
        turn = 'me'; render(); return;
      }
      let best = options[0], bs = -99;
      for (const c of options) {
        let s = Math.random() * 0.4;
        const count = v => hand.cpu.filter(x => x.c === v && x.c).length;
        if (c.c === colour) s += 1;
        if (c.v === 'V') s -= 0.8;
        if (hand.me.length <= 2 && (c.v === '7' || c.v === 'J' || c.v === 'A')) s += 4;
        if (c.v === '7' && hand.me.length > 3) s -= 0.6;
        if (s > bs) { bs = s; best = c; }
      }
      hand.cpu.splice(hand.cpu.indexOf(best), 1);
      if (best.v === 'V') {
        const counts = ['r', 'y', 'b', 'g'].map(c => [c, hand.cpu.filter(x => x.c === c).length]).sort((a, b) => b[1] - a[1]);
        colour = counts[0][1] ? counts[0][0] : ['r', 'y', 'b', 'g'][Math.floor(Math.random() * 4)];
        discard.push(best);
        aviso.textContent = `O computador usou um coringa e escolheu ${CNAME[colour]}.`;
        afterPlay('cpu', best);
        return;
      }
      discard.push(best);
      aviso.textContent = `O computador jogou ${best.v}${SYM[best.c]}.`;
      afterPlay('cpu', best);
    }, 700);
  }
  const comprar = document.createElement('button');
  comprar.type = 'button'; comprar.id = 'comprar'; comprar.textContent = 'Comprar carta';
  comprar.addEventListener('click', humanDraw);
  const mau = document.createElement('button');
  mau.type = 'button'; mau.id = 'mau'; mau.className = 'mau-button'; mau.textContent = 'Mau!'; mau.hidden = true;
  mau.addEventListener('click', () => {
    if (!mauTimer) return;
    clearTimeout(mauTimer); mauTimer = null; mauProtected = true;
    aviso.textContent = 'Disseste Mau! Fica só com uma carta.';
    render();
  });
  const nova = document.createElement('button');
  nova.type = 'button'; nova.id = 'nova'; nova.className = 'secondary'; nova.textContent = 'Nova partida';
  nova.addEventListener('click', () => { score = { me: 0, cpu: 0 }; nova.textContent = 'Nova partida'; newRound(false); });
  for (const c of ['r', 'y', 'b', 'g']) { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.setAttribute('aria-label', CNAME[c]); escolheCor.appendChild(b); }
  acoes.append(comprar, mau, nova);
  window.DP_GAME={
    setSide(side){},
    getState(){return {deck,discard,hand,colour,turn,pending2,busy:typeof busy==='string'?busy:false,over,score,mauProtected};},
    setState(st,from){const swap=from&&window.DP_SIDE&&from!==window.DP_SIDE;deck=st.deck||[];discard=st.discard||[];hand=st.hand||hand;if(swap)hand={me:hand.cpu,cpu:hand.me};colour=st.colour;turn=st.turn||'me';if(swap)turn=turn==='me'?'cpu':'me';pending2=st.pending2||0;busy=st.busy||false;over=!!st.over;score=st.score||score;if(swap)score={me:score.cpu,cpu:score.me};mauProtected=!!st.mauProtected;render();}
  };
  newRound(false);
})();
