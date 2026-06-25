const mongoose = require('mongoose');
const { isFallbackActive, JSONDatabase } = require('../config/db');

// Schema for MongoDB
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['farmer', 'buyer', 'admin'], default: 'buyer' },
  balance: { type: Number, default: 10000 }, // Default simulated currency balance
  mobile: { type: String, default: '' },
  farmName: { type: String, default: '' },
  addressStreet: { type: String, default: '' },
  addressCity: { type: String, default: '' },
  addressDistrict: { type: String, default: '' },
  addressState: { type: String, default: '' },
  addressPincode: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const MongoUser = mongoose.model('User', userSchema);

// Fallback Adapter
class UserFallback extends JSONDatabase {
  constructor() {
    super('users.json');
  }
}

const userFallbackInstance = new UserFallback();

module.exports = {
  get User() {
    return isFallbackActive() ? userFallbackInstance : MongoUser;
  }
};
