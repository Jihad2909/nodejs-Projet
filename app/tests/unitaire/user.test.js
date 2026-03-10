const request = require('supertest');
const app = require('../../../server');
const User = require('../../models/User');

describe('👥 Tests de gestion des utilisateurs', () => {
  let adminToken;
  let managerToken;
  let agentToken;
  let testUserId;

  beforeEach(async () => {
    // Créer des utilisateurs avec différents rôles
    const admin = await User.create({
      name: 'Admin Test',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin'
    });
    adminToken = admin.generateAuthToken();

    const manager = await User.create({
      name: 'Manager Test',
      email: 'manager@test.com',
      password: 'password123',
      role: 'manager'
    });
    managerToken = manager.generateAuthToken();

    const agent = await User.create({
      name: 'Agent Test',
      email: 'agent@test.com',
      password: 'password123',
      role: 'agent'
    });
    agentToken = agent.generateAuthToken();

    // Créer un utilisateur test
    const testUser = await User.create({
      name: 'Test User',
      email: 'test@user.com',
      password: 'password123',
      role: 'agent'
    });
    testUserId = testUser._id;
  });

  describe('GET /api/users', () => {
    it('admin devrait voir tous les utilisateurs', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.count).toBeGreaterThanOrEqual(4);
    });

    it('manager ne devrait PAS voir tous les utilisateurs', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.statusCode).toBe(403);
    });

    it('agent ne devrait PAS voir tous les utilisateurs', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(403);
    });
  });

  describe('GET /api/users/:id', () => {
    it('admin peut voir les détails d\'un utilisateur', async () => {
      const res = await request(app)
        .get(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.email).toBe('test@user.com');
    });

    it('manager peut voir les détails d\'un utilisateur', async () => {
      const res = await request(app)
        .get(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.statusCode).toBe(200);
    });

    it('agent ne peut PAS voir les détails d\'un autre utilisateur', async () => {
      const res = await request(app)
        .get(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(403);
    });
  });

  describe('POST /api/users', () => {
    it('admin peut créer un nouvel utilisateur', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Nouvel Agent',
          email: 'nouveau@test.com',
          password: 'password123',
          role: 'agent'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.email).toBe('nouveau@test.com');
    });

    it('manager ne peut PAS créer un utilisateur', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Test',
          email: 'test@test.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(403);
    });

    it('admin ne peut pas créer un utilisateur avec email existant', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Duplicate',
          email: 'test@user.com', // Email déjà utilisé
          password: 'password123'
        });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('PUT /api/users/:id', () => {
    it('admin peut modifier un utilisateur', async () => {
      const res = await request(app)
        .put(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Nom Modifié'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.name).toBe('Nom Modifié');
    });

    it('admin peut changer le rôle d\'un utilisateur', async () => {
      const res = await request(app)
        .put(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          role: 'manager'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.role).toBe('manager');
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('admin peut supprimer un utilisateur', async () => {
      const res = await request(app)
        .delete(`/api/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      
      // Vérifier que l'utilisateur n'existe plus
      const deletedUser = await User.findById(testUserId);
      expect(deletedUser).toBeNull();
    });

    it('admin ne peut pas supprimer son propre compte', async () => {
      const admin = await User.findOne({ email: 'admin@test.com' });
      const res = await request(app)
        .delete(`/api/users/${admin._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(400);
    });
  });

  describe('PUT /api/users/change-password', () => {
    it('utilisateur peut changer son mot de passe', async () => {
      const res = await request(app)
        .put('/api/users/change-password')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          currentPassword: 'password123',
          newPassword: 'nouveauMotDePasse'
        });

      expect(res.statusCode).toBe(200);

      // Vérifier la connexion avec nouveau mot de passe
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'agent@test.com',
          password: 'nouveauMotDePasse'
        });
      expect(loginRes.statusCode).toBe(200);
    });

    it('ne peut pas changer avec mauvais mot de passe actuel', async () => {
      const res = await request(app)
        .put('/api/users/change-password')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          currentPassword: 'wrongpassword',
          newPassword: 'nouveauMotDePasse'
        });

      expect(res.statusCode).toBe(401);
    });
  });
});