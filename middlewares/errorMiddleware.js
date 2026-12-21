// Gestão centralizada de erros da API
const notFound = (req, res, next) => {
  res.status(404).json({ message: `Rota não encontrada: ${req.originalUrl}` });
};

const errorHandler = (err, req, res, next) => {
  console.error('[Erro API]', err.message);

  // Erro de ID inválido no MongoDB (ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'ID inválido fornecido no pedido.' });
  }

  // Erro de validação Mongoose
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: 'Erro de validação dos dados.', errors });
  }

  // Erro de chave duplicada
  if (err.code === 11000) {
    return res.status(400).json({ message: 'Já existe um registo com esse valor único.' });
  }

  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    message: err.message || 'Erro interno do servidor.',
  });
};

module.exports = { notFound, errorHandler };
