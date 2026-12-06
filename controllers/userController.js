
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../src/models/userModel');
const Article = require('../src/models/articleModel');
const { estNonVide, estEmailValide } = require('../utils/validators');

// Utilitaire de génération de Token JWT
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: '1d'
  });
};

// POST /api/users/register (Inscription)
const registerUser = async (req, res) => {
  try {
    const { name, email, password, age, bio, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Nom, email et mot de passe requis'
      });
    }

    // Séance 2 - Exercice 2 : module utilitaire de validation réutilisable
    if (!estNonVide(name)) {
      return res.status(400).json({ message: 'Le nom ne peut pas être vide' });
    }

    if (!estEmailValide(email)) {
      return res.status(400).json({
        message: "Format d'email invalide (il doit contenir @ et .)"
      });
    }

    // Le minlength du schéma s'applique au hash (60 caractères) :
    // la longueur du mot de passe saisi doit donc être vérifiée AVANT le hachage
    if (password.length < 6) {
      return res.status(400).json({
        message: 'Le mot de passe doit comporter au moins 6 caracteres'
      });
    }

    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(409).json({
        message: 'Cet email est déjà utilisé'
      });
    }

    // Hachage sécurisé avec sel (Salt factor = 10)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      age,
      bio,
      phone,
      role: 'user'
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role)
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }

    res.status(500).json({ message: err.message });
  }
};

// POST /api/users/login (Connexion)
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email et mot de passe requis'
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: 'Identifiants invalides'
      });
    }

    // Comparaison sécurisée en temps constant
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: 'Identifiants invalides'
      });
    }

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/profile (Profil protégé)
const getUserProfile = async (req, res) => {
  try {
    res.status(200).json(req.user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users (Admin uniquement) - filtre optionnel ?role=admin|user (Séance 2)
const getAllUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const filtre = role ? { role } : {};

    const users = await User.find(filtre).select('-password');
    res.status(200).json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/:id (Admin uniquement)
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur non trouvé'
      });
    }

    res.status(200).json(user);
  } catch (err) {
    // Identifiant mal formé (ex : /api/users/abc)
    if (err.name === 'CastError') {
      return res.status(400).json({
        message: 'Identifiant de ressource invalide (format ObjectId attendu)'
      });
    }

    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/users/:id (Admin uniquement) avec vérification d'intégrité
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur non trouvé'
      });
    }

    // Intégrité référentielle : un auteur ayant publié ne peut pas être supprimé
    const articleExistant = await Article.findOne({ author: req.params.id });

    if (articleExistant) {
      return res.status(400).json({
        message: 'Impossible de supprimer un utilisateur ayant des articles publies'
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: 'Utilisateur supprimé avec succès',
      id: req.params.id
    });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({
        message: 'Identifiant de ressource invalide (format ObjectId attendu)'
      });
    }

    res.status(500).json({ message: err.message });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur non trouvé'
      });
    }

    user.role = role;
    await user.save();

    res.status(200).json({
      message: 'Rôle utilisateur mis à jour avec succès',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }

    res.status(500).json({ message: err.message });
  }
};

const updatePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        message: 'Ancien et nouveau mot de passe requis'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: 'Le nouveau mot de passe doit comporter au moins 6 caracteres'
      });
    }

    const user = await User.findById(req.user._id);

    const isMatch = await bcrypt.compare(oldPassword, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: 'Ancien mot de passe incorrect'
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);

    await user.save();

    return res.status(200).json({
      message: 'Mot de passe mis à jour avec succès'
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  getAllUsers,
  getUserById,
  deleteUser,
  updatePassword,
  updateUserRole
};
