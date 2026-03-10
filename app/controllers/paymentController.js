const Payment = require('../models/payment');
//const Invoice = require('../models/facture');
const Invoice = require('../models/facture');
const mongoose = require('mongoose');

// Ajouter un paiement manuel
exports.addPayment = async (req, res) => {
  try {
    const { invoice, amount, method, agent, notes } = req.body;

    // Vérification de la facture
    const invoiceObj = await Invoice.findById(invoice);
    if (!invoiceObj) {
      return res.status(404).json({ message: 'Facture non trouvée' });
    }

    const payment = await Payment.create({
      invoice,
      amount,
      method,
      agent,
      notes
    });

    // Mettre à jour le statut de la facture
    await invoiceObj.updateStatusFromPayments();

    res.status(201).json(payment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur lors de l\'ajout du paiement', error: err.message });
  }
};

// Récupérer tous les paiements
exports.getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate('invoice', 'invoiceNumber totalAmount status')
      .populate('agent', 'name email');
    res.status(200).json(payments);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la récupération des paiements', error: err.message });
  }
};

// Récupérer les paiements d'une facture
exports.getPaymentsByInvoice = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      return res.status(400).json({ message: 'ID de facture invalide' });
    }

    const payments = await Payment.find({ invoice: invoiceId })
      .populate('agent', 'name email');

    res.status(200).json(payments);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la récupération des paiements', error: err.message });
  }
};

// Modifier un paiement
exports.updatePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const update = req.body;

    const payment = await Payment.findByIdAndUpdate(id, update, { new: true });
    if (!payment) return res.status(404).json({ message: 'Paiement non trouvé' });

    // Mettre à jour le statut de la facture liée
    const invoiceObj = await Invoice.findById(payment.invoice);
    if (invoiceObj) await invoiceObj.updateStatusFromPayments();

    res.status(200).json(payment);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la mise à jour du paiement', error: err.message });
  }
};

// Supprimer un paiement
exports.deletePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const payment = await Payment.findByIdAndDelete(id);
    if (!payment) return res.status(404).json({ message: 'Paiement non trouvé' });

    // Mettre à jour le statut de la facture
    const invoiceObj = await Invoice.findById(payment.invoice);
    if (invoiceObj) await invoiceObj.updateStatusFromPayments();

    res.status(200).json({ message: 'Paiement supprimé avec succès' });
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la suppression du paiement', error: err.message });
  }
};