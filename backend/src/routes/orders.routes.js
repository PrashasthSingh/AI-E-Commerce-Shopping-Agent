const express = require('express');
const router = express.Router();
const OrdersController = require('../controllers/orders.controller');
const { validateCreateOrder } = require('../middleware/validation');

router.get('/', OrdersController.list);
router.post('/', validateCreateOrder, OrdersController.create);
router.get('/:id', OrdersController.getById);
router.post('/:id/approve', OrdersController.approve);
router.post('/:id/reject', OrdersController.reject);

module.exports = router;
