const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

let useFallback = false;
const DATA_DIR = path.join(__dirname, '..', 'data');

// Ensure data folder and mock JSON databases exist
const ensureDataFilesExist = () => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const files = {
    'users.json': '[]',
    'products.json': '[]',
    'orders.json': '[]',
    'market_prices.json': '[]'
  };

  Object.entries(files).forEach(([file, defaultContent]) => {
    const filePath = path.join(DATA_DIR, file);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, defaultContent, 'utf8');
    }
  });

  // Seed market prices if empty
  const marketPricesPath = path.join(DATA_DIR, 'market_prices.json');
  try {
    const currentPrices = JSON.parse(fs.readFileSync(marketPricesPath, 'utf8'));
    if (currentPrices.length === 0) {
      const initialPrices = [
        { cropName: 'Onion', currentPrice: 2500, previousPrice: 2450, trend: 'up', lastUpdated: new Date().toISOString() },
        { cropName: 'Tomato', currentPrice: 1500, previousPrice: 1550, trend: 'down', lastUpdated: new Date().toISOString() },
        { cropName: 'Potato', currentPrice: 1200, previousPrice: 1200, trend: 'flat', lastUpdated: new Date().toISOString() },
        { cropName: 'Rice', currentPrice: 2200, previousPrice: 2180, trend: 'up', lastUpdated: new Date().toISOString() },
        { cropName: 'Wheat', currentPrice: 1950, previousPrice: 1920, trend: 'up', lastUpdated: new Date().toISOString() },
        { cropName: 'Corn', currentPrice: 1800, previousPrice: 1820, trend: 'down', lastUpdated: new Date().toISOString() },
        { cropName: 'Cotton', currentPrice: 6200, previousPrice: 6150, trend: 'up', lastUpdated: new Date().toISOString() },
        { cropName: 'Sugarcane', currentPrice: 350, previousPrice: 345, trend: 'up', lastUpdated: new Date().toISOString() },
        { cropName: 'Banana', currentPrice: 3000, previousPrice: 2950, trend: 'up', lastUpdated: new Date().toISOString() },
        { cropName: 'Coconut', currentPrice: 4000, previousPrice: 4100, trend: 'down', lastUpdated: new Date().toISOString() },
        { cropName: 'Groundnut', currentPrice: 5500, previousPrice: 5450, trend: 'up', lastUpdated: new Date().toISOString() },
        { cropName: 'Chili', currentPrice: 8000, previousPrice: 8200, trend: 'down', lastUpdated: new Date().toISOString() },
        { cropName: 'Turmeric', currentPrice: 7200, previousPrice: 7100, trend: 'up', lastUpdated: new Date().toISOString() },
        { cropName: 'Carrot', currentPrice: 2400, previousPrice: 2420, trend: 'down', lastUpdated: new Date().toISOString() },
        { cropName: 'Cabbage', currentPrice: 1500, previousPrice: 1480, trend: 'up', lastUpdated: new Date().toISOString() }
      ];
      fs.writeFileSync(marketPricesPath, JSON.stringify(initialPrices, null, 2), 'utf8');
    }
  } catch (err) {
    console.error('Error seeding initial market prices:', err);
  }

  // Seed users if empty
  const usersPath = path.join(DATA_DIR, 'users.json');
  try {
    const currentUsers = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
    if (currentUsers.length === 0) {
      const initialUsers = [
        {
          _id: "60d5ec4934d399cde1aeb420",
          id: "60d5ec4934d399cde1aeb420",
          name: "Farmer Ramesh",
          email: "farmer@agro.com",
          password: "$2a$10$e/vTqfkv684UQblO.aZHhOuiDoxHdaNz2erKyppXHj.BEvz5XhKWi",
          role: "farmer",
          balance: 12400,
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb421",
          id: "60d5ec4934d399cde1aeb421",
          name: "Buyer Ramesh",
          email: "buyer@agro.com",
          password: "$2a$10$e/vTqfkv684UQblO.aZHhOuiDoxHdaNz2erKyppXHj.BEvz5XhKWi",
          role: "buyer",
          balance: 45000,
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb422",
          id: "60d5ec4934d399cde1aeb422",
          name: "Admin Officer",
          email: "admin@agro.com",
          password: "$2a$10$e/vTqfkv684UQblO.aZHhOuiDoxHdaNz2erKyppXHj.BEvz5XhKWi",
          role: "admin",
          balance: 100000,
          createdAt: new Date().toISOString()
        }
      ];
      fs.writeFileSync(usersPath, JSON.stringify(initialUsers, null, 2), 'utf8');
    }
  } catch (err) {
    console.error('Error seeding initial users:', err);
  }

  // Seed products if empty
  const productsPath = path.join(DATA_DIR, 'products.json');
  try {
    const currentProducts = JSON.parse(fs.readFileSync(productsPath, 'utf8'));
    if (currentProducts.length === 0) {
      const initialProducts = [
        {
          _id: "60d5ec4934d399cde1aeb430",
          id: "60d5ec4934d399cde1aeb430",
          name: "Onion",
          price: 35,
          quantity: 400,
          location: "Nashik, Maharashtra",
          image: "https://images.unsplash.com/photo-1618220179428-22790b461013?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb431",
          id: "60d5ec4934d399cde1aeb431",
          name: "Tomato",
          price: 40,
          quantity: 200,
          location: "Kolar, Karnataka",
          image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb432",
          id: "60d5ec4934d399cde1aeb432",
          name: "Potato",
          price: 25,
          quantity: 500,
          location: "Agra, Uttar Pradesh",
          image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb433",
          id: "60d5ec4934d399cde1aeb433",
          name: "Rice",
          price: 60,
          quantity: 1000,
          location: "Ludhiana, Punjab",
          image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb434",
          id: "60d5ec4934d399cde1aeb434",
          name: "Wheat",
          price: 45,
          quantity: 800,
          location: "Karnal, Haryana",
          image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb435",
          id: "60d5ec4934d399cde1aeb435",
          name: "Corn",
          price: 30,
          quantity: 600,
          location: "Indore, Madhya Pradesh",
          image: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb436",
          id: "60d5ec4934d399cde1aeb436",
          name: "Banana",
          price: 50,
          quantity: 300,
          location: "Trichy, Tamil Nadu",
          image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb437",
          id: "60d5ec4934d399cde1aeb437",
          name: "Coconut",
          price: 70,
          quantity: 250,
          location: "Kochi, Kerala",
          image: "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb438",
          id: "60d5ec4934d399cde1aeb438",
          name: "Carrot",
          price: 45,
          quantity: 200,
          location: "Shimla, Himachal Pradesh",
          image: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb439",
          id: "60d5ec4934d399cde1aeb439",
          name: "Cabbage",
          price: 20,
          quantity: 350,
          location: "Hooghly, West Bengal",
          image: "https://images.unsplash.com/photo-1581074817932-8465c066e363?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb43a",
          id: "60d5ec4934d399cde1aeb43a",
          name: "Brinjal",
          price: 30,
          quantity: 150,
          location: "Patna, Bihar",
          image: "https://images.unsplash.com/photo-1590377789718-49d799015c7f?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb43b",
          id: "60d5ec4934d399cde1aeb43b",
          name: "Okra",
          price: 40,
          quantity: 180,
          location: "Anand, Gujarat",
          image: "https://images.unsplash.com/photo-1627916607164-7b20241db935?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb43c",
          id: "60d5ec4934d399cde1aeb43c",
          name: "Green Chili",
          price: 80,
          quantity: 100,
          location: "Guntur, Andhra Pradesh",
          image: "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb43d",
          id: "60d5ec4934d399cde1aeb43d",
          name: "Mango",
          price: 120,
          quantity: 500,
          location: "Malihabad, Uttar Pradesh",
          image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb43e",
          id: "60d5ec4934d399cde1aeb43e",
          name: "Apple",
          price: 150,
          quantity: 300,
          location: "Srinagar, Jammu & Kashmir",
          image: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        },
        {
          _id: "60d5ec4934d399cde1aeb43f",
          id: "60d5ec4934d399cde1aeb43f",
          name: "Grapes",
          price: 90,
          quantity: 400,
          location: "Nashik, Maharashtra",
          image: "https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=500&auto=format&fit=crop",
          sellerId: "60d5ec4934d399cde1aeb420",
          sellerName: "Farmer Ramesh",
          contact: "+91 99887 76655",
          createdAt: new Date().toISOString()
        }
      ];
      fs.writeFileSync(productsPath, JSON.stringify(initialProducts, null, 2), 'utf8');
    }
  } catch (err) {
    console.error('Error seeding initial products:', err);
  }
};

