const mongoose = require('mongoose');
const { isFallbackActive, JSONDatabase } = require('../config/db');

// Schema for MongoDB
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true }, // in kg
  location: { type: String, required: true },
  image: { type: String }, // path to image
  sellerId: { type: String, required: true },
  sellerName: { type: String, required: true },
  contact: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const MongoProduct = mongoose.model('Product', productSchema);

// Fallback Adapter
class ProductFallback extends JSONDatabase {
  constructor() {
    super('products.json');
  }
}

const productFallbackInstance = new ProductFallback();

module.exports = {
  get Product() {
    return isFallbackActive() ? productFallbackInstance : MongoProduct;
  }
};
