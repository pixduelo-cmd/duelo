(() => {
  'use strict';
  const baliza = document.getElementById('baliza');
  const bola = document.getElementById('bola');
  const guarda = document.createElement('div');
  guarda.className = 'keeper'; guarda.id = 'guarda';
  baliza.appendChild(guarda);
  const msg = document.getElementById('msg'), msgTxt = document.getElementById('msgTxt');
  const pipsTu = document.getElementById('pipsTu'), pipsCpu = document.getElementById('pipsCpu');
  const placar = document.getElementById('placar'), rival = document.getElementById('rival');
  const aviso = document.getElementById('aviso'), acoes = document.getElementById('acoes');
  const state = { tu: [], cpu: [], sudden: false, phase: 'bate', busy: false, over: false };
  const zones = [];

  for (let z = 0; z < 9; z++) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'zone'; btn.dataset.z = z;
    const row = Math.floor(z / 3), col = z % 3;
    btn.style.left = col * 33.333 + '%'; btn.style.top = (2 - row) * 33.333 + '%';
    btn.style.width = '33.334%'; btn.style.height = '33.334%';
    btn.addEventListener('click', () => act(z));
    baliza.appendChild(btn); zones.push(btn);
  }
  const cell = z => ({ row: Math.floor(z / 3), col: z % 3 });
  function goalPoint(z) { const { row, col } = cell(z); return { left: (22 + col * 28) + '%', bottom: (40.3 + row * 20.67) + '%' }; }
  function keeperPos(z) { const { row, col } = cell(z); return { left: (14 + col * 28) + '%', bottom: ((row * 20) - 2) + '%', rot: col === 1 ? '0deg' : (col === 0 ? '-26deg' : '26deg') }; }
  const goals = list => list.filter(r => r === 'g').length;
  function pipCount() {
    const n = Math.max(5, state.tu.length, state.cpu.length);
    for (const [side, el] of [[state.tu, pipsTu], [state.cpu, pipsCpu]]) {
      el.innerHTML = '';
      for (let i = 0; i < n; i++) { const i2 = document.createElement('i'); i2.className = side[i] === 'g' ? 'goal' : side[i] === 'm' ? 'miss' : ''; el.appendChild(i2); }
    }
    placar.textContent = `Tu ${goals(state.tu)} · Computador ${goals(state.cpu)}`;
    rival.textContent = state.sudden ? 'Desempate súbito' : `Ronda ${Math.min(state.tu.length + 1, 5)} de 5`;
  }
  function setZones(on, mode) {
    zones.forEach(b => { b.disabled = !on; b.title = mode === 'def' ? 'Atirar-me aqui' : 'Bater aqui'; });
  }
  const show = t => { msgTxt.textContent = t; msg.classList.add('show'); };
  const hide = () => msg.classList.remove('show');
  function keeperPick(batZ) {
    const r = Math.random();
    if (r < 0.2) return Math.floor(Math.random() * 9);
    if (r < 0.65) { const { row, col } = cell(batZ); return row * 3 + (Math.random() < 0.5 ? Math.max(0, col - 1) : Math.min(2, col + 1)); }
    return [1, 3, 5, 7][Math.floor(Math.random() * 4)];
  }
  function cpuShotZone() {
    const r = Math.random();
    if (r < 0.09) return -1;
    if (r < 0.6) return [0, 2, 6, 8][Math.floor(Math.random() * 4)];
    return Math.floor(Math.random() * 9);
  }
  function resetBall() {
    bola.classList.remove('roll'); bola.style.left = '50%'; bola.style.bottom = '5%';
    guarda.style.left = '50%'; guarda.style.bottom = '-4%'; guarda.style.transform = 'translateX(-50%) rotate(0deg)';
  }
  function phaseText() {
    if (state.over) return;
    if (state.phase === 'bate') { setZones(true, 'bat'); aviso.textContent = 'É a tua vez de bater. Toca na zona da baliza para onde queres marcar.'; }
    else { setZones(true, 'def'); aviso.textContent = 'Agora defendes. Escolhe a zona para onde te atiras.'; }
    pipCount();
  }
  function act(z) {
    if (state.busy || state.over) return;
    const defend = state.phase === 'def';
    if (!defend && state.phase !== 'bate') return;
    state.busy = true; setZones(false); resetBall();
    const shotZ = defend ? cpuShotZone() : z;
    const keeperZ = defend ? z : keeperPick(z);
    const shotOut = shotZ === -1;
    setTimeout(() => { const kp = keeperPos(keeperZ); guarda.style.left = kp.left; guarda.style.bottom = kp.bottom; guarda.style.transform = `translateX(-50%) rotate(${kp.rot})`; }, 60);
    setTimeout(() => {
      const p = shotOut ? { left: (z % 3 === 0 ? '-3%' : '103%'), bottom: '56%' } : goalPoint(shotZ);
      bola.style.left = p.left; bola.style.bottom = p.bottom; bola.classList.add('roll');
    }, 240);
    setTimeout(() => {
      const saved = shotOut || keeperZ === shotZ;
      const scored = !saved;
      (defend ? state.cpu : state.tu).push(scored ? 'g' : 'm');
      pipCount();
      if (saved) show(shotOut ? 'Fora!' : (defend ? 'Defendeste!' : 'Defendeu!'));
      else show(defend ? 'Golo do computador' : 'Golo!');
      aviso.textContent = shotOut ? (defend ? 'O computador mandou a bola fora. Sem golo.' : 'A bola passou ao lado da baliza.')
        : saved ? (defend ? 'Grande defesa: atiraste-te para o lado certo.' : 'O goleiro adivinhou o canto.')
          : (defend ? 'O computador marcou.' : 'Marcaste: a bola entrou longe do goleiro.');
      setTimeout(() => { hide(); resetBall(); state.busy = false; next(); }, 1250);
    }, 800);
  }
  function decided() {
    const a = goals(state.tu), b = goals(state.cpu);
    if (state.sudden) return (state.tu.length === state.cpu.length && a !== b) ? (a > b ? 'w' : 'l') : null;
    const leftTu = Math.max(0, 5 - state.tu.length), leftCpu = Math.max(0, 5 - state.cpu.length);
    if (a > b + leftCpu) return 'w';
    if (b > a + leftTu) return 'l';
    if (state.tu.length === 5 && state.cpu.length === 5) return a !== b ? (a > b ? 'w' : 'l') : null;
    return null;
  }
  function finish(res) {
    state.over = true; setZones(false);
    aviso.textContent = res === 'w' ? `Ganhaste o duelo por ${goals(state.tu)}-${goals(state.cpu)}!` : `O computador ganhou por ${goals(state.cpu)}-${goals(state.tu)}. Tenta outra vez.`;
    acoes.querySelector('#nova').textContent = 'Novo duelo';
  }
  function next() {
    const res = decided();
    if (res) { finish(res); return; }
    if (!state.sudden && state.tu.length === 5 && state.cpu.length === 5) { state.sudden = true; aviso.textContent = 'Empate a cinco: vamos a desempate súbito.'; }
    state.phase = state.phase === 'bate' ? 'def' : 'bate';
    if (state.phase === 'def') setTimeout(phaseText, 450); else phaseText();
  }
  const nova = document.createElement('button');
  nova.type = 'button'; nova.id = 'nova'; nova.textContent = 'Novo duelo';
  nova.addEventListener('click', reset);
  acoes.append(nova);
  function reset() {
    Object.assign(state, { tu: [], cpu: [], sudden: false, phase: 'bate', busy: false, over: false });
    nova.textContent = 'Novo duelo';
    resetBall(); hide(); phaseText();
  }
  window.DP_GAME={
    setSide(side){if(side==='cpu'){state.phase='def';}},
    getState(){return JSON.parse(JSON.stringify(state));},
    setState(st,from){Object.assign(state,st||{});if(from&&window.DP_SIDE&&from!==window.DP_SIDE)[state.tu,state.cpu]=[state.cpu,state.tu];pipCount();phaseText();}
  };
  reset();
})();
