const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const { 
  validate, 
  registerSchema, 
  updateUserSchema, 
} = require('../validations/userValidation');


// Toutes les routes nécessitent une authentification
router.use(auth);


// Routes admin seulement
router.get('/', role('admin'), getAllUsers);
router.post('/', role('admin'), validate(registerSchema), createUser);
router.get('/:id', role('admin', 'manager'), getUserById);
router.put('/:id', role('admin'), validate(updateUserSchema), updateUser);
router.delete('/:id', role('admin'), deleteUser);

module.exports = router;