
const User = require('../src/models/userModel');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { estNonVide, estEmailValide } = require('../utils/validators');

const register = async (req, res) => {
  try {
    const { name, email, password, age } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Le nom, l’email et le mot de passe sont obligatoires.'
      });
    }

    if (!estNonVide(name) || !estEmailValide(email)) {
      return res.status(400).json({
        message: 'Nom vide ou format d’email invalide.'
      });
    }

    // Le minlength du schéma s'applique au hash (60 caractères) :
    // la longueur du mot de passe saisi doit donc être vérifiée AVANT le hachage
    if (password.length < 6) {
      return res.status(400).json({
        message: 'Le mot de passe doit comporter au moins 6 caracteres'
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message: 'Cet email est déjà utilisé.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      age
    });

    return res.status(201).json({
      message: 'Inscription réussie.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Erreur lors de l’inscription.',
      error: error.message
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'L’email et le mot de passe sont obligatoires.'
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.status(401).json({
        message: 'Email ou mot de passe incorrect.'
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Email ou mot de passe incorrect.'
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      message: 'Connexion réussie.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Erreur lors de la connexion.',
      error: error.message
    });
  }
};

module.exports = { register, login };
