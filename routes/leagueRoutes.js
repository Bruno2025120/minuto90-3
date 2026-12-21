const express = require('express');
const router = express.Router();
const {
  getLeagues,
  getLeagueById,
  getLeagueStandings,
  createLeague,
  updateLeague,
  deleteLeague,
} = require('../controllers/leagueController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

router.get('/', getLeagues);
router.get('/:id', getLeagueById);
router.get('/:id/standings', getLeagueStandings);
router.post('/', protect, adminOnly, createLeague);
router.put('/:id', protect, adminOnly, updateLeague);
router.delete('/:id', protect, adminOnly, deleteLeague);

module.exports = router;
