const OrderService = require('../services/order.service');

class OrdersController {
  static async list(req, res) {
    const orders = await OrderService.listRecent();
    res.json({ success: true, orders });
  }

  static async create(req, res) {
    const { productId, quantity, requestedPrice, userId } = req.body;
    const order = await OrderService.createOrder({ productId, quantity, requestedPrice, userId });
    res.status(201).json({ success: true, order });
  }

  static async getById(req, res) {
    const order = await OrderService.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    res.json({ success: true, order });
  }

  static async approve(req, res) {
    const result = await OrderService.approveOrder(req.params.id);
    res.json({ success: true, ...result });
  }

  static async reject(req, res) {
    const result = await OrderService.rejectOrder(req.params.id);
    res.json({ success: true, ...result });
  }
}

module.exports = OrdersController;
