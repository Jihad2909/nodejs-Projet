const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Le nom du client est requis'],
    trim: true,
    maxlength: [100, 'Le nom ne peut pas dépasser 100 caractères']
  },
  email: {
    type: String,
    required: [true, 'L\'email est requis'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email invalide']
  },
  phone: {
    type: String,
    required: [true, 'Le téléphone est requis'],
    trim: true,
    match: [/^[0-9+\-\s()]{8,20}$/, 'Numéro de téléphone invalide']
  },
  company: {
    type: String,
    trim: true,
    maxlength: [100, 'Le nom de l\'entreprise ne peut pas dépasser 100 caractères']
  },
  siret: {
    type: String,
    trim: true,
    unique: true,
    sparse: true, // Permet les valeurs nulles tout en gardant l'unicité
    match: [/^\d{14}$/, 'Le numéro SIRET doit contenir 14 chiffres']
  },
  address: {
    street: {
      type: String,
      required: [true, 'L\'adresse est requise'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'La ville est requise'],
      trim: true
    },
    postalCode: {
      type: String,
      required: [true, 'Le code postal est requis'],
      trim: true,
      match: [/^\d{5}$/, 'Code postal invalide']
    },
    country: {
      type: String,
      required: [true, 'Le pays est requis'],
      trim: true,
      default: 'France'
    }
  },
  type: {
    type: String,
    enum: {
      values: ['particulier', 'professionnel'],
      message: 'Type de client invalide'
    },
    required: [true, 'Le type de client est requis']
  },
  status: {
    type: String,
    enum: {
      values: ['actif', 'inactif', 'suspendu'],
      message: 'Statut invalide'
    },
    default: 'actif'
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

// Index pour améliorer les performances
clientSchema.index({ email: 1 });
clientSchema.index({ company: 1 });
clientSchema.index({ name: 1 });
clientSchema.index({ status: 1 });

// Virtual pour les factures associées
clientSchema.virtual('invoices', {
  ref: 'Invoice',
  localField: '_id',
  foreignField: 'client'
});

// Virtual pour calculer le total des factures impayées
clientSchema.virtual('totalUnpaid').get(async function() {
  const Invoice = mongoose.model('Invoice');
  const invoices = await Invoice.find({
    client: this._id,
    status: { $in: ['impayée', 'en retard'] }
  });
  
  return invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
});

// Virtual pour le nombre de factures
clientSchema.virtual('invoiceCount').get(async function() {
  const Invoice = mongoose.model('Invoice');
  return await Invoice.countDocuments({ client: this._id });
});

// Méthode pour obtenir les statistiques du client
clientSchema.methods.getStats = async function() {
  const Invoice = mongoose.model('Invoice');
  
  const stats = await Invoice.aggregate([
    { $match: { client: this._id } },
    {
      $group: {
        _id: null,
        totalInvoices: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' },
        paidAmount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'payée'] }, '$totalAmount', 0]
          }
        },
        unpaidAmount: {
          $sum: {
            $cond: [
              { $in: ['$status', ['impayée', 'en retard']] },
              '$totalAmount',
              0
            ]
          }
        },
        averageAmount: { $avg: '$totalAmount' }
      }
    }
  ]);
  
  return stats[0] || {
    totalInvoices: 0,
    totalAmount: 0,
    paidAmount: 0,
    unpaidAmount: 0,
    averageAmount: 0
  };
};

module.exports = mongoose.model('Client', clientSchema);