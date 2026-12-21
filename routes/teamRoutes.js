const express = require('express');
const router = express.Router();
const {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
} = require('../controllers/teamController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');

router.get('/', getTeams);
router.get('/:id', getTeamById);
router.post('/', protect, adminOnly, upload.single('logo'), createTeam);
router.put('/:id', protect, adminOnly, upload.single('logo'), updateTeam);
router.delete('/:id', protect, adminOnly, deleteTeam);

module.exports = router;
