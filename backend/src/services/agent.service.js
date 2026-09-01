const AIAgent = require('../ai/agent');

class AgentService {
  static async handleChat(userMessage) {
    if (!userMessage || typeof userMessage !== 'string' || userMessage.trim() === '') {
      throw new Error('Message payload cannot be empty');
    }

    return await AIAgent.processMessage(userMessage.trim());
  }
}

module.exports = AgentService;
