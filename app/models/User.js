const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Le nom est requis'],
    trim: true,
    maxlength: [50, 'Le nom ne peut pas dépasser 50 caractères']
  },
  email: {
    type: String,
    required: [true, 'L\'email est requis'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email invalide']
  },
  password: {
    type: String,
    required: [true, 'Le mot de passe est requis'],
    minlength: [6, 'Le mot de passe doit faire au moins 6 caractères'],
    select: false
  },
  role: {
    type: String,
    enum: {
      values: ['agent', 'manager', 'admin'],
      message: 'Rôle invalide. Valeurs possibles: agent, manager, admin'
    },
    default: 'agent'
  }
}, {
  timestamps: true
});

userSchema.pre('save', async function() {
  try {
    if (!this.isModified('password')) {
      return;
    }

    console.log(' Hashage du mot de passe pour:', this.email);
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(this.password, salt);
    
    this.password = hashedPassword;
    
    console.log('Mot de passe hashé avec succès');
  } catch (error) {
    console.error('Erreur lors du hashage:', error);
    throw error;
  }
});


userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    console.log(' Comparaison de mot de passe pour:', this.email);
    
    if (typeof candidatePassword !== 'string') {
      throw new Error('Le mot de passe doit être une chaîne de caractères');
    }
    
    const isMatch = await bcrypt.compare(candidatePassword, this.password);
    console.log(' Résultat de la comparaison:', isMatch);
    
    return isMatch;
  } catch (error) {
    console.error('Erreur lors de la comparaison:', error);
    throw error;
  }
};

userSchema.methods.generateAuthToken = function() {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { 
      id: this._id, 
      email: this.email, 
      role: this.role 
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

module.exports = mongoose.model('User', userSchema);