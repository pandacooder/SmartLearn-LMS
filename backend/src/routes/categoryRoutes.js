const express = require('express');
const { body } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', categoryController.getCategories);

router.post(
  '/',
  authenticate,
  authorize('admin'),
  [body('name').trim().notEmpty().withMessage('Category name is required.'), validate],
  categoryController.createCategory
);

router.put('/:id', authenticate, authorize('admin'), categoryController.updateCategory);
router.delete('/:id', authenticate, authorize('admin'), categoryController.deleteCategory);

module.exports = router;
