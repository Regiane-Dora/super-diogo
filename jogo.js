const PERSONAGENS = [
  { id: 'diogo', nome: 'Super Diogo', tipo: 'Elétrico', cor1: '#ef4444', cor2: '#facc15', preco: 0, desbloqueado: true },
  { id: 'fogo', nome: 'Guardião Chamas', tipo: 'Fogo', cor1: '#16a34a', cor2: '#fb923c', preco: 0, desbloqueado: true },
  { id: 'mecha', nome: 'Mecha-Raio', tipo: 'Blindado', cor1: '#2563eb', cor2: '#38bdf8', preco: 200, desbloqueado: false },
  { id: 'ninja', nome: 'Ninja Galáctico', tipo: 'Veloz', cor1: '#7e22ce', cor2: '#e879f9', preco: 350, desbloqueado: false },
  { id: 'rei', nome: 'Rei Estelar', tipo: 'Supremo', cor1: '#eab308', cor2: '#fef08a', preco: 600, desbloqueado: false }
];

let estado = JSON.parse(localStorage.getItem('superDiogoSave') || 'null') || {
  moedas: 150,
  gemas: 10,
  recordeFase: 1,
  skinAtual: 'diogo',
  desbloqueados: ['diogo', 'fogo'],
  poderes: { raio: 1, pulo: 1, escudo: 1, ima: 1 },
  stats: { inimigosDerrotados: 0, chefesDerrotados: 0, moedasColetadas: 0, trofeus: [] }
};

if (!estado.stats) {
  estado.stats = { inimigosDerrotados: 0, chefesDerrotados: 0, moedasColetadas: 0, trofeus: [] };
}

function salvarProgresso() {
  localStorage.setItem('superDiogoSave', JSON.stringify(estado));
  atualizarHudLobby();
}
function atualizarHudLobby() {
  document.getElementById('hudMoedas').innerText = estado.moedas;
  document.getElementById('hudGemas').innerText = estado.gemas;
  document.getElementById('hudRecorde').innerText = estado.recordeFase;

  const boxChars = document.getElementById('listaPersonagens');
  boxChars.textContent = '';
  PERSONAGENS.forEach(p => {
    const livre = estado.desbloqueados.includes(p.id);
    const card = document.createElement('div');
    card.className = 'card-char' + (estado.skinAtual === p.id ? ' ativo' : '');

    const d1 = document.createElement('div');
    d1.style.fontSize = '22px';
    d1.textContent = p.id === 'diogo' ? '⚡' : p.id === 'fogo' ? '🔥' : p.id === 'mecha' ? '🤖' : p.id === 'ninja' ? '🥷' : '👑';

    const d2 = document.createElement('div');
    d2.style.fontWeight = 'bold';
    d2.textContent = p.nome;

    const d3 = document.createElement('div');
    d3.style.color = livre ? '#4ade80' : '#facc15';
    d3.textContent = livre ? (estado.skinAtual === p.id ? '✔ Equipado' : 'Selecionar') : '🪙 ' + p.preco;

    card.append(d1, d2, d3);
    card.onclick = () => {
      if (livre) {
        estado.skinAtual = p.id;
        salvarProgresso();
      } else if (estado.moedas >= p.preco) {
        estado.moedas -= p.preco;
        estado.desbloqueados.push(p.id);
        estado.skinAtual = p.id;
        tocarSom('vitoria');
        alert('🎉 Você desbloqueou ' + p.nome + '!');
        salvarProgresso();
      } else {
        alert('🪙 Jogue mais fases ou abra o Baú Grátis para juntar ' + p.preco + ' moedas!');
      }
    };
    boxChars.appendChild(card);
  });

  const listaPod = [
    { key: 'raio', nome: '⚡ Choque do Trovão' },
    { key: 'pulo', nome: '🪽 Salto Estelar' },
    { key: 'escudo', nome: '🛡️ Escudo Supremo' },
    { key: 'ima', nome: '🧲 Ímã Cósmico' }
  ];
  const boxPod = document.getElementById('listaPoderes');
  boxPod.textContent = '';
  listaPod.forEach(pod => {
    const nv = estado.poderes[pod.key];
    const custo = nv * 60;
    const btn = document.createElement('button');
    btn.className = 'btn-poder-upg';
    btn.textContent = pod.nome + ' (Nv.' + nv + ') • Evoluir: 🪙 ' + custo;
    btn.onclick = () => {
      if (estado.moedas >= custo) {
        estado.moedas -= custo;
        estado.poderes[pod.key]++;
        tocarSom('powerup');
        salvarProgresso();
      } else {
        alert('🪙 Faltam moedas! Abra o Baú Grátis ou vença fases.');
      }
    };
    boxPod.appendChild(btn);
  });

  renderizarMissoesETrofeus();
}

