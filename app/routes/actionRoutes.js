const express = require('express');
const router = express.Router();
const recoveryActionController = require('../controllers/recoveryActionController');
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const { validate, createActionSchema, updateActionSchema } = require('../validations/recoveryActionValidations');

router.use(auth); // toutes les routes nécessitent une authentification

// Ajouter une action (admin, manager, agent)
router.post('/', role(['admin', 'manager', 'agent']), validate(createActionSchema), recoveryActionController.addAction);

// Récupérer toutes les actions (tout rôle)
router.get('/', recoveryActionController.getAllActions);

// Récupérer les actions pour une facture (tout rôle)
router.get('/:invoiceId', recoveryActionController.getActionsByInvoice);

// Modifier une action (admin ou manager)
router.put('/:id', role(['admin', 'manager']), validate(updateActionSchema), recoveryActionController.updateAction);

// Supprimer une action (admin seulement)
router.delete('/:id', role(['admin']), recoveryActionController.deleteAction);

module.exports = router;