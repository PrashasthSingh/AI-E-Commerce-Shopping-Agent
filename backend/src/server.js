require('express-async-errors');
const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { initDb } = require('./db/connection');

const productsRoutes = require('./routes/products.routes');
const ordersRoutes = require('./routes/orders.routes');
const paymentsRoutes = require('./routes/payments.routes');
const agentRoutes = require('./routes/agent.routes');
const auditRoutes = require('./routes/audit.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[HTTP] ${req.method} ${req.originalUrl}`);
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'AI Commerce Backend',
  });
});

// API Routes
app.use('/api/products', productsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/audit', auditRoutes);

// Centralized Error Handling Middleware
app.use(errorHandler);

// Bootstrap Server
if (require.main === module) {
  initDb()
    .then(() => {
      app.listen(env.port, () => {
        console.log(`=================================================`);
        console.log(`🚀 Secure AI Commerce Backend Server running on port ${env.port}`);
        console.log(`  Environment: ${env.nodeEnv}`);
        console.log(`  Max Policy Spending Limit: ₹${env.maxTransactionLimit}`);
        console.log(`=================================================`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize server:', err);
      process.exit(1);
    });
}

module.exports = app;