function abrirBauRecompensa() {
  const premioMoedas = 80 + Math.floor(Math.random() * 120);
  const premioGemas = 2 + Math.floor(Math.random() * 4);
  estado.moedas += premioMoedas;
  estado.gemas += premioGemas;
  estado.stats.moedasColetadas += premioMoedas;
  tocarSom('vitoria');
  salvarProgresso();
  alert('🎁 BAÚ LENDÁRIO ABERTO!\nVocê ganhou + 🪙 ' + premioMoedas + ' Moedas e + 💎 ' + premioGemas + ' Gemas!');
}
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let somAtivo = true;
let musicaAtiva = false;
let timerMusica = null;
let jogoPausado = false;

function tocarSom(tipo) {
  if (!somAtivo) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  const agora = audioCtx.currentTime;

  if (tipo === 'moeda') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987, agora);
    osc.frequency.setValueAtTime(1318, agora + 0.08);
    gain.gain.setValueAtTime(0.16, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.26);
    osc.start(agora);
    osc.stop(agora + 0.26);
  } else if (tipo === 'pulo') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(230, agora);
    osc.frequency.exponentialRampToValueAtTime(590, agora + 0.15);
    gain.gain.setValueAtTime(0.11, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.15);
    osc.start(agora);
    osc.stop(agora + 0.15);
  } else if (tipo === 'raio') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, agora);
    osc.frequency.exponentialRampToValueAtTime(140, agora + 0.22);
    gain.gain.setValueAtTime(0.15, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.22);
    osc.start(agora);
    osc.stop(agora + 0.22);
  } else if (tipo === 'powerup') {
    osc.type = 'triangle';
    [440, 554, 659, 880, 1108].forEach((freq, idx) => {
      osc.frequency.setValueAtTime(freq, agora + idx * 0.07);
    });
    gain.gain.setValueAtTime(0.18, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.42);
    osc.start(agora);
    osc.stop(agora + 0.42);
  } else if (tipo === 'vitoria') {
    osc.type = 'triangle';
    [523, 659, 784, 1046].forEach((freq, idx) => {
      osc.frequency.setValueAtTime(freq, agora + idx * 0.1);
    });
    gain.gain.setValueAtTime(0.2, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.55);
    osc.start(agora);
    osc.stop(agora + 0.55);
  }
}

function alternarMusica() {
  musicaAtiva = !musicaAtiva;
  const btn = document.getElementById('btnMusicaHud');
  if (btn) btn.innerText = musicaAtiva ? '🎵 Música: ON' : '🔇 Música: OFF';
  if (musicaAtiva) {
    const  notas = new Array(261, 329, 392, 523, 392, 329);
    let step = 0;
    timerMusica = setInterval(() => {
      if (!musicaAtiva || !jogando || jogoPausado) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notas[step % notas.length], audioCtx.currentTime);
      gain.gain.setValueAtTime(0.045, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.005, audioCtx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.22);
      step++;
    }, 280);
  } else if (timerMusica) {
    clearInterval(timerMusica);
  }
}
function alternarPausa() {
  jogoPausado = !jogoPausado;
  const btn = document.getElementById('btnPausaArena');
  if (btn) btn.innerText = jogoPausado ? '▶ Continuar' : '⏸️ Pausar';
  if (!jogoPausado && jogando) requestAnimationFrame(loopJogo);
}

(function montarExtrasInterface() {
  const topoArena = document.querySelector('.topo-arena');
  if (topoArena) {
    const btnMus = document.createElement('button');
    btnMus.id = 'btnMusicaHud';
    btnMus.className = 'btn-pequeno';
    btnMus.style.background = '#0284c7';
    btnMus.innerText = '🔇 Música: OFF';
    btnMus.onclick = alternarMusica;

    const btnPausa = document.createElement('button');
    btnPausa.id = 'btnPausaArena';
    btnPausa.className = 'btn-pequeno';
    btnPausa.style.background = '#d97706';
    btnPausa.innerText = '⏸️ Pausar';
    btnPausa.onclick = alternarPausa;

    topoArena.insertBefore(btnMus, topoArena.lastElementChild);
    topoArena.insertBefore(btnPausa, topoArena.lastElementChild);
  }

  const painelDir = document.querySelector('.painel-direito');
  if (painelDir) {
    const cardMissoes = document.createElement('div');
    cardMissoes.className = 'card-lobby';
    cardMissoes.id = 'cardMissoesTrofeus';
    painelDir.appendChild(cardMissoes);
  }
})();

