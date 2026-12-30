const mongoose = require('mongoose');

const statPairSchema = new mongoose.Schema(
  {
    home: { type: Number, default: null, min: 0 },
    away: { type: Number, default: null, min: 0 },
  },
  { _id: false }
);

const matchStatsSchema = new mongoose.Schema(
  {
    shots: { type: statPairSchema, default: () => ({}) },
    shotsOnTarget: { type: statPairSchema, default: () => ({}) },
    possession: { type: statPairSchema, default: () => ({}) },
    passes: { type: statPairSchema, default: () => ({}) },
    passAccuracy: { type: statPairSchema, default: () => ({}) },
    fouls: { type: statPairSchema, default: () => ({}) },
    yellowCards: { type: statPairSchema, default: () => ({}) },
    redCards: { type: statPairSchema, default: () => ({}) },
    offsides: { type: statPairSchema, default: () => ({}) },
    corners: { type: statPairSchema, default: () => ({}) },
  },
  { _id: false }
);

const matchEventSchema = new mongoose.Schema(
  {
    minute: { type: Number, required: true, min: 1, max: 120 },
    type: {
      type: String,
      enum: ['goal', 'yellow_card', 'red_card'],
      default: 'goal',
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
    },
    player: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
    },
    playerName: { type: String, trim: true },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    externalId: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    leagueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'League',
      required: [true, 'A liga do jogo é obrigatória'],
    },
    homeTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'A equipa da casa é obrigatória'],
    },
    awayTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'A equipa visitante é obrigatória'],
    },
    homeScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    awayScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    round: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    leg: {
      type: Number,
      enum: [1, 2],
      default: 1,
    },
    timeLabel: {
      type: String,
      trim: true,
      default: '',
    },
    dateLabel: {
      type: String,
      trim: true,
      default: '',
    },
    date: {
      type: Date,
      required: [true, 'A data do jogo é obrigatória'],
    },
    status: {
      type: String,
      enum: ['scheduled', 'live', 'finished'],
      default: 'scheduled',
    },
    events: [matchEventSchema],
    stats: {
      type: matchStatsSchema,
      default: null,
    },
    lastDetailsSyncAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Match', matchSchema);
