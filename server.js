
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const dotenv = require('dotenv');
const connectDB = require('./src/config/db');
const articleRoutes = require('./routers/articleRoutes');
const userRoutes = require('./routers/userRoutes');
const authRoutes = require('./routers/authRoutes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;


// Middleware JSON
app.use(express.json());
app.use('/api/auth', authRoutes);

// Montage des routeurs existants
app.use('/api/articles', articleRoutes);
app.use('/api/users', userRoutes);


app.get('/', (req, res) => {
  res.send('Bienvenue sur l’API de mon blog !');
});

// Connexion à MongoDB puis démarrage du serveur
(async () => {
  try {
    await connectDB(process.env.MONGODB_URI);

    app.listen(PORT, () => {
      console.log(`Serveur MERN en écoute sur http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Erreur critique de démarrage du serveur :', err.message);
    process.exit(1);
  }
})();
