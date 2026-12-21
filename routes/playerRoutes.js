const express = require('express');
const router = express.Router();
const {
  getPlayers,
  createPlayer,
  updatePlayer,
  deletePlayer,
} = require('../controllers/playerController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

router.get('/', getPlayers);
router.post('/', protect, adminOnly, createPlayer);
router.put('/:id', protect, adminOnly, updatePlayer);
router.delete('/:id', protect, adminOnly, deletePlayer);

module.exports = router;
