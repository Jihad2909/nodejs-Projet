const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../../server');
const User = require('../../models/User');

describe('🔐 Tests d\'authentification', () => {
  describe('POST /api/auth/register', () => {
    it('devrait créer un nouvel utilisateur avec rôle agent par défaut', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.role).toBe('agent');
      expect(res.body.data.email).toBe('test@example.com');
    });

    it('devrait créer un admin si le rôle est spécifié', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Admin User',
          email: 'admin@example.com',
          password: 'password123',
          role: 'admin'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.role).toBe('admin');
    });

    it('ne devrait pas créer un utilisateur avec email existant', async () => {
      // Premier utilisateur
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'User 1',
          email: 'duplicate@example.com',
          password: 'password123'
        });

      // Tentative de doublon
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'User 2',
          email: 'duplicate@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('devrait valider le format email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'email-invalide',
          password: 'password123'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toContain('validation');
    });

    it('devrait exiger un mot de passe de 6 caractères minimum', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: '123'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toContain('validation');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Créer un utilisateur pour les tests de login
      await User.create({
        name: 'Login Test',
        email: 'login@example.com',
        password: 'password123',
        role: 'agent'
      });
    });

    it('devrait connecter un utilisateur avec les bons identifiants', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
    });

    it('ne devrait pas connecter avec mauvais mot de passe', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@example.com',
          password: 'wrongpassword'
        });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('ne devrait pas connecter avec email inexistant', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'inexistant@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    let token;
    let userId;

    beforeEach(async () => {
      // Créer un utilisateur et générer un token
      const user = await User.create({
        name: 'Profile Test',
        email: 'profile@example.com',
        password: 'password123'
      });
      userId = user._id;
      token = user.generateAuthToken();
    });

    it('devrait retourner le profil de l\'utilisateur connecté', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.email).toBe('profile@example.com');
      expect(res.body.data.name).toBe('Profile Test');
    });

    it('ne devrait pas autoriser l\'accès sans token', async () => {
      const res = await request(app)
        .get('/api/auth/me');

      expect(res.statusCode).toBe(401);
    });

    it('ne devrait pas autoriser l\'accès avec token invalide', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer token.invalide');

      expect(res.statusCode).toBe(401);
    });
  });
});