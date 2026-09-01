const CatalogService = require('../services/catalog.service');
const RankingService = require('../services/ranking.service');

class ProductsController {
  static async getAll(req, res) {
    const products = await CatalogService.getAllProducts();
    res.json({ success: true, count: products.length, products });
  }

  static async getById(req, res) {
    const product = await CatalogService.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, product });
  }

  static async search(req, res) {
    const { category, maxPrice, minRating, query } = req.body;
    const products = await CatalogService.searchProducts({ category, maxPrice, minRating, query });
    res.json({ success: true, count: products.length, products });
  }

  static async recommend(req, res) {
    const { category, maxPrice, minRating, query, preference } = req.body;
    const rankingResult = await RankingService.recommendProduct({ category, maxPrice, minRating, query, preference });
    res.json({ success: true, ...rankingResult });
  }
}

module.exports = ProductsController;
