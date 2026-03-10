module.exports = {
  // Environnement de test
  testEnvironment: 'node',
  
  // Fichiers à exécuter avant les tests
  setupFilesAfterEnv: ['./app/tests/setup.js'],
  
  // Pattern pour trouver les fichiers de test
  testMatch: [
    '**/tests/**/*.test.js',
    '**/?(*.)+(spec|test).js'
  ],
  
  // Ignorer les dossiers
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/'
  ],
  
  // Couverture de code
  collectCoverageFrom: [
    'app/**/*.js',
    '!app/tests/**',
    '!app/config/**',
    '!**/node_modules/**'
  ],
  
  // Afficher plus de détails
  verbose: true,
  
  // Forcer la sortie après les tests
  forceExit: true,
  
  // Nettoyer les mocks entre les tests
  clearMocks: true,
  
  // Timeout plus long pour les tests
  testTimeout: 30000
};