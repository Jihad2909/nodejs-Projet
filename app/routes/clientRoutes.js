const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const {
  validate,
  validateQuery,
  createClientSchema,
  updateClientSchema,
  clientFiltersSchema
} = require('../validations/clientValidations');

// Toutes les routes nécessitent une authentification
router.use(auth);

// Routes principales
router.route('/')
  .get(
    validateQuery(clientFiltersSchema),
    clientController.getAllClients
  )
  .post(
    role('admin', 'manager', 'agent'),
    validate(createClientSchema),
    clientController.createClient
  );

// Route pour activer/désactiver un client
router.patch(
  '/:id/toggle-status',
  role('admin', 'manager'),
  clientController.toggleClientStatus
);

// Routes pour un client spécifique
router.route('/:id')
  .get(clientController.getClientById)
  .put(
    role('admin', 'manager'),
    validate(updateClientSchema),
    clientController.updateClient
  )
  .delete(
    role('admin'),
    clientController.deleteClient
  );

module.exports = router;