function renderizarMissoesETrofeus() {
  const box = document.getElementById('cardMissoesTrofeus');
  if (!box) return;
  const s = estado.stats;
  const missoes = [
    { nome: '🪙 Coletar 100 moedas', atual: s.moedasColetadas, meta: 100, premio: 150, id: 'm_moedas' },
    { nome: '👾 Derrotar 10 inimigos', atual: s.inimigosDerrotados, meta: 10, premio: 200, id: 'm_inimigos' },
    { nome: '🐉 Vencer 2 Chefões', atual: s.chefesDerrotados, meta: 2, premio: 350, id: 'm_boss' }
  ];

  box.textContent = '';
  const h3 = document.createElement('h3');
  h3.textContent = '🏅 Missões & Troféus do Diogo';
  box.appendChild(h3);

  missoes.forEach(m => {
    const resgatado = s.trofeus.includes(m.id);
    const concluido = m.atual >= m.meta;
    const linha = document.createElement('div');
    linha.style.cssText = 'display:flex; justify-content:space-between; align-items:center; font-size:11px; margin-bottom:5px; background:#120b2b; padding:6px 8px; border-radius:8px;';
    const txt = document.createElement('span');
    txt.textContent = m.nome + ' (' + Math.min(m.atual, m.meta) + '/' + m.meta + ')';
    const btn = document.createElement('button');
    btn.className = 'btn-pequeno';
    btn.style.padding = '4px 8px';
    if (resgatado) {
      btn.style.background = '#16a34a';
      btn.textContent = '🏆 Concluído';
    } else if (concluido) {
      btn.style.background = '#eab308';
      btn.style.color = '#000';
      btn.textContent = '🎁 Resgatar +' + m.premio;
      btn.onclick = () => {
        s.trofeus.push(m.id);
        estado.moedas += m.premio;
        tocarSom('vitoria');
        salvarProgresso();
      };
    } else {
      btn.style.background = '#334155';
      btn.textContent = '🪙 +' + m.premio;
    }
    linha.append(txt, btn);
    box.appendChild(linha);
  });
}

atualizarHudLobby();
let modoJogo = '1p';
let mundoEscolhido = 0;
let salaCodigo = null;
let souJogadorOnline = 1;
let p2Remoto = { x: 140, y: 340, skin: 'fogo', conectado: false };

function selecionarModo(btn, modo) {
  document.querySelectorAll('.card-lobby .grid-3:first-of-type .btn-modo').forEach(b => b.classList.remove('ativo'));
  btn.classList.add('ativo');
  modoJogo = modo;
}

function selecionarMundoInicial(btn, m) {
  document.querySelectorAll('.card-lobby .grid-3:last-of-type .btn-modo').forEach(b => b.classList.remove('ativo'));
  btn.classList.add('ativo');
  mundoEscolhido = m;
}

async function criarSalaOnline() {
  try {
    const res = await fetch('/api/salas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skin: estado.skinAtual })
    });
    const sala = await res.json();
    salaCodigo = sala.codigo;
    souJogadorOnline = 1;
    modoJogo = 'online';
    document.getElementById('statusSalaTexto').innerText = '📡 Sala Online Criada! Código: ' + salaCodigo + ' (Passe para o 2º celular e clique em PLAY!)';
  } catch (e) {
    alert('⚠️ Ligue o servidor (node server.js) para usar a Sala Online!');
  }
}

async function entrarSalaOnline() {
  const cod = document.getElementById('inputCodigoSala').value.trim();
  if (!cod) return alert('Digite o código de 4 dígitos da sala!');
  try {
    const res = await fetch('/api/salas/' + cod + '/entrar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skin: estado.skinAtual })
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error);
    salaCodigo = cod;
    souJogadorOnline = 2;
    modoJogo = 'online';
    document.getElementById('statusSalaTexto').innerText = '✅ Conectado na Sala #' + salaCodigo + '! Clique em PLAY AGORA!';
  } catch (e) {
    alert('⚠️ Não foi possível conectar na sala.');
  }
}

const canvas = document.getElementById('canvasJogo');
const ctx = canvas.getContext('2d');

let jogando = false;
let faseAtual = 1;
let etapaMundo = 1;
let comboAtual = 0;

let p1 = { x: 90, y: 340, vx: 0, vy: 0, pulos: 0, escudoTimer: 0, estrelaTimer: 0, raioTriploTimer: 0, anim: 0 };
let p2 = { x: 140, y: 340, vx: 0, vy: 0, pulos: 0, escudoTimer: 0, estrelaTimer: 0, raioTriploTimer: 0, anim: 0 };

