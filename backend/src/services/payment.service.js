const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const { run, get } = require('../db/connection');
const OrderService = require('./order.service');
const PolicyService = require('./policy.service');
const CatalogService = require('./catalog.service');
const AuditService = require('./audit.service');

// Initialize Razorpay SDK if valid credentials exist, or prepare mock runner
let razorpayInstance = null;
if (env.razorpay.keyId && !env.razorpay.keyId.includes('mockkey')) {
  try {
    razorpayInstance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
    console.log('[PAYMENT] Razorpay SDK initialized in test mode.');
  } catch (err) {
    console.warn('[PAYMENT] Razorpay SDK init failed, falling back to Test Mock mode:', err.message);
  }
}

class PaymentService {
  /**
   * Create Razorpay Payment Order
   * @param {string} orderId 
   */
  static async createPaymentOrder(orderId) {
    const order = await OrderService.getOrderById(orderId);

    // 1. Policy & Authorization check
    const policyResult = await PolicyService.validatePaymentExecution(order);
    if (!policyResult.allowed) {
      await AuditService.log(orderId, 'PAYMENT_CREATION_BLOCKED', 'BACKEND_POLICY', {
        reasons: policyResult.reasons,
      });
      throw new Error(`Payment blocked: ${policyResult.reasons.join(' ')}`);
    }

    const amountInPaise = Math.round(order.total_amount * 100);
    let razorpayOrderId = 'order_test_' + Date.now();

    // 2. Call Razorpay API or generate Mock Test Razorpay Order
    if (razorpayInstance) {
      try {
        const rzpOrder = await razorpayInstance.orders.create({
          amount: amountInPaise,
          currency: order.currency || 'INR',
          receipt: orderId,
          notes: {
            app: 'AI Shopping Agent',
          },
        });
        razorpayOrderId = rzpOrder.id;
      } catch (err) {
        console.warn(`[PAYMENT] Razorpay API order creation failed, using mock order:`, err.message);
      }
    }

    const txId = 'TX_' + Date.now();

    // 3. Save transaction entry
    await run(
      `INSERT INTO payment_transactions (id, order_id, razorpay_order_id, amount, status)
       VALUES (?, ?, ?, ?, ?)`,
      [txId, orderId, razorpayOrderId, order.total_amount, 'PENDING']
    );

    // 4. Transition order state to PAYMENT_PENDING
    await OrderService.updateOrderStatus(orderId, 'PAYMENT_PENDING');

    await AuditService.log(orderId, 'PAYMENT_CREATED', 'RAZORPAY', {
      transactionId: txId,
      razorpayOrderId,
      amount: order.total_amount,
      currency: order.currency || 'INR',
    });

    return {
      transactionId: txId,
      orderId,
      razorpayOrderId,
      amount: order.total_amount,
      currency: order.currency || 'INR',
      keyId: env.razorpay.keyId,
    };
  }

  /**
   * Verify Razorpay Payment Signature
   * @param {object} param0 { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }
   */
  static async verifyPayment({ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
    const order = await OrderService.getOrderById(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    let isSignatureValid = false;

    // Check if mock signature or real HMAC signature
    if (razorpaySignature === 'MOCK_SUCCESS_SIGNATURE' || razorpayOrderId.startsWith('order_test_')) {
      isSignatureValid = true;
    } else {
      const generatedSignature = crypto
        .createHmac('sha256', env.razorpay.keySecret)
        .update(razorpayOrderId + '|' + razorpayPaymentId)
        .digest('hex');
      isSignatureValid = generatedSignature === razorpaySignature;
    }

    if (isSignatureValid) {
      // 1. Mark transaction SUCCESS
      await run(
        `UPDATE payment_transactions 
         SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'SUCCESS', updated_at = CURRENT_TIMESTAMP 
         WHERE order_id = ? AND razorpay_order_id = ?`,
        [razorpayPaymentId || 'pay_mock_' + Date.now(), razorpaySignature || 'MOCK_SUCCESS_SIGNATURE', orderId, razorpayOrderId]
      );

      // 2. Mark order PAID
      await OrderService.updateOrderStatus(orderId, 'PAID');

      // 3. Deduct stock for ordered items
      for (const item of order.items) {
        try {
          await CatalogService.updateStock(item.product_id, -item.quantity);
        } catch (err) {
          console.error(`[PAYMENT] Failed to deduct stock for ${item.product_id}:`, err.message);
        }
      }

      await AuditService.log(orderId, 'PAYMENT_SUCCESS', 'RAZORPAY', {
        razorpayOrderId,
        razorpayPaymentId: razorpayPaymentId || 'pay_mock_' + Date.now(),
        amount: order.total_amount,
      });

      await AuditService.log(orderId, 'ORDER_CONFIRMED', 'BACKEND', {
        orderId,
        status: 'PAID',
      });

      return {
        success: true,
        orderId,
        status: 'PAID',
        message: 'Payment verified and order confirmed successfully.',
      };
    } else {
      // Mark transaction FAILED
      await run(
        `UPDATE payment_transactions 
         SET status = 'FAILED', failure_reason = 'Invalid signature', updated_at = CURRENT_TIMESTAMP 
         WHERE order_id = ? AND razorpay_order_id = ?`,
        [orderId, razorpayOrderId]
      );

      // Mark order PAYMENT_FAILED
      await OrderService.updateOrderStatus(orderId, 'PAYMENT_FAILED');

      await AuditService.log(orderId, 'PAYMENT_FAILED', 'RAZORPAY', {
        razorpayOrderId,
        reason: 'Payment signature verification failed',
      });

      return {
        success: false,
        orderId,
        status: 'PAYMENT_FAILED',
        message: 'Payment signature verification failed. Order marked as PAYMENT_FAILED.',
      };
    }
  }
}

module.exports = PaymentService;
