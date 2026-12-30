require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { syncAll, syncLiveMatches } = require('../services/goalApiService');

(async () => {
  try {
    await connectDB();
    console.log('[Minuto90+3] A sincronizar ligas, equipas, plantéis e jogos 2026/2027 da GOAL API...');
    const summary = await syncAll({ includeSquads: true, includeRecentDetails: true });
    console.log('[Minuto90+3] Sincronização completa:', summary);

    const live = await syncLiveMatches();
    console.log('[Minuto90+3] Jogos ao vivo verificados:', live);
  } catch (err) {
    console.error('[Minuto90+3] Erro na sincronização:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
