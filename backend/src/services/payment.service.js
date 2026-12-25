const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const { get, transaction } = require('../db/connection');
const OrderService = require('./order.service');
const PolicyService = require('./policy.service');
const AuditService = require('./audit.service');

// Test simulation is available only with the demo key. Provider errors never
// switch an SDK-backed checkout to the simulator.
const simulated = env.razorpay.keyId === 'rzp_test_mockkey12345';
const razorpayInstance = simulated ? null : new Razorpay({
  key_id: env.razorpay.keyId,
  key_secret: env.razorpay.keySecret,
});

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
    const txId = 'TX_' + crypto.randomUUID();
    const razorpayOrderId = simulated
      ? 'order_test_' + crypto.randomUUID()
      : (await razorpayInstance.orders.create({
          amount: amountInPaise, currency: order.currency || 'INR', receipt: orderId,
          notes: { app: 'AI Shopping Agent' },
        })).id;

    await transaction(async write => {
      const changed = await write(
        "UPDATE orders SET status='PAYMENT_PENDING', updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='APPROVED'",
        [orderId]
      );
      if (!changed.changes) throw new Error('Order no longer awaiting checkout');
      await write(
        "INSERT INTO payment_transactions (id, order_id, razorpay_order_id, amount, status) VALUES (?, ?, ?, ?, 'PENDING')",
        [txId, orderId, razorpayOrderId, order.total_amount]
      );
    });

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
      simulated,
    };
  }

  /**
   * Verify Razorpay Payment Signature
   * @param {object} param0 { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }
   */
  static async verifyPayment({ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
    const order = await OrderService.getOrderById(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    const pending = await get(
      "SELECT id FROM payment_transactions WHERE order_id=? AND razorpay_order_id=? AND status='PENDING'",
      [orderId, razorpayOrderId]
    );
    if (!pending || order.status !== 'PAYMENT_PENDING') {
      throw new Error('No matching pending payment');
    }
    if (typeof razorpayPaymentId !== 'string' || !razorpayPaymentId ||
        typeof razorpaySignature !== 'string' || !razorpaySignature) {
      throw new Error('Payment ID and signature are required');
    }

    const expected = simulated ? 'MOCK_SUCCESS_SIGNATURE' : crypto
      .createHmac('sha256', env.razorpay.keySecret)
      .update(razorpayOrderId + '|' + razorpayPaymentId)
      .digest('hex');
    const valid = Buffer.byteLength(expected) === Buffer.byteLength(razorpaySignature)
      && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpaySignature));

    await transaction(async write => {
      const result = await write(
        `UPDATE payment_transactions SET razorpay_payment_id=?, razorpay_signature=?,
          status=?, failure_reason=?, updated_at=CURRENT_TIMESTAMP
          WHERE id=? AND status='PENDING'`,
        [razorpayPaymentId, razorpaySignature, valid ? 'SUCCESS' : 'FAILED',
          valid ? null : 'Invalid signature', pending.id]
      );
      if (!result.changes) throw new Error('Payment is no longer pending');
      const changed = await write(
        "UPDATE orders SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='PAYMENT_PENDING'",
        [valid ? 'PAID' : 'PAYMENT_FAILED', orderId]
      );
      if (!changed.changes) throw new Error('Order is no longer pending');
      if (!valid) return;
      for (const item of order.items) {
        const updated = await write(
          'UPDATE products SET stock=stock-?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND stock>=?',
          [item.quantity, item.product_id, item.quantity]
        );
        if (!updated.changes) throw new Error('Insufficient stock for ' + item.product_id);
      }
    });

    if (valid) {
      await AuditService.log(orderId, 'PAYMENT_SUCCESS', 'RAZORPAY', {
        razorpayOrderId,
        razorpayPaymentId,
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
