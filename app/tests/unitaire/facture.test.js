const request = require('supertest');
const app = require('../../../server');
const User = require('../../models/User');
const Client = require('../../models/client');
const Invoice = require('../../models/Invoice');

describe('📄 Tests de gestion des factures', () => {
  let adminToken;
  let managerToken;
  let agentToken;
  let testClientId;
  let testInvoiceId;

  beforeEach(async () => {
    // Créer des utilisateurs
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

    // Créer un client test
    const client = await Client.create({
      name: 'Client Facture',
      email: 'facture@client.com',
      phone: '0123456789',
      type: 'professionnel',
      company: 'Test SARL',
      address: {
        street: '123 Rue Test',
        city: 'Paris',
        postalCode: '75001',
        country: 'France'
      },
      createdBy: admin._id
    });
    testClientId = client._id;

    // Créer une facture test
    const invoice = await Invoice.create({
      invoiceNumber: 'FACT-TEST-001',
      client: testClientId,
      amount: 1000,
      tax: 200,
      totalAmount: 1200,
      description: 'Facture test',
      dueDate: new Date('2025-12-31'),
      createdBy: admin._id
    });
    testInvoiceId = invoice._id;
  });

  describe('POST /api/invoices', () => {
    it('admin peut créer une facture', async () => {
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          invoiceNumber: 'FACT-NEW-001',
          client: testClientId,
          amount: 1500,
          tax: 300,
          description: 'Nouvelle facture',
          dueDate: '2025-12-31'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.invoiceNumber).toBe('FACT-NEW-001');
      expect(res.body.data.totalAmount).toBe(1800);
    });

    it('manager peut créer une facture', async () => {
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          invoiceNumber: 'FACT-MGR-001',
          client: testClientId,
          amount: 2000,
          tax: 400,
          dueDate: '2025-12-31'
        });

      expect(res.statusCode).toBe(201);
    });

    it('agent ne peut PAS créer une facture', async () => {
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          invoiceNumber: 'FACT-AGT-001',
          client: testClientId,
          amount: 1000,
          dueDate: '2025-12-31'
        });

      expect(res.statusCode).toBe(403);
    });

    it('ne peut pas créer avec numéro de facture existant', async () => {
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          invoiceNumber: 'FACT-TEST-001', // Déjà utilisé
          client: testClientId,
          amount: 1000,
          dueDate: '2025-12-31'
        });

      expect(res.statusCode).toBe(400);
    });

    it('ne peut pas créer avec client inexistant', async () => {
      const fakeId = '000000000000000000000000';
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          invoiceNumber: 'FACT-INVALID-001',
          client: fakeId,
          amount: 1000,
          dueDate: '2025-12-31'
        });

      expect(res.statusCode).toBe(404);
    });
  });

  describe('GET /api/invoices', () => {
    it('agent peut lister toutes les factures', async () => {
      const res = await request(app)
        .get('/api/invoices')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.count).toBeGreaterThanOrEqual(1);
    });

    it('peut filtrer par statut', async () => {
      const res = await request(app)
        .get('/api/invoices?status=impayée')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(200);
    });

    it('peut filtrer par client', async () => {
      const res = await request(app)
        .get(`/api/invoices?client=${testClientId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(200);
    });

    it('supporte la pagination', async () => {
      const res = await request(app)
        .get('/api/invoices?page=1&limit=5')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('page', 1);
      expect(res.body).toHaveProperty('totalPages');
    });
  });

  describe('GET /api/invoices/:id', () => {
    it('agent peut voir les détails d\'une facture', async () => {
      const res = await request(app)
        .get(`/api/invoices/${testInvoiceId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.invoiceNumber).toBe('FACT-TEST-001');
    });

    it('retourne 404 pour ID inexistant', async () => {
      const fakeId = '000000000000000000000000';
      const res = await request(app)
        .get(`/api/invoices/${fakeId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/invoices/:id', () => {
    it('admin peut modifier une facture', async () => {
      const res = await request(app)
        .put(`/api/invoices/${testInvoiceId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          description: 'Description modifiée',
          amount: 2000
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.description).toBe('Description modifiée');
      expect(res.body.data.totalAmount).toBe(2200); // 2000 + 200 tax
    });

    it('manager peut modifier une facture', async () => {
      const res = await request(app)
        .put(`/api/invoices/${testInvoiceId}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          notes: 'Note ajoutée par manager'
        });

      expect(res.statusCode).toBe(200);
    });

    it('agent ne peut PAS modifier une facture', async () => {
      const res = await request(app)
        .put(`/api/invoices/${testInvoiceId}`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          description: 'Tentative de modification'
        });

      expect(res.statusCode).toBe(403);
    });
  });

  describe('PATCH /api/invoices/:id/status', () => {
    it('agent peut mettre à jour le statut (marquer comme payée)', async () => {
      const res = await request(app)
        .patch(`/api/invoices/${testInvoiceId}/status`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          status: 'payée',
          paymentMethod: 'virement'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.status).toBe('payée');
    });

    it('nécessite paymentMethod quand status=payée', async () => {
      const res = await request(app)
        .patch(`/api/invoices/${testInvoiceId}/status`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          status: 'payée'
          // pas de paymentMethod
        });

      expect(res.statusCode).toBe(400);
    });

    it('agent peut annuler une facture', async () => {
      const res = await request(app)
        .patch(`/api/invoices/${testInvoiceId}/status`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          status: 'annulée'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.status).toBe('annulée');
    });
  });

  describe('GET /api/invoices/stats/overview', () => {
    beforeEach(async () => {
      // Ajouter quelques factures pour les stats
      await Invoice.create({
        invoiceNumber: 'FACT-STAT-001',
        client: testClientId,
        amount: 500,
        tax: 100,
        totalAmount: 600,
        status: 'payée',
        dueDate: new Date('2025-01-01'),
        createdBy: (await User.findOne({ email: 'admin@test.com' }))._id
      });

      await Invoice.create({
        invoiceNumber: 'FACT-STAT-002',
        client: testClientId,
        amount: 800,
        tax: 160,
        totalAmount: 960,
        status: 'impayée',
        dueDate: new Date('2023-01-01'), // Date passée -> en retard
        createdBy: (await User.findOne({ email: 'admin@test.com' }))._id
      });
    });

    it('admin peut voir les statistiques', async () => {
      const res = await request(app)
        .get('/api/invoices/stats/overview')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveProperty('global');
      expect(res.body.data).toHaveProperty('byStatus');
    });

    it('manager peut voir les statistiques', async () => {
      const res = await request(app)
        .get('/api/invoices/stats/overview')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.statusCode).toBe(200);
    });

    it('agent ne peut PAS voir les statistiques', async () => {
      const res = await request(app)
        .get('/api/invoices/stats/overview')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(403);
    });
  });

  describe('DELETE /api/invoices/:id', () => {
    it('admin peut supprimer une facture', async () => {
      const res = await request(app)
        .delete(`/api/invoices/${testInvoiceId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);

      const deletedInvoice = await Invoice.findById(testInvoiceId);
      expect(deletedInvoice).toBeNull();
    });

    it('manager ne peut PAS supprimer une facture', async () => {
      const res = await request(app)
        .delete(`/api/invoices/${testInvoiceId}`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.statusCode).toBe(403);
    });

    it('agent ne peut PAS supprimer une facture', async () => {
      const res = await request(app)
        .delete(`/api/invoices/${testInvoiceId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(403);
    });
  });
});