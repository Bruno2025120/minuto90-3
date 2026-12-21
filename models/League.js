const mongoose = require('mongoose');

const leagueSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'O nome da liga é obrigatório'],
      trim: true,
      unique: true,
    },
    country: {
      type: String,
      required: [true, 'O país é obrigatório'],
      trim: true,
    },
    season: {
      type: String,
      default: '2026/2027',
      trim: true,
    },
    logoUrl: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('League', leagueSchema);
