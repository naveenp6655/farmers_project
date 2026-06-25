const express = require('express');
const router = express.Router();
const { Order } = require('../models/Order');
const { Product } = require('../models/Product');
const { User } = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

// @route   POST api/orders
// @desc    Place a new order (Buyers only)
router.post('/', authenticate, authorize('buyer', 'admin'), async (req, res) => {
  const { productId, quantity, buyerName, buyerMobile, buyerStreet, buyerCity, buyerDistrict, buyerState, buyerPincode } = req.body;

  if (!productId || !quantity || quantity <= 0) {
    return res.status(400).json({ message: 'Invalid product or quantity specified' });
  }

  if (!buyerName || !buyerMobile || !buyerStreet || !buyerCity || !buyerDistrict || !buyerState || !buyerPincode) {
    return res.status(400).json({ message: 'Delivery address and contact name/mobile are required' });
  }

  try {
    // 1. Fetch Product
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.quantity < quantity) {
      return res.status(400).json({ message: `Insufficient crop stock. Only ${product.quantity} kg available.` });
    }

    // 2. Fetch Buyer and Seller
    const buyer = await User.findById(req.user.id);
    const seller = await User.findById(product.sellerId);

    if (!buyer) {
      return res.status(404).json({ message: 'Buyer profile not found' });
    }
    if (!seller) {
      return res.status(404).json({ message: 'Seller profile not found' });
    }

    const totalPrice = product.price * quantity;

    if (buyer.balance < totalPrice) {
      return res.status(400).json({ message: `Insufficient wallet balance. Total order: ₹${totalPrice}, current balance: ₹${buyer.balance}. Please top-up your wallet.` });
    }

    // 3. Update product quantity
    const updatedQty = product.quantity - quantity;
    await Product.findByIdAndUpdate(productId, { quantity: updatedQty });

    // 4. Update balances
    const newBuyerBalance = buyer.balance - totalPrice;
    const newSellerBalance = (seller.balance || 0) + totalPrice;

    await User.findByIdAndUpdate(buyer._id || buyer.id, { balance: newBuyerBalance });
    await User.findByIdAndUpdate(seller._id || seller.id, { balance: newSellerBalance });

    // 5. Create Order record
    const newOrder = await Order.create({
      productId,
      productName: product.name,
      quantity,
      totalPrice,
      buyerId: buyer._id || buyer.id,
      buyerName: buyerName,
      buyerMobile: buyerMobile,
      buyerStreet: buyerStreet,
      buyerCity: buyerCity,
      buyerDistrict: buyerDistrict,
      buyerState: buyerState,
      buyerPincode: buyerPincode,
      sellerId: seller._id || seller.id,
      sellerName: seller.name,
      sellerMobile: seller.mobile || '',
      sellerFarmName: seller.farmName || '',
      sellerStreet: seller.addressStreet || '',
      sellerCity: seller.addressCity || '',
      sellerDistrict: seller.addressDistrict || '',
      sellerState: seller.addressState || '',
      sellerPincode: seller.addressPincode || '',
      status: 'Pending'
    });

    res.status(201).json({
      message: 'Order placed successfully!',
      order: newOrder,
      updatedBalance: newBuyerBalance
    });
  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ message: 'Server error during checkout' });
  }
});

// @route   GET api/orders/buyer
// @desc    Get order history for current buyer
router.get('/buyer', authenticate, authorize('buyer', 'admin'), async (req, res) => {
  try {
    const orders = await Order.find({ buyerId: req.user.id });
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving order history' });
  }
});

// @route   GET api/orders/farmer
// @desc    Get received crop orders for current farmer
router.get('/farmer', authenticate, authorize('farmer', 'admin'), async (req, res) => {
  try {
    const orders = await Order.find({ sellerId: req.user.id });
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving sales history' });
  }
});

