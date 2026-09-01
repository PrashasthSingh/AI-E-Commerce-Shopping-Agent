const CatalogService = require('../services/catalog.service');
const RankingService = require('../services/ranking.service');
const OrderService = require('../services/order.service');

const tools = {
  search_products: {
    description: 'Search catalog products by category, maximum price, minimum rating, or keywords.',
    parameters: {
      category: 'string (optional)',
      maxPrice: 'number (optional)',
      minRating: 'number (optional)',
      query: 'string (optional)',
    },
    execute: async (args) => {
      const products = await CatalogService.searchProducts(args);
      return { count: products.length, products };
    },
  },

  get_product: {
    description: 'Get detailed product information by Product ID.',
    parameters: {
      productId: 'string (required)',
    },
    execute: async ({ productId }) => {
      const product = await CatalogService.getProductById(productId);
      return { product };
    },
  },

  recommend_product: {
    description: 'Calculate deterministic ranking scores for products based on price and rating.',
    parameters: {
      category: 'string (optional)',
      maxPrice: 'number (optional)',
      minRating: 'number (optional)',
      query: 'string (optional)',
    },
    execute: async (args) => {
      const result = await RankingService.recommendProduct(args);
      return result;
    },
  },

  create_order: {
    description: 'Create an order draft requiring explicit user approval. AI must pass current verified price.',
    parameters: {
      productId: 'string (required)',
      quantity: 'number (optional, default 1)',
      requestedPrice: 'number (required)',
    },
    execute: async ({ productId, quantity = 1, requestedPrice }) => {
      const order = await OrderService.createOrder({ productId, quantity, requestedPrice });
      return { order };
    },
  },

  get_order_status: {
    description: 'Get current status and audit history of an existing order.',
    parameters: {
      orderId: 'string (required)',
    },
    execute: async ({ orderId }) => {
      const order = await OrderService.getOrderById(orderId);
      return { order };
    },
  },
};

module.exports = tools;
