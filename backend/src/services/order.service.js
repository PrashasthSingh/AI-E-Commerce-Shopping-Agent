const { randomUUID } = require('node:crypto');
const { run, get, all, transaction } = require('../db/connection');
const PolicyService = require('./policy.service');
const CatalogService = require('./catalog.service');
const AuditService = require('./audit.service');

class OrderService {
  /**
   * Create a new order draft
   * @param {object} param0 { productId, quantity, requestedPrice, userId }
   */
  static async createOrder({ productId, quantity = 1, requestedPrice, userId = 'USR_DEFAULT' }) {
    // 1. Policy check
    const policyResult = await PolicyService.validateOrderCreation({ productId, quantity, requestedPrice });

    if (!policyResult.allowed) {
      await AuditService.log(null, 'ORDER_CREATION_BLOCKED', 'BACKEND_POLICY', {
        productId,
        quantity,
        reasons: policyResult.reasons,
      });
      throw new Error(`Order blocked by safety policy: ${policyResult.reasons.join(' ')}`);
    }

    const { product, totalAmount } = policyResult;
    const orderId = 'ORD_' + randomUUID().replaceAll('-', '');
    const itemId = 'ITEM_' + randomUUID();

    // 2. Create Order & Order Item in DB
    await transaction(async write => {
      await write(
        `INSERT INTO orders (id, user_id, status, total_amount, currency) VALUES (?, ?, ?, ?, ?)`,
        [orderId, userId, 'APPROVAL_REQUIRED', totalAmount, product.currency || 'INR']
      );

      // Save snapshot of current price!
      await write(
        `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?)`,
        [itemId, orderId, product.id, quantity, product.price, totalAmount]
      );
    });

    // 3. Write Audit Logs
    await AuditService.log(orderId, 'ORDER_CREATED', 'BACKEND', {
      productId: product.id,
      productName: product.name,
      quantity,
      unitPrice: product.price,
      totalAmount,
    });

    await AuditService.log(orderId, 'POLICY_CHECKED', 'BACKEND_POLICY', {
      status: 'PASSED',
      checks: policyResult.checks,
    });

    await AuditService.log(orderId, 'APPROVAL_REQUESTED', 'BACKEND', {
      orderId,
      amount: totalAmount,
      currency: product.currency || 'INR',
    });

    return {
      orderId,
      status: 'APPROVAL_REQUIRED',
      amount: totalAmount,
      currency: product.currency || 'INR',
      item: {
        productId: product.id,
        name: product.name,
        quantity,
        unitPrice: product.price,
      },
    };
  }

  static async listRecent() {
    const rows = await all(`
      SELECT o.id, o.status, o.created_at, o.total_amount, p.name AS product_name,
             i.quantity, i.total_price
      FROM (SELECT id, status, created_at, total_amount, rowid AS seq FROM orders
            ORDER BY rowid DESC LIMIT 100) o
      JOIN order_items i ON i.order_id = o.id
      JOIN products p ON p.id = i.product_id
      ORDER BY o.seq DESC, i.rowid
    `);
    const orders = new Map();
    for (const { product_name, quantity, total_price, ...order } of rows) {
      if (!orders.has(order.id)) orders.set(order.id, { ...order, items: [] });
      orders.get(order.id).items.push({ product_name, quantity, total_price });
    }
    return [...orders.values()];
  }

  static async getOrderById(orderId) {
    const order = await get(`SELECT * FROM orders WHERE id = ?`, [orderId]);
    if (!order) return null;

    const items = await all(
      `SELECT oi.*, p.name as product_name, p.category 
       FROM order_items oi 
       JOIN products p ON oi.product_id = p.id 
       WHERE oi.order_id = ?`,
      [orderId]
    );

    const auditLogs = await AuditService.getLogs(orderId);

    return {
      ...order,
      items,
      auditLogs,
    };
  }

  /**
   * User approves the order for payment
   */
  static async approveOrder(orderId) {
    const order = await get(`SELECT * FROM orders WHERE id = ?`, [orderId]);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.status !== 'APPROVAL_REQUIRED') {
      throw new Error(`Order cannot be approved from current state '${order.status}'`);
    }

    const update = await run(
      "UPDATE orders SET status = 'APPROVED', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'APPROVAL_REQUIRED'",
      [orderId]
    );
    if (!update.changes) throw new Error('Order state no longer permits this action');

    await AuditService.log(orderId, 'USER_APPROVED', 'USER', {
      orderId,
      previousStatus: 'APPROVAL_REQUIRED',
      newStatus: 'APPROVED',
    });

    return {
      orderId,
      status: 'APPROVED',
      amount: order.total_amount,
    };
  }

  /**
   * User rejects the order
   */
  static async rejectOrder(orderId) {
    const order = await get(`SELECT * FROM orders WHERE id = ?`, [orderId]);
    if (!order) throw new Error(`Order ${orderId} not found`);

    const update = await run(
      "UPDATE orders SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'APPROVAL_REQUIRED'",
      [orderId]
    );
    if (!update.changes) throw new Error('Order state no longer permits this action');

    await AuditService.log(orderId, 'USER_REJECTED', 'USER', {
      orderId,
      previousStatus: order.status,
      newStatus: 'CANCELLED',
    });

    return {
      orderId,
      status: 'CANCELLED',
    };
  }

  /**
   * Update order status internal state machine helper
   */
  static async updateOrderStatus(orderId, newStatus) {
    await run(`UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [newStatus, orderId]);
  }
}

module.exports = OrderService;
