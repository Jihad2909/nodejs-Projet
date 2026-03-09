const Joi = require('joi');

const createActionSchema = Joi.object({
  invoice: Joi.string().required(),
  agent: Joi.string().required(),
  actionType: Joi.string().valid('appel','email','rendez-vous','lettre','autre').required(),
  description: Joi.string().max(500)
});

const updateActionSchema = Joi.object({
  actionType: Joi.string().valid('appel','email','rendez-vous','lettre','autre'),
  description: Joi.string().max(500)
});

module.exports = {validate , createActionSchema, updateActionSchema };