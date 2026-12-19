import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('.'));
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_KEY || '';
const supabase = (SUPABASE_URL && SUPABASE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

async function buscarCoordenadaBrasil(endereco) {
  try {
    const baseMapa = 'https://' + 'nominatim.openstreetmap.org' + '/search?format=json&countrycodes=br&limit=1&q=';
const url = baseMapa + encodeURIComponent(endereco);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'BoraDeDoraliceApp/1.0' }
    });
    const dados = await res.json();
    if (dados && dados.length > 0) {
      return {
        lat: Number(dados[0].lat),
        lon: Number(dados[0].lon),
        localFormatado: dados[0].display_name.split(',').slice(0, 3).join(',')
      };
    }
  } catch (e) {}
  return null;
}

async function calcularKmRealBrasil(origem, destino) {
  const p1 = await buscarCoordenadaBrasil(origem);
  const p2 = await buscarCoordenadaBrasil(destino);

  if (!p1 || !p2 || (p1.lat === p2.lat && p1.lon === p2.lon)) {
    return {
      km: Math.max(2.5, Math.min(12.0, Number(((origem.length + destino.length) * 0.22).toFixed(1)))),
      origemResolvida: origem,
      destinoResolvido: destino
    };
  }

  const R = 6371;
  const dLat = (p2.lat - p1.lat) * Math.PI / 180;
  const dLon = (p2.lon - p1.lon) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const km = Number(Math.max(2.0, R * c * 1.30).toFixed(1));

  return {
    km,
    origemResolvida: p1.localFormatado,
    destinoResolvido: p2.localFormatado
  };
}

const TARIFAS = {
  carro: { nome: 'Dora Pop (Carro)', bandeirada: 6.50, porKm: 1.75, minima: 10.00 },
  moto: { nome: 'Dora Moto', bandeirada: 4.50, porKm: 1.25, minima: 8.00 },
  entrega: { nome: 'Leva e Traz (Entrega)', bandeirada: 5.50, porKm: 1.45, minima: 9.00 }
};

function calcularTarifa(km, serviceType = 'carro') {
  const regra = TARIFAS[serviceType] || TARIFAS.carro;
  const fareBRL = Number(Math.max(regra.minima, regra.bandeirada + km * regra.porKm).toFixed(2));
  return {
    serviceName: regra.nome,
    km,
    etaMin: Math.max(4, Math.round(km * 2.1)),
    fareBRL,
    partnerShareBRL: Number((fareBRL * 0.90).toFixed(2)),
    doraliceShareBRL: Number((fareBRL * 0.10).toFixed(2))
  };
}
let clientes = [
  { id: 'CLI-1', nome: 'Regiane (Fundadora)', telefone: '(11) 99999-0001', saldoCarteira: 50.00 }
];
let clienteAtivoId = 'CLI-1';

let motoristas = [
  { id: 'MOT-1', nome: 'Carlos Silva', telefone: '(11) 98888-1111', veiculo: 'Onix Branco', placa: 'BRA-2E19', categoria: 'carro', regiao: 'Região Central', chavePix: 'carlos@pix.com', online: true, ganhos: 0 },
  { id: 'MOT-2', nome: 'Fernanda Souza (Dora Mulher)', telefone: '(11) 98888-3333', veiculo: 'HB20 Prata', placa: 'DOR-2026', categoria: 'carro', regiao: 'Zona Sul', chavePix: 'fernanda@pix.com', online: true, ganhos: 0 },
  { id: 'MOT-3', nome: 'Rafael Moto', telefone: '(11) 97777-2222', veiculo: 'Honda CG 160 Roxa', placa: 'DOR-9A90', categoria: 'moto', regiao: 'Zona Leste', chavePix: '11977772222', online: true, ganhos: 0 },
  { id: 'MOT-4', nome: 'Lucas Express', telefone: '(11) 97777-4444', veiculo: 'Yamaha Factor Preta', placa: 'BRX-4M12', categoria: 'moto', regiao: 'Centro', chavePix: 'lucas@pix.com', online: true, ganhos: 0 }
];
let motoristaAtivoId = 'MOT-1';

let caixaDoralice = 0.00;
let corridas = [];

app.post('/api/clients', async (req, res) => {
  const { nome, telefone, depositoInicial = 0 } = req.body || {};
  if (!nome || !telefone) return res.status(400).json({ error: 'Nome e WhatsApp são obrigatórios!' });
  const novoCliente = {
    id: 'CLI-' + (clientes.length + 1),
    nome,
    telefone,
    saldoCarteira: Number(depositoInicial) || 0
  };
  clientes.push(novoCliente);
  clienteAtivoId = novoCliente.id;
  if (supabase) await supabase.from('clientes').insert([novoCliente]);
  return res.status(201).json({ cliente: novoCliente, clientes });
});

app.post('/api/clients/select', (req, res) => {
  clienteAtivoId = req.body.id;
  res.json({ clienteAtivoId });
});

app.post('/api/drivers', async (req, res) => {
  const { nome, telefone, veiculo, placa, categoria = 'carro', chavePix } = req.body || {};
  if (!nome || !veiculo || !placa || !chavePix) {
    return res.status(400).json({ error: 'Preencha nome, veículo, placa e chave Pix!' });
  }
  const novoMotorista = {
    id: 'MOT-' + (motoristas.length + 1),
    nome,
    telefone: telefone || '(00) 90000-0000',
    veiculo,
    placa: placa.toUpperCase(),
    categoria,
    regiao: 'Brasil',
    chavePix,
    online: true,
    ganhos: 0
  };
  motoristas.push(novoMotorista);
  motoristaAtivoId = novoMotorista.id;
  if (supabase) await supabase.from('motoristas').insert([novoMotorista]);
  return res.status(201).json({ motorista: novoMotorista, motoristas });
});

