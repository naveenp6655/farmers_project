const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Product } = require('../models/Product');
const { authenticate, authorize } = require('../middleware/auth');

// Set up upload directory
const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File Filter for Images
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// @route   POST api/products
// @desc    Create a product listing (Farmers and Admins only)
router.post('/', authenticate, authorize('farmer', 'admin'), upload.single('image'), async (req, res) => {
  const { name, price, quantity, location, contact } = req.body;

  if (!name || !price || !quantity || !location || !contact) {
    return res.status(400).json({ message: 'Please provide name, price, quantity, location, and contact details.' });
  }

  try {
    const imagePath = req.file ? `/uploads/${req.file.filename}` : '/uploads/default-crop.jpg';
    
    // Save placeholder if default image doesn't exist
    const defaultImagePath = path.join(UPLOADS_DIR, 'default-crop.jpg');
    if (!fs.existsSync(defaultImagePath)) {
      // Just write an empty or small buffer placeholder, or the frontend can use standard fallbacks
      fs.writeFileSync(defaultImagePath, '');
    }

    const newProduct = await Product.create({
      name,
      price: Number(price),
      quantity: Number(quantity),
      location,
      image: imagePath,
      sellerId: req.user.id,
      sellerName: req.user.name,
      contact
    });

    res.status(201).json({
      message: 'Product listing created successfully!',
      product: newProduct
    });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ message: 'Server error listing product.' });
  }
});

// @route   GET api/products
// @desc    Get all products (with filters)
router.get('/', async (req, res) => {
  const { search, location, maxPrice } = req.query;

  try {
    let products = await Product.find({});

    // Apply filtering in memory to support both MongoDB & JSON fallback identically
    if (search) {
      const q = search.toLowerCase();
      products = products.filter(p => p.name.toLowerCase().includes(q));
    }
    if (location) {
      const loc = location.toLowerCase();
      products = products.filter(p => p.location.toLowerCase().includes(loc));
    }
    if (maxPrice) {
      const priceLimit = Number(maxPrice);
      products = products.filter(p => p.price <= priceLimit);
    }

    // Sort by newest first
    products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json(products);
  } catch (err) {
    console.error('Fetch products error:', err);
    res.status(500).json({ message: 'Error retrieving products.' });
  }
});

// @route   GET api/products/my
// @desc    Get current farmer's listed products
router.get('/my', authenticate, authorize('farmer', 'admin'), async (req, res) => {
  try {
    const products = await Product.find({ sellerId: req.user.id });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving your products.' });
  }
});

// @route   DELETE api/products/:id
// @desc    Delete product listing
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product listing not found.' });
    }

    // Check permissions (must be seller or admin)
    if (product.sellerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Permission denied. You did not list this product.' });
    }

    // Attempt to delete image from filesystem
    if (product.image && product.image !== '/uploads/default-crop.jpg') {
      const imageFilePath = path.join(__dirname, '..', 'public', product.image);
      if (fs.existsSync(imageFilePath)) {
        try {
          fs.unlinkSync(imageFilePath);
        } catch (err) {
          console.warn('Could not delete product image file:', err.message);
        }
      }
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product listing removed successfully.' });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ message: 'Error deleting product listing.' });
  }
});

module.exports = router;
