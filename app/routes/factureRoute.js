const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/factureController');
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const { validate,createInvoiceSchema, updateInvoiceSchema } = require('../validations/factureValidations');

router.use(auth); // toutes les routes nécessitent une authentification

router.post('/', role(['admin', 'manager']), validate(createInvoiceSchema), invoiceController.createInvoice);
router.get('/', invoiceController.getAllInvoices);
router.get('/:id', invoiceController.getInvoiceById);
router.put('/:id', role(['admin', 'manager']), validate(updateInvoiceSchema), invoiceController.updateInvoice);
router.delete('/:id', role(['admin']), invoiceController.deleteInvoice);

module.exports = router;