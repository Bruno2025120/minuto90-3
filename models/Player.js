const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'O nome do jogador é obrigatório'],
      trim: true,
    },
    position: {
      type: String,
      enum: ['Guarda-Redes', 'Defesa', 'Médio', 'Avançado'],
      default: 'Avançado',
    },
    number: {
      type: Number,
      min: 1,
      max: 99,
      default: 9,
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
