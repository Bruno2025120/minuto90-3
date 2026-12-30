const mongoose = require('mongoose');

const baseStatsSchema = new mongoose.Schema(
  {
    played: { type: Number, default: 0, min: 0 },
    won: { type: Number, default: 0, min: 0 },
    drawn: { type: Number, default: 0, min: 0 },
    lost: { type: Number, default: 0, min: 0 },
    goalsFor: { type: Number, default: 0, min: 0 },
    goalsAgainst: { type: Number, default: 0, min: 0 },
    points: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const coachSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    nationality: { type: String, trim: true, uppercase: true, default: '', match: /^(?:[A-Z]{2}|ENG|SCO|WAL|NIR)?$/ },
    age: { type: Number, min: 18, max: 100, default: null },
    height: { type: Number, min: 100, max: 250, default: null },
    marketValue: { type: String, trim: true, default: '' },
    photoUrl: { type: String, default: '' },
  },
  { _id: false }
);

const teamSchema = new mongoose.Schema(
  {
    externalId: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    name: {
      type: String,
      required: [true, 'O nome da equipa é obrigatório'],
      trim: true,
    },
    shortName: {
      type: String,
      required: [true, 'A sigla da equipa é obrigatória'],
      uppercase: true,
      trim: true,
      maxlength: 5,
    },
    stadium: {
      type: String,
      default: 'Estádio Municipal',
      trim: true,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    leagueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'League',
      required: [true, 'A equipa tem de pertencer a uma liga'],
    },
    coach: {
      type: coachSchema,
      default: () => ({}),
    },
    baseStats: {
      type: baseStatsSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Team', teamSchema);
