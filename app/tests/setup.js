const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const jwt = require('jsonwebtoken');

let mongoServer;

// Connexion à la base de données en mémoire avant les tests
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

// Nettoyer la base après chaque test
afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany();
  }
});

// Déconnexion après tous les tests
afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

// Fonction utilitaire pour générer des tokens de test
const generateTestToken = (userId, role = 'agent') => {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_SECRET || 'test-secret'
  );
};

module.exports = {
  generateTestToken
};