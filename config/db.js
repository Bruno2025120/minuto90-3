const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`[MongoDB] Ligado com sucesso: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[MongoDB] Erro na ligação: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
