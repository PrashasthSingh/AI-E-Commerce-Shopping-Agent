const express = require('express');
const router = express.Router();
const AuditController = require('../controllers/audit.controller');

router.get('/', AuditController.getLogs);
router.get('/order/:orderId', AuditController.getLogsByOrder);

module.exports = router;
