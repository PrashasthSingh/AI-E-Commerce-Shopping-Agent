const express = require('express');
const router = express.Router();
const ProductsController = require('../controllers/products.controller');
const { validateSearch } = require('../middleware/validation');

router.get('/', ProductsController.getAll);
router.get('/:id', ProductsController.getById);
router.post('/search', validateSearch, ProductsController.search);
router.post('/recommend', validateSearch, ProductsController.recommend);

module.exports = router;
