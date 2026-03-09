const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string()
    .required()
    .min(2)
    .max(50)
    .messages({
      'string.empty': 'Le nom est requis',
      'string.min': 'Le nom doit contenir au moins 2 caractères',
      'string.max': 'Le nom ne peut pas dépasser 50 caractères'
    }),
  
  email: Joi.string()
    .required()
    .email()
    .messages({
      'string.empty': 'L\'email est requis',
      'string.email': 'Email invalide'
    }),
  
  password: Joi.string()
    .required()
    .min(6)
    .messages({
      'string.empty': 'Le mot de passe est requis',
      'string.min': 'Le mot de passe doit contenir au moins 6 caractères'
    }),
  
  role: Joi.string()
    .valid('agent', 'manager', 'admin')
    .default('agent')
    .messages({
      'any.only': 'Rôle invalide. Valeurs possibles: agent, manager, admin'
    })
});

const loginSchema = Joi.object({
  email: Joi.string()
    .required()
    .email()
    .messages({
      'string.empty': 'L\'email est requis',
      'string.email': 'Email invalide'
    }),
  
  password: Joi.string()
    .required()
    .messages({
      'string.empty': 'Le mot de passe est requis'
    })
});

const updateUserSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(50)
    .messages({
      'string.min': 'Le nom doit contenir au moins 2 caractères',
      'string.max': 'Le nom ne peut pas dépasser 50 caractères'
    }),
  
  email: Joi.string()
    .email()
    .messages({
      'string.email': 'Email invalide'
    }),
  
  role: Joi.string()
    .valid('agent', 'manager', 'admin')
    .messages({
      'any.only': 'Rôle invalide. Valeurs possibles: agent, manager, admin'
    })
}).min(1).messages({
  'object.min': 'Au moins un champ doit être fourni pour la mise à jour'
});

const updatePasswordSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'string.empty': 'Le mot de passe actuel est requis'
    }),
  
  newPassword: Joi.string()
    .required()
    .min(6)
    .messages({
      'string.empty': 'Le nouveau mot de passe est requis',
      'string.min': 'Le nouveau mot de passe doit contenir au moins 6 caractères'
    })
});

// Middleware de validation
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        success: false, 
        message: 'Erreur de validation',
        errors 
      });
    }
    
    next();
  };
};

module.exports = {
  registerSchema,
  loginSchema,
  updateUserSchema,
  updatePasswordSchema,
  validate
};