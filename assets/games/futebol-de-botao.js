(() => {
  'use strict';
  const cv = document.getElementById('campo'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const placar = document.getElementById('placar'), rival = document.getElementById('rival');
  const aviso = document.getElementById('aviso'), acoes = document.getElementById('acoes');
  const TOP = 30, BOT = H - 30, L = 30, Rr = W - 30, GOAL_X0 = 210, GOAL_X1 = 390;
  const BP = 22, BR = 10, MAXV = 14, MAX_PULL = 150;
  const FR = 0.975;
  const START_ME = [[210, 700], [300, 770], [390, 700]];
  const START_CPU = [[210, 200], [300, 130], [390, 200]];
  let pieces = [], ball = null, turn = 'me', moving = false, drag = null, score = { me: 0, cpu: 0 }, over = false, flash = null, resetTimer = null;

  function layout() {
    pieces = [];
    START_ME.forEach(([x, y], i) => pieces.push({ x, y, vx: 0, vy: 0, r: BP, m: 4, team: 'me', i }));
    START_CPU.forEach(([x, y], i) => pieces.push({ x, y, vx: 0, vy: 0, r: BP, m: 4, team: 'cpu', i }));
    ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: BR, m: 1, ball: true };
    moving = false; drag = null;
  }
  function reset(kickoff) {
    clearTimeout(resetTimer); layout(); turn = kickoff; flash = null; update();
    aviso.textContent = turn === 'me' ? 'A tua vez: arrasta a partir de um dos teus botões vermelhos.' : 'O computador vai dar o toque…';
    if (turn === 'cpu') setTimeout(cpuShot, 900);
  }
  function update() {
    placar.textContent = `Tu ${score.me} · Computador ${score.cpu}`;
    rival.textContent = over ? '' : (turn === 'me' ? (moving ? 'A bola está a rolar…' : 'O teu turno') : 'Turno do computador');
    const b = acoes.querySelector('#nova'); if (b) b.textContent = 'Nova partida';
  }
  const bodies = () => [...pieces, ball];
  function step() {
    if (!moving) return;
    for (const b of bodies()) {
      b.x += b.vx; b.y += b.vy; b.vx *= FR; b.vy *= FR;
      if (Math.hypot(b.vx, b.vy) < 0.03) { b.vx = 0; b.vy = 0; }
    }
    const all = bodies();
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
      if (d >= min || d === 0) continue;
      const nx = dx / d, ny = dy / d, ov = min - d, tm = a.m + b.m;
      a.x -= nx * ov * (b.m / tm); a.y -= ny * ov * (b.m / tm);
      b.x += nx * ov * (a.m / tm); b.y += ny * ov * (a.m / tm);
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) { const imp = -(1 + 0.92) * rel / tm; a.vx -= imp * b.m * nx; a.vy -= imp * b.m * ny; b.vx += imp * a.m * nx; b.vy += imp * a.m * ny; }
    }
    for (const b of all) {
      if (b.x - b.r < L) { b.x = L + b.r; b.vx = Math.abs(b.vx) * 0.75; }
      if (b.x + b.r > Rr) { b.x = Rr - b.r; b.vx = -Math.abs(b.vx) * 0.75; }
      const inGoal = b.x > GOAL_X0 + b.r && b.x < GOAL_X1 - b.r;
      if (b.y - b.r < TOP && !inGoal) { b.y = TOP + b.r; b.vy = Math.abs(b.vy) * 0.75; }
      if (b.y + b.r > BOT && !inGoal) { b.y = BOT - b.r; b.vy = -Math.abs(b.vy) * 0.75; }
    }
    if (ball.y + ball.r < TOP) { goal('me'); return; }
    if (ball.y - ball.r > BOT) { goal('cpu'); return; }
    if (pieces.some(p => p.y + p.r < TOP + 2 || p.y - p.r > BOT - 2)) { layout(); moving = false; turn = turn === 'me' ? 'cpu' : 'me'; update(); if (turn === 'cpu') setTimeout(cpuShot, 800); return; }
    if (bodies().every(b => !b.vx && !b.vy)) {
      moving = false;
      turn = turn === 'me' ? 'cpu' : 'me';
      update();
      aviso.textContent = turn === 'me' ? 'A tua vez: arrasta a partir de um dos teus botões.' : 'Vez do computador…';
      if (turn === 'cpu') setTimeout(cpuShot, 700);
    }
  }
  function goal(who) {
    moving = false; score[who]++; update();
    flash = { text: who === 'me' ? 'GOLO!' : 'Golo do computador', sub: `${score.me} – ${score.cpu}`, t: 0 };
    if (score[who] >= 3) {
      over = true;
      aviso.textContent = who === 'me' ? `Ganhaste a partida por ${score.me}-${score.cpu}!` : `O computador ganhou por ${score.cpu}-${score.me}. Tenta outra vez.`;
      setTimeout(() => { reset('me'); over = false; aviso.textContent = 'A tua vez.'; }, 1800);
      return;
    }
    aviso.textContent = who === 'me' ? 'Golo! As peças voltam às posições e o computador recomeça.' : 'O computador marcou. Voltam às posições e a bola é tua.';
    resetTimer = setTimeout(() => reset(who === 'me' ? 'cpu' : 'me'), 1500);
  }
  function shoot(piece, dx, dy, power) {
    if (moving || over || piece.team !== turn) return;
    const v = 3 + Math.max(0, Math.min(1, power)) * (MAXV - 3);
    piece.vx = dx * v; piece.vy = dy * v; moving = true; flash = null; update();
    aviso.textContent = turn === 'me' ? 'Boa! Espera que a bola pare.' : 'O computador tocou a bola…';
  }
  function cpuShot() {
    if (window.DP_ONLINE || over || moving || turn !== 'cpu') return;
    const mine = pieces.filter(p => p.team === 'cpu');
    mine.sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    const p = mine[0];
    const target = { x: 300 + (Math.random() - 0.5) * 120, y: BOT + 10 };
    let a = Math.atan2(target.y - p.y, target.x - p.x) + (Math.random() - 0.5) * 0.16;
    const dist = Math.hypot(ball.x - p.x, ball.y - p.y) + Math.hypot(target.y - ball.y, target.x - ball.x);
    shoot(p, Math.cos(a), Math.sin(a), Math.min(1, dist / 900));
  }
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  cv.addEventListener('pointerdown', e => {
    if (moving || over || turn !== 'me') return;
    const p = pos(e);
    const mine = pieces.filter(q => q.team === 'me');
    mine.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    if (Math.hypot(mine[0].x - p.x, mine[0].y - p.y) > 46) { aviso.textContent = 'Toca mais perto de um dos teus botões vermelhos para o escolher.'; return; }
    drag = { piece: mine[0], start: p, current: p, dir: null, power: 0 };
    cv.setPointerCapture(e.pointerId);
    aviso.textContent = 'Puxa para trás: a direcção fica fixa e a distância define a força.';
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.current = pos(e);
    const px = drag.start.x - drag.current.x, py = drag.start.y - drag.current.y, len = Math.hypot(px, py);
    if (!drag.dir) { if (len < 8) return; drag.dir = { x: px / len, y: py / len }; }
    const along = Math.max(0, px * drag.dir.x + py * drag.dir.y);
    drag.power = Math.min(1, along / MAX_PULL);
  });
  function release(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.dir && d.power > 0.05) shoot(d.piece, d.dir.x, d.dir.y, d.power);
    else aviso.textContent = 'Puxa mais para trás para ganhar força.';
  }
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', () => { drag = null; });

  function pitch() {
    ctx.fillStyle = '#1d6a40'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.04)'; ctx.fillRect(0, i * H / 12, W, H / 12); }
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4;
    ctx.strokeRect(L, TOP, Rr - L, BOT - TOP);
    ctx.beginPath(); ctx.moveTo(L, H / 2); ctx.lineTo(Rr, H / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 70, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 6, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeRect(110, TOP, 380, 170); ctx.strokeRect(110, BOT - 170, 380, 170);
    ctx.beginPath(); ctx.arc(W / 2, TOP + 130, 4, 0, Math.PI * 2); ctx.arc(W / 2, BOT - 130, 4, 0, Math.PI * 2); ctx.fill();
    // balizas
    for (const [y0, y1] of [[TOP - 30, TOP], [BOT, BOT + 30]]) {
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(GOAL_X0, y0, GOAL_X1 - GOAL_X0, y1 - y0);
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.strokeRect(GOAL_X0, y0, GOAL_X1 - GOAL_X0, y1 - y0);
    }
    ctx.font = '800 22px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(47,111,181,.85)'; ctx.fillText('COMPUTADOR', W / 2, 74);
    ctx.fillStyle = 'rgba(200,57,46,.85)'; ctx.fillText('TU', W / 2, H - 48);
  }
  function disc(b, colour, ring) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.x + 2, b.y + 4, b.r, b.r * .9, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(b.x - b.r * .35, b.y - b.r * .4, b.r * .2, b.x, b.y, b.r);
    g.addColorStop(0, colour[0]); g.addColorStop(1, colour[1]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ring; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x - b.r * .55, b.y); ctx.lineTo(b.x + b.r * .55, b.y); ctx.stroke();
  }
  function draw() {
    pitch();
    for (const p of pieces) {
      const sel = drag && drag.piece === p;
      disc(p, p.team === 'me' ? ['#e0574b', '#8f1f16'] : ['#4a86c8', '#173f6e'], sel ? '#f0c85a' : (p.team === 'me' && turn === 'me' && !moving ? 'rgba(240,200,90,.75)' : 'rgba(255,255,255,.5)'));
    }
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(ball.x + 1.5, ball.y + 3, ball.r, ball.r * .9, 0, 0, Math.PI * 2); ctx.fill();
    const bg = ctx.createRadialGradient(ball.x - 3, ball.y - 4, 2, ball.x, ball.y, ball.r);
    bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#c9c9c9');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.stroke();
    if (drag && drag.dir && drag.piece) {
      const p = drag.piece, ux = drag.dir.x, uy = drag.dir.y, pull = drag.power * MAX_PULL;
      ctx.save(); ctx.strokeStyle = 'rgba(255,243,196,.95)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(p.x + ux * p.r, p.y + uy * p.r); ctx.lineTo(p.x + ux * 120, p.y + uy * 120); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#e8d7a8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x - ux * (p.r + 6), p.y - uy * (p.r + 6)); ctx.lineTo(p.x - ux * (p.r + 6 + pull), p.y - uy * (p.r + 6 + pull)); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(p.x - ux * (p.r + 18), p.y - uy * (p.r + 18)); ctx.rotate(Math.atan2(uy, ux));
      ctx.fillStyle = 'rgba(8,20,14,.72)'; ctx.fillRect(-40, -8, 80, 16); ctx.fillStyle = '#f0c25e'; ctx.fillRect(-38, -6, 76 * drag.power, 12); ctx.restore();
    }
    if (flash) {
      const a = Math.min(1, 1 - flash.t / 90);
      ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = 'rgba(10,26,18,.62)'; ctx.fillRect(0, H / 2 - 90, W, 180);
      ctx.fillStyle = '#fff'; ctx.font = '900 58px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(flash.text, W / 2, H / 2 - 2);
      ctx.fillStyle = '#f0c85a'; ctx.font = '800 36px system-ui,sans-serif'; ctx.fillText(flash.sub, W / 2, H / 2 + 48);
      ctx.globalAlpha = 1;
    }
  }
  let last = 0;
  function frame(t) {
    if (t - last > 15) { step(); if (flash) flash.t++; draw(); last = t; }
    requestAnimationFrame(frame);
  }
  const nova = document.createElement('button');
  nova.type = 'button'; nova.id = 'nova'; nova.textContent = 'Nova partida';
  nova.addEventListener('click', () => { score = { me: 0, cpu: 0 }; over = false; reset('me'); });
  acoes.append(nova);
  window.DP_GAME={
    setSide(side){if(side==='cpu'){turn='cpu';clearTimeout(resetTimer);}},
    getState(){return {pieces,ball,turn,moving,score,over,flash};},
    setState(st,from){const swap=from&&window.DP_SIDE&&from!==window.DP_SIDE;pieces=st.pieces||pieces;if(swap)pieces=pieces.map(p=>({...p,team:p.team==='me'?'cpu':'me'}));ball=st.ball||ball;turn=st.turn||'me';if(swap)turn=turn==='me'?'cpu':'me';moving=!!st.moving;score=st.score||score;if(swap)score={me:score.cpu,cpu:score.me};over=!!st.over;flash=st.flash||null;update();}
  };
  layout(); update(); requestAnimationFrame(frame);
})();
