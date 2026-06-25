const mongoose = require('mongoose');
const { isFallbackActive, JSONDatabase } = require('../config/db');

// Schema for MongoDB
const orderSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  productName: { type: String, required: true },
  quantity: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  buyerId: { type: String, required: true },
  buyerName: { type: String, required: true },
  buyerMobile: { type: String, default: '' },
  buyerStreet: { type: String, default: '' },
  buyerCity: { type: String, default: '' },
  buyerDistrict: { type: String, default: '' },
  buyerState: { type: String, default: '' },
  buyerPincode: { type: String, default: '' },
  sellerId: { type: String, required: true },
  sellerName: { type: String, required: true },
  sellerMobile: { type: String, default: '' },
  sellerFarmName: { type: String, default: '' },
  sellerStreet: { type: String, default: '' },
  sellerCity: { type: String, default: '' },
  sellerDistrict: { type: String, default: '' },
  sellerState: { type: String, default: '' },
  sellerPincode: { type: String, default: '' },
  status: { type: String, enum: ['Pending', 'Accepted', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'], default: 'Pending' },
  createdAt: { type: Date, default: Date.now }
});

const MongoOrder = mongoose.model('Order', orderSchema);

// Fallback Adapter
class OrderFallback extends JSONDatabase {
  constructor() {
    super('orders.json');
  }
}

const orderFallbackInstance = new OrderFallback();

module.exports = {
  get Order() {
    return isFallbackActive() ? orderFallbackInstance : MongoOrder;
  }
};
