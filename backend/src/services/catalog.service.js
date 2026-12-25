const { all, get, run } = require('../db/connection');

class CatalogService {
  static async getAllProducts() {
    return await all(`SELECT * FROM products ORDER BY price ASC`);
  }

  static async getProductById(id) {
    return await get(`SELECT * FROM products WHERE id = ?`, [id]);
  }

  static async searchProducts({ category, maxPrice, minRating, query, keywords = [] } = {}) {
    let sql = `SELECT * FROM products WHERE stock > 0`;
    const params = [];

    if (category) {
      sql += ` AND LOWER(category) = LOWER(?)`;
      params.push(category);
    }
    if (maxPrice !== undefined && maxPrice !== null) {
      sql += ` AND price <= ?`;
      params.push(parseFloat(maxPrice));
    }
    if (minRating !== undefined && minRating !== null) {
      sql += ` AND rating >= ?`;
      params.push(parseFloat(minRating));
    }
    if (query) {
      sql += ` AND (LOWER(name) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?))`;
      const q = `%${query}%`;
      params.push(q, q);
    }

    for (const keyword of keywords) {
      sql += " AND instr(' ' || replace(replace(lower(name || ' ' || coalesce(description,'')), '.', ' '), ',', ' ') || ' ', ?) > 0";
      params.push(' ' + keyword + ' ');
    }

    sql += ` ORDER BY rating DESC, price ASC`;
    return await all(sql, params);
  }

  static async updateStock(productId, quantityDelta) {
    const product = await this.getProductById(productId);
    if (!product) throw new Error(`Product ${productId} not found`);
    const newStock = product.stock + quantityDelta;
    if (newStock < 0) throw new Error(`Insufficient stock for product ${productId}`);

    await run(`UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [newStock, productId]);
    return { ...product, stock: newStock };
  }
}

module.exports = CatalogService;
