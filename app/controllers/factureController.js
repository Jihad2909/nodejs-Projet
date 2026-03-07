const Invoice = require('../models/facture');
const Client = require('../models/client');
const mongoose = require('mongoose');


exports.createInvoice = async (req, res, next) => {
  try {
    const {
      invoiceNumber,
      client,
      amount,
      tax = 0,
      description,
      issueDate,
      dueDate,
      notes
    } = req.body;

    console.log('📝 Création de facture:', { invoiceNumber, client, amount });

    // Vérifier si le numéro de facture existe déjà
    const existingInvoice = await Invoice.findOne({ invoiceNumber });
    if (existingInvoice) {
      return res.status(400).json({
        success: false,
        message: 'Ce numéro de facture existe déjà'
      });
    }

    // Vérifier si le client existe
    const clientExists = await Client.findById(client);
    if (!clientExists) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    // Calculer le montant total
    const totalAmount = amount + tax;

    // Créer la facture
    const invoice = await Invoice.create({
      invoiceNumber,
      client,
      amount,
      tax,
      totalAmount,
      description,
      issueDate: issueDate || new Date(),
      dueDate,
      notes,
      createdBy: req.user.id
    });

    // Populer les références
    await invoice.populate([
      { path: 'client', select: 'name email company' },
      { path: 'createdBy', select: 'name email' }
    ]);

    console.log('✅ Facture créée avec succès:', invoice._id);

    res.status(201).json({
      success: true,
      message: 'Facture créée avec succès',
      data: invoice
    });
  } catch (error) {
    console.error(' Erreur création facture:', error);
    next(error);
  }
};


exports.getAllInvoices = async (req, res, next) => {
  try {
    const {
      status,
      client,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      overdue,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Construire le filtre
    const filter = {};

    if (status) filter.status = status;
    if (client) filter.client = client;

    if (startDate || endDate) {
      filter.issueDate = {};
      if (startDate) filter.issueDate.$gte = new Date(startDate);
      if (endDate) filter.issueDate.$lte = new Date(endDate);
    }

    if (minAmount || maxAmount) {
      filter.amount = {};
      if (minAmount) filter.amount.$gte = Number(minAmount);
      if (maxAmount) filter.amount.$lte = Number(maxAmount);
    }

    // Filtrer les factures en retard
    if (overdue === 'true') {
      filter.status = 'impayée';
      filter.dueDate = { $lt: new Date() };
    }

    console.log('🔍 Recherche de factures avec filtres:', filter);

    // Options de pagination et tri
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 },
      populate: [
        { path: 'client', select: 'name email company' },
        { path: 'createdBy', select: 'name email' }
      ]
    };

    // Exécuter la requête avec pagination
    const invoices = await Invoice.paginate 
      ? await Invoice.paginate(filter, options)
      : await Invoice.find(filter)
          .populate(options.populate)
          .sort(options.sort)
          .skip((options.page - 1) * options.limit)
          .limit(options.limit);

    // Compter le total (si pas de pagination automatique)
    const total = await Invoice.countDocuments(filter);

    res.json({
      success: true,
      count: invoices.docs?.length || invoices.length,
      total: invoices.totalDocs || total,
      page: invoices.page || parseInt(page),
      totalPages: invoices.totalPages || Math.ceil(total / parseInt(limit)),
      data: invoices.docs || invoices
    });
  } catch (error) {
    console.error('Erreur récupération factures:', error);
    next(error)
  }
};

exports.getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('client', 'name email company phone address')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate({
        path: 'payments',
        populate: { path: 'receivedBy', select: 'name email' }
      })
      .populate({
        path: 'recoveryActions',
        populate: { path: 'performedBy', select: 'name email' }
      });

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Facture non trouvée'
      });
    }

    // Vérifier automatiquement si la facture est en retard
    const isOverdue = invoice.isOverdue();
    if (isOverdue && invoice.status !== 'en retard') {
      invoice.status = 'en retard';
      await invoice.save();
    }

    res.json({
      success: true,
      data: invoice
    });
  } catch (error) {
    console.error(' Erreur récupération facture:', error);
    next(error);
  }
};

