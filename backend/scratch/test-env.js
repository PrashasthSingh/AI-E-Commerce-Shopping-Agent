// Set before requiring the server so local credentials and persisted orders are never used.
Object.assign(process.env, {
  NODE_ENV: 'test', MAX_TRANSACTION_LIMIT: '2000', MAX_ITEM_QUANTITY: '2',
  RAZORPAY_KEY_ID: 'rzp_test_mockkey12345', RAZORPAY_KEY_SECRET: 'mocksecret12345',
  LLM_API_KEY: '',
});
