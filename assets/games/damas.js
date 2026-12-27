(() => {
  'use strict';
  const tab = document.getElementById('tabuleiro');
  const placar = document.getElementById('placar');
  const rival = document.getElementById('rival');
  const pecas = document.getElementById('pecas');
  const aviso = document.getElementById('aviso');
  const acoes = document.getElementById('acoes');
  let HUMAN = window.DP_SIDE || 'w', CPU = HUMAN === 'w' ? 'b' : 'w';
  const DIR4 = [[-1,-1],[-1,1],[1,-1],[1,1]];
  let bd, sel = -1, legal = [], over = false, busy = false, chainFrom = -1, last = -1, turn = 'w', moveId = 0;
  let score = { w: 0, b: 0 };
  const sq = i => ({ r: i >> 3, c: i & 7 });
  const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const opp = k => k === 'w' ? 'b' : 'w';

  function initBoard() {
    bd = Array(64).fill(null);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) bd[r * 8 + c] = { k: 'b', q: false };
        else if (r > 4) bd[r * 8 + c] = { k: 'w', q: false };
      }
    }
  }
  function capturesFrom(state, from, k, q) {
    const { r, c } = sq(from), out = [];
    for (const [dr, dc] of DIR4) {
      if (!q && (k === 'w' ? dr !== -1 : dr !== 1)) continue;
      const mr = r + dr, mc = c + dc;
      if (!inside(mr, mc)) continue;
      const m = state[mr * 8 + mc];
      if (!m || m.k === k) continue;
      if (q) {
        let tr = mr + dr, tc = mc + dc;
        while (inside(tr, tc) && !state[tr * 8 + tc]) { out.push({ to: tr * 8 + tc, cap: mr * 8 + mc }); tr += dr; tc += dc; }
      } else {
        const tr = mr + dr, tc = mc + dc;
        if (inside(tr, tc) && !state[tr * 8 + tc]) out.push({ to: tr * 8 + tc, cap: mr * 8 + mc });
      }
    }
    return out;
  }
  function promote(k, to) { return (k === 'w' && (to >> 3) === 0) || (k === 'b' && (to >> 3) === 7); }
  function applyStep(state, from, to, cap, k, q) {
    const nb = state.slice();
    const p = promote(k, to);
    nb[cap] = null; nb[from] = null; nb[to] = { k, q: q || p };
    return nb;
  }
  function captureSeqs(state, from, k, q, path, out) {
    let found = false;
    for (const o of capturesFrom(state, from, k, q)) {
      found = true;
      const step = { from, to: o.to, cap: o.cap };
      const p = promote(k, o.to);
      const nb = applyStep(state, from, o.to, o.cap, k, q);
      const cont = captureSeqs(nb, o.to, k, q || p, path.concat(step), out);
      if (!cont) out.push({ steps: path.concat(step), caps: path.length + 1 });
    }
    return found;
  }
  function allMoves(state, k) {
    const caps = [];
    for (let i = 0; i < 64; i++) { const p = state[i]; if (p && p.k === k) captureSeqs(state, i, k, p.q, [], caps); }
    if (caps.length) return caps;
    const mv = [];
    for (let i = 0; i < 64; i++) {
      const p = state[i]; if (!p || p.k !== k) continue;
      const { r, c } = sq(i);
      const dirs = p.q ? DIR4 : (k === 'w' ? [[-1,-1],[-1,1]] : [[1,-1],[1,1]]);
      for (const [dr, dc] of dirs) {
        const tr = r + dr, tc = c + dc;
        if (!inside(tr, tc) || state[tr * 8 + tc]) continue;
        mv.push({ steps: [{ from: i, to: tr * 8 + tc }], caps: 0 });
      }
    }
    return mv;
  }
  function applyMove(state, m) {
    let s = state.slice();
    for (const st of m.steps) { const p = s[st.from]; s = applyStep(s, st.from, st.to, st.cap, p.k, p.q); }
    return s;
  }
  function evaluate(state) {
    let v = 0;
    for (let i = 0; i < 64; i++) {
      const p = state[i]; if (!p) continue;
      const { r } = sq(i);
      const adv = p.k === 'w' ? 7 - r : r;
      const val = (p.q ? 34 : 10 + adv * 0.45);
      v += p.k === 'w' ? val : -val;
    }
    return v;
  }
  function search(state, k, depth, alpha, beta) {
    const moves = allMoves(state, k);
    if (!moves.length) return k === HUMAN ? -9999 + (5 - depth) : 9999 - (5 - depth);
    if (depth === 0) return evaluate(state);
    if (k === HUMAN) {
      let best = -Infinity;
      for (const m of moves) { best = Math.max(best, search(applyMove(state, m), CPU, depth - 1, alpha, beta)); alpha = Math.max(alpha, best); if (beta <= alpha) break; }
      return best;
    }
    let best = Infinity;
    for (const m of moves) { best = Math.min(best, search(applyMove(state, m), HUMAN, depth - 1, alpha, beta)); beta = Math.min(beta, best); if (beta <= alpha) break; }
    return best;
  }
  function cpuChoose() {
    const moves = allMoves(bd, CPU);
    if (Math.random() < 0.08) return moves[Math.floor(Math.random() * moves.length)];
    let best = Infinity, pick = moves[0];
    const ordered = moves.slice().sort((a, b) => b.caps - a.caps);
    for (const m of ordered) { const v = search(applyMove(bd, m), HUMAN, 4, -Infinity, Infinity); if (v < best) { best = v; pick = m; } }
    return pick;
  }

  const targets = () => new Set(legal.filter(m => m.steps[0].from === sel).map(m => m.steps[0].to));
  function counts() {
    let w = 0, b = 0;
    for (const p of bd) if (p) p.k === 'w' ? w++ : b++;
    return { w, b };
  }
  function updateInfo() {
    const c = counts();
    placar.textContent = `Partidas: Tu ${score.w} · Computador ${score.b}`;
    pecas.innerHTML = `<span><i class="dot me" style="display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:50%;background:#f2ecdd;box-shadow:inset 0 0 0 2px #8f8672"></i>Tu: ${c.w} peças</span><span><i class="dot cpu" style="display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:50%;background:#1d262e"></i>Computador: ${c.b} peças</span>`;
  }
  function render() {
    const tg = sel >= 0 ? targets() : new Set();
    const capTargets = new Set(legal.filter(m => m.steps[0].from === sel && m.steps[0].cap >= 0).map(m => m.steps[0].to));
    tab.querySelectorAll('button').forEach((btn, i) => {
      const dark = (sq(i).r + sq(i).c) % 2 === 1;
      btn.className = dark ? 'escura' : 'clara';
      if (i === last) btn.classList.add('ultimo');
      if (i === sel) btn.classList.add('sel');
      if (tg.has(i)) btn.classList.add(capTargets.has(i) ? 'captura' : 'destino');
      const p = bd[i];
      btn.innerHTML = p ? `<span class="pca ${p.k}${p.q ? ' rei' : ''}"></span>` : '';
      const kind = p ? (p.k === 'w' ? 'peça tua' : 'peça do computador') + (p.q ? ' (dama)' : '') : (dark ? 'casa escura' : 'casa clara');
      btn.setAttribute('aria-label', `Linha ${sq(i).r + 1}, coluna ${sq(i).c + 1}: ${kind}`);
    });
    updateInfo();
    rival.textContent = over ? '' : (busy ? 'Vez do computador' : 'É a tua vez: escolhe uma peça');
  }
  function finish(msg) {
    over = true;
    const youWon = msg === 'win';
    score[youWon ? 'w' : 'b']++;
    aviso.textContent = youWon ? 'Ganhaste! O computador ficou sem movimentos.' : 'O computador ganhou: ficaste sem peças ou sem movimentos.';
    render();
    const btn = acoes.querySelector('#nova');
    if (btn) btn.textContent = 'Nova partida';
  }
  function checkEnd() {
    if (!allMoves(bd, HUMAN).length) { finish('lose'); return true; }
    return false;
  }
  function cpuTurn() {
    if (window.DP_ONLINE) return;
    busy = true; sel = -1; legal = []; render();
    setTimeout(() => {
      const m = cpuChoose();
      if (!m) { finish('win'); return; }
      bd = applyMove(bd, m);
      last = m.steps[m.steps.length - 1].to;
      busy = false;
      if (!allMoves(bd, HUMAN).length) { finish('lose'); return; }
      legal = allMoves(bd, HUMAN);
      const caps = legal[0] && legal[0].caps > 0;
      aviso.textContent = caps ? 'Há captura obrigatória: tens de comer.' : 'A tua vez. Escolhe uma peça.';
      render();
    }, 320);
  }
  function click(i) {
    if (over || busy || (window.DP_ONLINE && (!window.DP_READY || turn !== HUMAN))) return;
    const tg = sel >= 0 ? targets() : new Set();
    if (tg.has(i)) {
      const from = sel;
      const move = legal.find(m => m.steps[0].from === from && m.steps[0].to === i);
      const st = move.steps[0];
      const p = bd[from];
      bd = applyStep(bd, st.from, st.to, st.cap, p.k, p.q);
      last = i;
      if (move.caps && move.steps.length > 1) {
        const rest = legal.filter(m => m.steps[0].from === from && m.steps[0].to === i);
        if (rest.length) {
          legal = rest.map(m => ({ steps: m.steps.slice(1), caps: m.caps - 1 }));
          sel = i;
          aviso.textContent = 'Captura em cadeia: continua com a mesma peça.';
          moveId++;
          render();
          window.DP_ON_STATE?.();
          return;
        }
      }
      sel = -1; legal = [];
      turn = CPU;
      moveId++;
      render();
      window.DP_ON_STATE?.();
      if (checkEnd()) return;
      legal = allMoves(bd, HUMAN);
      const promoted = (p.k === 'w' && (i >> 3) === 0) && !p.q;
      aviso.textContent = promoted ? 'Promoveste a dama!' : (legal[0] && legal[0].caps > 0 ? 'Há captura obrigatória: tens de comer.' : 'Boa jogada. Vez do computador…');
      if (!window.DP_ONLINE) cpuTurn();
      return;
    }
    const p = bd[i];
    if (p && p.k === HUMAN) {
      if (!legal.length) legal = allMoves(bd, HUMAN);
      const mine = legal.filter(m => m.steps[0].from === i);
      if (!mine.length) { aviso.textContent = legal[0] && legal[0].caps > 0 ? 'Esta peça não pode capturar. A captura é obrigatória.' : 'Essa peça não tem movimentos.'; sel = i; render(); return; }
      sel = i;
      aviso.textContent = mine[0].caps > 0 ? 'Toca na peça do computador para comer.' : 'Toca numa casa marcada.';
      render();
    } else if (p) {
      aviso.textContent = 'Essa é uma peça do computador.';
    }
  }
  window.DP_RESET = () => reset();
  function reset() {
    if (window.DP_SIDE) { HUMAN = window.DP_SIDE; CPU = HUMAN === 'w' ? 'b' : 'w'; }
    initBoard(); sel = -1; legal = allMoves(bd, HUMAN); over = false; busy = false; chainFrom = -1; last = -1; turn = 'w'; moveId = 0;
    aviso.textContent = 'Escolhe uma peça clara. A captura é obrigatória.';
    const btn = acoes.querySelector('#nova'); if (btn) btn.textContent = 'Recomeçar partida';
    render();
  }

  for (let i = 0; i < 64; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.addEventListener('click', () => click(i));
    tab.appendChild(b);
  }
  const nova = document.createElement('button');
  nova.type = 'button'; nova.id = 'nova'; nova.textContent = 'Recomeçar partida';
  nova.addEventListener('click', reset);
  acoes.append(nova);
  window.DP_GAME={
    setSide(side){HUMAN=side==='b'?'b':'w';CPU=HUMAN==='w'?'b':'w';},
    getState(){return {bd,turn,over,score,last,moveId};},
    setState(st){if(!st||Number(st.moveId||0)<moveId)return;bd=st.bd||bd;turn=st.turn||'w';over=!!st.over;score=st.score||score;last=st.last??last;moveId=Number(st.moveId)||0;sel=-1;legal=turn===HUMAN?allMoves(bd,HUMAN):[];busy=false;render();}
  };
  reset();
})();
