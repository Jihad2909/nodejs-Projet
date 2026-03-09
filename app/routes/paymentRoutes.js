const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const { validate, createPaymentSchema, updatePaymentSchema } = require('../validations/paymentValidations');

router.use(auth); // toutes les routes nécessitent une authentification

// Ajouter un paiement (seulement admin ou manager)
router.post('/', role(['admin', 'manager']), validate(createPaymentSchema), paymentController.addPayment);

// Récupérer tous les paiements (tout rôle)
router.get('/', paymentController.getAllPayments);

// Récupérer les paiements d'une facture (tout rôle)
router.get('/:invoiceId', paymentController.getPaymentsByInvoice);

// Modifier un paiement (admin ou manager)
router.put('/:id', role(['admin', 'manager']), validate(updatePaymentSchema), paymentController.updatePayment);

// Supprimer un paiement (admin seulement)
router.delete('/:id', role(['admin']), paymentController.deletePayment);

module.exports = router;