const AuditService = require('../services/audit.service');

class AuditController {
  static async getLogs(req, res) {
    const logs = await AuditService.getLogs();
    res.json({ success: true, count: logs.length, logs });
  }

  static async getLogsByOrder(req, res) {
    const logs = await AuditService.getLogs(req.params.orderId);
    res.json({ success: true, orderId: req.params.orderId, count: logs.length, logs });
  }
}

module.exports = AuditController;
