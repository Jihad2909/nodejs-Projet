const express = require('express');
const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/invoices', require('./factureRoute'));
router.use('/clients', require('./clientRoutes'));
router.use('/payments',require('./paymentRoutes') );


module.exports = router;