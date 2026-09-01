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

    // Extract price intent (e.g., "under 2000", "under ₹2000", "below 1500")
    let maxPrice = null;
    const priceMatch = lower.match(/(?:under|below|less than|max|\u20b9|\$)\s*(\d+)/i) || lower.match(/(\d+)\s*(?:rs|rupees|inr)/i);
    if (priceMatch && priceMatch[1]) {
      maxPrice = parseFloat(priceMatch[1]);
    }

    // Extract category intent
    let category = null;
    if (lower.includes('headphone') || lower.includes('earbud') || lower.includes('audio') || lower.includes('earphone')) {
      category = 'audio';
    } else if (lower.includes('watch') || lower.includes('wearable') || lower.includes('fitness')) {
      category = 'wearables';
    } else if (lower.includes('keyboard') || lower.includes('mouse') || lower.includes('accessory') || lower.includes('accessories')) {
      category = 'accessories';
    }

    // Extract query keywords
    let query = null;
    if (!category) {
      if (lower.includes('wireless')) query = 'wireless';
      if (lower.includes('gaming')) query = 'gaming';
    }

    await AuditService.log(null, 'AI_INTENT_EXTRACTED', 'AI_AGENT', {
      extractedCategory: category,
      extractedMaxPrice: maxPrice,
      extractedQuery: query,
    });

    // Step 1: Call recommend_product tool
    await AuditService.log(null, 'CATALOG_SEARCHED', 'AI_AGENT', { category, maxPrice, query });

    const recommendationResult = await tools.recommend_product.execute({ category, maxPrice, query });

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
    const isBuyIntent = lower.includes('buy') || lower.includes('order') || lower.includes('purchase') || lower.includes('get me');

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
          },
          recommendationReason: recommendationResult.reason,
        };
      } catch (err) {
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
        reviewCount: rec.reviewCount || rec.review_count || 1240,
        score: rec.score,
      },
      recommendationReason: recommendationResult.reason,
    };
  }
}

module.exports = AIAgent;
