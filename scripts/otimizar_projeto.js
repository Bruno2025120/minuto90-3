require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const mongoose = require('mongoose');

const ROOT = path.resolve(__dirname, '..');
const BACKUP_DIR = path.resolve(ROOT, `../Minuto90_Backup_${new Date().toISOString().replace(/[:.]/g, '-')}`);

function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }
function writeUtf8(rel, content) {
  const full = path.join(ROOT, rel);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content.replace(/\r\n/g, '\n'), 'utf8');
}
function backupAndRemove(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return false;
  const dest = path.join(BACKUP_DIR, rel);
  ensureDir(path.dirname(dest));
  fs.cpSync(full, dest, { recursive: true });
  fs.rmSync(full, { recursive: true, force: true });
  return true;
}

function cleanFiles() {
  let removed = 0;
  const uploadsDir = path.join(ROOT, 'public', 'uploads');
  if (fs.existsSync(uploadsDir)) {
    for (const name of fs.readdirSync(uploadsDir)) {
      if (name === '.gitkeep') continue;
      if (backupAndRemove(path.join('public', 'uploads', name))) removed += 1;
    }
  }
  const targets = [
    'admin.html', 'index.html', 'favicon.png', 'css', 'img', 'seed.js',
    'Dados_em_falta.txt', 'Nacionalidades_em_falta.txt', 'data',
    'public/js/player-showcase.js', 'public/css/player-showcase.css',
    'public/js/coach-avatar-fix.js', 'public/css/coach-avatar-fix.css',
  ];
  for (const t of targets) if (backupAndRemove(t)) removed += 1;
  for (const entry of fs.readdirSync(ROOT)) {
    if (/^backup-/i.test(entry)) backupAndRemove(entry);
  }
  const pubJs = path.join(ROOT, 'public', 'js');
  if (fs.existsSync(pubJs)) {
    for (const entry of fs.readdirSync(pubJs)) {
      if (/\.backup/i.test(entry)) backupAndRemove(path.join('public', 'js', entry));
    }
  }
  return removed;
}

function patchServerHealth() {
  const serverPath = path.join(ROOT, 'server.js');
  if (!fs.existsSync(serverPath)) return;
  let code = fs.readFileSync(serverPath, 'utf8');
  if (code.includes('/api/health')) return;
  const route = `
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
`;
  code = code.replace(/app\.use\(express\.static/, route + '\napp.use(express.static');
  fs.writeFileSync(serverPath, code, 'utf8');
}

function patchIndexHtml() {
  const idxPath = path.join(ROOT, 'public', 'index.html');
  if (!fs.existsSync(idxPath)) return;
  let html = fs.readFileSync(idxPath, 'utf8');
  html = html
    .replace(/<link[^>]*player-showcase\.css[^>]*>\s*/gi, '')
    .replace(/<link[^>]*coach-avatar-fix\.css[^>]*>\s*/gi, '')
    .replace(/<script[^>]*player-showcase\.js[^>]*><\/script>\s*/gi, '')
    .replace(/<script[^>]*coach-avatar-fix\.js[^>]*><\/script>\s*/gi, '');
  fs.writeFileSync(idxPath, html, 'utf8');
}

async function cleanMongo() {
  const connectDB = require('../config/db');
  const League = require('../models/League');
  const Team = require('../models/Team');
  const Player = require('../models/Player');
  const Match = require('../models/Match');
  await connectDB();
  await Team.updateMany({}, { $unset: { baseStats: '' } });
  await Team.updateMany({ logoUrl: /^\/?uploads\//i }, { $set: { logoUrl: '' } });
  await Team.updateMany({ 'coach.photoUrl': /^\/?uploads\//i }, { $set: { 'coach.photoUrl': '' } });
  await League.updateMany({ logoUrl: /^\/?uploads\//i }, { $set: { logoUrl: '' } });
  await Player.updateMany({ photoUrl: /^\/?uploads\//i }, { $set: { photoUrl: '' } });
  await Match.deleteMany({ $or: [{ externalId: { $exists: false } }, { externalId: null }, { externalId: '' }] });
  await mongoose.disconnect();
}

(async () => {
  const removed = cleanFiles();
  patchServerHealth();
  patchIndexHtml();
  execFileSync(process.execPath, ['--check', path.join(ROOT, 'server.js')], { stdio: 'inherit' });
  await cleanMongo();
  console.log(`Concluido! Removidos: ${removed} itens (backup em ${BACKUP_DIR}).`);
})();
