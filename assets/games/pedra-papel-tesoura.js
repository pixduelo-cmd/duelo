(() => {
  'use strict';
  const placar = document.getElementById('placar'), rival = document.getElementById('rival');
  const aviso = document.getElementById('aviso'), acoes = document.getElementById('acoes');
  const contagem = document.getElementById('contagem'), escolhas = document.getElementById('escolhas');
  const maoTu = document.getElementById('maoTu'), maoCpu = document.getElementById('maoCpu');
  const iconeTu = document.getElementById('iconeTu'), iconeCpu = document.getElementById('iconeCpu');
  const NAME = { p: 'Pedra', papel: 'Papel', t: 'Tesoura' };
  const BEATS = { p: 't', t: 'papel', papel: 'p' };
  const ICON = {
    p: '<svg viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true"><circle cx="33" cy="37" r="19" fill="#8b969d"/><circle cx="27" cy="31" r="6" fill="#b9c1c6"/></svg>',
    papel: '<svg viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true"><rect x="17" y="11" width="30" height="42" rx="3" fill="#fff" stroke="#8b969d" stroke-width="3"/><path d="M24 24h16M24 32h16M24 40h10" stroke="#b9c1c6" stroke-width="3" stroke-linecap="round"/></svg>',
    t: '<svg viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true"><circle cx="20" cy="13" r="5" fill="none" stroke="#8b969d" stroke-width="3"/><circle cx="44" cy="13" r="5" fill="none" stroke="#8b969d" stroke-width="3"/><path d="M23 18l18 34M41 18L23 52" stroke="#8b969d" stroke-width="4" stroke-linecap="round"/></svg>',
    '?': '<span aria-hidden="true">?</span>'
  };
  let history = [], score = { me: 0, cpu: 0 }, over = false, busy = false, onlineMine = null, onlineRemote = null, onlineRound = 0, resolvedRound = -1;

  for (const k of ['p', 'papel', 't']) {
    const b = document.createElement('button');
    b.type = 'button'; b.innerHTML = `<span>${ICON[k]}</span>${NAME[k]}`;
    b.setAttribute('aria-label', NAME[k]);
    b.addEventListener('click', () => choose(k));
    escolhas.appendChild(b);
  }
  const nova = document.createElement('button');
  nova.type = 'button'; nova.id = 'nova'; nova.className = 'secondary'; nova.textContent = 'Nova partida';
  nova.addEventListener('click', reset);
  acoes.append(nova);

  function predict() {
    if (history.length < 2) return null;
    const [a, b] = history.slice(-2);
    const after = history.filter((_, i) => i >= 1 && history[i - 1] === a && history[i] === b);
    const nextCounts = { p: 0, papel: 0, t: 0 };
    for (let i = 2; i < history.length; i++) if (history[i - 2] === a && history[i - 1] === b) nextCounts[history[i]]++;
    const total = Object.values(nextCounts).reduce((s, v) => s + v, 0);
    if (total >= 2) return Object.keys(nextCounts).sort((x, y) => nextCounts[y] - nextCounts[x])[0];
    void after;
    return history[history.length - 1];
  }
  function cpuChoice() {
    if (Math.random() < 0.22) return ['p', 'papel', 't'][Math.floor(Math.random() * 3)];
    const guess = predict() || ['p', 'papel', 't'][Math.floor(Math.random() * 3)];
    return Object.keys(BEATS).find(k => BEATS[k] === guess);
  }
  function update() {
    placar.textContent = `Tu ${score.me} · Computador ${score.cpu}`;
    rival.textContent = 'Primeiro a 3 rondas ganha';
  }
  function choose(mine) {
    if (busy || over) return;
    if (window.DP_ONLINE) { onlineMine = mine; busy = true; aviso.textContent = 'Jogada enviada. Aguarda o adversário…'; escolhas.querySelectorAll('button').forEach(b => b.disabled = true); return; }
    busy = true;
    const theirs = cpuChoice();
    history.push(mine);
    escolhas.querySelectorAll('button').forEach(b => b.disabled = true);
    maoTu.classList.add('shake'); maoCpu.classList.add('shake');
    iconeTu.innerHTML = ICON['?']; iconeCpu.innerHTML = ICON['?'];
    aviso.textContent = 'A contar…';
    const words = ['Pedra…', 'Papel…', 'Tesoura!'];
    words.forEach((w, i) => setTimeout(() => { contagem.textContent = w; }, i * 430));
    setTimeout(() => {
      maoTu.classList.remove('shake'); maoCpu.classList.remove('shake');
      iconeTu.innerHTML = ICON[mine]; iconeCpu.innerHTML = ICON[theirs];
      let text;
      if (mine === theirs) { text = `Empate: ${NAME[mine]} contra ${NAME[theirs]}. A ronda repete-se.`; }
      else if (BEATS[mine] === theirs) { score.me++; text = `${NAME[mine]} vence ${NAME[theirs]}. Ganhaste a ronda!`; }
      else { score.cpu++; text = `${NAME[theirs]} vence ${NAME[mine]}. Ronda para o computador.`; }
      update();
      contagem.textContent = score.me === 3 || score.cpu === 3 ? (score.me === 3 ? 'Ganhaste o duelo!' : 'O computador ganhou o duelo.') : `${score.me} – ${score.cpu}`;
      aviso.textContent = text;
      if (score.me === 3 || score.cpu === 3) { over = true; acoes.querySelector('#nova').textContent = 'Novo duelo'; return; }
      setTimeout(() => { busy = false; escolhas.querySelectorAll('button').forEach(b => b.disabled = false); iconeTu.innerHTML = ICON['?']; iconeCpu.innerHTML = ICON['?']; }, 700);
    }, 1380);
  }
  function resolveOnline() {
    if (!window.DP_ONLINE || resolvedRound === onlineRound || !onlineMine || !onlineRemote) return;
    resolvedRound = onlineRound;
    const mine = onlineMine, theirs = onlineRemote;
    history.push(mine);
    iconeTu.innerHTML = ICON[mine]; iconeCpu.innerHTML = ICON[theirs];
    let text;
    if (mine === theirs) text = `Empate: ${NAME[mine]} contra ${NAME[theirs]}.`;
    else if (BEATS[mine] === theirs) { score.me++; text = `${NAME[mine]} vence ${NAME[theirs]}.`; }
    else { score.cpu++; text = `${NAME[theirs]} vence ${NAME[mine]}.`; }
    update(); aviso.textContent=text;
    if(score.me>=3||score.cpu>=3){over=true;contagem.textContent=score.me>=3?'Ganhaste o duelo!':'O adversário ganhou o duelo.';acoes.querySelector('#nova').textContent='Novo duelo';return;}
    setTimeout(()=>{onlineMine=null;onlineRemote=null;busy=false;onlineRound++;contagem.textContent=`${score.me} – ${score.cpu}`;iconeTu.innerHTML=ICON['?'];iconeCpu.innerHTML=ICON['?'];escolhas.querySelectorAll('button').forEach(b=>b.disabled=false);aviso.textContent='Escolhe a tua jogada.'},450);
  }
  function reset() {
    history = []; score = { me: 0, cpu: 0 }; over = false; busy = false; onlineMine = null; onlineRemote = null; onlineRound = 0; resolvedRound = -1;
    iconeTu.innerHTML = ICON['?']; iconeCpu.innerHTML = ICON['?'];
    contagem.textContent = 'Melhor de cinco';
    aviso.textContent = 'Escolhe a tua jogada.';
    acoes.querySelector('#nova').textContent = 'Nova partida';
    escolhas.querySelectorAll('button').forEach(b => b.disabled = false);
    update();
  }
  window.DP_GAME={
    setSide(side){},
    getState(){return {mine:onlineMine,score,over,round:onlineRound,resolved:resolvedRound};},
    setState(st,from){const swap=from&&window.DP_SIDE&&from!==window.DP_SIDE;if(st?.mine){onlineRemote=st.mine;onlineRound=st.round??onlineRound;score=st.score||score;if(swap)score={me:score.cpu,cpu:score.me};over=!!st.over;resolveOnline();}else{score=st?.score||score;if(swap)score={me:score.cpu,cpu:score.me};over=!!st?.over;update();}}
  };
  reset();
})();
