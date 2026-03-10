const Joi = require('joi');

// Middleware de validation
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }
    next();
  };
};

// Schema pour créer un paiement
const createPaymentSchema = Joi.object({
  invoice: Joi.string().required(),
  amount: Joi.number().min(0).required(),
  method: Joi.string().valid('espèces','virement','carte','chèque','autre').required(),
  agent: Joi.string().required(),
  notes: Joi.string().max(500)
});

// Schema pour mettre à jour un paiement
const updatePaymentSchema = Joi.object({
  amount: Joi.number().min(0),
  method: Joi.string().valid('espèces','virement','carte','chèque','autre'),
  notes: Joi.string().max(500)
});

module.exports = { validate, createPaymentSchema, updatePaymentSchema };