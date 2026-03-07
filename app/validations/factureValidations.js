const Joi = require('joi');

// Schéma de validation pour la création d'une facture
const createInvoiceSchema = Joi.object({
  invoiceNumber: Joi.string()
    .required()
    .pattern(/^[A-Z0-9-]+$/)
    .messages({
      'string.empty': 'Le numéro de facture est requis',
      'string.pattern.base': 'Le numéro de facture doit contenir uniquement des lettres majuscules, des chiffres et des tirets'
    }),
  
  client: Joi.string()
    .required()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.empty': 'L\'ID du client est requis',
      'string.pattern.base': 'ID de client invalide'
    }),
  
  amount: Joi.number()
    .required()
    .positive()
    .precision(2)
    .messages({
      'number.base': 'Le montant doit être un nombre',
      'number.positive': 'Le montant doit être positif',
      'any.required': 'Le montant est requis'
    }),
  
  tax: Joi.number()
    .min(0)
    .precision(2)
    .default(0)
    .messages({
      'number.base': 'La taxe doit être un nombre',
      'number.min': 'La taxe ne peut pas être négative'
    }),
  
  description: Joi.string()
    .max(500)
    .allow('', null)
    .messages({
      'string.max': 'La description ne peut pas dépasser 500 caractères'
    }),
  
  issueDate: Joi.date()
    .max('now')
    .default(Date.now)
    .messages({
      'date.base': 'Date d\'émission invalide',
      'date.max': 'La date d\'émission ne peut pas être dans le futur'
    }),
  
  dueDate: Joi.date()
    .required()
    .greater(Joi.ref('issueDate'))
    .messages({
      'date.base': 'Date d\'échéance invalide',
      'any.required': 'La date d\'échéance est requise',
      'date.greater': 'La date d\'échéance doit être postérieure à la date d\'émission'
    }),
  
  notes: Joi.string()
    .max(1000)
    .allow('', null)
    .messages({
      'string.max': 'Les notes ne peuvent pas dépasser 1000 caractères'
    })
});

// Schéma de validation pour la mise à jour d'une facture
const updateInvoiceSchema = Joi.object({
  invoiceNumber: Joi.string()
    .pattern(/^[A-Z0-9-]+$/)
    .messages({
      'string.pattern.base': 'Le numéro de facture doit contenir uniquement des lettres majuscules, des chiffres et des tirets'
    }),
  
  client: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'ID de client invalide'
    }),
  
  amount: Joi.number()
    .positive()
    .precision(2)
    .messages({
      'number.base': 'Le montant doit être un nombre',
      'number.positive': 'Le montant doit être positif'
    }),
  
  tax: Joi.number()
    .min(0)
    .precision(2)
    .messages({
      'number.base': 'La taxe doit être un nombre',
      'number.min': 'La taxe ne peut pas être négative'
    }),
  
  description: Joi.string()
    .max(500)
    .allow('', null)
    .messages({
      'string.max': 'La description ne peut pas dépasser 500 caractères'
    }),
  
  issueDate: Joi.date()
    .max('now')
    .messages({
      'date.base': 'Date d\'émission invalide',
      'date.max': 'La date d\'émission ne peut pas être dans le futur'
    }),
  
  dueDate: Joi.date()
    .messages({
      'date.base': 'Date d\'échéance invalide'
    }),
  
  status: Joi.string()
    .valid('payée', 'impayée', 'en retard', 'annulée', 'en attente')
    .messages({
      'any.only': 'Statut invalide. Valeurs possibles: payée, impayée, en retard, annulée, en attente'
    }),
  
  paymentMethod: Joi.string()
    .valid('espèces', 'virement', 'carte', 'chèque', 'non spécifié')
    .messages({
      'any.only': 'Méthode de paiement invalide'
    }),
  
  notes: Joi.string()
    .max(1000)
    .allow('', null)
    .messages({
      'string.max': 'Les notes ne peuvent pas dépasser 1000 caractères'
    })
}).min(1).messages({
  'object.min': 'Au moins un champ doit être fourni pour la mise à jour'
});

// Schéma de validation pour la mise à jour du statut uniquement
const updateStatusSchema = Joi.object({
  status: Joi.string()
    .required()
    .valid('payée', 'impayée', 'en retard', 'annulée', 'en attente')
    .messages({
      'any.required': 'Le statut est requis',
      'any.only': 'Statut invalide. Valeurs possibles: payée, impayée, en retard, annulée, en attente'
    }),
  
  paymentMethod: Joi.string()
    .valid('espèces', 'virement', 'carte', 'chèque', 'non spécifié')
    .when('status', {
      is: 'payée',
      then: Joi.required(),
      otherwise: Joi.optional()
    })
    .messages({
      'any.required': 'La méthode de paiement est requise lorsque le statut est "payée"'
    })
});

// Schéma de validation pour les filtres de recherche
const invoiceFiltersSchema = Joi.object({
  status: Joi.string()
    .valid('payée', 'impayée', 'en retard', 'annulée', 'en attente'),
  
  client: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/),
  
  startDate: Joi.date()
    .messages({
      'date.base': 'Date de début invalide'
    }),
  
  endDate: Joi.date()
    .greater(Joi.ref('startDate'))
    .messages({
      'date.base': 'Date de fin invalide',
      'date.greater': 'La date de fin doit être postérieure à la date de début'
    }),
  
  minAmount: Joi.number()
    .min(0)
    .precision(2),
  
  maxAmount: Joi.number()
    .min(Joi.ref('minAmount'))
    .precision(2),
  
  overdue: Joi.boolean(),
  
  page: Joi.number()
    .integer()
    .min(1)
    .default(1),
  
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(10),
  
  sortBy: Joi.string()
    .valid('issueDate', 'dueDate', 'amount', 'invoiceNumber', 'createdAt')
    .default('createdAt'),
  
  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .default('desc')
});

// Middleware de validation générique
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path[0],
        message: detail.message
      }));
      
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation',
        errors
      });
    }
    
    next();
  };
};

// Middleware de validation pour les query params
const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path[0],
        message: detail.message
      }));
      
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation des paramètres',
        errors
      });
    }
    
    req.query = value; // Remplacer par les valeurs validées avec les defaults
    next();
  };
};

module.exports = {
  createInvoiceSchema,
  updateInvoiceSchema,
  updateStatusSchema,
  invoiceFiltersSchema,
  validate,
  validateQuery
};
