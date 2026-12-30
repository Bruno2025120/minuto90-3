const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema(
  {
    externalId: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    apiId: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    name: {
      type: String,
      required: [true, 'O nome do jogador é obrigatório'],
      trim: true,
    },
    nationality: { type: String, trim: true, uppercase: true, default: '', match: /^(?:[A-Z]{2}|ENG|SCO|WAL|NIR)?$/ },
    position: {
      type: String,
      enum: ['Guarda-Redes', 'Defesa', 'Médio', 'Avançado'],
      default: 'Avançado',
    },
    detailedPosition: {
      type: String,
      trim: true,
      default: '',
    },
    age: {
      type: Number,
      min: 14,
      max: 60,
      default: null,
    },
    height: {
      type: Number,
      min: 130,
      max: 240,
      default: null,
    },
    marketValue: {
      type: String,
      trim: true,
      default: '',
    },
    photoUrl: {
      type: String,
      default: '',
    },
    number: {
      type: Number,
      min: 1,
      max: 99,
      default: null,
    },
    goals: {
      type: Number,
      min: 0,
      default: 0,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'O jogador tem de estar associado a uma equipa'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Player', playerSchema);
