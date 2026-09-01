const { run, all } = require('../db/connection');

class AuditService {
  /**
   * Record a new audit trail log entry
   * @param {string|null} orderId 
   * @param {string} action 
   * @param {string} actor 
   * @param {object|string} details 
   */
  static async log(orderId, action, actor, details = {}) {
    const id = 'AUD_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    const detailsJson = typeof details === 'string' ? details : JSON.stringify(details);

    await run(
      `INSERT INTO audit_logs (id, order_id, action, actor, details) VALUES (?, ?, ?, ?, ?)`,
      [id, orderId || null, action, actor, detailsJson]
    );

    console.log(`[AUDIT] [${actor}] ${action}${orderId ? ` (Order: ${orderId})` : ''}`);
    return { id, orderId, action, actor, details };
  }

  /**
   * Get audit logs, optionally filtered by orderId
   * @param {string} [orderId] 
   */
  static async getLogs(orderId) {
    if (orderId) {
      const rows = await all(`SELECT * FROM audit_logs WHERE order_id = ? ORDER BY created_at ASC`, [orderId]);
      return rows.map((r) => ({ ...r, details: r.details ? JSON.parse(r.details) : null }));
    }
    const rows = await all(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100`);
    return rows.map((r) => ({ ...r, details: r.details ? JSON.parse(r.details) : null }));
  }
}

module.exports = AuditService;
