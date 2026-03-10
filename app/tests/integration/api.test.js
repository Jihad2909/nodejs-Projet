const request = require('supertest');
const app = require('../../../server');
const User = require('../../models/User');
const Client = require('../../models/client');
const Invoice = require('../../models/Invoice');

describe('🔄 Tests d\'intégration - Flux complet', () => {
  let adminToken;
  let adminId;
  let clientId;
  let invoiceId;

  test('Flux complet : Création utilisateur → Client → Facture → Paiement', async () => {
    // 1. Créer un admin
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Super Admin',
        email: 'super@admin.com',
        password: 'admin123',
        role: 'admin'
      });

    expect(registerRes.statusCode).toBe(201);
    adminToken = registerRes.body.data.token;
    adminId = registerRes.body.data.id;

    // 2. Créer un client
    const clientRes = await request(app)
      .post('/api/clients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Entreprise Test',
        email: 'contact@test.com',
        phone: '0123456789',
        type: 'professionnel',
        company: 'Test SARL',
        address: {
          street: '123 Rue de Test',
          city: 'Paris',
          postalCode: '75001',
          country: 'France'
        }
      });

    expect(clientRes.statusCode).toBe(201);
    clientId = clientRes.body.data._id;

    // 3. Créer une facture
    const invoiceRes = await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        invoiceNumber: 'FACT-INT-001',
        client: clientId,
        amount: 1500,
        tax: 300,
        description: 'Prestation de services',
        dueDate: '2025-12-31'
      });

    expect(invoiceRes.statusCode).toBe(201);
    invoiceId = invoiceRes.body.data._id;
    expect(invoiceRes.body.data.totalAmount).toBe(1800);
    expect(invoiceRes.body.data.status).toBe('impayée');

    // 4. Marquer la facture comme payée
    const statusRes = await request(app)
      .patch(`/api/invoices/${invoiceId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'payée',
        paymentMethod: 'virement'
      });

    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.body.data.status).toBe('payée');

    // 5. Vérifier les statistiques
    const statsRes = await request(app)
      .get('/api/invoices/stats/overview')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.byStatus).toBeDefined();
    
    const paidStat = statsRes.body.data.byStatus.find(s => s._id === 'payée');
    expect(paidStat).toBeDefined();
  });
});