const AgentService = require('../services/agent.service');

class AgentController {
  static async chat(req, res) {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: 'message string is required' });
    }

    const response = await AgentService.handleChat(message);
    res.json({ success: true, ...response });
  }
}

module.exports = AgentController;