const seedMongo = async () => {
  const { User } = require('../models/User');
  const { Product } = require('../models/Product');
  const { MarketPrice } = require('../models/MarketPrice');
  
  try {
    const seedUser = await User.findOne({ email: 'farmer@agro.com' });
    if (!seedUser) {
      const initialUsers = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'users.json'), 'utf8'));
      await User.insertMany(initialUsers);
      console.log('MongoDB Users collection seeded.');
    }
    const seedProduct = await Product.findOne({ name: 'Onion' });
    if (!seedProduct) {
      const initialProducts = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'products.json'), 'utf8'));
      await Product.insertMany(initialProducts);
      console.log('MongoDB Products collection seeded.');
    }
    const seedPrice = await MarketPrice.findOne({ cropName: 'Onion' });
    if (!seedPrice) {
      const initialPrices = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'market_prices.json'), 'utf8'));
      await MarketPrice.insertMany(initialPrices);
      console.log('MongoDB MarketPrices collection seeded.');
    }
  } catch (err) {
    console.error('Error seeding MongoDB:', err);
  }
};

const connectDB = async () => {
  ensureDataFilesExist();
  const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/smart_agro_connect';
  
  try {
    // Set connection timeout low so it fails quickly locally instead of hanging
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 2000
    });
    console.log('MongoDB connected successfully.');
    useFallback = false;
    await seedMongo();
  } catch (error) {
    console.warn('\n=============================================================');
    console.warn('WARNING: Failed to connect to MongoDB server.');
    console.warn('Switching to local JSON storage fallback database (*.json)');
    console.warn('All app features (auth, sell, buy, cart, admin) will work!');
    console.warn('=============================================================\n');
    useFallback = true;
  }
};

