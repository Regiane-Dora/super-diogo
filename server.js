import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('.'));

const salas = {};

app.post('/api/salas', (req, res) => {
  const codigo = String(Math.floor(1000 + Math.random() * 9000));
  salas[codigo] = {
    codigo,
    fase: 1,
    mundo: 1,
    p1: { x: 80, y: 260, skin: req.body?.skin || 'diogo', pontos: 0 },
    p2: { x: 130, y: 260, skin: 'fogo', pontos: 0, conectado: false },
    atualizadoEm: Date.now()
  };
  res.json(salas[codigo]);
});

app.post('/api/salas/:codigo/entrar', (req, res) => {
  const sala = salas[req.params.codigo];
  if (!sala) return res.status(404).json({ error: 'Sala não encontrada! Confira o código de 4 dígitos.' });
  sala.p2.conectado = true;
  sala.p2.skin = req.body?.skin || 'fogo';
  sala.atualizadoEm = Date.now();
  res.json(sala);
});

app.post('/api/salas/:codigo/sync', (req, res) => {
  const sala = salas[req.params.codigo];
  if (!sala) return res.status(404).json({ error: 'Sala encerrada' });
  const { jogador, x, y, skin, fase, mundo, pontos } = req.body || {};
  if (jogador === 1) {
    sala.p1 = { x, y, skin, pontos };
    if (fase) sala.fase = fase;
    if (mundo) sala.mundo = mundo;
  } else if (jogador === 2) {
    sala.p2 = { x, y, skin, pontos, conectado: true };
  }
  sala.atualizadoEm = Date.now();
  res.json(sala);
});

app.get('/api/salas/:codigo', (req, res) => {
  const sala = salas[req.params.codigo];
  if (!sala) return res.status(404).json({ error: 'Sala não encontrada' });
  res.json(sala);
});

app.listen(PORT, () => {
  console.log('⚡ SUPER DIOGO: Aventura Infinita rodando na porta ' + PORT);
});
