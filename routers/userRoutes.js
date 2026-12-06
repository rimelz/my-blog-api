
const express = require('express');
const router = express.Router();

const {
  registerUser,
  loginUser,
  getUserProfile,
  getAllUsers,
  getUserById,
  deleteUser,
  updatePassword,
  updateUserRole
} = require('../controllers/userController');

const { protect, adminOnly } = require('../src/middleware/authMiddleware');

// Routes d'authentification publiques
router.post('/register', registerUser);
router.post('/login', loginUser);

// Route privée protégée par Token JWT
router.get('/profile', protect, getUserProfile);
router.put('/update-password', protect, updatePassword);

// Route réservée aux administrateurs
router.get('/', protect, adminOnly, getAllUsers);
router.put('/:id/role', protect, adminOnly, updateUserRole);

// Placées après /profile pour que "profile" ne soit pas pris pour un :id
router.get('/:id', protect, adminOnly, getUserById);
router.delete('/:id', protect, adminOnly, deleteUser);

module.exports = router;
