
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

// Séance 1 - Exercice 1 : informations sur l'application
app.get('/about', (req, res) => {
  res.json({
    application: 'My Blog API',
    student: 'Rimel ZOUARI',
    version: '1.0.0'
  });
});

// Séance 1 - Exercice 1 : réception d'un message de contact
app.post('/contact', (req, res) => {
  const { email, message } = req.body;

  if (!email || !message) {
    return res.status(400).json({
      error: "L'email et le message sont obligatoires"
    });
  }

  res.status(200).json({
    message: 'Merci, votre message a bien été reçu'
  });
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
