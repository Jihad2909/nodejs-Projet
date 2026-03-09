const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: {
    type: String,
    required: [true, 'Le numéro de facture est requis'],
    unique: true,
    trim: true,
    uppercase: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: [true, 'Le client est requis']
  },
  amount: {
    type: Number,
    required: [true, 'Le montant est requis'],
    min: [0, 'Le montant ne peut pas être négatif']
  },
  tax: {
    type: Number,
    default: 0,
    min: [0, 'La taxe ne peut pas être négative']
  },
  totalAmount: {
    type: Number,
    required: true,
    min: [0, 'Le montant total ne peut pas être négatif']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'La description ne peut pas dépasser 500 caractères']
  },
  issueDate: {
    type: Date,
    required: [true, 'La date d\'émission est requise'],
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: [true, 'La date d\'échéance est requise']
  },
  status: {
    type: String,
    enum: {
      values: ['payée', 'impayée', 'en retard', 'annulée', 'en attente'],
      message: 'Statut invalide'
    },
    default: 'impayée'
  },
  paymentDate: {
    type: Date
  },
  paymentMethod: {
    type: String,
    enum: {
      values: ['espèces', 'virement', 'carte', 'chèque', 'non spécifié'],
      message: 'Méthode de paiement invalide'
    },
    default: 'non spécifié'
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Les notes ne peuvent pas dépasser 1000 caractères']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index pour améliorer les performances des recherches
invoiceSchema.index({ invoiceNumber: 1 });
invoiceSchema.index({ client: 1 });
invoiceSchema.index({ status: 1 });
invoiceSchema.index({ dueDate: 1 });
invoiceSchema.index({ issueDate: -1 });

// Virtual pour les paiements associés
invoiceSchema.virtual('payments', {
  ref: 'Payment',
  localField: '_id',
  foreignField: 'invoice'
});

// Virtual pour les actions de recouvrement associées
invoiceSchema.virtual('recoveryActions', {
  ref: 'RecoveryAction',
  localField: '_id',
  foreignField: 'invoice'
});

// Middleware pre-save pour calculer le montant total
invoiceSchema.pre('save', function(next) {
  // Calculer le montant total (montant + taxe)
  this.totalAmount = this.amount + (this.tax || 0);
  
  // Vérifier si la facture est en retard
  if (this.status === 'impayée' && this.dueDate < new Date()) {
    this.status = 'en retard';
  }
  
  next();
});

// Méthode pour mettre à jour le statut en fonction des paiements
invoiceSchema.methods.updateStatusFromPayments = async function() {
  const Payment = mongoose.model('Payment');
  
  // Récupérer tous les paiements pour cette facture
  const payments = await Payment.find({ invoice: this._id });
  
  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  
  if (totalPaid >= this.totalAmount) {
    this.status = 'payée';
    this.paymentDate = new Date();
  } else if (totalPaid > 0) {
    this.status = 'partiellement payée';
  } else if (this.dueDate < new Date()) {
    this.status = 'en retard';
  } else {
    this.status = 'impayée';
  }
  
  await this.save();
  return this.status;
};

// Méthode pour vérifier si la facture est en retard
invoiceSchema.methods.isOverdue = function() {
  return this.dueDate < new Date() && this.status !== 'payée';
};

module.exports = mongoose.model('Invoice', invoiceSchema);