exports.updateInvoice = async (req, res, next) => {
  try {
    const {
      invoiceNumber,
      client,
      amount,
      tax,
      description,
      issueDate,
      dueDate,
      status,
      paymentMethod,
      notes
    } = req.body;

    // Vérifier si la facture existe
    let invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Facture non trouvée'
      });
    }

    // Vérifier si le nouveau numéro de facture est déjà pris
    if (invoiceNumber && invoiceNumber !== invoice.invoiceNumber) {
      const existingInvoice = await Invoice.findOne({ 
        invoiceNumber,
        _id: { $ne: req.params.id }
      });
      if (existingInvoice) {
        return res.status(400).json({
          success: false,
          message: 'Ce numéro de facture existe déjà'
        });
      }
    }

    // Vérifier si le nouveau client existe
    if (client && client !== invoice.client.toString()) {
      const clientExists = await Client.findById(client);
      if (!clientExists) {
        return res.status(404).json({
          success: false,
          message: 'Client non trouvé'
        });
      }
    }

    // Recalculer le montant total si nécessaire
    let totalAmount = invoice.totalAmount;
    if (amount !== undefined || tax !== undefined) {
      const newAmount = amount !== undefined ? amount : invoice.amount;
      const newTax = tax !== undefined ? tax : invoice.tax;
      totalAmount = newAmount + newTax;
    }

    // Mettre à jour la facture
    invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      {
        invoiceNumber,
        client,
        amount,
        tax,
        totalAmount,
        description,
        issueDate,
        dueDate,
        status,
        paymentMethod: status === 'payée' ? paymentMethod : invoice.paymentMethod,
        paymentDate: status === 'payée' ? new Date() : invoice.paymentDate,
        notes,
        updatedBy: req.user.id
      },
      { new: true, runValidators: true }
    )
    .populate('client', 'name email company')
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

    console.log('✅ Facture mise à jour:', invoice._id);

    res.json({
      success: true,
      message: 'Facture mise à jour avec succès',
      data: invoice
    });
  } catch (error) {
    console.error('❌ Erreur mise à jour facture:', error);
    next(error);
  }
};


exports.updateInvoiceStatus = async (req, res, next) => {
  try {
    const { status, paymentMethod } = req.body;

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Facture non trouvée'
      });
    }

    // Mettre à jour le statut
    invoice.status = status;
    
    if (status === 'payée') {
      invoice.paymentDate = new Date();
      invoice.paymentMethod = paymentMethod || 'non spécifié';
    } else if (status === 'impayée' || status === 'en retard') {
      invoice.paymentDate = undefined;
      invoice.paymentMethod = 'non spécifié';
    }

    invoice.updatedBy = req.user.id;
    await invoice.save();

    await invoice.populate([
      { path: 'client', select: 'name email company' },
      { path: 'updatedBy', select: 'name email' }
    ]);

    console.log('✅ Statut de facture mis à jour:', invoice._id, '->', status);

    res.json({
      success: true,
      message: 'Statut de la facture mis à jour avec succès',
      data: invoice
    });
  } catch (error) {
    console.error('❌ Erreur mise à jour statut:', error);
    next(error);
  }
};


exports.deleteInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Facture non trouvée'
      });
    }

    // Vérifier s'il y a des paiements associés
    const Payment = mongoose.model('Payment');
    const payments = await Payment.find({ invoice: invoice._id });
    
    if (payments.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer cette facture car elle a des paiements associés. Supprimez d\'abord les paiements.'
      });
    }

    // Vérifier s'il y a des actions de recouvrement associées
    const RecoveryAction = mongoose.model('RecoveryAction');
    const actions = await RecoveryAction.find({ invoice: invoice._id });
    
    if (actions.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer cette facture car elle a des actions de recouvrement associées.'
      });
    }

    await invoice.deleteOne();

    console.log('✅ Facture supprimée:', req.params.id);

    res.json({
      success: true,
      message: 'Facture supprimée avec succès'
    });
  } catch (error) {
    console.error(' Erreur suppression facture:', error);
    next(error);
  }
};


exports.getInvoiceStats = async (req, res, next) => {
  try {
    const stats = await Invoice.aggregate([
      {
        $facet: {
          // Statistiques globales
          global: [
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
                averageAmount: { $avg: '$totalAmount' },
                maxAmount: { $max: '$totalAmount' },
                minAmount: { $min: '$totalAmount' }
              }
            }
          ],
          // Répartition par statut
          byStatus: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
                total: { $sum: '$totalAmount' }
              }
            },
            { $sort: { _id: 1 } }
          ],
          // Factures en retard
          overdue: [
            {
              $match: {
                status: 'impayée',
                dueDate: { $lt: new Date() }
              }
            },
            {
              $group: {
                _id: null,
                count: { $sum: 1 },
                totalAmount: { $sum: '$totalAmount' }
              }
            }
          ],
          // Évolution mensuelle
          monthlyEvolution: [
            {
              $group: {
                _id: {
                  year: { $year: '$issueDate' },
                  month: { $month: '$issueDate' }
                },
                count: { $sum: 1 },
                total: { $sum: '$totalAmount' }
              }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 12 }
          ]
        }
      }
    ]);

    const result = stats[0] || {};

    res.json({
      success: true,
      data: {
        global: result.global?.[0] || {
          totalInvoices: 0,
          totalAmount: 0,
          paidAmount: 0,
          unpaidAmount: 0
        },
        byStatus: result.byStatus || [],
        overdue: result.overdue?.[0] || { count: 0, totalAmount: 0 },
        monthlyEvolution: result.monthlyEvolution || []
      }
    });
  } catch (error) {
    console.error('❌ Erreur statistiques:', error);
    next(error);
  }
};