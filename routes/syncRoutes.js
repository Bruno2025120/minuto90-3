const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middlewares/authMiddleware');
const { syncAll, syncLiveMatches, getSyncStatus } = require('../services/goalApiService');

// GET /api/sync/status
router.get('/status', (req, res) => {
  res.json(getSyncStatus());
});

// POST /api/sync/live (Admin)
router.post('/live', protect, adminOnly, async (req, res, next) => {
  try {
    const result = await syncLiveMatches();
    res.json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
});

// POST /api/sync/full (Admin)
router.post('/full', protect, adminOnly, async (req, res, next) => {
  try {
    const includeSquads = req.body?.includeSquads !== false;
    const includeRecentDetails = req.body?.includeRecentDetails !== false;
    const result = await syncAll({ includeSquads, includeRecentDetails });
    res.json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
