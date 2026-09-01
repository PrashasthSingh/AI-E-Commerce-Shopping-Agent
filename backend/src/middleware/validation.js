const validateSearch = (req, res, next) => {
  if (req.body.maxPrice && isNaN(Number(req.body.maxPrice))) {
    return res.status(400).json({ success: false, error: 'maxPrice must be a valid number' });
  }
  if (req.body.minRating && isNaN(Number(req.body.minRating))) {
    return res.status(400).json({ success: false, error: 'minRating must be a valid number' });
  }
  next();
};

const validateCreateOrder = (req, res, next) => {
  const { productId } = req.body;
  if (!productId) {
    return res.status(400).json({ success: false, error: 'productId is required' });
  }
  next();
};

module.exports = {
  validateSearch,
  validateCreateOrder,
};
