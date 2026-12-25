const CatalogService = require('./catalog.service');

class RankingService {
  /**
   * Rank products deterministically based on price, rating, and review count
   * @param {object} criteria { category, maxPrice, preference: { priceWeight, ratingWeight } }
   */
  static async recommendProduct({ category, maxPrice, minRating, query, keywords, preference } = {}) {
    const products = await CatalogService.searchProducts({ category, maxPrice, minRating, query, keywords });
    if (!products || products.length === 0) {
      return { recommendation: null, rankedProducts: [], reason: 'No matching products found within parameters.' };
    }

    const priceWeight = preference && preference.priceWeight !== undefined ? preference.priceWeight : 0.40;
    const ratingWeight = preference && preference.ratingWeight !== undefined ? preference.ratingWeight : 0.60;

    // Find min and max price among candidates for normalization
    const prices = products.map((p) => p.price);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);

    const scoredProducts = products.map((product) => {
      // 1. Rating Score out of 100
      const ratingScore = (product.rating / 5.0) * 100;

      // 2. Normalized Price Score out of 100 (Lower price => Higher score)
      let priceScore = 100;
      if (maxP > minP) {
        priceScore = 100 - ((product.price - minP) / (maxP - minP)) * 100;
      } else if (maxPrice && maxPrice > 0) {
        priceScore = 100 - (product.price / maxPrice) * 50;
      }

      // 3. Review Confidence Bonus (up to +5 points for > 1000 reviews)
      const reviewBonus = Math.min(5, (product.review_count / 1000) * 5);

      // 4. Weighted Final Score
      const finalScore = parseFloat((ratingScore * ratingWeight + priceScore * priceWeight + reviewBonus).toFixed(1));

      return {
        ...product,
        score: Math.min(100, finalScore),
        scoreBreakdown: {
          ratingScore: parseFloat(ratingScore.toFixed(1)),
          priceScore: parseFloat(priceScore.toFixed(1)),
          reviewBonus: parseFloat(reviewBonus.toFixed(1)),
        },
      };
    });

    // Sort by final score descending
    scoredProducts.sort((a, b) => b.score - a.score);

    const bestMatch = scoredProducts[0];

    return {
      recommendation: {
        productId: bestMatch.id,
        name: bestMatch.name,
        price: bestMatch.price,
        rating: bestMatch.rating,
        reviewCount: bestMatch.review_count,
        score: bestMatch.score,
      },
      reason: {
        price: `₹${bestMatch.price.toLocaleString('en-IN')}`,
        rating: `${bestMatch.rating}/5`,
        reviews: bestMatch.review_count,
        summary: `Best balance of rating (${bestMatch.rating}/5), user reviews (${bestMatch.review_count}), and competitive pricing (₹${bestMatch.price}).`,
      },
      rankedProducts: scoredProducts,
    };
  }
}

module.exports = RankingService;
