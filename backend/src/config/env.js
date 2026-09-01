const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  maxTransactionLimit: parseFloat(process.env.MAX_TRANSACTION_LIMIT || '2000'),
  maxItemQuantity: parseInt(process.env.MAX_ITEM_QUANTITY || '2', 10),
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_mockkey12345',
    keySecret: process.env.RAZORPAY_KEY_SECRET || 'mocksecret12345',
  },
  llmApiKey: process.env.LLM_API_KEY || '',
};