// @route   PATCH api/orders/:id/status
// @desc    Update order shipping/delivery status
router.patch('/:id/status', authenticate, async (req, res) => {
  const { status } = req.body;

  if (!['Pending', 'Accepted', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid order status value' });
  }

  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Authorization: Only the seller or admin can update status. 
    // Exception: Buyer can cancel order only if it is Pending.
    const isSeller = order.sellerId === req.user.id;
    const isBuyer = order.buyerId === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isSeller && !isAdmin && !(isBuyer && status === 'Cancelled' && order.status === 'Pending')) {
      return res.status(403).json({ message: 'You are not authorized to update this order' });
    }

    // Handle cancellation: return money to buyer, return quantity to product
    if (status === 'Cancelled' && order.status !== 'Cancelled') {
      const buyer = await User.findById(order.buyerId);
      const seller = await User.findById(order.sellerId);
      const product = await Product.findById(order.productId);

      if (buyer) {
        await User.findByIdAndUpdate(buyer._id || buyer.id, { balance: (buyer.balance || 0) + order.totalPrice });
      }
      if (seller) {
        await User.findByIdAndUpdate(seller._id || seller.id, { balance: Math.max(0, (seller.balance || 0) - order.totalPrice) });
      }
      if (product) {
        await Product.findByIdAndUpdate(order.productId, { quantity: (product.quantity || 0) + order.quantity });
      }
    }

    const updatedOrder = await Order.findByIdAndUpdate(req.params.id, { status });
    res.json({ message: `Order status updated to ${status}`, order: { ...order, status } });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ message: 'Error updating order status' });
  }
});

// @route   GET api/orders/farmer-stats
// @desc    Retrieve farmer dashboard analytics and sales metrics
router.get('/farmer-stats', authenticate, authorize('farmer', 'admin'), async (req, res) => {
  try {
    const orders = await Order.find({ sellerId: req.user.id });
    
    // Revenue calculations
    const totalSales = orders.filter(o => o.status !== 'Cancelled').length;
    const revenue = orders
      .filter(o => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalPrice, 0);

    const pendingOrders = orders.filter(o => o.status === 'Pending').length;
    const completedOrders = orders.filter(o => o.status === 'Delivered').length;

    // Monthly aggregation
    const monthlySales = {};
    orders.forEach(o => {
      if (o.status === 'Cancelled') return;
      const month = new Date(o.createdAt).toLocaleString('default', { month: 'short' });
      monthlySales[month] = (monthlySales[month] || 0) + o.totalPrice;
    });

    // Top crop listings
    const cropSales = {};
    orders.forEach(o => {
      if (o.status === 'Cancelled') return;
      cropSales[o.productName] = (cropSales[o.productName] || 0) + o.quantity;
    });

    res.json({
      totalSales,
      revenue,
      pendingOrders,
      completedOrders,
      monthlySales,
      cropSales
    });
  } catch (err) {
    res.status(500).json({ message: 'Error compiling sales statistics' });
  }
});

// @route   GET api/orders/buyer-stats
// @desc    Retrieve buyer dashboard analytics
router.get('/buyer-stats', authenticate, authorize('buyer', 'admin'), async (req, res) => {
  try {
    const orders = await Order.find({ buyerId: req.user.id });
    
    const totalOrders = orders.length;
    const totalSpent = orders.filter(o => o.status !== 'Cancelled').reduce((sum, o) => sum + o.totalPrice, 0);
    const activeDeliveries = orders.filter(o => ['Pending', 'Shipped'].includes(o.status)).length;

    // Purchase categories distribution
    const cropCategories = {};
    orders.forEach(o => {
      if (o.status === 'Cancelled') return;
      cropCategories[o.productName] = (cropCategories[o.productName] || 0) + o.totalPrice;
    });

    res.json({
      totalOrders,
      totalSpent,
      activeDeliveries,
      cropCategories
    });
  } catch (err) {
    res.status(500).json({ message: 'Error compiling buyer statistics' });
  }
});

// @route   GET api/orders/all (Admin only)
// @desc    Get all orders
router.get('/all', authenticate, authorize('admin'), async (req, res) => {
  try {
    const orders = await Order.find({});
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching all orders' });
  }
});

module.exports = router;
