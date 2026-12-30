require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const loggerMiddleware = require('./middlewares/loggerMiddleware');
const { notFound, errorHandler } = require('./middlewares/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const leagueRoutes = require('./routes/leagueRoutes');
const teamRoutes = require('./routes/teamRoutes');
const matchRoutes = require('./routes/matchRoutes');
const playerRoutes = require('./routes/playerRoutes');
const syncRoutes = require('./routes/syncRoutes');
const { startRealtimeSync } = require('./services/goalApiService');

const app = express();

// Ligar ao MongoDB Atlas
connectDB();

// Ativar tempo real assim que a ligação ao MongoDB estiver pronta
mongoose.connection.once('open', () => {
  startRealtimeSync();
});

// Middlewares globais
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(loggerMiddleware);

// Servir frontend estático a partir da pasta public/

app.get('/api/health', async (req, res) => {
  let dbOk = false;
  try {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.admin().ping();
      dbOk = true;
    }
  } catch (_) {}
  res.status(dbOk ? 200 : 503).json({
    status: dbOk ? 'ok' : 'degraded',
    db: dbOk ? 'connected' : 'disconnected',
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use(express.static(path.join(__dirname, 'public')));

// Rotas da API REST
app.use('/api/auth', authRoutes);
app.use('/api/leagues', leagueRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/players', playerRoutes);
app.use('/api/sync', syncRoutes);

// Gestão de erros
app.use('/api', notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Minuto90+3] Servidor a correr em http://localhost:${PORT}`);
});
