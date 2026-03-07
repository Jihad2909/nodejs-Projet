const Client = require('../models/client');
const mongoose = require('mongoose');

// @desc    Créer un nouveau client
// @route   POST /api/clients
// @access  Private/Admin/Manager/Agent
exports.createClient = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      company,
      siret,
      address,
      type,
      status,
      notes
    } = req.body;

    console.log('📝 Création de client:', { name, email, company });

    // Vérifier si l'email existe déjà
    const existingClient = await Client.findOne({ email });
    if (existingClient) {
      return res.status(400).json({
        success: false,
        message: 'Un client avec cet email existe déjà'
      });
    }

    // Vérifier si le SIRET existe déjà (si fourni)
    if (siret) {
      const existingSiret = await Client.findOne({ siret });
      if (existingSiret) {
        return res.status(400).json({
          success: false,
          message: 'Un client avec ce numéro SIRET existe déjà'
        });
      }
    }

    // Créer le client
    const client = await Client.create({
      name,
      email,
      phone,
      company,
      siret,
      address,
      type,
      status: status || 'actif',
      notes,
      createdBy: req.user.id
    });

    // Populer le créateur
    await client.populate('createdBy', 'name email');

    console.log('✅ Client créé avec succès:', client._id);

    res.status(201).json({
      success: true,
      message: 'Client créé avec succès',
      data: client
    });
  } catch (error) {
    console.error('❌ Erreur création client:', error);
    next(error);
  }
};

// @desc    Obtenir tous les clients avec filtres
// @route   GET /api/clients
// @access  Private
exports.getAllClients = async (req, res, next) => {
  try {
    const {
      status,
      type,
      search,
      city,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Construire le filtre
    const filter = {};

    if (status) filter.status = status;
    if (type) filter.type = type;
    if (city) filter['address.city'] = city;

    // Recherche textuelle
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }

    console.log('🔍 Recherche de clients avec filtres:', filter);

    // Options de tri
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Exécuter la requête
    const clients = await Client.find(filter)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    // Compter le total
    const total = await Client.countDocuments(filter);

    res.json({
      success: true,
      count: clients.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      data: clients
    });
  } catch (error) {
    console.error('❌ Erreur récupération clients:', error);
    next(error);
  }
};

// @desc    Obtenir un client par ID
// @route   GET /api/clients/:id
// @access  Private
exports.getClientById = async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate({
        path: 'invoices',
        options: { 
          sort: { createdAt: -1 },
          limit: 10
        },
        populate: { path: 'createdBy', select: 'name email' }
      });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    // Obtenir les statistiques du client
    const stats = await client.getStats();

    res.json({
      success: true,
      data: {
        ...client.toObject(),
        stats
      }
    });
  } catch (error) {
    console.error('❌ Erreur récupération client:', error);
    next(error);
  }
};

// @desc    Mettre à jour un client
// @route   PUT /api/clients/:id
// @access  Private/Admin/Manager
exports.updateClient = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      company,
      siret,
      address,
      type,
      status,
      notes
    } = req.body;

    // Vérifier si le client existe
    let client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    // Vérifier si le nouvel email est déjà pris
    if (email && email !== client.email) {
      const existingClient = await Client.findOne({ 
        email,
        _id: { $ne: req.params.id }
      });
      if (existingClient) {
        return res.status(400).json({
          success: false,
          message: 'Cet email est déjà utilisé par un autre client'
        });
      }
    }

    // Vérifier si le nouveau SIRET est déjà pris
    if (siret && siret !== client.siret) {
      const existingSiret = await Client.findOne({ 
        siret,
        _id: { $ne: req.params.id }
      });
      if (existingSiret) {
        return res.status(400).json({
          success: false,
          message: 'Ce numéro SIRET est déjà utilisé par un autre client'
        });
      }
    }

    // Mettre à jour le client
    client = await Client.findByIdAndUpdate(
      req.params.id,
      {
        name,
        email,
        phone,
        company,
        siret,
        address,
        type,
        status,
        notes,
        updatedBy: req.user.id
      },
      { new: true, runValidators: true }
    )
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

    console.log('✅ Client mis à jour:', client._id);

    res.json({
      success: true,
      message: 'Client mis à jour avec succès',
      data: client
    });
  } catch (error) {
    console.error('❌ Erreur mise à jour client:', error);
    next(error);
  }
};

// @desc    Supprimer un client
// @route   DELETE /api/clients/:id
// @access  Private/Admin
exports.deleteClient = async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    // Vérifier s'il y a des factures associées
    const Invoice = mongoose.model('Invoice');
    const invoices = await Invoice.find({ client: client._id });
    
    if (invoices.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer ce client car il a des factures associées. Désactivez-le plutôt.'
      });
    }

    await client.deleteOne();

    console.log('✅ Client supprimé:', req.params.id);

    res.json({
      success: true,
      message: 'Client supprimé avec succès'
    });
  } catch (error) {
    console.error('❌ Erreur suppression client:', error);
    next(error);
  }
};

// @desc    Désactiver un client (soft delete)
// @route   PATCH /api/clients/:id/toggle-status
// @access  Private/Admin/Manager
exports.toggleClientStatus = async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    // Alterner le statut
    const newStatus = client.status === 'actif' ? 'inactif' : 'actif';
    
    client.status = newStatus;
    client.updatedBy = req.user.id;
    await client.save();

    await client.populate('updatedBy', 'name email');

    console.log('✅ Statut client modifié:', client._id, '->', newStatus);

    res.json({
      success: true,
      message: `Client ${newStatus === 'actif' ? 'activé' : 'désactivé'} avec succès`,
      data: client
    });
  } catch (error) {
    console.error('❌ Erreur modification statut client:', error);
    next(error);
  }
};