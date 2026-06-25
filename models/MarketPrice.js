const mongoose = require('mongoose');
const { isFallbackActive, JSONDatabase } = require('../config/db');

// Schema for MongoDB
const marketPriceSchema = new mongoose.Schema({
  cropName: { type: String, required: true, unique: true },
  currentPrice: { type: Number, required: true },
  previousPrice: { type: Number, required: true },
  trend: { type: String, enum: ['up', 'down', 'flat'], default: 'flat' },
  lastUpdated: { type: Date, default: Date.now }
});

const MongoMarketPrice = mongoose.model('MarketPrice', marketPriceSchema);

// Fallback Adapter
class MarketPriceFallback extends JSONDatabase {
  constructor() {
    super('market_prices.json');
  }
}

const marketPriceFallbackInstance = new MarketPriceFallback();

module.exports = {
  get MarketPrice() {
    return isFallbackActive() ? marketPriceFallbackInstance : MongoMarketPrice;
  }
};
