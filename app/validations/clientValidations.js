const Joi = require('joi');

// Schéma pour l'adresse
const addressSchema = Joi.object({
  street: Joi.string().required().max(200).messages({
    'string.empty': 'La rue est requise',
    'string.max': 'La rue ne peut pas dépasser 200 caractères'
  }),
  city: Joi.string().required().max(100).messages({
    'string.empty': 'La ville est requise',
    'string.max': 'La ville ne peut pas dépasser 100 caractères'
  }),
  postalCode: Joi.string().required().pattern(/^\d{5}$/).messages({
    'string.empty': 'Le code postal est requis',
    'string.pattern.base': 'Le code postal doit contenir 5 chiffres'
  }),
  country: Joi.string().required().default('France').messages({
    'string.empty': 'Le pays est requis'
  })
});

// Schéma de création d'un client
const createClientSchema = Joi.object({
  name: Joi.string()
    .required()
    .min(2)
    .max(100)
    .messages({
      'string.empty': 'Le nom est requis',
      'string.min': 'Le nom doit contenir au moins 2 caractères',
      'string.max': 'Le nom ne peut pas dépasser 100 caractères'
    }),
  
  email: Joi.string()
    .required()
    .email()
    .messages({
      'string.empty': 'L\'email est requis',
      'string.email': 'Email invalide'
    }),
  
  phone: Joi.string()
    .required()
    .pattern(/^[0-9+\-\s()]{8,20}$/)
    .messages({
      'string.empty': 'Le téléphone est requis',
      'string.pattern.base': 'Numéro de téléphone invalide'
    }),
  
  company: Joi.string()
    .max(100)
    .allow('', null)
    .messages({
      'string.max': 'Le nom de l\'entreprise ne peut pas dépasser 100 caractères'
    }),
  
  siret: Joi.string()
    .pattern(/^\d{14}$/)
    .allow('', null)
    .messages({
      'string.pattern.base': 'Le numéro SIRET doit contenir 14 chiffres'
    }),
  
  address: addressSchema.required(),
  
  type: Joi.string()
    .required()
    .valid('particulier', 'professionnel')
    .messages({
      'any.required': 'Le type de client est requis',
      'any.only': 'Type invalide. Valeurs possibles: particulier, professionnel'
    }),
  
  status: Joi.string()
    .valid('actif', 'inactif', 'suspendu')
    .default('actif')
    .messages({
      'any.only': 'Statut invalide. Valeurs possibles: actif, inactif, suspendu'
    }),
  
  notes: Joi.string()
    .max(1000)
    .allow('', null)
    .messages({
      'string.max': 'Les notes ne peuvent pas dépasser 1000 caractères'
    })
});

// Schéma de mise à jour d'un client
const updateClientSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .messages({
      'string.min': 'Le nom doit contenir au moins 2 caractères',
      'string.max': 'Le nom ne peut pas dépasser 100 caractères'
    }),
  
  email: Joi.string()
    .email()
    .messages({
      'string.email': 'Email invalide'
    }),
  
  phone: Joi.string()
    .pattern(/^[0-9+\-\s()]{8,20}$/)
    .messages({
      'string.pattern.base': 'Numéro de téléphone invalide'
    }),
  
  company: Joi.string()
    .max(100)
    .allow('', null)
    .messages({
      'string.max': 'Le nom de l\'entreprise ne peut pas dépasser 100 caractères'
    }),
  
  siret: Joi.string()
    .pattern(/^\d{14}$/)
    .allow('', null)
    .messages({
      'string.pattern.base': 'Le numéro SIRET doit contenir 14 chiffres'
    }),
  
  address: addressSchema,
  
  type: Joi.string()
    .valid('particulier', 'professionnel')
    .messages({
      'any.only': 'Type invalide. Valeurs possibles: particulier, professionnel'
    }),
  
  status: Joi.string()
    .valid('actif', 'inactif', 'suspendu')
    .messages({
      'any.only': 'Statut invalide. Valeurs possibles: actif, inactif, suspendu'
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

// Schéma pour les filtres de recherche
const clientFiltersSchema = Joi.object({
  status: Joi.string()
    .valid('actif', 'inactif', 'suspendu'),
  
  type: Joi.string()
    .valid('particulier', 'professionnel'),
  
  search: Joi.string()
    .max(100),
  
  city: Joi.string(),
  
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
    .valid('name', 'email', 'company', 'createdAt', 'status')
    .default('createdAt'),
  
  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .default('desc')
});

// Middleware de validation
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
    
    req.query = value;
    next();
  };
};

module.exports = {
  createClientSchema,
  updateClientSchema,
  clientFiltersSchema,
  validate,
  validateQuery
};