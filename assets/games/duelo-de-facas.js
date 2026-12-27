(() => {
  'use strict';
  const cv = document.getElementById('tronco'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const placar = document.getElementById('placar'), rival = document.getElementById('rival');
  const aviso = document.getElementById('aviso'), acoes = document.getElementById('acoes');
  const chip = document.getElementById('turnoChip'), chipTxt = document.getElementById('turnoTxt');
  const hud = document.querySelector('.knife-hud');
  const pips = hud.querySelector('.score-pips');
  pips.outerHTML = '<div class="score-pips" id="pipsTu" title="Tu"></div><div class="score-pips" id="pipsCpu" title="Computador"></div>';
  hud.style.justifyContent = 'space-between';
  const CX = 230, CY = 300, RAD = 120, TARGET = 5, GAP = 0.26;
  let rot = 0, vel = 0.018, stuck = [], flying = null, falling = [], turn = 'me', busy = false, score = { me: 0, cpu: 0 }, streak = 0, over = false, cpuTimer = null, last = 0, shake = 0;

  function pipsRender() {
    for (const [n, el] of [[score.me, 'pipsTu'], [score.cpu, 'pipsCpu']]) {
      const box = document.getElementById(el); box.innerHTML = '';
      for (let i = 0; i < TARGET; i++) { const i2 = document.createElement('i'); if (i < n) i2.className = 'goal'; box.appendChild(i2); }
      box.querySelectorAll('i.goal').forEach(i2 => { i2.style.background = el === 'pipsTu' ? '#3d9a63' : '#4a86c8'; });
    }
  }
  function update() {
    placar.textContent = `Tu ${score.me} · Computador ${score.cpu}`;
    rival.textContent = over ? '' : `Acertos até ${TARGET}`;
    chip.classList.toggle('cpu', turn === 'cpu');
    chipTxt.textContent = over ? 'Duelo terminado' : (turn === 'me' ? 'A tua faca' : 'Faca do computador');
    pipsRender();
  }
  const norm = a => { a = a % (Math.PI * 2); return a < 0 ? a + Math.PI * 2 : a; };
  function minGap(phi) {
    let m = Math.PI;
    for (const s of stuck) { let d = Math.abs(norm(phi - s)); if (d > Math.PI) d = Math.PI * 2 - d; m = Math.min(m, d); }
    return m;
  }
  function nextSpeed() {
    streak++;
    if (streak % 3 === 0) { vel = (Math.random() < 0.5 ? -1 : 1) * (0.012 + Math.random() * 0.022); aviso.textContent = 'O tronco mudou de velocidade!'; }
  }
  function launch(who) {
    if (busy || over) return;
    busy = true;
    flying = { who, t: 0 };
    aviso.textContent = who === 'me' ? 'Faca lançada…' : 'O computador lançou a faca…';
  }
  function land() {
    const who = flying.who; flying = null;
    const phi = norm(-Math.PI / 2 - rot);
    const gap = minGap(phi);
    if (gap < GAP) {
      falling.push({ phi: Math.PI / 2, t: 0 });
      shake = 14;
      const other = who === 'me' ? 'cpu' : 'me';
      score[other]++;
      aviso.textContent = who === 'me' ? 'A tua faca bateu noutra faca! O ponto vai para o computador.' : 'O computador acertou numa faca. Ponto para ti!';
    } else {
      stuck.push(phi);
      score[who]++;
      aviso.textContent = who === 'me' ? 'Acerto! Segue a faca do computador.' : 'O computador acertou. É a tua vez.';
      nextSpeed();
    }
    update();
    if (score.me >= TARGET || score.cpu >= TARGET) {
      over = true; update();
      aviso.textContent = score.me >= TARGET ? `Ganhaste o duelo por ${score.me}-${score.cpu}!` : `O computador ganhou por ${score.cpu}-${score.me}. Tenta outra vez.`;
      acoes.querySelector('#nova').textContent = 'Novo duelo';
      return;
    }
    turn = turn === 'me' ? 'cpu' : 'me';
    busy = false; update();
    if (turn === 'cpu') scheduleCpu();
  }
  let cpuIntent = null;
  function scheduleCpu() {
    if (window.DP_ONLINE) return;
    clearTimeout(cpuTimer);
    cpuIntent = null;
    cpuTimer = setTimeout(() => {
      if (over || turn !== 'cpu') return;
      const pMiss = Math.min(0.42, 0.07 + stuck.length * 0.014);
      cpuIntent = Math.random() < pMiss ? 'miss' : 'hit';
    }, 500 + Math.random() * 500);
  }
  function cpuThink() {
    if (turn !== 'cpu' || over || busy || !cpuIntent) return;
    const gap = minGap(norm(-Math.PI / 2 - rot));
    if (cpuIntent === 'miss' ? gap < GAP * 0.55 : gap > GAP * 1.7) { const i = cpuIntent; cpuIntent = null; launch('cpu'); }
  }
  function cuePos() { return { x: CX, y: CY + RAD + 170 - (flying ? Math.min(1, flying.t / 7) * 150 : 0) }; }
  function frame(t) {
    if (t - last < 16) { requestAnimationFrame(frame); return; }
    last = t;
    rot += vel;
    if (!window.DP_ONLINE) cpuThink();
    if (flying) { flying.t++; if (flying.t >= 7) land(); }
    falling = falling.filter(f => { f.t++; f.phi += 0.09; return f.t < 50 && CX + Math.cos(f.phi) * 200 < W + 40 && CX + Math.cos(f.phi) * 200 > -40; });
    if (shake > 0) shake *= 0.85;
    draw();
    requestAnimationFrame(frame);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    ctx.translate(sx, sy);
    // chão
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(CX, CY + RAD + 96, 150, 26, 0, 0, Math.PI * 2); ctx.fill();
    // tronco
    const g = ctx.createRadialGradient(CX - 30, CY - 40, 20, CX, CY, RAD);
    g.addColorStop(0, '#c99a63'); g.addColorStop(1, '#7a4f2a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, CY, RAD, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(CX, CY); ctx.rotate(rot); ctx.clip && ctx.beginPath && ctx.arc(0, 0, RAD, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = 'rgba(90,55,25,.35)'; ctx.lineWidth = 2;
    for (let r = 18; r < RAD; r += 16) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(40 - i * 26, 0, RAD - 6, -0.4, 0.4); ctx.stroke(); }
    ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = '#5a3a1d'; ctx.beginPath(); ctx.arc(CX, CY, RAD + 2, 0, Math.PI * 2); ctx.stroke();
    // facas espetadas
    for (const s of stuck) knife(s + rot, true);
    for (const f of falling) { ctx.globalAlpha = Math.max(0, 1 - f.t / 50); knife(f.phi, false); ctx.globalAlpha = 1; }
    // faca pendente
    if (!flying && !over) {
      const p = cuePos();
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(turn === 'cpu' ? 0 : Math.sin(performance.now() / 300) * 0.02);
      blade(turn === 'me' ? '#e0574b' : '#4a86c8', -Math.PI / 2, p.y);
      ctx.restore();
    } else if (flying) {
      const p = cuePos();
      ctx.save(); ctx.translate(p.x, p.y); blade(flying.who === 'me' ? '#e0574b' : '#4a86c8', -Math.PI / 2, p.y); ctx.restore();
    }
    ctx.restore();
  }
  function knife(angle, stuckIn) {
    ctx.save(); ctx.translate(CX, CY); ctx.rotate(angle);
    const start = stuckIn ? RAD - 14 : 0;
    ctx.fillStyle = '#e9edf1'; ctx.beginPath();
    ctx.moveTo(start, -5); ctx.lineTo(start + 16, -7); ctx.lineTo(start + 16, 7); ctx.lineTo(start, 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,.45)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#2b2f36'; ctx.fillRect(start + 16, -3, 60, 6);
    ctx.restore();
  }
  function blade(colour, angle, baseY) {
    ctx.save(); ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = '#eef2f6'; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.lineTo(0, -70); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,.45)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-6, 2, 12, 44, 6) : ctx.rect(-6, 2, 12, 44); ctx.fill();
    ctx.fillStyle = '#1c2228'; ctx.fillRect(-14, 0, 28, 6);
    ctx.restore();
  }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); if (turn === 'me') launch('me'); });
  document.addEventListener('keydown', e => { if (e.code === 'Space' && turn === 'me' && document.activeElement === document.body) { e.preventDefault(); launch('me'); } });
  const throwBtn = document.createElement('button');
  throwBtn.type = 'button'; throwBtn.id = 'lancar'; throwBtn.textContent = 'Lançar faca';
  throwBtn.addEventListener('click', () => { if (turn === 'me') launch('me'); });
  const nova = document.createElement('button');
  nova.type = 'button'; nova.id = 'nova'; nova.className = 'secondary'; nova.textContent = 'Novo duelo';
  nova.addEventListener('click', () => { clearTimeout(cpuTimer); cpuIntent = null; rot = 0; vel = 0.018; stuck = []; flying = null; falling = []; score = { me: 0, cpu: 0 }; streak = 0; over = false; busy = false; turn = 'me'; nova.textContent = 'Novo duelo'; aviso.textContent = 'Toca no alvo quando a faca estiver longe das outras.'; update(); });
  acoes.append(throwBtn, nova);
  aviso.textContent = 'Toca no alvo (ou na barra de espaço) quando houver espaço entre as facas.';
  update();
  window.DP_GAME={
    setSide(side){if(side==='cpu'){turn='cpu';clearTimeout(cpuTimer);cpuIntent=null;}},
    getState(){return {rot,vel,stuck,flying,falling,turn,busy,score,streak,over,shake};},
    setState(st,from){const swap=from&&window.DP_SIDE&&from!==window.DP_SIDE;rot=st.rot||0;vel=st.vel||.018;stuck=st.stuck||[];flying=st.flying||null;falling=st.falling||[];if(swap&&flying)flying={...flying,who:flying.who==='me'?'cpu':'me'};turn=st.turn||'me';if(swap)turn=turn==='me'?'cpu':'me';busy=!!st.busy;score=st.score||score;if(swap)score={me:score.cpu,cpu:score.me};streak=st.streak||0;over=!!st.over;shake=st.shake||0;update();}
  };
  requestAnimationFrame(frame);
})();
