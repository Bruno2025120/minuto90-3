const express = require('express');
const router = express.Router();
const {
  getPlayers,
  createPlayer,
  updatePlayer,
  deletePlayer,
} = require('../controllers/playerController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');

router.get('/', getPlayers);
router.post('/', protect, adminOnly, upload.single('photo'), createPlayer);
router.put('/:id', protect, adminOnly, upload.single('photo'), updatePlayer);
router.delete('/:id', protect, adminOnly, deletePlayer);

module.exports = router;