let plataformas = [];
let blocosSurpresa = [];
let moedasMapa = [];
let powerUpsMapa = [];
let inimigos = [];
let tiros = [];
let particulas = [];
let textosFlutuantes = [];
let boss = null;

function criarTextoFlutuante(x, y, texto, cor) {
  textosFlutuantes.push({ x, y, texto, cor, vida: 45 });
}
function gerarFaseInfinita() {
  plataformas = [{ x: 0, y: 420, w: 880, h: 75, tipo: 'chao', vx: 0 }];
  blocosSurpresa = [];
  moedasMapa = [];
  powerUpsMapa = [];
  inimigos = [];
  tiros = [];
  p1.x = 70;
  p1.y = 350;
  p2.x = 120;
  p2.y = 350;

  const fatorDif = Math.min(2.6, 1 + (faseAtual - 1) * 0.12);

  if (etapaMundo === 1) {
    boss = null;
    for (let i = 0; i < 5; i++) {
      const px = 165 + i * 135;
      const py = 320 - (i % 3) * 55;
      const movel = i % 2 === 1;
      plataformas.push({
        x: px,
        y: py,
        w: 95,
        h: 18,
        tipo: 'flutuante',
        vx: movel ? 1.1 * (i % 4 === 1 ? 1 : -1) : 0,
        minX: px - 35,
        maxX: px + 35
      });
      blocosSurpresa.push({ x: px + 32, y: py - 68, aberto: false });
      moedasMapa.push({ x: px + 46, y: py - 102, pega: false });
    }
    powerUpsMapa.push({ x: 460, y: 155, tipo: faseAtual % 2 === 1 ? 'estrela' : 'triplo', pego: false });

    const qtdInimigos = Math.min(7, 2 + Math.floor(faseAtual / 2));
    for (let j = 0; j < qtdInimigos; j++) {
      const voador = j % 2 === 1;
      inimigos.push({
        x: 310 + j * 130,
        y: voador ? 235 : 386,
        baseY: voador ? 235 : 386,
        vx: -1.6 * fatorDif,
        vivo: true,
        tipo: voador ? 'voador' : 'tartaruga'
      });
    }
  } else if (etapaMundo === 2) {
    boss = null;
    powerUpsMapa.push({ x: 520, y: 210, tipo: 'estrela', pego: false });
    for (let i = 0; i < 12; i++) {
      moedasMapa.push({ x: 220 + i * 55, y: 90 + Math.sin(i) * 140 + 130, pega: false });
    }
    const qtdMeteoros = Math.min(8, 3 + Math.floor(faseAtual / 2));
    for (let m = 0; m < qtdMeteoros; m++) {
      inimigos.push({
        x: 880 + m * 130,
        y: 50 + (m * 63) % 360,
        vx: -3.4 * fatorDif,
        vivo: true,
        tipo: 'meteoro'
      });
    }
  } else {
    plataformas.push({ x: 140, y: 310, w: 140, h: 16, tipo: 'flutuante', vx: 0 });
    plataformas.push({ x: 410, y: 265, w: 140, h: 16, tipo: 'flutuante', vx: 1.2, minX: 360, maxX: 480 });
    powerUpsMapa.push({ x: 210, y: 260, tipo: 'triplo', pego: false });
    const vidaMaxBoss = 130 + (faseAtual - 1) * 70;
    boss = { x: 680, y: 250, vy: 2.2 * fatorDif, vida: vidaMaxBoss, vidaMax: vidaMaxBoss, timerTiro: 0 };
  }

  const nomesMundo = ['', '1. REINO DOS BLOCOS & PARKOUR', '2. CORRIDA ESPACIAL DO TROVÃO', '3. ARENA DO CHEFÃO'];
  document.getElementById('infoFaseMundo').innerText = 'FASE ' + faseAtual + ' • MUNDO ' + nomesMundo[etapaMundo];
}
function criarExplosao(x, y, cor) {
  for (let i = 0; i < 12; i++) {
    particulas.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      cor,
      vida: 24
    });
  }
}

