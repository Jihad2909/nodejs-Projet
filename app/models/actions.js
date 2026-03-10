const mongoose = require('mongoose');

const recoveryActionSchema = new mongoose.Schema({
  invoice: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice',
    required: true
  },
  agent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  actionType: {
    type: String,
    enum: ['appel', 'email', 'rendez-vous', 'lettre', 'autre'],
    required: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  actionDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('RecoveryAction', recoveryActionSchema);