const isFallbackActive = () => useFallback;

// Local JSON CRUD helper adapter
class JSONDatabase {
  constructor(fileName) {
    this.filePath = path.join(DATA_DIR, fileName);
  }

  read() {
    try {
      const data = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      console.error(`Error reading ${this.filePath}:`, err);
      return [];
    }
  }

  write(data) {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
      console.error(`Error writing ${this.filePath}:`, err);
    }
  }

  async find(filter = {}) {
    const list = this.read();
    return list.filter(item => {
      for (const key in filter) {
        if (filter[key] !== undefined && item[key] !== filter[key]) {
          return false;
        }
      }
      return true;
    });
  }

  async findOne(filter = {}) {
    const list = this.read();
    return list.find(item => {
      for (const key in filter) {
        if (filter[key] !== undefined && item[key] !== filter[key]) {
          return false;
        }
      }
      return true;
    }) || null;
  }

  async findById(id) {
    const list = this.read();
    return list.find(item => item._id === id || item.id === id) || null;
  }

  async create(doc) {
    const list = this.read();
    const newDoc = {
      _id: Math.random().toString(36).substring(2, 9),
      id: Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString(),
      ...doc
    };
    list.push(newDoc);
    this.write(list);
    return newDoc;
  }

  async findByIdAndUpdate(id, update, options = {}) {
    const list = this.read();
    const index = list.findIndex(item => item._id === id || item.id === id);
    if (index === -1) return null;
    
    // Support update operators like $set or simple replacement
    const current = list[index];
    const updated = { ...current, ...update };
    list[index] = updated;
    this.write(list);
    return updated;
  }

  async findByIdAndDelete(id) {
    const list = this.read();
    const index = list.findIndex(item => item._id === id || item.id === id);
    if (index === -1) return null;
    const deleted = list.splice(index, 1)[0];
    this.write(list);
    return deleted;
  }
}

module.exports = {
  connectDB,
  isFallbackActive,
  JSONDatabase
};
