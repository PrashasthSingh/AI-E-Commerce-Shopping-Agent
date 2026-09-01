const express = require('express');
const router = express.Router();
const PaymentsController = require('../controllers/payments.controller');

router.post('/create', PaymentsController.create);
router.post('/verify', PaymentsController.verify);

module.exports = router;