function desenharHeroiDetalhado(x, y, skinId, jogObj, emEspaco) {
  const char = PERSONAGENS.find(p => p.id === skinId) || PERSONAGENS[0];
  const animTick = jogObj.anim || 0;
  ctx.save();
  ctx.translate(x, y);

  if (jogObj.estrelaTimer > 0) {
    const coresArco = ['#ef4444', '#facc15', '#4ade80', '#38bdf8', '#e879f9'];
    ctx.strokeStyle = coresArco[Math.floor(animTick / 4) % coresArco.length];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(18, 22, 38 + Math.sin(animTick * 0.3) * 4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (jogObj.escudoTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(18, 22, 34 + Math.sin(animTick * 0.2) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (emEspaco) {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-16, 20);
    ctx.lineTo(-2 - Math.random() * 14, 26);
    ctx.lineTo(-2, 32);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-6, 14, 10, 22);
  }

  ctx.fillStyle = char.cor2;
  ctx.beginPath();
  ctx.moveTo(6, 4);
  ctx.lineTo(0, -14);
  ctx.lineTo(14, 2);
  ctx.moveTo(28, 4);
  ctx.lineTo(36, -14);
  ctx.lineTo(22, 2);
  ctx.fill();

  ctx.fillStyle = char.cor1;
  ctx.fillRect(6, 18, 24, 22);
  ctx.fillStyle = char.cor2;
  ctx.fillRect(12, 20, 12, 18);

  ctx.fillStyle = '#fde68a';
  ctx.fillRect(7, 2, 22, 18);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(21, 7, 4, 5);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(22, 15, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = char.cor1;
  ctx.fillRect(5, -2, 26, 6);
  ctx.fillRect(18, 1, 18, 4);

  const passo = Math.sin(animTick * 0.35) * 5;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(8, 40, 8, 10 + passo);
  ctx.fillRect(20, 40, 8, 10 - passo);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, 32);
  ctx.lineTo(-8, 26);
  ctx.lineTo(-4, 18);
  ctx.lineTo(-14, 12);
  ctx.stroke();

  ctx.restore();
}

function desenharCenario() {
  const grad = ctx.createLinearGradient(0, 0, 0, 495);
  if (etapaMundo === 1) {
    grad.addColorStop(0, faseAtual % 2 === 1 ? '#1d4ed8' : '#581c87');
    grad.addColorStop(1, '#0f172a');
  } else if (etapaMundo === 2) {
    grad.addColorStop(0, '#090418');
    grad.addColorStop(1, '#311042');
  } else {
    grad.addColorStop(0, '#450a0a');
    grad.addColorStop(1, '#18051d');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 880, 495);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let s = 0; s < 28; s++) {
    const sx = (s * 97 + p1.anim * 2) % 880;
    const sy = (s * 53) % 380;
    ctx.fillRect(880 - sx, sy, 3, 3);
  }

  plataformas.forEach(pl => {
    ctx.fillStyle = etapaMundo === 3 ? '#7f1d1d' : '#15803d';
    ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
    ctx.fillStyle = pl.vx ? '#38bdf8' : (etapaMundo === 3 ? '#f87171' : '#4ade80');
    ctx.fillRect(pl.x, pl.y, pl.w, 6);
  });

  blocosSurpresa.forEach(b => {
    ctx.fillStyle = b.aberto ? '#64748b' : '#f59e0b';
    ctx.fillRect(b.x, b.y, 32, 32);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, 32, 32);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(b.aberto ? '✓' : '?', b.x + 10, b.y + 23);
  });

  powerUpsMapa.forEach(pw => {
    if (pw.pego) return;
    ctx.fillStyle = pw.tipo === 'estrela' ? '#fde047' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(pw.x, pw.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(pw.tipo === 'estrela' ? '★' : '⚡3', pw.x - 9, pw.y + 5);
  });

  if (etapaMundo === 1 || etapaMundo === 2) {
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(815, 345, 52, 75);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(809, 335, 64, 14);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('WARP ▶', 816, 326);
  }

  moedasMapa.forEach(m => {
    if (m.pega) return;
    ctx.fillStyle = etapaMundo === 2 ? '#c084fc' : '#facc15';
    ctx.beginPath();
    ctx.arc(m.x, m.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  });

  inimigos.forEach(inm => {
    if (!inm.vivo) return;
    if (inm.tipo === 'tartaruga') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(inm.x + 16, inm.y + 18, 16, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(inm.x + 4, inm.y + 18, 24, 12);
    } else if (inm.tipo === 'voador') {
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.arc(inm.x + 14, inm.y + 14, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(inm.x - 4, inm.y + 6, 36, 6);
    } else {
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(inm.x, inm.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(inm.x - 4, inm.y - 4, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  if (boss) {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(boss.x, boss.y, 95, 110);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(boss.x + 15, boss.y + 22, 22, 16);
    ctx.fillStyle = '#fff';
    ctx.fillRect(boss.x + 10, boss.y + 65, 55, 18);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(boss.x - 10, boss.y - 24, 115, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(boss.x - 10, boss.y - 24, 115 * (boss.vida / boss.vidaMax), 12);
  }

  tiros.forEach(t => {
    ctx.fillStyle = t.cor;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  particulas.forEach(pt => {
    ctx.fillStyle = pt.cor;
    ctx.fillRect(pt.x, pt.y, 5, 5);
  });

  textosFlutuantes.forEach(tf => {
    ctx.fillStyle = tf.cor;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(tf.texto, tf.x, tf.y);
  });
}
const teclas = {};
window.addEventListener('keydown', e => {
  teclas[e.code] = true;
  if (e.code === 'Space' || e.code === 'KeyW') pular(p1);
  if (e.code === 'KeyF') atirarPoder(p1, '#facc15');
  if (e.code === 'KeyE') ativarEscudo(p1);
  if (e.code === 'ArrowUp') pular(p2);
  if (e.code === 'Enter') atirarPoder(p2, '#fb923c');
});
window.addEventListener('keyup', e => { teclas[e.code] = false; });

function ligarBotaoTouch(id, acaoDown, acaoUp) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); acaoDown(); });
  if (acaoUp) el.addEventListener('pointerup', e => { e.preventDefault(); acaoUp(); });
}

ligarBotaoTouch('btnEsq', () => { teclas.TouchEsq = true; }, () => { teclas.TouchEsq = false; });
ligarBotaoTouch('btnDir', () => { teclas.TouchDir = true; }, () => { teclas.TouchDir = false; });
ligarBotaoTouch('btnPular', () => pular(p1));
ligarBotaoTouch('btnRaio', () => atirarPoder(p1, '#facc15'));
ligarBotaoTouch('btnEscudo', () => ativarEscudo(p1));

function pular(jogador) {
  if (jogoPausado) return;
  const maxPulos = 1 + Math.min(2, estado.poderes.pulo);
  if (etapaMundo === 2) {
    jogador.vy = -6.5;
    tocarSom('pulo');
  } else if (jogador.pulos < maxPulos) {
    jogador.vy = -12.5;
    jogador.pulos++;
    tocarSom('pulo');
    criarExplosao(jogador.x + 18, jogador.y + 45, '#fde047');
  }
}

function atirarPoder(jogador, cor) {
  if (jogoPausado) return;
  tocarSom('raio');
  const dano = 20 + estado.poderes.raio * 10;
  if (jogador.raioTriploTimer > 0) {
    tiros.push({ x: jogador.x + 36, y: jogador.y + 20, vx: 12, vy: -2.2, cor: '#38bdf8', dano, doJogador: true });
    tiros.push({ x: jogador.x + 36, y: jogador.y + 22, vx: 12, vy: 0, cor: '#38bdf8', dano, doJogador: true });
    tiros.push({ x: jogador.x + 36, y: jogador.y + 24, vx: 12, vy: 2.2, cor: '#38bdf8', dano, doJogador: true });
  } else {
    tiros.push({ x: jogador.x + 36, y: jogador.y + 22, vx: 11, vy: 0, cor, dano, doJogador: true });
  }
  criarExplosao(jogador.x + 36, jogador.y + 22, cor);
}

function ativarEscudo(jogador) {
  if (jogoPausado) return;
  tocarSom('powerup');
  jogador.escudoTimer = 180 + estado.poderes.escudo * 50;
  criarTextoFlutuante(jogador.x, jogador.y - 10, '🛡️ ESCUDO!', '#38bdf8');
  criarExplosao(jogador.x + 18, jogador.y + 22, '#38bdf8');
}

function iniciarJogo() {
  document.getElementById('telaLobby').classList.add('oculto');
  document.getElementById('telaArena').classList.add('ativa');
  faseAtual = 1;
  comboAtual = 0;
  jogoPausado = false;
  etapaMundo = mundoEscolhido === 0 ? 1 : (mundoEscolhido === 2 ? 2 : 1);
  jogando = true;
  gerarFaseInfinita();
  requestAnimationFrame(loopJogo);
}

function voltarLobby() {
  jogando = false;
  jogoPausado = false;
  document.getElementById('telaArena').classList.remove('ativa');
  document.getElementById('telaLobby').classList.remove('oculto');
  salvarProgresso();
}

function avancarEtapaOuFase() {
  tocarSom('vitoria');
  if (mundoEscolhido === 0 && etapaMundo < 3) {
    etapaMundo++;
    gerarFaseInfinita();
    return;
  }
  if (etapaMundo === 3) estado.stats.chefesDerrotados++;
  const bonusMoedas = 60 + faseAtual * 25;
  estado.moedas += bonusMoedas;
  estado.gemas += 2;
  estado.stats.moedasColetadas += bonusMoedas;
  if (faseAtual + 1 > estado.recordeFase) estado.recordeFase = faseAtual + 1;
  salvarProgresso();
  faseAtual++;
  etapaMundo = mundoEscolhido === 0 ? 1 : (mundoEscolhido === 2 ? 2 : 1);
  gerarFaseInfinita();
}
function atualizarJogador(jog, esq, dir) {
  jog.anim++;
  if (jog.escudoTimer > 0) jog.escudoTimer--;
  if (jog.estrelaTimer > 0) jog.estrelaTimer--;
  if (jog.raioTriploTimer > 0) jog.raioTriploTimer--;

  const velBase = estado.skinAtual === 'ninja' ? 6.5 : 5.0;
  const vel = jog.estrelaTimer > 0 ? velBase * 1.35 : velBase;

  if (esq) jog.x = Math.max(10, jog.x - vel);
  if (dir) jog.x = Math.min(835, jog.x + vel);

  jog.vy += etapaMundo === 2 ? 0.28 : 0.62;
  jog.y += jog.vy;
  if (jog.y < 10) { jog.y = 10; jog.vy = 0; }

  plataformas.forEach(pl => {
    if (jog.x + 28 > pl.x && jog.x + 8 < pl.x + pl.w && jog.y + 50 >= pl.y && jog.y + 50 <= pl.y + 22 && jog.vy >= 0) {
      jog.y = pl.y - 50;
      jog.vy = 0;
      jog.pulos = 0;
      if (pl.vx) jog.x += pl.vx;
    }
  });

  blocosSurpresa.forEach(b => {
    if (!b.aberto && jog.x + 28 > b.x && jog.x < b.x + 32 && jog.y <= b.y + 34 && jog.y >= b.y + 10 && jog.vy < 0) {
      b.aberto = true;
      jog.vy = 2;
      estado.moedas += 25;
      estado.stats.moedasColetadas += 25;
      tocarSom('moeda');
      criarTextoFlutuante(b.x, b.y - 12, '+25 🪙', '#fde047');
      ativarEscudo(jog);
      salvarProgresso();
    }
  });

  powerUpsMapa.forEach(pw => {
    if (pw.pego) return;
    if (Math.hypot((jog.x + 18) - pw.x, (jog.y + 22) - pw.y) < 34) {
      pw.pego = true;
      tocarSom('powerup');
      if (pw.tipo === 'estrela') {
        jog.estrelaTimer = 480;
        criarTextoFlutuante(pw.x - 25, pw.y - 15, '★ ESTRELA INVENCÍVEL!', '#fde047');
      } else {
        jog.raioTriploTimer = 600;
        criarTextoFlutuante(pw.x - 20, pw.y - 15, '⚡3 RAIO TRIPLO!', '#38bdf8');
      }
      criarExplosao(pw.x, pw.y, '#fde047');
    }
  });

  const alcanceIma = 28 + estado.poderes.ima * 22;
  moedasMapa.forEach(m => {
    if (m.pega) return;
    const dx = (jog.x + 18) - m.x;
    const dy = (jog.y + 22) - m.y;
    const dist = Math.hypot(dx, dy);
    if (dist < alcanceIma * 2.2) {
      m.x += dx * 0.12;
      m.y += dy * 0.12;
    }
    if (dist < 30) {
      m.pega = true;
      comboAtual++;
      const ganho = 10 + Math.min(20, comboAtual * 2);
      estado.moedas += ganho;
      estado.stats.moedasColetadas += ganho;
      tocarSom('moeda');
      criarTextoFlutuante(m.x, m.y - 10, '+' + ganho + (comboAtual > 2 ? ' COMBO x' + comboAtual : ''), '#fde047');
      criarExplosao(m.x, m.y, '#fde047');
      salvarProgresso();
    }
  });
}

function loopJogo() {
  if (!jogando || jogoPausado) return;

  plataformas.forEach(pl => {
    if (pl.vx) {
      pl.x += pl.vx;
      if (pl.x < pl.minX || pl.x > pl.maxX) pl.vx *= -1;
    }
  });

  atualizarJogador(p1, teclas.KeyA || teclas.TouchEsq || (modoJogo === '1p' && teclas.ArrowLeft), teclas.KeyD || teclas.TouchDir || (modoJogo === '1p' && teclas.ArrowRight));

  if (modoJogo === '2p') {
    atualizarJogador(p2, teclas.ArrowLeft, teclas.ArrowRight);
  }

  inimigos.forEach(inm => {
    if (!inm.vivo) return;
    inm.x += inm.vx;
    if (inm.tipo === 'voador') inm.y = inm.baseY + Math.sin(p1.anim * 0.08) * 28;
    if ((inm.tipo === 'tartaruga' || inm.tipo === 'voador') && (inm.x < 150 || inm.x > 790)) inm.vx *= -1;
    if (inm.tipo === 'meteoro' && inm.x < -30) inm.x = 900;

    if (Math.hypot((p1.x + 18) - inm.x, (p1.y + 25) - inm.y) < 32) {
      if (p1.estrelaTimer > 0 || (p1.vy > 2 && inm.tipo !== 'meteoro')) {
        inm.vivo = false;
        if (p1.estrelaTimer <= 0) p1.vy = -10;
        estado.moedas += 20;
        estado.stats.inimigosDerrotados++;
        tocarSom('moeda');
        criarTextoFlutuante(inm.x, inm.y - 12, '+20 💥', '#4ade80');
        criarExplosao(inm.x, inm.y, '#4ade80');
        salvarProgresso();
      } else if (p1.escudoTimer <= 0) {
        comboAtual = 0;
        ativarEscudo(p1);
      }
    }
  });

  if (boss) {
    boss.y += boss.vy;
    if (boss.y < 60 || boss.y > 300) boss.vy *= -1;
    boss.timerTiro++;
    if (boss.timerTiro > Math.max(45, 95 - faseAtual * 4)) {
      boss.timerTiro = 0;
      tiros.push({ x: boss.x, y: boss.y + 50, vx: -6.5, vy: 0, cor: '#ef4444', doJogador: false });
      if (faseAtual >= 2) {
        tiros.push({ x: boss.x, y: 405, vx: -7.5, vy: 0, cor: '#f97316', doJogador: false });
      }
    }
  }

  tiros.forEach(t => {
    t.x += t.vx;
    t.y += (t.vy || 0);
    if (t.doJogador) {
      inimigos.forEach(inm => {
        if (inm.vivo && Math.hypot(t.x - inm.x, t.y - inm.y) < 28) {
          inm.vivo = false;
          t.x = 9999;
          estado.moedas += 15;
          estado.stats.inimigosDerrotados++;
          tocarSom('moeda');
          criarTextoFlutuante(inm.x, inm.y - 10, '+15 ⚡', '#facc15');
          criarExplosao(inm.x, inm.y, '#facc15');
          salvarProgresso();
        }
      });
      if (boss && t.x > boss.x && t.x < boss.x + 95 && t.y > boss.y && t.y < boss.y + 110) {
        boss.vida -= t.dano;
        t.x = 9999;
        criarTextoFlutuante(boss.x + 15, t.y - 10, '-' + t.dano + ' DANO!', '#facc15');
        criarExplosao(boss.x + 20, t.y, '#facc15');
        if (boss.vida <= 0) {
          criarExplosao(boss.x + 45, boss.y + 55, '#4ade80');
          avancarEtapaOuFase();
        }
      }
    } else if (Math.hypot(t.x - (p1.x + 18), t.y - (p1.y + 25)) < 26 && p1.escudoTimer <= 0 && p1.estrelaTimer <= 0) {
      t.x = -999;
      comboAtual = 0;
      ativarEscudo(p1);
    }
  });

  if ((etapaMundo === 1 || etapaMundo === 2) && p1.x > 795) {
    avancarEtapaOuFase();
  }

  particulas.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.vida--; });
  particulas = particulas.filter(pt => pt.vida > 0);

  textosFlutuantes.forEach(tf => { tf.y -= 0.8; tf.vida--; });
  textosFlutuantes = textosFlutuantes.filter(tf => tf.vida > 0);

  desenharCenario();
  desenharHeroiDetalhado(p1.x, p1.y, estado.skinAtual, p1, etapaMundo === 2);
  if (modoJogo === '2p') {
    desenharHeroiDetalhado(p2.x, p2.y, 'fogo', p2, etapaMundo === 2);
  } else if (modoJogo === 'online' && p2Remoto.conectado) {
    desenharHeroiDetalhado(p2Remoto.x, p2Remoto.y, p2Remoto.skin, { anim: p1.anim }, etapaMundo === 2);
  }

  requestAnimationFrame(loopJogo);
}

setInterval(async () => {
  if (!jogando || modoJogo !== 'online' || !salaCodigo) return;
  try {
    const meu = souJogadorOnline === 1 ? p1 : p2;
    const res = await fetch('/api/salas/' + salaCodigo + '/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jogador: souJogadorOnline, x: meu.x, y: meu.y, skin: estado.skinAtual, fase: faseAtual, mundo: etapaMundo, pontos: estado.moedas })
    });
    const sala = await res.json();
    p2Remoto = souJogadorOnline === 1 ? sala.p2 : sala.p1;
  } catch (e) {}
}, 250);
