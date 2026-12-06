const express = require('express');
const router = express.Router();
const articleController = require('../controllers/articleController');


const {
  getAllArticles,
  getArticleById,
  createArticle,
  updateArticle,
  deleteArticle,
  getMyArticles
} = require('../controllers/articleController');

const { protect } = require('../src/middleware/authMiddleware');

// Consultation publique
router.get('/', getAllArticles);
router.get('/my-articles', protect, articleController.getMyArticles);
router.get('/:id', getArticleById);

// Opérations d'écriture protégées par authentification JWT
router.post('/', protect, createArticle);
router.put('/:id', protect, updateArticle);
router.delete('/:id', protect, deleteArticle);

module.exports = router;
