(() => {
  'use strict';
  const board = document.getElementById('galo');
  const placar = document.getElementById('placar');
  const rival = document.getElementById('rival');
  const aviso = document.getElementById('aviso');
  const acoes = document.getElementById('acoes');
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const names = {X: 'Tu (X)', O: 'Computador (O)'};
  let cells = Array(9).fill('');
  let human = 'X';
  let over = false;
  let busy = false;
  let stats = {X: 0, O: 0, D: 0};

  const cpu = () => human === 'X' ? 'O' : 'X';

  function winner(b) {
    for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return { p: b[a], line: [a, c, d] };
    return b.every(v => v) ? { p: 'D' } : null;
  }
  function minimax(b, turn, depth) {
    const w = winner(b);
    if (w) return w.p === 'D' ? 0 : (w.p === cpu() ? 10 - depth : depth - 10);
    let best = turn === cpu() ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) if (!b[i]) {
      b[i] = turn;
      const v = minimax(b, turn === 'X' ? 'O' : 'X', depth + 1);
      b[i] = '';
      best = turn === cpu() ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  }
  function cpuMove() {
    const free = cells.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    if (Math.random() < 0.12) return free[Math.floor(Math.random() * free.length)];
    let best = -Infinity, move = free[0];
    for (const i of free) {
      cells[i] = cpu();
      const v = minimax(cells, human, 1);
      cells[i] = '';
      if (v > best) { best = v; move = i; }
    }
    return move;
  }

  function label() {
    placar.textContent = `X ${stats.X} · O ${stats.O} · Empates ${stats.D}`;
    rival.textContent = `Marcas: ${names.X} vs ${names.O}`;
  }
  function render(winLine = []) {
    board.querySelectorAll('button').forEach((b, i) => {
      const v = cells[i];
      b.textContent = v;
      b.className = 'ttt-cell' + (v ? ' ' + v.toLowerCase() : '') + (winLine.includes(i) ? ' win' : '');
      b.disabled = over || busy || !!v || v === human;
      b.setAttribute('aria-label', `Casa ${i + 1}: ${v || 'vazia'}`);
    });
  }
  function finish() {
    const w = winner(cells);
    if (!w) return false;
    over = true;
    stats[w.p]++;
    render(w.line || []);
    label();
    if (w.p === 'D') aviso.textContent = 'Empate: ninguém fez três em linha. Começa uma nova partida.';
    else aviso.textContent = w.p === human ? 'Ganhaste! Três em linha.' : 'O computador fez três em linha. Tenta outra vez.';
    return true;
  }
  function play(i) {
    const next = cells.filter(Boolean).length % 2 === 0 ? 'X' : 'O';
    if (over || busy || cells[i] || (window.DP_ONLINE && (!window.DP_READY || next !== human))) return;
    cells[i] = human;
    render();
    if (finish()) return;
    if (window.DP_ONLINE) { busy = false; aviso.textContent = 'Jogada enviada. Aguarda o adversário.'; render(); return; }
    busy = true;
    render();
    aviso.textContent = 'O computador está a pensar…';
    setTimeout(() => {
      cells[cpuMove()] = cpu();
      busy = false;
      render();
      if (!finish()) aviso.textContent = 'A tua vez. Toca numa casa vazia.';
    }, 380);
  }
  function reset(startAs = human) {
    cells = Array(9).fill('');
    over = false;
    busy = false;
    human = window.DP_SIDE || startAs;
    render();
    label();
    aviso.textContent = human === 'X' ? 'A tua vez. Toca numa casa vazia.' : 'O computador começa…';
    if (!window.DP_ONLINE && human === 'O') { busy = true; render(); setTimeout(() => { cells[cpuMove()] = 'O'; busy = false; render(); aviso.textContent = 'A tua vez.'; }, 420); }
    acoes.querySelector('#troca').textContent = human === 'X' ? 'Começar como O' : 'Começar como X';
  }

  for (let i = 0; i < 9; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ttt-cell';
    b.addEventListener('click', () => play(i));
    board.appendChild(b);
  }
  const nova = document.createElement('button');
  nova.type = 'button'; nova.id = 'nova'; nova.textContent = 'Nova partida';
  nova.addEventListener('click', () => reset(human));
  const troca = document.createElement('button');
  troca.type = 'button'; troca.id = 'troca'; troca.className = 'secondary'; troca.textContent = 'Começar como O';
  troca.addEventListener('click', () => reset(human === 'X' ? 'O' : 'X'));
  acoes.append(nova, troca);
  window.DP_RESET = () => reset(window.DP_SIDE || human);
  window.DP_GAME={
    setSide(side){human=side==='O'?'O':'X';},
    getState(){return {cells,over,busy,stats,human};},
    setState(st){cells=st.cells||cells;over=!!st.over;busy=false;stats=st.stats||stats;render();label();}
  };
  reset();
})();
