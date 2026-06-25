const express = require('express');
const router = express.Router();
const { MarketPrice } = require('../models/MarketPrice');
const { authenticate, authorize } = require('../middleware/auth');

// Seed historical trends helper
const getMockHistory = (cropName, interval = 'monthly') => {
  const basePrices = {
    Rice: 2200,
    Wheat: 1950,
    Corn: 1800,
    Cotton: 6200,
    Sugarcane: 350,
    Tomato: 1500,
    Onion: 2500,
    Potato: 1200,
    Banana: 3000,
    Coconut: 4000,
    Groundnut: 5500,
    Chili: 8000,
    Turmeric: 7200,
    Carrot: 2400,
    Cabbage: 1500
  };
  const base = basePrices[cropName] || 1500;
  
  if (interval === 'daily') {
    return [
      { label: '09:00 AM', price: Math.round(base * 0.98) },
      { label: '11:00 AM', price: Math.round(base * 0.99) },
      { label: '01:00 PM', price: Math.round(base * 1.01) },
      { label: '03:00 PM', price: Math.round(base * 1.0) },
      { label: '05:00 PM', price: Math.round(base * 1.02) },
      { label: '07:00 PM', price: Math.round(base * 1.03) }
    ];
  } else if (interval === 'weekly') {
    return [
      { label: 'Mon', price: Math.round(base * 0.95) },
      { label: 'Tue', price: Math.round(base * 0.97) },
      { label: 'Wed', price: Math.round(base * 0.98) },
      { label: 'Thu', price: Math.round(base * 0.99) },
      { label: 'Fri', price: Math.round(base * 1.02) },
      { label: 'Sat', price: Math.round(base * 1.01) },
      { label: 'Sun', price: Math.round(base * 1.03) }
    ];
  } else {
    return [
      { label: 'Jan', price: base - 100 },
      { label: 'Feb', price: base - 50 },
      { label: 'Mar', price: base + 20 },
      { label: 'Apr', price: base - 10 },
      { label: 'May', price: base + 80 },
      { label: 'Jun', price: base + 120 }
    ];
  }
};

// @route   GET api/market
// @desc    Get live crop prices (with simulated live price updates!)
router.get('/', async (req, res) => {
  try {
    let prices = await MarketPrice.find({});
    
    // Simulate slight real-time fluctuations (50% chance for highly dynamic ticks)
    const updatedPrices = [];
    for (const crop of prices) {
      if (Math.random() < 0.5) {
        const changePercent = (Math.random() * 3 - 1.5) / 100; // -1.5% to +1.5%
        if (Math.abs(changePercent) > 0.002) {
          const oldPrice = crop.currentPrice;
          const newPrice = Math.round(oldPrice * (1 + changePercent));
          
          let trend = 'flat';
          if (newPrice > oldPrice) trend = 'up';
          if (newPrice < oldPrice) trend = 'down';

          await MarketPrice.findByIdAndUpdate(crop._id || crop.id, {
            previousPrice: oldPrice,
            currentPrice: newPrice,
            trend: trend,
            lastUpdated: new Date().toISOString()
          });
          
          updatedPrices.push({
            _id: crop._id,
            id: crop.id,
            cropName: crop.cropName,
            previousPrice: oldPrice,
            currentPrice: newPrice,
            trend: trend,
            lastUpdated: new Date().toISOString()
          });
          continue;
        }
      }
      updatedPrices.push(crop);
    }

    res.json(updatedPrices);
  } catch (err) {
    console.error('Fetch market prices error:', err);
    res.status(500).json({ message: 'Error retrieving market prices.' });
  }
});

// @route   GET api/market/history/:cropName
// @desc    Get historical prices for charts (Daily, Weekly, Monthly)
router.get('/history/:cropName', async (req, res) => {
  const cropName = req.params.cropName;
  const interval = req.query.interval || 'monthly';
  try {
    const history = getMockHistory(cropName, interval);
    res.json(history);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving historical data.' });
  }
});

// @route   POST api/market
// @desc    Add or Update market price (Admin only)
router.post('/', authenticate, authorize('admin'), async (req, res) => {
  const { cropName, currentPrice } = req.body;

  if (!cropName || !currentPrice) {
    return res.status(400).json({ message: 'Please provide crop name and current price.' });
  }

  try {
    const existingCrop = await MarketPrice.findOne({ cropName });
    if (existingCrop) {
      const oldPrice = existingCrop.currentPrice;
      const newPrice = Number(currentPrice);
      const trend = newPrice > oldPrice ? 'up' : newPrice < oldPrice ? 'down' : 'flat';

      await MarketPrice.findByIdAndUpdate(existingCrop._id || existingCrop.id, {
        previousPrice: oldPrice,
        currentPrice: newPrice,
        trend,
        lastUpdated: new Date().toISOString()
      });
      res.json({ message: `Successfully updated ${cropName} price.` });
    } else {
      const newCrop = await MarketPrice.create({
        cropName,
        currentPrice: Number(currentPrice),
        previousPrice: Number(currentPrice),
        trend: 'flat',
        lastUpdated: new Date().toISOString()
      });
      res.status(201).json({ message: `Successfully added ${cropName} price.`, crop: newCrop });
    }
  } catch (err) {
    console.error('Save market price error:', err);
    res.status(500).json({ message: 'Error saving market price.' });
  }
});

module.exports = router;
