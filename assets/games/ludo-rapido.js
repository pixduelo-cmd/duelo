(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('ludo');
  const placar = document.getElementById('placar'), rival = document.getElementById('rival');
  const aviso = document.getElementById('aviso'), acoes = document.getElementById('acoes');
  const dado = document.getElementById('dado'), dadoTxt = document.getElementById('dadoTxt'), peoesBox = document.getElementById('peoes');
  const PATH = [[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14]];
  const PL = {
    me: { start: 0, col: '#2d8a4e', light: '#dff0e5', name: 'Tu', base: [[2.5, 11.5], [4.5, 13.5]], box: [9, 9], home: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8], [7, 7]] },
    cpu: { start: 10, col: '#e0a92c', light: '#fbefcf', name: 'Computador', base: [[2.5, 2.5], [4.5, 4.5]], box: [0, 0], home: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7]] }
  };
  const SAFE = new Set([0, 8, 21, 34, 47]);
  const GOAL = 58;
  const FACE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  let pawns = { me: [-1, -1], cpu: [-1, -1] };
  let turn = 'me', busy = false, over = false, pending = [], roll = 0, score = { me: 0, cpu: 0 };

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(n);
    return n;
  }
  function build() {
    svg.innerHTML = '';
    el('rect', { x: -0.5, y: -0.5, width: 15, height: 15, rx: 0.4, fill: '#fbfcfb' });
    for (const pl of ['cpu', 'me']) {
      const P = PL[pl], [bx, by] = P.box;
      el('rect', { x: bx - 0.5, y: by - 0.5, width: 6, height: 6, fill: P.light, stroke: '#d9e2da', 'stroke-width': .06 });
      el('rect', { x: bx + 0.4, y: by + 0.4, width: 5.2, height: 5.2, rx: .6, fill: P.col, opacity: .92 });
      el('rect', { x: bx + 1.3, y: by + 1.3, width: 3.4, height: 3.4, rx: .5, fill: '#fff' });
    }
    const starts = Object.values(PL);
    PATH.forEach(([x, y], i) => {
      const owner = starts.find(s => s.start === i);
      const homeCol = starts.find(s => (s.start + 52) % 52 === (i + 1) % 52);
      el('rect', { x: x - 0.46, y: y - 0.46, width: .92, height: .92, rx: .14, fill: owner ? owner.col : (homeCol ? homeCol.light : '#fff'), stroke: '#cbd6cd', 'stroke-width': .05 });
      if (SAFE.has(i) && !owner) el('text', { x, y: y + .22, 'text-anchor': 'middle', 'font-size': .62, fill: '#9aa8a0' }, svg).textContent = '★';
      if (owner) el('text', { x, y: y + .24, 'text-anchor': 'middle', 'font-size': .56, fill: '#fff', 'font-weight': 800 }, svg).textContent = owner.name === 'Tu' ? 'T' : 'C';
    });
    // caminhos de casa
    for (const pl of ['me', 'cpu']) PL[pl].home.forEach(([x, y], k) => el('rect', { x: x - .46, y: y - .46, width: .92, height: .92, rx: .14, fill: PL[pl].col, opacity: .35 + k * .08, stroke: '#cbd6cd', 'stroke-width': .05 }));
    const tris = [[[6, 6], [8, 6], [7, 7], PL.cpu.col], [[8, 6], [8, 8], [7, 7], '#2f6fb5'], [[8, 8], [6, 8], [7, 7], '#c8392e'], [[6, 8], [6, 6], [7, 7], PL.me.col]];
    tris.forEach(([a, b, c, f]) => el('polygon', { points: `${a} ${b} ${c}`, fill: f, stroke: '#fff', 'stroke-width': .08 }));
    for (const pl of ['me', 'cpu']) for (let i = 0; i < 2; i++) {
      const g = el('g', { class: 'ludo-pawn' + (pl === 'me' ? ' mine' : ''), 'data-pl': pl, 'data-i': i });
      el('ellipse', { cx: 0, cy: .28, rx: .34, ry: .16, fill: 'rgba(0,0,0,.25)' }, g);
      el('circle', { cx: 0, cy: 0, r: .38, fill: pl === 'me' ? '#3aa562' : '#eab63c', stroke: '#fff', 'stroke-width': .09 }, g);
      el('circle', { cx: 0, cy: -.08, r: .12, fill: '#fff', opacity: .8 }, g);
      g.addEventListener('click', () => pick(pl, i));
    }
  }
  const idxOf = (pl, pos) => (PL[pl].start + pos) % 52;
  const cellOf = (pl, pos) => pos < 52 ? PATH[idxOf(pl, pos)] : PL[pl].home[pos - 52];
  function pawnXY(pl, i) {
    const pos = pawns[pl][i];
    let [x, y] = pos < 0 ? PL[pl].base[i] : cellOf(pl, pos);
    const same = pawns[pl].filter((p, j) => j !== i && p === pos).length + (pos < 0 ? 0 : 0);
    if (same && pos >= 0) x += i === 0 ? -.18 : .18;
    return [x, y];
  }
  function renderPawns() {
    svg.querySelectorAll('.ludo-pawn').forEach(g => {
      const pl = g.dataset.pl, i = +g.dataset.i;
      const [x, y] = pawnXY(pl, i);
      g.setAttribute('transform', `translate(${x} ${y})`);
      const can = pending.some(m => m.pl === pl && m.i === i);
      g.style.opacity = can || pl === 'me' ? 1 : .95;
      g.style.filter = can ? 'drop-shadow(0 0 0.25px #f0c85a) drop-shadow(0 0 0.35px #d6a52a)' : '';
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `${PL[pl].name} peão ${i + 1}: ${pawns[pl][i] < 0 ? 'na base' : pawns[pl][i] === GOAL ? 'na meta' : 'casa ' + (pawns[pl][i] + 1)}`);
    });
  }
  function setDie(n) {
    dado.innerHTML = '';
    for (let i = 0; i < 9; i++) { const d = document.createElement('i'); if (FACE[n].includes(i)) d.className = 'on'; dado.appendChild(d); }
  }
  function update() {
    const done = pl => pawns[pl].filter(p => p === GOAL).length;
    placar.textContent = `Tu ${score.me} · Computador ${score.cpu}`;
    rival.textContent = over ? '' : `Peões na meta: ${done('me')}/2 · ${done('cpu')}/2`;
    renderPawns();
    peoesBox.innerHTML = '';
    for (const pl of ['me', 'cpu']) for (let i = 0; i < 2; i++) {
      const m = pending.find(x => x.pl === pl && x.i === i);
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = `${PL[pl].name === 'Tu' ? 'Peão' : 'Peão do CPU'} ${i + 1}`;
      if (m) b.classList.add('pode');
      b.disabled = !m || pl !== 'me';
      b.addEventListener('click', () => pick(pl, i));
      peoesBox.appendChild(b);
    }
  }
  function movesFor(pl, d) {
    const out = [];
    pawns[pl].forEach((pos, i) => {
      if (pos === -1) { if (d === 6) out.push({ pl, i, to: 0 }); return; }
      if (pos + d <= GOAL) out.push({ pl, i, to: pos + d });
    });
    return out;
  }
  function applyMove(m) {
    const other = m.pl === 'me' ? 'cpu' : 'me';
    pawns[m.pl][m.i] = m.to;
    let captured = 0;
    if (m.to < 52) {
      const idx = idxOf(m.pl, m.to);
      if (!SAFE.has(idx)) pawns[other].forEach((pos, j) => { if (pos >= 0 && pos < 52 && idxOf(other, pos) === idx) { pawns[other][j] = -1; captured++; } });
    }
    return captured;
  }
  function checkWin(pl) {
    if (pawns[pl].every(p => p === GOAL)) {
      over = true; score[pl]++;
      aviso.textContent = pl === 'me' ? 'Ganhaste! Os teus dois peões chegaram à meta.' : 'O computador levou os dois peões à meta. Tenta outra vez.';
      acoes.querySelector('#nova').textContent = 'Nova partida';
      update();
      return true;
    }
    return false;
  }
  function afterMove(pl, d, captured) {
    if (checkWin(pl)) return;
    if (captured) aviso.textContent = pl === 'me' ? `Comeste ${captured} peão(ões) do computador!` : 'O computador comeu um peão teu. Ele volta à base.';
    if (d === 6) {
      if (!captured) aviso.textContent = pl === 'me' ? 'Tiraste 6: lança outra vez.' : 'O computador tira de novo.';
      nextTurn(pl, true);
    } else nextTurn(pl === 'me' ? 'cpu' : 'me', false);
  }
  function nextTurn(pl, again) {
    turn = pl; pending = []; update();
    if (pl === 'cpu') { dadoTxt.textContent = 'O computador vai lançar…'; setTimeout(cpuTurn, 700); }
    else { dadoTxt.textContent = again ? 'Lança outra vez' : 'Lança o dado'; }
  }
  function rollDie() {
    busy = true; dado.classList.remove('rolar'); void dado.offsetWidth; dado.classList.add('rolar');
    let n = 0, ticks = 0;
    const iv = setInterval(() => { n = 1 + Math.floor(Math.random() * 6); setDie(n); if (++ticks > 7) { clearInterval(iv); finishRoll(n); } }, 55);
  }
  function finishRoll(n) {
    roll = n; setDie(n); busy = false;
    if (turn === 'me') {
      pending = movesFor('me', n);
      if (!pending.length) { aviso.textContent = `Saiu ${n}. Sem jogadas possíveis: a vez passa.`; dadoTxt.textContent = `Saiu ${n}`; setTimeout(() => nextTurn('cpu', false), 900); return; }
      if (pending.length === 1) { setTimeout(() => doMove(pending[0]), 300); return; }
      aviso.textContent = `Saiu ${n}: escolhe o peão a mover.`;
      dadoTxt.textContent = `Saiu ${n}`; update();
    } else {
      const ms = movesFor('cpu', n);
      if (!ms.length) { aviso.textContent = `O computador tirou ${n} e passa a vez.`; dadoTxt.textContent = `Saiu ${n}`; setTimeout(() => nextTurn('me', false), 800); return; }
      setTimeout(() => doMove(cpuChoose(ms)), 450);
    }
  }
  function doMove(m) {
    const d = roll;
    const captured = applyMove(m);
    pending = [];
    update();
    setTimeout(() => afterMove(m.pl, d, captured), 420);
  }
  function pick(pl, i) {
    if (pl !== 'me' || turn !== 'me' || busy) return;
    const m = pending.find(x => x.i === i);
    if (m) doMove(m);
  }
  function cpuChoose(ms) {
    let best = ms[0], bs = -1e9;
    for (const m of ms) {
      let s = m.to * 0.2;
      if (m.to === GOAL) s += 1000;
      if (m.to < 52) {
        const idx = idxOf('cpu', m.to);
        if (!SAFE.has(idx) && pawns.me.some(p => p >= 0 && p < 52 && idxOf('me', p) === idx)) s += 300;
      }
      if (m.to >= 52) s += 60;
      if (m.to === 0) s += 30;
      if (s > bs) { bs = s; best = m; }
    }
    return best;
  }
  function cpuTurn() {
    if (window.DP_ONLINE || over) return;
    turn = 'cpu'; rollDie();
  }
  const lancar = document.createElement('button');
  lancar.type = 'button'; lancar.id = 'lancar'; lancar.textContent = 'Lançar dado';
  lancar.addEventListener('click', () => { if (!over && !busy && turn === 'me' && !pending.length) { aviso.textContent = 'A lançar…'; rollDie(); } });
  const nova = document.createElement('button');
  nova.type = 'button'; nova.id = 'nova'; nova.className = 'secondary'; nova.textContent = 'Nova partida';
  nova.addEventListener('click', () => { pawns = { me: [-1, -1], cpu: [-1, -1] }; over = false; busy = false; pending = []; roll = 0; turn = 'me'; nova.textContent = 'Nova partida'; setDie(1); aviso.textContent = 'Tira 6 para pôr um peão na pista. Lança o dado.'; dadoTxt.textContent = 'Lança o dado'; update(); });
  acoes.append(lancar, nova);
  build(); setDie(1); update();
  window.DP_GAME={
    setSide(side){if(side==='cpu')PL.me.name='Adversário';},
    getState(){return {pawns,turn,busy,over,pending,roll,score};},
    setState(st,from){const swap=from&&window.DP_SIDE&&from!==window.DP_SIDE;pawns=st.pawns||pawns;if(swap)pawns={me:pawns.cpu,cpu:pawns.me};turn=st.turn||'me';if(swap)turn=turn==='me'?'cpu':'me';busy=!!st.busy;over=!!st.over;pending=st.pending||[];roll=st.roll||0;score=st.score||score;if(swap)score={me:score.cpu,cpu:score.me};setDie(roll||1);update();}
  };
  aviso.textContent = 'Tira 6 para pôr um peão na pista. Lança o dado.';
})();