app.get('/api/route-estimate', async (req, res) => {
  const origin = String(req.query.origin || '').trim();
  const destination = String(req.query.destination || '').trim();
  const serviceType = String(req.query.serviceType || 'carro');
  if (!origin || !destination) return res.status(400).json({ error: 'Origem e destino são obrigatórios' });

  const rota = await calcularKmRealBrasil(origin, destination);
  return res.json({
    origin: rota.origemResolvida,
    destination: rota.destinoResolvido,
    ...calcularTarifa(rota.km, serviceType)
  });
});

app.post('/api/wallet/deposit', (req, res) => {
  const amount = Number(req.body?.amount || 20);
  const cli = clientes.find(c => c.id === clienteAtivoId) || clientes[0];
  cli.saldoCarteira = Number((cli.saldoCarteira + amount).toFixed(2));
  return res.json({ saldoCarteira: cli.saldoCarteira });
});

app.post('/api/rides', async (req, res) => {
  const { origin, destination, serviceType = 'carro', paymentMethod = 'carteira' } = req.body || {};
  if (!origin || !destination) return res.status(400).json({ error: 'Origem e destino são obrigatórios' });

  const cli = clientes.find(c => c.id === clienteAtivoId) || clientes[0];
  const rota = await calcularKmRealBrasil(origin, destination);
  const calculo = calcularTarifa(rota.km, serviceType);

  if (paymentMethod === 'carteira') {
    if (cli.saldoCarteira < calculo.fareBRL) {
      return res.status(400).json({ error: 'Saldo insuficiente na Carteira Dora! Recarregue ou pague no Pix/Cartão.' });
    }
    cli.saldoCarteira = Number((cli.saldoCarteira - calculo.fareBRL).toFixed(2));
  }

  const compativeis = motoristas.filter(m =>
    serviceType === 'carro' ? m.categoria === 'carro' : (m.categoria === 'moto' || m.categoria === 'entrega')
  );
  const escolhido = compativeis[Math.floor(Math.random() * compativeis.length)] || motoristas[0];

  const novaCorrida = {
    rideId: 'DORA-' + Math.floor(10000 + Math.random() * 90000),
    status: 'A_CAMINHO',
    verificationCode: String(Math.floor(1000 + Math.random() * 9000)),
    clienteId: cli.id,
    clienteNome: cli.nome,
    motoristaId: escolhido.id,
    motoristaNome: escolhido.nome,
    motoristaVeiculo: escolhido.veiculo + ' • ' + escolhido.placa,
    origin: rota.origemResolvida,
    destination: rota.destinoResolvido,
    paymentMethod,
    ...calculo
  };

  corridas.unshift(novaCorrida);
  if (supabase) await supabase.from('corridas').insert([novaCorrida]);

  return res.status(201).json({ ride: novaCorrida, saldoCarteira: cli.saldoCarteira });
});

app.post('/api/rides/:rideId/cancel', async (req, res) => {
  const { rideId } = req.params;
  const corrida = corridas.find(c => c.rideId === rideId);
  if (!corrida) return res.status(404).json({ error: 'Corrida não encontrada' });

  if (corrida.status !== 'CANCELADA' && corrida.status !== 'CONCLUIDA') {
    corrida.status = 'CANCELADA';
    if (corrida.paymentMethod === 'carteira') {
      const cli = clientes.find(c => c.id === corrida.clienteId) || clientes[0];
      cli.saldoCarteira = Number((cli.saldoCarteira + corrida.fareBRL).toFixed(2));
    }
    if (supabase) await supabase.from('corridas').update({ status: 'CANCELADA' }).eq('rideId', rideId);
  }

  return res.json({ message: 'Corrida cancelada com sucesso!', corrida });
});

app.post('/api/rides/:rideId/complete', async (req, res) => {
  const { rideId } = req.params;
  const { code } = req.body || {};
  const corrida = corridas.find(c => c.rideId === rideId);

  if (!corrida) return res.status(404).json({ error: 'Corrida não encontrada' });
  if (corrida.status === 'CANCELADA') return res.status(400).json({ error: 'Esta corrida já foi cancelada!' });
  if (String(code) !== corrida.verificationCode) return res.status(400).json({ error: 'Código de 4 dígitos incorreto!' });

  if (corrida.status !== 'CONCLUIDA') {
    corrida.status = 'CONCLUIDA';
    const mot = motoristas.find(m => m.id === corrida.motoristaId) || motoristas[0];
    mot.ganhos = Number((mot.ganhos + corrida.partnerShareBRL).toFixed(2));
    caixaDoralice = Number((caixaDoralice + corrida.doraliceShareBRL).toFixed(2));
    if (supabase) await supabase.from('corridas').update({ status: 'CONCLUIDA' }).eq('rideId', rideId);
  }

  return res.json({ corrida, caixaDoralice });
});

app.get('/api/dashboard', (_req, res) => {
  const cli = clientes.find(c => c.id === clienteAtivoId) || clientes[0];
  const mot = motoristas.find(m => m.id === motoristaAtivoId) || motoristas[0];
  res.json({
    clienteAtivo: cli,
    clientes,
    motoristaAtivo: mot,
    motoristas,
    caixaDoralice,
    corridas
  });
});

app.listen(PORT, () => {
  console.log('💜 Bora de Doralice Brasil rodando em http://localhost:' + PORT);
});
