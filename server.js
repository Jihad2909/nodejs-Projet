require('dotenv').config();
const express = require('express');
const connectDB = require('./app/config/db');
const routes = require('./app/routes');
const errorHandler = require('./app/middleware/errorHandler');

const app = express();
connectDB();

app.use(express.json());
app.use('/api', routes);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Serveur démarré sur le port ${PORT}`));