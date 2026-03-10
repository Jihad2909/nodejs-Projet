const RecoveryAction = require('../models/RecoveryAction');
const Invoice = require('../models/Invoice');
const mongoose = require('mongoose');

// Ajouter une action de recouvrement
exports.addAction = async (req, res) => {
  try {
    const { invoice, agent, actionType, description } = req.body;

    const invoiceObj = await Invoice.findById(invoice);
    if (!invoiceObj) return res.status(404).json({ message: 'Facture non trouvée' });

    const action = await RecoveryAction.create({
      invoice,
      agent,
      actionType,
      description
    });

    res.status(201).json(action);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de l\'ajout de l\'action', error: err.message });
  }
};

// Récupérer toutes les actions
exports.getAllActions = async (req, res) => {
  try {
    const actions = await RecoveryAction.find()
      .populate('invoice', 'invoiceNumber totalAmount status')
      .populate('agent', 'name email');
    res.status(200).json(actions);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la récupération des actions', error: err.message });
  }
};

// Récupérer les actions pour une facture
exports.getActionsByInvoice = async (req, res) => {
  try {
    const { invoiceId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      return res.status(400).json({ message: 'ID de facture invalide' });
    }

    const actions = await RecoveryAction.find({ invoice: invoiceId })
      .populate('agent', 'name email');

    res.status(200).json(actions);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la récupération des actions', error: err.message });
  }
};

// Modifier une action
exports.updateAction = async (req, res) => {
  try {
    const { id } = req.params;
    const update = req.body;

    const action = await RecoveryAction.findByIdAndUpdate(id, update, { new: true });
    if (!action) return res.status(404).json({ message: 'Action non trouvée' });

    res.status(200).json(action);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la mise à jour de l\'action', error: err.message });
  }
};

// Supprimer une action
exports.deleteAction = async (req, res) => {
  try {
    const { id } = req.params;
    const action = await RecoveryAction.findByIdAndDelete(id);
    if (!action) return res.status(404).json({ message: 'Action non trouvée' });

    res.status(200).json({ message: 'Action supprimée avec succès' });
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la suppression de l\'action', error: err.message });
  }
};