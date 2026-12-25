const env = require('../config/env');
const CatalogService = require('./catalog.service');

class PolicyService {
  /**
   * Validate an order request against system safety policies
   * @param {object} param0 { productId, quantity, requestedPrice }
   */
  static async validateOrderCreation({ productId, quantity, requestedPrice }) {
    const product = await CatalogService.getProductById(productId);

    const checks = {
      productExists: false,
      stockAvailable: false,
      quantityLimit: false,
      amountLimit: false,
      priceMatch: false,
    };

    const reasons = [];

    // 1. Product exists?
    if (!product) {
      reasons.push(`Product ${productId} does not exist in catalog.`);
      return { allowed: false, checks, reasons };
    }
    checks.productExists = true;

    // 2. Stock available?
    if (product.stock < quantity) {
      reasons.push(`Requested quantity (${quantity}) exceeds available stock (${product.stock}).`);
    } else {
      checks.stockAvailable = true;
    }

    // 3. Quantity limit?
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      reasons.push('Quantity must be a positive integer.');
    } else if (quantity > env.maxItemQuantity) {
      reasons.push(`Quantity (${quantity}) exceeds maximum limit per order (${env.maxItemQuantity}).`);
    } else {
      checks.quantityLimit = true;
    }

    // 4. Price Match Verification (Guard against stale or tampered AI price)
    if (requestedPrice !== undefined && (!Number.isFinite(requestedPrice) || requestedPrice !== product.price)) {
      reasons.push(`PRICE MISMATCH DETECTED: AI/Client sent ₹${requestedPrice}, but current catalog price is ₹${product.price}. Transaction blocked for price security.`);
    } else {
      checks.priceMatch = true;
    }

    // 5. Amount Limit?
    const totalAmount = product.price * quantity;
    if (totalAmount > env.maxTransactionLimit) {
      reasons.push(`Total order amount (₹${totalAmount}) exceeds maximum spending threshold limit of ₹${env.maxTransactionLimit}.`);
    } else {
      checks.amountLimit = true;
    }

    const allowed = Object.values(checks).every((val) => val === true);

    return {
      allowed,
      checks,
      reasons,
      product,
      totalAmount,
    };
  }

  /**
   * Validate order prior to payment processing
   * @param {object} order 
   */
  static async validatePaymentExecution(order) {
    const checks = {
      orderExists: !!order,
      statusApproved: order ? order.status === 'APPROVED' : false,
      amountWithinPolicy: order ? order.total_amount <= env.maxTransactionLimit : false,
    };

    const reasons = [];
    if (!order) {
      reasons.push('Order not found.');
    } else {
      if (order.status !== 'APPROVED') {
        reasons.push(`Cannot initiate payment for order in status '${order.status}'. Order must be 'APPROVED' by user.`);
      }
      if (order.total_amount > env.maxTransactionLimit) {
        reasons.push(`Order total ₹${order.total_amount} exceeds maximum allowed policy threshold ₹${env.maxTransactionLimit}.`);
      }
    }

    const allowed = Object.values(checks).every((v) => v === true);
    return { allowed, checks, reasons };
  }
}

module.exports = PolicyService;
