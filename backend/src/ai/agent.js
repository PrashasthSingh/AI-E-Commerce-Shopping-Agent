const env = require('../config/env');
const tools = require('./tools');
const AuditService = require('../services/audit.service');

class AIAgent {
  /**
   * Process incoming user prompt, parse intent, execute tools, and build structured response
   * @param {string} userMessage 
   */
  static async processMessage(userMessage) {
    await AuditService.log(null, 'USER_REQUEST', 'USER', { prompt: userMessage });

    const lower = userMessage.toLowerCase();

    const budget = lower.match(/(?:under|below|less than|max(?:imum)?|up to|₹|rs\.?|inr)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)/)
      || lower.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:rs|rupees|inr)\b/);
    const maxPrice = budget ? Number(budget[1].replaceAll(',', '')) : null;

    // Keep the requested item within a broad category (e.g. mouse vs keyboard).
    const match = [
      [/headphone/, 'audio', 'headphone'],
      [/earbud|earphone/, 'audio', 'earbud'],
      [/watch|wearable|fitness/, 'wearables', 'watch'],
      [/keyboard/, 'accessories', 'keyboard'],
      [/mouse|mice/, 'accessories', 'mouse'],
      [/audio/, 'audio', null],
      [/accessor/, 'accessories', null],
    ].find(([pattern]) => pattern.test(lower));
    const category = match?.[1] ?? null;
    const query = match?.[2] ?? lower.match(/\b(wireless|gaming)\b/)?.[1] ?? null;
    const keywords = lower.match(/\b(wireless|wired|gaming|mechanical|bluetooth)\b/g) ?? [];

    await AuditService.log(null, 'AI_INTENT_EXTRACTED', 'AI_AGENT', {
      extractedCategory: category,
      extractedMaxPrice: maxPrice,
      extractedQuery: query,
      keywords,
    });

    // Ask for a supported item instead of silently ordering an unrelated SKU.
    if (!category && !/\b(products?|items?|catalog|options?|recommendations?)\b/.test(lower)) {
      return {
        action: 'NO_MATCH',
        message: 'Please choose headphones, earbuds, a watch, a keyboard or a mouse.',
        products: [],
      };
    }

    // Step 1: Call recommend_product tool
    await AuditService.log(null, 'CATALOG_SEARCHED', 'AI_AGENT', { category, maxPrice, query });

    const recommendationResult = await tools.recommend_product.execute({ category, maxPrice, query, keywords });

    if (!recommendationResult || !recommendationResult.recommendation) {
      return {
        message: `I searched our catalog for ${category || 'products'}${maxPrice ? ` under ₹${maxPrice}` : ''}, but could not find any matching available stock. Would you like to adjust your price limit?`,
        action: 'NO_MATCH',
        products: [],
      };
    }

    const rec = recommendationResult.recommendation;

    await AuditService.log(null, 'PRODUCT_RECOMMENDED', 'AI_AGENT', {
      productId: rec.productId,
      name: rec.name,
      price: rec.price,
      rating: rec.rating,
      score: rec.score,
    });

    // Check if user specifically asks to "buy", "order", "purchase"
    const isBuyIntent = /\b(buy|order|purchase|get me)\b/.test(lower)
      && !/\b(status|history|track|no|not|never|don['’]?t|without|cancel|avoid)\b/.test(lower);

    if (isBuyIntent) {
      // Step 2: Create Order draft safely using tool
      try {
        const orderResult = await tools.create_order.execute({
          productId: rec.productId,
          quantity: 1,
          requestedPrice: rec.price,
        });

        const order = orderResult.order;

        return {
          message: `I found the best match: **${rec.name}** for **₹${rec.price.toLocaleString('en-IN')}** (Rating: ⭐${rec.rating}/5 from ${rec.reviewCount} reviews).\n\nAn order draft **${order.orderId}** has been created for ₹${order.amount}. Please review and approve payment to proceed.`,
          action: 'ORDER_CREATED',
          orderId: order.orderId,
          status: order.status,
          amount: order.amount,
          product: {
            id: rec.productId,
            name: rec.name,
            price: rec.price,
            rating: rec.rating,
            reviewCount: rec.reviewCount,
            score: rec.score,
          },
          spendingLimit: env.maxTransactionLimit,
          recommendationReason: recommendationResult.reason,
        };
      } catch (err) {
        if (!err.message.startsWith('Order blocked by safety policy')) throw err;
        return {
          message: `I recommended **${rec.name}** (₹${rec.price}), but creating the order was blocked by policy: ${err.message}`,
          action: 'ORDER_BLOCKED',
          error: err.message,
        };
      }
    }

    // Informative recommendation response
    return {
      message: `I found a great option: **${rec.name}** priced at **₹${rec.price.toLocaleString('en-IN')}** with a **⭐${rec.rating}/5** rating (${rec.reviewCount} reviews).\nScore: ${rec.score}/100.\n\nWould you like me to create an order draft for this product?`,
      action: 'RECOMMEND_PRODUCT',
      productId: rec.productId,
      product: {
        id: rec.productId,
        name: rec.name,
        price: rec.price,
        rating: rec.rating,
        reviewCount: rec.reviewCount,
        score: rec.score,
      },
      spendingLimit: env.maxTransactionLimit,
      recommendationReason: recommendationResult.reason,
    };
  }
}

module.exports = AIAgent;
