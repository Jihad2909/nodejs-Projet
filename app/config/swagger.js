// swagger.js
module.exports = {
  openapi: "3.0.3",
  info: {
    title: "Recouvra+ API",
    version: "1.0.0",
    description: "API de gestion du recouvrement pour les clients, factures et paiements."
  },
  servers: [
    { url: "http://localhost:5000/api", description: "Serveur local" }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" }
    },
    schemas: {
      Client: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          company: { type: "string" },
          siret: { type: "string" },
          address: { 
            type: "object",
            properties: {
              street: { type: "string" },
              city: { type: "string" },
              zip: { type: "string" }
            }
          },
          type: { type: "string" },
          status: { type: "string", enum: ["actif", "inactif"] },
          notes: { type: "string" },
          createdBy: { type: "object", properties: { id: { type: "string" }, name: { type: "string" } } },
          updatedBy: { type: "object", properties: { id: { type: "string" }, name: { type: "string" } } }
        }
      },
      Invoice: {
        type: "object",
        properties: {
          id: { type: "string" },
          invoiceNumber: { type: "string" },
          client: { type: "string" },
          amount: { type: "number" },
          tax: { type: "number" },
          totalAmount: { type: "number" },
          description: { type: "string" },
          issueDate: { type: "string", format: "date" },
          dueDate: { type: "string", format: "date" },
          status: { type: "string", enum: ["payée","impayée","en retard","annulée","en attente"] },
          paymentDate: { type: "string", format: "date" },
          paymentMethod: { type: "string", enum: ["espèces","virement","carte","chèque","non spécifié"] },
          notes: { type: "string" },
          createdBy: { type: "string" },
          updatedBy: { type: "string" }
        }
      },
      Payment: {
        type: "object",
        properties: {
          id: { type: "string" },
          invoice: { type: "string" },
          amount: { type: "number" },
          method: { type: "string", enum: ["espèces","virement","carte","chèque","autre"] },
          agent: { type: "string" },
          notes: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" }
        }
      }
    }
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: "Clients" },
    { name: "Invoices" },
    { name: "Payments" }
  ],
  paths: {
    "/clients": {
      post: {
        tags: ["Clients"],
        summary: "Créer un client",
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Client" } } } },
        responses: { "201": { description: "Client créé" }, "400": { description: "Erreur validation/email/SIRET" }, "401": { description: "Token invalide ou manquant" } }
      },
      get: {
        tags: ["Clients"],
        summary: "Lister tous les clients",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string" } },
          { name: "type", in: "query", schema: { type: "string" } }
        ],
        responses: { "200": { description: "Liste des clients" } }
      }
    },
    "/clients/{id}": {
      get: {
        tags: ["Clients"],
        summary: "Obtenir un client par ID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Détails du client" }, "404": { description: "Client non trouvé" } }
      },
      put: {
        tags: ["Clients"],
        summary: "Mettre à jour un client",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Client" } } } },
        responses: { "200": { description: "Client mis à jour" }, "404": { description: "Client non trouvé" } }
      },
      delete: {
        tags: ["Clients"],
        summary: "Supprimer un client",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Client supprimé" }, "400": { description: "Client a des factures" } }
      }
    },
    "/payments": {
      post: {
        tags: ["Payments"],
        summary: "Ajouter un paiement",
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Payment" } } } },
        responses: { "201": { description: "Paiement ajouté" }, "404": { description: "Facture non trouvée" } }
      },
      get: {
        tags: ["Payments"],
        summary: "Lister tous les paiements",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Liste des paiements" } }
      }
    },
    "/payments/{id}": {
      put: {
        tags: ["Payments"],
        summary: "Modifier un paiement",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Payment" } } } },
        responses: { "200": { description: "Paiement modifié" }, "404": { description: "Paiement non trouvé" } }
      },
      delete: {
        tags: ["Payments"],
        summary: "Supprimer un paiement",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Paiement supprimé" }, "404": { description: "Paiement non trouvé" } }
      }
    }
  }
};