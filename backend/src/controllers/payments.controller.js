const PaymentService = require('../services/payment.service');

class PaymentsController {
  static async create(req, res) {
    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, error: 'orderId is required' });
    }

    const paymentInfo = await PaymentService.createPaymentOrder(orderId);
    res.json({ success: true, paymentInfo });
  }

  static async verify(req, res) {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    if (!orderId || !razorpayOrderId) {
      return res.status(400).json({ success: false, error: 'orderId and razorpayOrderId are required' });
    }

    const result = await PaymentService.verifyPayment({
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    res.json({ success: result.success, ...result });
  }
}

module.exports = PaymentsController;
