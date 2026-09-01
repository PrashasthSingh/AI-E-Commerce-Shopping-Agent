const express = require('express');
const router = express.Router();
const AgentController = require('../controllers/agent.controller');

router.post('/chat', AgentController.chat);

module.exports = router;
