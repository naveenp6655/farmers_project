// Smart Agro Connect Frontend Core
// State Management
let state = {
  token: localStorage.getItem('token') || null,
  user: JSON.parse(localStorage.getItem('user')) || null,
  cart: [],
  marketPrices: [],
  selectedHistoryCrop: 'Rice',
  selectedHistoryInterval: 'daily',
  language: localStorage.getItem('language') || 'en',
  charts: {
    priceHistory: null,
    salesMonthly: null,
    cropDistribution: null
  }
};

let navHistory = [];

const API_BASE = '';

// Dom Elements
document.addEventListener('DOMContentLoaded', () => {
  initApp();
  // Set real-time clock ticking
  setInterval(updateClock, 1000);
  updateClock();

  // Add parallax scroll effect to Hero background
  window.addEventListener('scroll', () => {
    const heroBg = document.querySelector('.hero-bg');
    if (heroBg && (window.location.hash === '#home' || !window.location.hash)) {
      const scrollPos = window.scrollY;
      heroBg.style.transform = `translateY(${scrollPos * 0.4}px) scale(${1 + scrollPos * 0.0005})`;
    }
  });
});

// Real-Time Clock
function updateClock() {
  const clockEl = document.getElementById('live-clock');
  if (clockEl) {
    const options = { 
      weekday: 'short', 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: true 
    };
    const locale = state.language === 'ta' ? 'ta-IN' : 'en-US';
    clockEl.innerHTML = `<i class="fas fa-clock"></i> ${new Date().toLocaleString(locale, options)}`;
  }
}

// App Initialization
function initApp() {
  setupTheme();
  setupLanguageSwitcher();
  setupRouter();
  setupEventListeners();
  updateAuthUI();
  
  // Set default weather values
  updateMockWeather('New Delhi');

  // Load initial public data
  fetchMarketPrices();
  fetchProducts();

  // Refresh prices automatically every 5 seconds
  setInterval(fetchMarketPrices, 5000);
}

// Dark/Light Mode Theme Setup
function setupTheme() {
  const themeToggle = document.getElementById('theme-toggle');
  const storedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', storedTheme);
  updateThemeIcon(storedTheme);

  themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
    
    // Re-render charts to fit the dark theme colors
    recreateCharts();
  });
}

function updateThemeIcon(theme) {
  const icon = document.querySelector('#theme-toggle i');
  if (theme === 'dark') {
    icon.className = 'fas fa-sun';
  } else {
    icon.className = 'fas fa-moon';
  }
}

// SPA Routing Engine
function setupRouter() {
  const navigate = () => {
    const hash = window.location.hash || '#home';
    const sectionId = hash.substring(1);
    
    // Track navigation history
    if (navHistory.length === 0 || navHistory[navHistory.length - 1] !== hash) {
      navHistory.push(hash);
    }

    // Toggle back button visibility
    const backBtn = document.getElementById('global-back-btn');
    if (backBtn) {
      if (hash === '#home') {
        backBtn.style.display = 'none';
      } else {
        backBtn.style.display = 'flex';
      }
    }

    // Hide all sections, display target
    document.querySelectorAll('.app-section').forEach(section => {
      section.classList.remove('active');
    });

    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
      targetSection.classList.add('active');
    }

    // Update nav links active state
    document.querySelectorAll('.nav-links li a').forEach(link => {
      if (link.getAttribute('href') === hash) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // Run view specific initializers
    if (sectionId === 'prices') {
      fetchMarketPrices();
      initPriceChart();
    } else if (sectionId === 'buy') {
      fetchProducts();
    } else if (sectionId === 'dashboard') {
      loadDashboardData();
    } else if (sectionId === 'schemes') {
      initSchemesPage();
    }
  };

  window.addEventListener('hashchange', navigate);
  navigate();
}

// Event Listeners Setup
function setupEventListeners() {
  // Auth Form Handlers
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('register-form').addEventListener('submit', handleRegister);
  document.getElementById('forgot-form').addEventListener('submit', handleForgotPassword);
  
  // Product Selling Form
  document.getElementById('sell-product-form').addEventListener('submit', handleAddProduct);
  
  // Market Filters
  document.getElementById('search-filter').addEventListener('input', debounce(fetchProducts, 300));
  document.getElementById('location-filter').addEventListener('input', debounce(fetchProducts, 300));
  document.getElementById('price-filter').addEventListener('change', fetchProducts);

  // Crop select change for chart
  const cropSelect = document.getElementById('history-crop-select');
  if (cropSelect) {
    cropSelect.addEventListener('change', (e) => {
      state.selectedHistoryCrop = e.target.value;
      initPriceChart();
    });
  }

  // Interval tabs click handlers
  document.querySelectorAll('.btn-interval').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.btn-interval').forEach(b => {
        b.classList.remove('active');
        b.style.color = 'var(--text-secondary)';
      });
      e.target.classList.add('active');
      e.target.style.color = 'var(--accent)';
      state.selectedHistoryInterval = e.target.getAttribute('data-interval');
      initPriceChart();
    });
  });

  // Add Balance Wallet form
  document.getElementById('balance-form').addEventListener('submit', handleAddBalance);

  // Chat Support Client Input
  document.getElementById('chat-send-btn').addEventListener('click', sendChatMessage);
  document.getElementById('chat-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendChatMessage();
  });

  // Profile forms and checkout form listeners
  const farmForm = document.getElementById('farm-address-form');
  if (farmForm) farmForm.addEventListener('submit', saveFarmerAddress);

  const buyerForm = document.getElementById('buyer-address-form');
  if (buyerForm) buyerForm.addEventListener('submit', saveBuyerAddress);

  const checkoutForm = document.getElementById('checkout-address-form');
  if (checkoutForm) checkoutForm.addEventListener('submit', submitOrderCheckout);
}

// Update UI headers based on Auth state
function updateAuthUI() {
  const profileSection = document.getElementById('auth-profile-section');
  const actionButtons = document.getElementById('auth-action-buttons');
  const sellTab = document.getElementById('nav-sell-tab');
  const dashboardTab = document.getElementById('nav-dashboard-tab');

  if (state.token && state.user) {
    // Logged in
    actionButtons.style.display = 'none';
    profileSection.style.display = 'flex';
    document.getElementById('user-profile-name').innerText = state.user.name;
    
    const roleKey = `role-${state.user.role.toLowerCase()}`;
    const translatedRole = translations[state.language][roleKey] || state.user.role.toUpperCase();
    document.getElementById('user-profile-role').innerText = translatedRole;
    
    document.getElementById('user-profile-balance').innerText = `₹${Number(state.user.balance).toLocaleString()}`;
    
    dashboardTab.style.display = 'block';

    // Farmer and admin can see Sell tab
    if (state.user.role === 'farmer' || state.user.role === 'admin') {
      sellTab.style.display = 'block';
    } else {
      sellTab.style.display = 'none';
    }
  } else {
    // Logged out
    actionButtons.style.display = 'flex';
    profileSection.style.display = 'none';
    sellTab.style.display = 'none';
    dashboardTab.style.display = 'none';
    
    // Clear dashboards
    if (window.location.hash === '#dashboard' || window.location.hash === '#sell') {
      window.location.hash = '#home';
    }
  }
}

// --- API OPERATIONS ---

// User Profile synchronization
async function syncUserProfile() {
  if (!state.token) return;
  try {
    const res = await fetch(`${API_BASE}/api/auth/profile`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    if (res.ok) {
      const data = await res.json();
      state.user = data;
      localStorage.setItem('user', JSON.stringify(data));
      updateAuthUI();
    }
  } catch (err) {
    console.error('Error syncing profile:', err);
  }
}

// Authentication Forms Handlers
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (res.ok) {
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      showNotification('Success', 'Welcome back to Smart Agro Connect!', 'success');
      closeModal('login-modal');
      updateAuthUI();
      document.getElementById('login-form').reset();
      
      // Auto redirect to dashboard
      window.location.hash = '#dashboard';
    } else {
      showNotification('Error', data.message || 'Login failed', 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Connection error, please try again later', 'danger');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const role = document.getElementById('reg-role').value;

  try {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role })
    });
    const data = await res.json();

    if (res.ok) {
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      showNotification('Success', 'Registration successful! Profile initialized.', 'success');
      closeModal('register-modal');
      updateAuthUI();
      document.getElementById('register-form').reset();
      
      window.location.hash = '#dashboard';
    } else {
      showNotification('Error', data.message || 'Registration failed', 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Connection error', 'danger');
  }
}

async function handleForgotPassword(e) {
  e.preventDefault();
  const email = document.getElementById('forgot-email').value;
  const newPassword = document.getElementById('forgot-password').value;

  try {
    const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, newPassword })
    });
    const data = await res.json();

    if (res.ok) {
      showNotification('Success', data.message, 'success');
      closeModal('forgot-modal');
      document.getElementById('forgot-form').reset();
      openModal('login-modal');
    } else {
      showNotification('Error', data.message || 'Password reset failed', 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Connection error', 'danger');
  }
}

function handleLogout() {
  state.token = null;
  state.user = null;
  state.cart = [];
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  showNotification('Logged Out', 'You have been successfully logged out', 'info');
  updateAuthUI();
  updateCartBadge();
  window.location.hash = '#home';
}

// Live crop market prices retrieval
async function fetchMarketPrices() {
  try {
    const res = await fetch(`${API_BASE}/api/market`);
    if (res.ok) {
      const data = await res.json();
      state.marketPrices = data;
      renderPriceCards(data);
      renderTicker(data);
      renderGainersLosers(data);
    }
  } catch (err) {
    console.error('Error fetching market prices:', err);
  }
}

function renderTicker(prices) {
  const ticker = document.getElementById('commodity-ticker');
  if (!ticker) return;

  let tickerHTML = '';
  // Repeat prices list to populate sufficient horizontal overflow width for standard screens
  const items = [...prices, ...prices, ...prices];
  items.forEach(crop => {
    const pctChange = crop.previousPrice ? ((crop.currentPrice - crop.previousPrice) / crop.previousPrice * 100).toFixed(2) : '0.00';
    const trendIcon = crop.trend === 'up' ? '▲' : crop.trend === 'down' ? '▼' : '■';
    const trendColor = crop.trend === 'up' ? '#10b981' : crop.trend === 'down' ? '#ef4444' : 'var(--text-secondary)';
    
    // Translate crop name
    const cropNameTranslated = translations[state.language][crop.cropName] || crop.cropName;

    tickerHTML += `
      <span class="ticker-item" style="margin-right: 3rem; display: inline-flex; align-items: center; gap: 0.3rem">
        <strong style="color:var(--text-primary)">${cropNameTranslated}:</strong>
        <span style="font-weight:700">₹${crop.currentPrice}</span>
        <span style="color:${trendColor}; font-weight:700; font-size:0.8rem">${trendIcon} ${pctChange}%</span>
      </span>
    `;
  });
  ticker.innerHTML = tickerHTML;
}

function renderGainersLosers(prices) {
  const gainersList = document.getElementById('top-gainers-list');
  const losersList = document.getElementById('top-losers-list');
  if (!gainersList || !losersList) return;

  const cropsWithChanges = prices.map(crop => {
    const pctChange = crop.previousPrice ? ((crop.currentPrice - crop.previousPrice) / crop.previousPrice * 100) : 0;
    return { ...crop, pctChange };
  });

  const sortedGainers = [...cropsWithChanges]
    .filter(c => c.pctChange > 0)
    .sort((a, b) => b.pctChange - a.pctChange)
    .slice(0, 4);

  const sortedLosers = [...cropsWithChanges]
    .filter(c => c.pctChange < 0)
    .sort((a, b) => a.pctChange - b.pctChange)
    .slice(0, 4);

  const noGainersMsg = translations[state.language]['no-gainers-currently'];
  const noLosersMsg = translations[state.language]['no-losers-currently'];

  if (sortedGainers.length === 0) {
    gainersList.innerHTML = `<li style="font-size:0.85rem; color:var(--text-secondary)">${noGainersMsg}</li>`;
  } else {
    gainersList.innerHTML = sortedGainers.map(c => {
      const cropName = translations[state.language][c.cropName] || c.cropName;
      return `
        <li style="display:flex; justify-content:space-between; align-items:center; font-size:0.9rem; padding: 0.2rem 0">
          <span style="font-weight:600; color:var(--text-primary)">${cropName}</span>
          <span style="color:#10b981; font-weight:700">₹${c.currentPrice} (+${c.pctChange.toFixed(2)}%)</span>
        </li>
      `;
    }).join('');
  }

  if (sortedLosers.length === 0) {
    losersList.innerHTML = `<li style="font-size:0.85rem; color:var(--text-secondary)">${noLosersMsg}</li>`;
  } else {
    losersList.innerHTML = sortedLosers.map(c => {
      const cropName = translations[state.language][c.cropName] || c.cropName;
      return `
        <li style="display:flex; justify-content:space-between; align-items:center; font-size:0.9rem; padding: 0.2rem 0">
          <span style="font-weight:600; color:var(--text-primary)">${cropName}</span>
          <span style="color:#ef4444; font-weight:700">₹${c.currentPrice} (${c.pctChange.toFixed(2)}%)</span>
        </li>
      `;
    }).join('');
  }
}

function renderPriceCards(prices) {
  const container = document.getElementById('price-cards-container');
  if (!container) return;

  container.innerHTML = '';
  prices.forEach(crop => {
    const trendIcon = crop.trend === 'up' ? 'fa-arrow-up' : crop.trend === 'down' ? 'fa-arrow-down' : 'fa-minus';
    const trendClass = crop.trend === 'up' ? 'trend-up' : crop.trend === 'down' ? 'trend-down' : 'trend-flat';
    
    const diff = crop.currentPrice - crop.previousPrice;
    const diffText = diff > 0 ? `+₹${diff}` : diff < 0 ? `-₹${Math.abs(diff)}` : translations[state.language]['flat'];
    const pctChange = crop.previousPrice ? ((crop.currentPrice - crop.previousPrice) / crop.previousPrice * 100).toFixed(2) : '0.00';
    const pctText = diff > 0 ? `+${pctChange}%` : diff < 0 ? `-${Math.abs(pctChange)}%` : '0.00%';

    // Translate crop name and labels
    const cropName = translations[state.language][crop.cropName] || crop.cropName;
    const trendText = translations[state.language][`status-${crop.trend}`] || crop.trend.toUpperCase();
    const prevText = translations[state.language]['prev-price'];
    const updatedLabel = translations[state.language]['updated-time'];
    const perQuintal = translations[state.language]['per-quintal'];

    const card = document.createElement('div');
    card.className = 'price-card glass-panel';
    card.innerHTML = `
      <div class="price-card-header">
        <span class="crop-name">${cropName}</span>
        <span class="trend-badge ${trendClass}">
          <i class="fas ${trendIcon}"></i> ${trendText}
        </span>
      </div>
      <div class="price-card-body">
        <div class="current-price">₹${crop.currentPrice} <span style="font-size:0.75rem; font-weight:normal; color:var(--text-secondary)">${perQuintal}</span></div>
        <div class="previous-price-info">${prevText}${crop.previousPrice} (${pctText})</div>
      </div>
      <div class="price-updated-time">
        ${updatedLabel}${new Date(crop.lastUpdated).toLocaleTimeString(state.language === 'ta' ? 'ta-IN' : 'en-US')}
      </div>
    `;
    container.appendChild(card);
  });
}

// Chart.js configurations for Crop Trends
async function initPriceChart() {
  const ctx = document.getElementById('price-trend-chart');
  if (!ctx) return;

  try {
    const res = await fetch(`${API_BASE}/api/market/history/${state.selectedHistoryCrop}?interval=${state.selectedHistoryInterval}`);
    if (!res.ok) return;
    const data = await res.json();

    const labels = data.map(d => d.label || d.month);
    const values = data.map(d => d.price);

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0,0,0,0.05)';

    if (state.charts.priceHistory) {
      state.charts.priceHistory.destroy();
    }

    state.charts.priceHistory = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: `${state.selectedHistoryCrop} Price Trend (${state.selectedHistoryInterval.toUpperCase()})`,
          data: values,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          fill: true,
          tension: 0.4,
          borderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor, font: { family: 'Inter' } } }
        },
        scales: {
          x: { grid: { color: gridColor }, ticks: { color: textColor } },
          y: { grid: { color: gridColor }, ticks: { color: textColor } }
        }
      }
    });
  } catch (err) {
    console.error('Error rendering chart:', err);
  }
}

// --- PRODUCT OPERATIONS ---

// Add crop product to marketplace
async function handleAddProduct(e) {
  e.preventDefault();
  const form = document.getElementById('sell-product-form');
  const formData = new FormData(form);

  try {
    const res = await fetch(`${API_BASE}/api/products`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${state.token}`
        // Do NOT set Content-Type header when uploading FormData! Multer needs boundary.
      },
      body: formData
    });
    const data = await res.json();

    if (res.ok) {
      showNotification('Listed!', 'Your crop product has been added to the marketplace.', 'success');
      form.reset();
      // Close modal
      closeModal('sell-modal');
      // Sync buyer/seller profile (in case balance updated etc.)
      syncUserProfile();
      // Reload listings
      fetchProducts();
      // Navigate to Buy section to see it
      window.location.hash = '#buy';
    } else {
      showNotification('Listing Error', data.message || 'Could not list product', 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Connection error', 'danger');
  }
}

// Get all listed products in Marketplace with filters
async function fetchProducts() {
  const search = document.getElementById('search-filter').value;
  const location = document.getElementById('location-filter').value;
  const maxPrice = document.getElementById('price-filter').value;

  let url = `${API_BASE}/api/products?`;
  if (search) url += `search=${encodeURIComponent(search)}&`;
  if (location) url += `location=${encodeURIComponent(location)}&`;
  if (maxPrice) url += `maxPrice=${maxPrice}`;

  try {
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      renderMarketplace(data);
    }
  } catch (err) {
    console.error('Error fetching products:', err);
  }
}

function renderMarketplace(products) {
  const grid = document.getElementById('marketplace-grid');
  if (!grid) return;

  grid.innerHTML = '';
  if (products.length === 0) {
    const placeholderMsg = translations[state.language]['no-products-placeholder'];
    grid.innerHTML = `<div class="result-placeholder" style="grid-column: 1/-1"><i class="fas fa-search result-placeholder-icon"></i><p>${placeholderMsg}</p></div>`;
    return;
  }

  products.forEach(p => {
    const card = document.createElement('div');
    card.className = 'product-card glass-panel';
    
    // Translate action buttons, tags and labels
    const loginToBuyText = translations[state.language]['login-to-buy'];
    const addToCartText = translations[state.language]['add-to-cart'];
    const deleteListingText = translations[state.language]['delete-listing'];
    const viewModeText = translations[state.language]['view-mode'];
    const inStockText = translations[state.language]['in-stock'];
    const outOfStockText = translations[state.language]['out-of-stock'];
    
    // Determine action buttons based on logged in role
    let actionHTML = '';
    if (!state.token) {
      actionHTML = `<button class="btn btn-outline" style="grid-column: 1/-1" onclick="openModal('login-modal')"><i class="fas fa-lock"></i> ${loginToBuyText}</button>`;
    } else if (state.user && state.user.role === 'buyer') {
      actionHTML = `
        <button class="btn btn-primary" style="grid-column: 1/-1" onclick="addProductToCart('${p._id || p.id}', '${p.name.replace(/'/g, "\\'")}', ${p.price}, ${p.quantity})">
          <i class="fas fa-shopping-cart"></i> ${addToCartText}
        </button>
      `;
    } else if (state.user && state.user.role === 'farmer' && p.sellerId === state.user.id) {
      actionHTML = `
        <button class="btn btn-outline" style="grid-column: 1/-1; border-color: #ef4444; color: #ef4444" onclick="deleteProductListing('${p._id || p.id}')">
          <i class="fas fa-trash"></i> ${deleteListingText}
        </button>
      `;
    } else {
      actionHTML = `<button class="btn btn-outline" style="grid-column: 1/-1" disabled><i class="fas fa-shopping-bag"></i> ${viewModeText}</button>`;
    }

    const cropName = translations[state.language][p.name] || p.name;
    const location = translations[state.language][p.location] || p.location;
    const farmerLabel = translations[state.language]['farmer-label'];
    const contactLabel = translations[state.language]['contact-label'];
    const perKg = translations[state.language]['per-kg'];
    const qtyLabel = translations[state.language]['qty-label'];
    const kgLabel = translations[state.language]['kg'];

    card.innerHTML = `
      <div class="product-card-img-wrapper">
        <img class="product-card-img" src="${p.image || '/uploads/default-crop.jpg'}" onerror="this.src='/uploads/default-crop.jpg'" alt="${cropName}">
        <span class="product-card-badge">${p.quantity > 0 ? inStockText : outOfStockText}</span>
      </div>
      <div class="product-card-body">
        <h3 class="product-title">${cropName}</h3>
        <p class="product-location"><i class="fas fa-map-marker-alt"></i> ${location}</p>
        <p class="product-seller-info">${farmerLabel} <strong>${p.sellerName}</strong><br>${contactLabel} ${p.contact}</p>
        <div class="product-price-info">
          <div class="product-price">₹${p.price}<span style="font-size:0.75rem; font-weight:normal; color:var(--text-secondary)">${perKg}</span></div>
          <div class="product-stock">${qtyLabel} ${p.quantity} ${kgLabel}</div>
        </div>
        <div class="product-card-actions">
          ${actionHTML}
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Delete crop listing from market
async function deleteProductListing(productId) {
  if (!confirm('Are you sure you want to remove this listing?')) return;
  try {
    const res = await fetch(`${API_BASE}/api/products/${productId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const data = await res.json();
    if (res.ok) {
      showNotification('Success', data.message, 'success');
      fetchProducts();
    } else {
      showNotification('Error', data.message, 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Connection failed', 'danger');
  }
}

// --- CART & CHECKOUT OPERATIONS ---

function addProductToCart(productId, name, price, stock) {
  const existing = state.cart.find(item => item.productId === productId);
  if (existing) {
    if (existing.quantity >= stock) {
      showNotification('Stock Limit', 'Cannot add more than available crop stock.', 'warning');
      return;
    }
    existing.quantity += 1;
  } else {
    state.cart.push({ productId, name, price, quantity: 1, stock });
  }

  showNotification('Added!', `${name} added to your cart.`, 'success');
  updateCartBadge();
  renderCartDrawer();
}

function updateCartBadge() {
  const badge = document.getElementById('cart-badge-count');
  const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  if (totalItems > 0) {
    badge.innerText = totalItems;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

function renderCartDrawer() {
  const list = document.getElementById('cart-items-list');
  const totalAmountEl = document.getElementById('cart-total-amount');
  
  if (!list) return;

  list.innerHTML = '';
  let total = 0;

  if (state.cart.length === 0) {
    list.innerHTML = `<p style="text-align:center; color:var(--text-secondary); margin-top:2rem">Your cart is empty.</p>`;
    totalAmountEl.innerText = '₹0';
    return;
  }

  state.cart.forEach((item, index) => {
    const rowCost = item.price * item.quantity;
    total += rowCost;

    const row = document.createElement('div');
    row.style = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; border-bottom:1px solid var(--border-color); padding-bottom:0.5rem';
    row.innerHTML = `
      <div>
        <h4 style="font-size:0.95rem">${item.name}</h4>
        <p style="font-size:0.8rem; color:var(--text-secondary)">₹${item.price}/kg × ${item.quantity}</p>
      </div>
      <div style="display:flex; align-items:center; gap:0.5rem">
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; border-radius:4px" onclick="adjustCartQty(${index}, -1)">-</button>
        <span style="font-weight:600">${item.quantity} kg</span>
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; border-radius:4px" onclick="adjustCartQty(${index}, 1)">+</button>
      </div>
    `;
    list.appendChild(row);
  });

  totalAmountEl.innerText = `₹${total.toLocaleString()}`;
}

function adjustCartQty(index, dir) {
  const item = state.cart[index];
  if (dir === 1) {
    if (item.quantity >= item.stock) {
      showNotification('Limit reached', 'No more stock available', 'warning');
      return;
    }
    item.quantity += 1;
  } else {
    item.quantity -= 1;
    if (item.quantity <= 0) {
      state.cart.splice(index, 1);
    }
  }
  updateCartBadge();
  renderCartDrawer();
}

// Checkout Orders - Trigger Checkout Address Modal first
async function handleCheckout() {
  if (state.cart.length === 0) {
    showNotification('Empty Cart', 'Please add products before checking out.', 'warning');
    return;
  }

  closeModal('cart-modal');
  openModal('checkout-address-modal');
  
  if (state.user) {
    document.getElementById('checkout-buyer-name').value = state.user.name || '';
    document.getElementById('checkout-buyer-mobile').value = state.user.mobile || '';
    document.getElementById('checkout-buyer-street').value = state.user.addressStreet || '';
    document.getElementById('checkout-buyer-city').value = state.user.addressCity || '';
    document.getElementById('checkout-buyer-district').value = state.user.addressDistrict || '';
    document.getElementById('checkout-buyer-state').value = state.user.addressState || '';
    document.getElementById('checkout-buyer-pincode').value = state.user.addressPincode || '';
  }
}

// Final Submit Order Checkout posting
async function submitOrderCheckout(e) {
  e.preventDefault();
  
  if (state.cart.length === 0) {
    showNotification('Empty Cart', 'Please add products before checking out.', 'warning');
    return;
  }

  const buyerName = document.getElementById('checkout-buyer-name').value;
  const buyerMobile = document.getElementById('checkout-buyer-mobile').value;
  const buyerStreet = document.getElementById('checkout-buyer-street').value;
  const buyerCity = document.getElementById('checkout-buyer-city').value;
  const buyerDistrict = document.getElementById('checkout-buyer-district').value;
  const buyerState = document.getElementById('checkout-buyer-state').value;
  const buyerPincode = document.getElementById('checkout-buyer-pincode').value;

  let successCount = 0;
  for (const item of state.cart) {
    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${state.token}`
        },
        body: JSON.stringify({
          productId: item.productId,
          quantity: item.quantity,
          buyerName,
          buyerMobile,
          buyerStreet,
          buyerCity,
          buyerDistrict,
          buyerState,
          buyerPincode
        })
      });
      const data = await res.json();
      
      if (res.ok) {
        successCount++;
        state.user.balance = data.updatedBalance;
        localStorage.setItem('user', JSON.stringify(state.user));
      } else {
        showNotification('Order Failed', `${item.name}: ${data.message}`, 'danger');
      }
    } catch (err) {
      showNotification('Error', 'Connection checkout error', 'danger');
    }
  }

  if (successCount === state.cart.length) {
    showNotification('Completed!', 'All orders successfully placed!', 'success');
    state.cart = [];
    updateCartBadge();
    closeModal('checkout-address-modal');
    updateAuthUI();
    fetchProducts();
    window.location.hash = '#dashboard';
  } else if (successCount > 0) {
    showNotification('Partial Success', 'Some items could not be purchased.', 'warning');
    state.cart = state.cart.slice(successCount);
    updateCartBadge();
    closeModal('checkout-address-modal');
    renderCartDrawer();
    fetchProducts();
    window.location.hash = '#dashboard';
  }
}

// Wallet Top-up Handler
async function handleAddBalance(e) {
  e.preventDefault();
  const amount = document.getElementById('topup-amount').value;
  try {
    const res = await fetch(`${API_BASE}/api/auth/add-balance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
      },
      body: JSON.stringify({ amount })
    });
    const data = await res.json();

    if (res.ok) {
      showNotification('Wallet Loaded', `Successfully deposited ₹${amount}!`, 'success');
      state.user.balance = data.balance;
      localStorage.setItem('user', JSON.stringify(state.user));
      closeModal('balance-modal');
      document.getElementById('balance-form').reset();
      updateAuthUI();
      // Reload stats
      loadDashboardData();
    } else {
      showNotification('Error', data.message, 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Wallet deposit failed', 'danger');
  }
}



// --- DASHBOARD AND ANALYTICS DATA LOADING ---

async function loadDashboardData() {
  if (!state.token || !state.user) return;

  const role = state.user.role;
  const farmerSec = document.getElementById('dashboard-farmer-section');
  const buyerSec = document.getElementById('dashboard-buyer-section');
  const adminSec = document.getElementById('dashboard-admin-section');

  // Hide all roles dashboard layouts
  farmerSec.style.display = 'none';
  buyerSec.style.display = 'none';
  adminSec.style.display = 'none';

  // Ensure fresh profile sync to update balance representation
  await syncUserProfile();

  if (role === 'farmer') {
    farmerSec.style.display = 'block';
    await loadFarmerDashboard();
  } else if (role === 'buyer') {
    buyerSec.style.display = 'block';
    await loadBuyerDashboard();
  } else if (role === 'admin') {
    adminSec.style.display = 'block';
    await loadAdminDashboard();
  }
}

// Farmer Dashboard Logic
async function loadFarmerDashboard() {
  try {
    // 1. Fetch statistics
    const statsRes = await fetch(`${API_BASE}/api/orders/farmer-stats`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    if (!statsRes.ok) return;
    const stats = await statsRes.json();

    // Render Stats cards
    document.getElementById('farm-total-sales').innerText = stats.totalSales;
    document.getElementById('farm-revenue').innerText = `₹${Number(stats.revenue).toLocaleString()}`;
    document.getElementById('farm-pending').innerText = stats.pendingOrders;
    document.getElementById('farm-completed').innerText = stats.completedOrders;

    // Prefill Farmer profile address form
    if (state.user) {
      document.getElementById('profile-farm-name').value = state.user.farmName || '';
      document.getElementById('profile-farm-mobile').value = state.user.mobile || '';
      document.getElementById('profile-farm-street').value = state.user.addressStreet || '';
      document.getElementById('profile-farm-city').value = state.user.addressCity || '';
      document.getElementById('profile-farm-district').value = state.user.addressDistrict || '';
      document.getElementById('profile-farm-state').value = state.user.addressState || '';
      document.getElementById('profile-farm-pincode').value = state.user.addressPincode || '';
    }

    // 2. Fetch sales lists
    const ordersRes = await fetch(`${API_BASE}/api/orders/farmer`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const orders = await ordersRes.json();
    renderFarmerSalesTable(orders);

    // 3. Render Sales Analytics Graphs (Chart.js)
    renderFarmerCharts(stats);

  } catch (err) {
    console.error('Error loading farmer dashboard:', err);
  }
}

function renderFarmerSalesTable(orders) {
  const tbody = document.getElementById('farmer-sales-tbody');
  if (!tbody) return;

  tbody.innerHTML = '';
  if (orders.length === 0) {
    const noOrdersMsg = translations[state.language]['no-incoming-orders'];
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-secondary)">${noOrdersMsg}</td></tr>`;
    return;
  }

  orders.forEach(order => {
    const statusClass = order.status === 'Pending' ? 'status-pending' : order.status === 'Shipped' ? 'status-shipped' : order.status === 'Delivered' ? 'status-delivered' : 'status-cancelled';
    
    // Translate order status text and button controls
    const translatedStatus = translations[state.language][`status-${order.status.toLowerCase()}`] || order.status;
    const shipBtn = translations[state.language]['action-ship'];
    const cancelBtn = translations[state.language]['action-cancel'];
    const deliverBtn = translations[state.language]['action-deliver'];
    const noActionsLabel = translations[state.language]['action-no-actions'];
    const kgLabel = translations[state.language]['kg'];

    // Status Action controls for the 7 stages
    let actionsHTML = '';
    if (order.status === 'Pending') {
      const btnText = translations[state.language]['action-accept'] || 'Accept';
      actionsHTML = `
        <button class="btn btn-primary" style="padding:0.2rem 0.5rem; font-size:0.75rem; box-shadow:none" onclick="updateOrderStatus('${order._id || order.id}', 'Accepted')">${btnText}</button>
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:#ef4444; color:#ef4444" onclick="updateOrderStatus('${order._id || order.id}', 'Cancelled')">${cancelBtn}</button>
      `;
    } else if (order.status === 'Accepted') {
      const btnText = translations[state.language]['action-process'] || 'Process';
      actionsHTML = `
        <button class="btn btn-primary" style="padding:0.2rem 0.5rem; font-size:0.75rem; box-shadow:none" onclick="updateOrderStatus('${order._id || order.id}', 'Processing')">${btnText}</button>
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:#ef4444; color:#ef4444" onclick="updateOrderStatus('${order._id || order.id}', 'Cancelled')">${cancelBtn}</button>
      `;
    } else if (order.status === 'Processing') {
      const btnText = translations[state.language]['action-ship'] || 'Ship';
      actionsHTML = `
        <button class="btn btn-primary" style="padding:0.2rem 0.5rem; font-size:0.75rem; box-shadow:none" onclick="updateOrderStatus('${order._id || order.id}', 'Shipped')">${btnText}</button>
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:#ef4444; color:#ef4444" onclick="updateOrderStatus('${order._id || order.id}', 'Cancelled')">${cancelBtn}</button>
      `;
    } else if (order.status === 'Shipped') {
      const btnText = translations[state.language]['action-out-for-delivery'] || 'Out for Delivery';
      actionsHTML = `
        <button class="btn btn-primary" style="padding:0.2rem 0.5rem; font-size:0.75rem; box-shadow:none" onclick="updateOrderStatus('${order._id || order.id}', 'Out for Delivery')">${btnText}</button>
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:#ef4444; color:#ef4444" onclick="updateOrderStatus('${order._id || order.id}', 'Cancelled')">${cancelBtn}</button>
      `;
    } else if (order.status === 'Out for Delivery') {
      const btnText = translations[state.language]['action-deliver'] || 'Deliver';
      actionsHTML = `
        <button class="btn btn-primary" style="padding:0.2rem 0.5rem; font-size:0.75rem; box-shadow:none" onclick="updateOrderStatus('${order._id || order.id}', 'Delivered')">${btnText}</button>
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:#ef4444; color:#ef4444" onclick="updateOrderStatus('${order._id || order.id}', 'Cancelled')">${cancelBtn}</button>
      `;
    } else {
      actionsHTML = `<span style="font-size:0.8rem; color:var(--text-secondary)">${noActionsLabel}</span>`;
    }

    const cropName = translations[state.language][order.productName] || order.productName;
    const viewAddressBtnText = translations[state.language]['btn-view-address'] || 'Delivery Info';
    const addressHTML = `
      <div style="margin-top: 0.3rem">
        <button class="btn btn-outline" style="padding:0.15rem 0.4rem; font-size:0.7rem; border-radius:4px" onclick="viewAddressDetails('${order.buyerName.replace(/'/g, "\\'")}', '${order.buyerMobile}', '${order.buyerStreet.replace(/'/g, "\\'")}', '${order.buyerCity.replace(/'/g, "\\'")}', '${order.buyerDistrict.replace(/'/g, "\\'")}', '${order.buyerState.replace(/'/g, "\\'")}', '${order.buyerPincode}', 'buyer')">
          <i class="fas fa-map-marker-alt"></i> ${viewAddressBtnText}
        </button>
      </div>
    `;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${(order._id || order.id).substring(0, 6)}</strong></td>
      <td>${cropName}</td>
      <td>${order.quantity} ${kgLabel}</td>
      <td>₹${order.totalPrice.toLocaleString()}</td>
      <td>
        <div>${order.buyerName}</div>
        ${addressHTML}
      </td>
      <td><span class="badge-status ${statusClass}">${translatedStatus}</span></td>
      <td><div style="display:flex; gap:0.3rem">${actionsHTML}</div></td>
    `;
    tbody.appendChild(tr);
  });
}

async function updateOrderStatus(orderId, nextStatus) {
  try {
    const res = await fetch(`${API_BASE}/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
      },
      body: JSON.stringify({ status: nextStatus })
    });
    if (res.ok) {
      showNotification('Success', `Order status updated to ${nextStatus}`, 'success');
      loadDashboardData();
    } else {
      const data = await res.json();
      showNotification('Error', data.message, 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Update status failed', 'danger');
  }
}

// Buyer Dashboard Logic
async function loadBuyerDashboard() {
  try {
    // 1. Fetch stats
    const statsRes = await fetch(`${API_BASE}/api/orders/buyer-stats`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const stats = await statsRes.json();

    document.getElementById('buyer-total-orders').innerText = stats.totalOrders;
    document.getElementById('buyer-total-spent').innerText = `₹${Number(stats.totalSpent).toLocaleString()}`;
    document.getElementById('buyer-active-deliveries').innerText = stats.activeDeliveries;

    // Prefill Buyer default delivery profile form
    if (state.user) {
      document.getElementById('profile-buyer-name').value = state.user.name || '';
      document.getElementById('profile-buyer-mobile').value = state.user.mobile || '';
      document.getElementById('profile-buyer-street').value = state.user.addressStreet || '';
      document.getElementById('profile-buyer-city').value = state.user.addressCity || '';
      document.getElementById('profile-buyer-district').value = state.user.addressDistrict || '';
      document.getElementById('profile-buyer-state').value = state.user.addressState || '';
      document.getElementById('profile-buyer-pincode').value = state.user.addressPincode || '';
    }

    // 2. Fetch history
    const historyRes = await fetch(`${API_BASE}/api/orders/buyer`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const orders = await historyRes.json();
    renderBuyerOrdersTable(orders);

  } catch (err) {
    console.error('Error loading buyer dashboard:', err);
  }
}

function renderBuyerOrdersTable(orders) {
  const tbody = document.getElementById('buyer-orders-tbody');
  if (!tbody) return;

  tbody.innerHTML = '';
  if (orders.length === 0) {
    const noHistoryMsg = translations[state.language]['no-purchases-history'];
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-secondary)">${noHistoryMsg}</td></tr>`;
    return;
  }

  orders.forEach(order => {
    const statusClass = order.status === 'Pending' ? 'status-pending' : ['Accepted', 'Processing', 'Shipped', 'Out for Delivery'].includes(order.status) ? 'status-shipped' : order.status === 'Delivered' ? 'status-delivered' : 'status-cancelled';
    
    // Translate status & buttons
    const translatedStatus = translations[state.language][`status-${order.status.toLowerCase()}`] || order.status;
    const cancelOrderBtn = translations[state.language]['action-cancel-order'] || 'Cancel Order';
    const trackBtnText = translations[state.language]['btn-track-order'] || 'Track Order';
    const receiptBtnText = translations[state.language]['btn-download-receipt'] || 'Receipt';
    const kgLabel = translations[state.language]['kg'];

    let actionHTML = `
      <div style="display:flex; gap:0.3rem; flex-wrap:wrap">
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size:0.75rem" onclick="downloadOrderReceipt('${order._id || order.id}')">
          <i class="fas fa-file-invoice-dollar"></i> ${receiptBtnText}
        </button>
        <button class="btn btn-primary" style="padding:0.2rem 0.5rem; font-size:0.75rem; box-shadow:none" onclick="viewOrderTracking('${order._id || order.id}')">
          <i class="fas fa-route"></i> ${trackBtnText}
        </button>
    `;
    if (order.status === 'Pending') {
      actionHTML += `
        <button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:#ef4444; color:#ef4444" onclick="updateOrderStatus('${order._id || order.id}', 'Cancelled')">
          <i class="fas fa-times-circle"></i> ${cancelOrderBtn}
        </button>
      `;
    }
    actionHTML += `</div>`;

    const cropName = translations[state.language][order.productName] || order.productName;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${(order._id || order.id).substring(0, 6)}</strong></td>
      <td>${cropName}</td>
      <td>${order.quantity} ${kgLabel}</td>
      <td>₹${order.totalPrice.toLocaleString()}</td>
      <td>${order.sellerName}</td>
      <td><span class="badge-status ${statusClass}">${translatedStatus}</span></td>
      <td>${actionHTML}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Admin Dashboard Logic
async function loadAdminDashboard() {
  try {
    // 1. Fetch Users
    const usersRes = await fetch(`${API_BASE}/api/auth/users`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const users = await usersRes.json();
    
    // Render Users Table
    const usersTbody = document.getElementById('admin-users-tbody');
    if (usersTbody) {
      usersTbody.innerHTML = '';
      users.forEach(u => {
        const translatedRole = translations[state.language][`role-${u.role.toLowerCase()}`] || u.role.toUpperCase();
        usersTbody.innerHTML += `
          <tr>
            <td><strong>#${u.id.substring(0, 5)}</strong></td>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td><span class="badge-status ${u.role === 'admin' ? 'status-delivered' : u.role === 'farmer' ? 'status-pending' : 'status-shipped'}">${translatedRole}</span></td>
            <td>₹${u.balance.toLocaleString()}</td>
            <td>${new Date(u.createdAt).toLocaleDateString(state.language === 'ta' ? 'ta-IN' : 'en-US')}</td>
          </tr>
        `;
      });
    }

    // 2. Fetch all products (to manage listings)
    const prodRes = await fetch(`${API_BASE}/api/products`);
    const products = await prodRes.json();
    const prodTbody = document.getElementById('admin-products-tbody');
    const removeLabel = translations[state.language]['action-remove'];
    const kgLabel = translations[state.language]['kg'];

    if (prodTbody) {
      prodTbody.innerHTML = '';
      products.forEach(p => {
        const cropName = translations[state.language][p.name] || p.name;
        const location = translations[state.language][p.location] || p.location;
        prodTbody.innerHTML += `
          <tr>
            <td><img src="${p.image}" style="width:40px; height:40px; object-fit:cover; border-radius:4px" onerror="this.src='/uploads/default-crop.jpg'"></td>
            <td>${cropName}</td>
            <td>₹${p.price}/kg</td>
            <td>${p.quantity} ${kgLabel}</td>
            <td>${location}</td>
            <td>${p.sellerName}</td>
            <td><button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:#ef4444; color:#ef4444" onclick="deleteProductListing('${p._id || p.id}')">${removeLabel}</button></td>
          </tr>
        `;
      });
    }



    // 4. Download admin PDF report logic
    document.getElementById('btn-download-pdf').onclick = () => {
      window.print(); // Easy and built-in PDF generating tool!
    };

  } catch (err) {
    console.error('Error loading admin panel:', err);
  }
}



// Chart.js renderers
function renderFarmerCharts(stats) {
  const barCtx = document.getElementById('revenue-chart');
  const pieCtx = document.getElementById('sales-distribution-chart');
  
  if (!barCtx || !pieCtx) return;

  const months = Object.keys(stats.monthlySales || {});
  const revenues = Object.values(stats.monthlySales || {});
  
  const crops = Object.keys(stats.cropSales || {});
  const quantities = Object.values(stats.cropSales || {});

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0,0,0,0.05)';

  // Re-instantiate
  if (state.charts.salesMonthly) state.charts.salesMonthly.destroy();
  if (state.charts.cropDistribution) state.charts.cropDistribution.destroy();

  // Monthly Revenue Chart
  state.charts.salesMonthly = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels: months.length ? months : ['No Sales'],
      datasets: [{
        label: 'Monthly Revenue (₹)',
        data: revenues.length ? revenues : [0],
        backgroundColor: '#10b981',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: textColor } } },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });

  // Crop Sales Pie Chart
  state.charts.cropDistribution = new Chart(pieCtx, {
    type: 'doughnut',
    data: {
      labels: crops.length ? crops : ['None'],
      datasets: [{
        data: quantities.length ? quantities : [1],
        backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'],
        borderWidth: isDark ? 2 : 1,
        borderColor: isDark ? '#121e1a' : '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: textColor, font: { size: 11 } }
        }
      }
    }
  });
}

function recreateCharts() {
  if (window.location.hash === '#prices') {
    initPriceChart();
  } else if (window.location.hash === '#dashboard' && state.user && state.user.role === 'farmer') {
    loadDashboardData();
  }
}

// --- WEATHER WIDGET SIMULATION ---

async function updateMockWeather(city) {
  // Simple realistic fluctuations based on hours
  const hours = new Date().getHours();
  const tempBase = hours > 8 && hours < 18 ? 32 : 24;
  const temp = Math.round(tempBase + (Math.random() * 4 - 2));
  const humidity = Math.round(60 + (Math.random() * 20 - 10));
  const winds = Math.round(8 + (Math.random() * 6 - 3));

  const weatherCard = document.getElementById('weather-widget-details');
  if (weatherCard) {
    // Translate labels
    const humidityLabel = translations[state.language]['Humidity:'] || "Humidity:";
    const windLabel = translations[state.language]['Wind:'] || "Wind:";
    const kmhLabel = translations[state.language]['km/h'] || "km/h";
    const cityTranslated = translations[state.language][city] || city;

    weatherCard.innerHTML = `
      <div style="font-size: 1.8rem; font-weight:800; color:var(--accent)">${temp}°C</div>
      <div style="font-weight:600; font-size:0.9rem">${cityTranslated}</div>
      <div style="font-size:0.8rem; color:var(--text-secondary); margin-top:0.4rem">
        ${humidityLabel} ${humidity}% <br> ${windLabel} ${winds} ${kmhLabel}
      </div>
    `;
  }
}

// --- SUPPORT CHAT BOT CLIENT ---

function sendChatMessage() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;

  // Render User Message
  appendChatMessage(text, 'user');
  input.value = '';

  // Simulate Bot Thinking
  setTimeout(() => {
    let reply = "";
    const msg = text.toLowerCase();
    
    // Choose replies based on active language
    if (state.language === 'ta') {
      reply = "வணக்கம்! நான் உங்கள் ஸ்மார்ட் அக்ரோ உதவியாளர். இன்று உங்களுக்கு நான் எவ்வாறு உதவ முடியும்?";
      if (msg.includes('விலை') || msg.includes('சந்தை') || msg.includes('price') || msg.includes('market')) {
        reply = "சந்தை விலைகளை 'சந்தை விலைகள்' தாவலின் கீழ் காணலாம். தற்போதைய சந்தை தேவைகளின் அடிப்படையில் விலைகள் மாறும்.";
      } else if (msg.includes('நோய்') || msg.includes('இலை') || msg.includes('disease') || msg.includes('leaf')) {
        reply = "இலை நோய் கண்டறிதல் தொகுதி இந்த பதிப்பில் நீக்கப்பட்டுள்ளது. உதவிக்கு பிராந்திய வேளாண் விரிவாக்க அலுவலகங்களை தொடர்பு கொள்ளவும்.";
      } else if (msg.includes('விற்க') || msg.includes('விளம்பரம்') || msg.includes('sell') || msg.includes('product')) {
        reply = "நீங்கள் விவசாயியாக பதிவு செய்திருந்தால், 'பொருட்கள் விற்க' தாவலைப் பயன்படுத்தி விளம்பரம் செய்யலாம். அளவு, விலை மற்றும் இருப்பிடத்தை உள்ளிடவும்!";
      } else if (msg.includes('வாங்க') || msg.includes('வண்டி') || msg.includes('buy') || msg.includes('cart')) {
        reply = "வாங்குபவர்கள் 'பொருட்கள் வாங்க' பிரிவில் பயிர்களைப் பார்த்து, அவற்றை வண்டியில் சேர்த்து, நேரடியாக ஆர்டர் செய்யலாம். கட்டுப்பாட்டு பலகையில் பணப்பை இருப்பை ஏற்றிக் கொள்ளலாம்.";
      } else if (msg.includes('பணப்பை') || msg.includes('இருப்பு') || msg.includes('பணம்') || msg.includes('wallet') || msg.includes('balance') || msg.includes('money')) {
        reply = "கட்டுப்பாட்டு பலகையில் 'சிமுலேட்டட் பணப்பை' என்ற பொத்தானை கிளிக் செய்வதன் மூலம் பணப்பையில் நிதியைச் சேர்க்கலாம்.";
      } else if (msg.includes('வணக்கம்') || msg.includes('ஹலோ') || msg.includes('hello') || msg.includes('hi') || msg.includes('hey')) {
        reply = "வணக்கம்! ஸ்மார்ட் அக்ரோ ஆதரவிற்கு உங்களை வரவேற்கிறோம். பயிர் பட்டியல்கள், வானிலை புதுப்பிப்புகள் அல்லது சந்தை போக்குகள் பற்றி என்னிடம் கேளுங்கள்!";
      }
    } else {
      reply = "Hello! I am your Smart Agro assistant. How can I help you today?";
      if (msg.includes('price') || msg.includes('market')) {
        reply = "You can view live crop prices under the 'Market Prices' tab. Prices fluctuate dynamically based on current market demands.";
      } else if (msg.includes('disease') || msg.includes('leaf')) {
        reply = "The plant leaf disease diagnostic module has been removed from this version of Smart Agro Connect. Please contact regional agricultural extension offices for crop pathology assistance.";
      } else if (msg.includes('sell') || msg.includes('product')) {
        reply = "If you are registered as a Farmer, you can add listings using the 'Sell Products' tab. Make sure to input quantity in kilograms, price, and location!";
      } else if (msg.includes('buy') || msg.includes('cart')) {
        reply = "Buyers can browse current listed crops in the 'Buy Products' section, add products to their shopping cart, and place orders directly. You will need simulated wallet funds, which you can top-up on the dashboard.";
      } else if (msg.includes('wallet') || msg.includes('balance') || msg.includes('money')) {
        reply = "You can add simulated currency to your wallet under the Dashboard by clicking on the 'Add Funds' button.";
      } else if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey')) {
        reply = "Hi there! Welcome to Smart Agro Connect chat support. Ask me about crop listings, weather updates, or market trends!";
      }
    }
    
    appendChatMessage(reply, 'bot');
  }, 600);
}

function appendChatMessage(text, sender) {
  const container = document.getElementById('chat-messages-container');
  if (!container) return;

  const msgDiv = document.createElement('div');
  msgDiv.className = `chat-msg chat-msg-${sender}`;
  msgDiv.innerText = text;
  container.appendChild(msgDiv);
  
  // Auto scroll down
  container.scrollTop = container.scrollHeight;
}

// --- CORE UTILITY HELPERS ---

// Open Modal popups
function openModal(modalId) {
  const overlay = document.getElementById('modal-overlay');
  const modal = document.getElementById(modalId);
  
  // Hide all modals content first
  document.querySelectorAll('.modal-content').forEach(c => c.style.display = 'none');
  
  overlay.classList.add('active');
  modal.style.display = 'block';
}

function closeModal(modalId) {
  const overlay = document.getElementById('modal-overlay');
  overlay.classList.remove('active');
}

// Notifications Popup Banner
function showNotification(title, message, type = 'success') {
  // If we have translations for common notification messages, map them dynamically
  const lang = state.language || 'en';
  let transTitle = translations[lang][title] || title;
  let transMessage = translations[lang][message] || message;
  
  // Handle template matches
  if (lang === 'ta') {
    if (message.includes('added to your cart.')) {
      const cropName = message.split(' added to your cart.')[0];
      const translatedCrop = translations[lang][cropName] || cropName;
      transMessage = `${translatedCrop} உங்கள் வண்டியில் சேர்க்கப்பட்டது.`;
    } else if (message.includes('Welcome back to Smart Agro Connect!')) {
      transMessage = "ஸ்மார்ட் அக்ரோ கனெக்ட்டிற்கு மீண்டும் வரவேற்கிறோம்!";
    } else if (message.includes('Registration successful! Profile initialized.')) {
      transMessage = "பதிவு வெற்றிகரமாக முடிந்தது! சுயவிவரம் துவங்கப்பட்டது.";
    } else if (message.includes('You have been successfully logged out')) {
      transMessage = "நீங்கள் வெற்றிகரமாக வெளியேறிவிட்டீர்கள்.";
    } else if (message.includes('Your crop product has been added to the marketplace.')) {
      transMessage = "உங்கள் பயிர் தயாரிப்பு சந்தையில் சேர்க்கப்பட்டுள்ளது.";
    } else if (message.includes('Cannot add more than available crop stock.')) {
      transMessage = "கிடைக்கக்கூடிய பயிர் இருப்பை விட அதிகமாக சேர்க்க முடியாது.";
    } else if (message.includes('No more stock available')) {
      transMessage = "இனி இருப்பு இல்லை.";
    } else if (message.includes('Please add products before checking out.')) {
      transMessage = "பணம் செலுத்துவதற்கு முன் தயாரிப்புகளைச் சேர்க்கவும்.";
    } else if (message.includes('All orders successfully placed!')) {
      transMessage = "அனைத்து ஆர்டர்களும் வெற்றிகரமாக செய்யப்பட்டன!";
    } else if (message.includes('Some items could not be purchased.')) {
      transMessage = "சில பொருட்களை வாங்க முடியவில்லை.";
    } else if (message.startsWith('Successfully deposited ₹')) {
      const amount = message.replace('Successfully deposited ₹', '').replace('!', '');
      transMessage = `₹${amount} வெற்றிகரமாக டெபாசிட் செய்யப்பட்டது!`;
    } else if (message.startsWith('Order status updated to ')) {
      const status = message.replace('Order status updated to ', '');
      const transStatus = translations[lang][`status-${status.toLowerCase()}`] || status;
      transMessage = `ஆர்டர் நிலை ${transStatus} என புதுப்பிக்கப்பட்டது.`;
    }
  }

  const container = document.getElementById('notification-container') || createNotificationContainer();
  
  const toast = document.createElement('div');
  toast.className = `glass-panel toast-alert toast-${type}`;
  toast.style = 'padding:1rem; border-radius:12px; margin-bottom:0.8rem; min-width:260px; box-shadow:var(--shadow-lg); animation: slideUp 0.3s ease; border-left: 5px solid';
  
  // Set colored borders
  if (type === 'success') toast.style.borderLeftColor = '#10b981';
  else if (type === 'danger') toast.style.borderLeftColor = '#ef4444';
  else if (type === 'warning') toast.style.borderLeftColor = '#f59e0b';
  else toast.style.borderLeftColor = '#3b82f6';

  toast.innerHTML = `
    <div style="font-weight:700; font-size:0.95rem; margin-bottom:0.2rem">${transTitle}</div>
    <div style="font-size:0.85rem; color:var(--text-secondary)">${transMessage}</div>
  `;

  container.appendChild(toast);
  
  // Remove toast after 3.5s
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function createNotificationContainer() {
  const container = document.createElement('div');
  container.id = 'notification-container';
  container.style = 'position:fixed; top:20px; right:20px; z-index:9999; display:flex; flex-direction:column; gap:0.5rem';
  document.body.appendChild(container);
  return container;
}

// Debounce helper to limit search triggers
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Expose modal and utility triggers to global window object
window.openModal = openModal;
window.closeModal = closeModal;
window.handleLogout = handleLogout;
window.addProductToCart = addProductToCart;
window.adjustCartQty = adjustCartQty;
window.handleCheckout = handleCheckout;
window.deleteProductListing = deleteProductListing;
window.updateOrderStatus = updateOrderStatus;

window.toggleChatWidget = () => {
  const box = document.getElementById('chat-box-container');
  box.classList.toggle('active');
};
window.toggleCartModal = () => {
  if (!state.token) {
    openModal('login-modal');
  } else {
    renderCartDrawer();
    openModal('cart-modal');
  }
};
window.triggerTopupModal = () => {
  openModal('balance-modal');
};

function handleBackNavigation() {
  if (navHistory.length > 1) {
    navHistory.pop(); // remove current hash
    const prev = navHistory.pop(); // get previous hash
    window.location.hash = prev;
  } else {
    window.location.hash = '#home';
  }
}
window.handleBackNavigation = handleBackNavigation;

// --- LANGUAGE SWITCHER IMPLEMENTATION ---

function setupLanguageSwitcher() {
  const langToggleBtn = document.getElementById('lang-toggle-btn');
  const langDropdown = document.getElementById('lang-dropdown');
  
  if (langToggleBtn && langDropdown) {
    langToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      langDropdown.classList.toggle('active');
    });
    
    document.addEventListener('click', () => {
      langDropdown.classList.remove('active');
    });
    
    langDropdown.querySelectorAll('.lang-dropdown-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const selectedLang = e.target.getAttribute('data-lang');
        setLanguage(selectedLang);
      });
    });
  }
  
  // Apply language immediately on startup
  applyTranslations(state.language);
  updateLanguageDropdownUI(state.language);
}

function setLanguage(lang) {
  if (lang === state.language) return;
  
  document.body.classList.add('lang-changing');
  
  setTimeout(() => {
    state.language = lang;
    localStorage.setItem('language', lang);
    
    applyTranslations(lang);
    updateLanguageDropdownUI(lang);
    
    // Force rerender of dynamic content
    if (state.marketPrices && state.marketPrices.length > 0) {
      renderPriceCards(state.marketPrices);
      renderTicker(state.marketPrices);
      renderGainersLosers(state.marketPrices);
    }
    fetchProducts();
    if (window.location.hash === '#dashboard') {
      loadDashboardData();
    }
    if (document.getElementById('schemes-cards-container')) {
      initSchemesPage();
    }
    updateClock();
    
    // Rerender chat messages if any default welcome message
    const welcomeMsg = document.querySelector('.chat-msg-bot');
    if (welcomeMsg) {
      const prevWelcome = translations[lang === 'en' ? 'ta' : 'en']['agrobot-welcome'];
      if (welcomeMsg.innerText.trim() === prevWelcome.trim()) {
        welcomeMsg.innerText = translations[lang]['agrobot-welcome'];
      }
    }
    
    document.body.classList.remove('lang-changing');
  }, 150);
}

function applyTranslations(lang) {
  const dict = translations[lang] || translations.en;
  
  // 1. Text elements
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) {
      replaceTextNodes(el, dict[key]);
    }
  });
  
  // 2. Placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (dict[key]) {
      el.placeholder = dict[key];
    }
  });
  
  // 3. Titles
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (dict[key]) {
      el.title = dict[key];
    }
  });
}

function replaceTextNodes(element, newText) {
  let found = false;
  for (const child of element.childNodes) {
    if (child.nodeType === Node.TEXT_NODE && child.nodeValue.trim().length > 0) {
      child.nodeValue = newText;
      found = true;
      break;
    }
  }
  if (!found) {
    // If no text node child, check if element has sub elements. E.g. spans inside.
    if (element.children.length === 0) {
      element.innerText = newText;
    } else {
      // Find or append text node
      const txtNode = document.createTextNode(newText);
      element.appendChild(txtNode);
    }
  }
}

function updateLanguageDropdownUI(lang) {
  const langToggleBtn = document.getElementById('lang-toggle-btn');
  const langDropdown = document.getElementById('lang-dropdown');
  if (!langToggleBtn || !langDropdown) return;
  
  const labelSpan = langToggleBtn.querySelector('span');
  if (labelSpan) {
    labelSpan.innerText = lang === 'en' ? '🇬🇧 EN' : '🇮🇳 தமிழ்';
  }
  
  langDropdown.querySelectorAll('.lang-dropdown-item').forEach(item => {
    if (item.getAttribute('data-lang') === lang) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

// --- PROFILE ADDRESS AND LIFE LOGISTICS ACTIONS ---

async function saveFarmerAddress(e) {
  e.preventDefault();
  const farmName = document.getElementById('profile-farm-name').value;
  const mobile = document.getElementById('profile-farm-mobile').value;
  const addressStreet = document.getElementById('profile-farm-street').value;
  const addressCity = document.getElementById('profile-farm-city').value;
  const addressDistrict = document.getElementById('profile-farm-district').value;
  const addressState = document.getElementById('profile-farm-state').value;
  const addressPincode = document.getElementById('profile-farm-pincode').value;

  try {
    const res = await fetch(`${API_BASE}/api/auth/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
      },
      body: JSON.stringify({
        farmName,
        mobile,
        addressStreet,
        addressCity,
        addressDistrict,
        addressState,
        addressPincode
      })
    });
    if (res.ok) {
      showNotification('Success', 'Profile updated successfully', 'success');
      await syncUserProfile();
    } else {
      const data = await res.json();
      showNotification('Error', data.message, 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Profile update failed', 'danger');
  }
}

async function saveBuyerAddress(e) {
  e.preventDefault();
  const mobile = document.getElementById('profile-buyer-mobile').value;
  const addressStreet = document.getElementById('profile-buyer-street').value;
  const addressCity = document.getElementById('profile-buyer-city').value;
  const addressDistrict = document.getElementById('profile-buyer-district').value;
  const addressState = document.getElementById('profile-buyer-state').value;
  const addressPincode = document.getElementById('profile-buyer-pincode').value;

  try {
    const res = await fetch(`${API_BASE}/api/auth/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
      },
      body: JSON.stringify({
        mobile,
        addressStreet,
        addressCity,
        addressDistrict,
        addressState,
        addressPincode
      })
    });
    if (res.ok) {
      showNotification('Success', 'Profile updated successfully', 'success');
      await syncUserProfile();
    } else {
      const data = await res.json();
      showNotification('Error', data.message, 'danger');
    }
  } catch (err) {
    showNotification('Error', 'Profile update failed', 'danger');
  }
}

function viewAddressDetails(name, mobile, street, city, district, stateVal, pincode, type) {
  const titleText = document.querySelector('#address-info-title-text span');
  const contentEl = document.getElementById('address-info-content');
  
  if (type === 'buyer') {
    titleText.innerText = state.language === 'ta' ? 'வாங்குபவர் விநியோக முகவரி' : 'Buyer Delivery Address';
  } else {
    titleText.innerText = state.language === 'ta' ? 'விவசாயி பண்ணை முகவரி' : 'Farmer Farm Address';
  }

  contentEl.innerHTML = `
    <div><strong>${state.language === 'ta' ? 'பெயர்:' : 'Name:'}</strong> ${name || '-'}</div>
    <div><strong>${state.language === 'ta' ? 'கைபேசி எண்:' : 'Mobile Number:'}</strong> ${mobile || '-'}</div>
    <div><strong>${state.language === 'ta' ? 'தெரு முகவரி:' : 'Street Address:'}</strong> ${street || '-'}</div>
    <div><strong>${state.language === 'ta' ? 'கிராமம்/நகரம்:' : 'Village/City:'}</strong> ${city || '-'}</div>
    <div><strong>${state.language === 'ta' ? 'மாவட்டம்:' : 'District:'}</strong> ${district || '-'}</div>
    <div><strong>${state.language === 'ta' ? 'மாநிலம்:' : 'State:'}</strong> ${stateVal || '-'}</div>
    <div><strong>${state.language === 'ta' ? 'அஞ்சல் குறியீடு:' : 'Pincode:'}</strong> ${pincode || '-'}</div>
  `;

  openModal('address-info-modal');
}

async function viewOrderTracking(orderId) {
  try {
    const res = await fetch(`${API_BASE}/api/orders/buyer`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    if (!res.ok) return;
    const orders = await res.json();
    const order = orders.find(o => (o._id || o.id) === orderId);
    if (!order) return;

    const statuses = ['Pending', 'Accepted', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
    const currentStatus = order.status;

    const trackingCancelledAlert = document.getElementById('tracking-cancelled-alert');
    const stepperWrapper = document.getElementById('order-tracking-stepper');

    if (currentStatus === 'Cancelled') {
      trackingCancelledAlert.style.display = 'block';
      stepperWrapper.style.display = 'none';
    } else {
      trackingCancelledAlert.style.display = 'none';
      stepperWrapper.style.display = 'flex';
      
      const currentIdx = statuses.indexOf(currentStatus);
      statuses.forEach((status, idx) => {
        const id = `step-${status.toLowerCase().replace(/ /g, '_')}`;
        const el = document.getElementById(id);
        if (el) {
          el.className = 'step-item';
          if (idx < currentIdx) {
            el.classList.add('completed');
          } else if (idx === currentIdx) {
            el.classList.add('active');
          }
        }
      });
    }

    const farmName = order.sellerFarmName || '-';
    const sellerStreet = order.sellerStreet || '-';
    const sellerCity = order.sellerCity || '-';
    const sellerDistrict = order.sellerDistrict || '-';
    const sellerState = order.sellerState || '-';
    const sellerPincode = order.sellerPincode || '-';

    document.getElementById('tracking-farmer-info').innerHTML = `
      <strong>${state.language === 'ta' ? 'விவசாயி பெயர்:' : 'Farmer Name:'}</strong> ${order.sellerName}<br>
      <strong>${state.language === 'ta' ? 'பண்ணை பெயர்:' : 'Farm Name:'}</strong> ${farmName}<br>
      <strong>${state.language === 'ta' ? 'கைபேசி எண்:' : 'Mobile Number:'}</strong> ${order.sellerMobile || '-'}<br>
      <strong>${state.language === 'ta' ? 'முகவரி:' : 'Address:'}</strong> ${sellerStreet}, ${sellerCity}, ${sellerDistrict}, ${sellerState} - ${sellerPincode}
    `;

    document.getElementById('tracking-buyer-info').innerHTML = `
      <strong>${state.language === 'ta' ? 'பெயர்:' : 'Name:'}</strong> ${order.buyerName}<br>
      <strong>${state.language === 'ta' ? 'கைபேசி எண்:' : 'Mobile Number:'}</strong> ${order.buyerMobile}<br>
      <strong>${state.language === 'ta' ? 'முகவரி:' : 'Address:'}</strong> ${order.buyerStreet}, ${order.buyerCity}, ${order.buyerDistrict}, ${order.buyerState} - ${order.buyerPincode}
    `;

    openModal('order-tracking-modal');
  } catch (err) {
    console.error('Error tracking order:', err);
  }
}

async function downloadOrderReceipt(orderId) {
  try {
    const res = await fetch(`${API_BASE}/api/orders/buyer`, {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    if (!res.ok) return;
    const orders = await res.json();
    const order = orders.find(o => (o._id || o.id) === orderId);
    if (!order) return;

    const dateStr = new Date(order.createdAt).toLocaleString(state.language === 'ta' ? 'ta-IN' : 'en-US');
    const cropName = translations[state.language][order.productName] || order.productName;
    const translatedStatus = translations[state.language][`status-${order.status.toLowerCase()}`] || order.status;

    let text = `=========================================\n`;
    text += `         SMART AGRO CONNECT RECEIPT      \n`;
    text += `=========================================\n`;
    text += `Order ID:      ${order._id || order.id}\n`;
    text += `Date:          ${dateStr}\n`;
    text += `Status:        ${translatedStatus}\n`;
    text += `-----------------------------------------\n`;
    text += `Crop:          ${cropName}\n`;
    text += `Price/kg:      ₹${order.totalPrice / order.quantity}/kg\n`;
    text += `Quantity:      ${order.quantity} kg\n`;
    text += `Total Value:   ₹${order.totalPrice.toLocaleString()}\n`;
    text += `-----------------------------------------\n`;
    text += `Farmer details:\n`;
    text += ` Name:         ${order.sellerName}\n`;
    text += ` Farm Name:    ${order.sellerFarmName || '-'}\n`;
    text += ` Mobile:       ${order.sellerMobile || '-'}\n`;
    text += ` Address:      ${order.sellerStreet || '-'}, ${order.sellerCity || '-'}, ${order.sellerDistrict || '-'}, ${order.sellerState || '-'} - ${order.sellerPincode || '-'}\n`;
    text += `-----------------------------------------\n`;
    text += `Buyer Delivery details:\n`;
    text += ` Name:         ${order.buyerName}\n`;
    text += ` Mobile:       ${order.buyerMobile}\n`;
    text += ` Address:      ${order.buyerStreet}, ${order.buyerCity}, ${order.buyerDistrict}, ${order.buyerState} - ${order.buyerPincode}\n`;
    text += `=========================================\n`;
    text += `   Thank you for supporting our farmers! \n`;
    text += `=========================================\n`;

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `receipt_${(order._id || order.id).substring(0, 8)}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (err) {
    console.error('Error generating receipt:', err);
    showNotification('Error', 'Receipt generation failed', 'danger');
  }
}

// --- GOVERNMENT SCHEMES LOGIC ---

function initSchemesPage() {
  renderSchemes();
  renderStarredSchemes();

  const searchInput = document.getElementById('scheme-search');
  if (searchInput && !searchInput.dataset.listener) {
    searchInput.addEventListener('input', () => {
      renderSchemes();
    });
    searchInput.dataset.listener = 'true';
  }

  const filterButtons = document.querySelectorAll('.scheme-filters-buttons button');
  filterButtons.forEach(btn => {
    if (!btn.dataset.listener) {
      btn.addEventListener('click', (e) => {
        filterButtons.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        renderSchemes();
      });
      btn.dataset.listener = 'true';
    }
  });
}

function renderSchemes() {
  const container = document.getElementById('schemes-cards-container');
  if (!container) return;

  const searchQuery = document.getElementById('scheme-search').value.toLowerCase();
  const activeBtn = document.querySelector('.scheme-filters-buttons button.active');
  const activeFilter = activeBtn ? activeBtn.getAttribute('data-filter') : 'all';

  const lang = state.language;
  const list = translations[lang].schemes || [];
  const starredIds = JSON.parse(localStorage.getItem('starred_schemes') || '[]');

  container.innerHTML = '';

  const filtered = list.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery) ||
                          item.description.toLowerCase().includes(searchQuery) ||
                          (item.eligibility && item.eligibility.toLowerCase().includes(searchQuery));
    
    let matchesCategory = true;
    if (activeFilter !== 'all') {
      matchesCategory = item.type && item.type.includes(activeFilter);
    }

    return matchesSearch && matchesCategory;
  });

  if (filtered.length === 0) {
    const noResultsMsg = lang === 'ta' ? 'திட்டங்கள் எதுவும் காணப்படவில்லை.' : 'No schemes matched your search or filters.';
    container.innerHTML = `<div class="result-placeholder" style="grid-column: 1/-1"><i class="fas fa-search result-placeholder-icon"></i><p>${noResultsMsg}</p></div>`;
    return;
  }

  filtered.forEach(item => {
    const isStarred = starredIds.includes(item.id);
    const starClass = isStarred ? 'starred fas fa-star' : 'far fa-star';
    
    const card = document.createElement('div');
    card.className = 'scheme-card';
    
    const benefitsLabel = translations[lang]['scheme-detail-benefits'] || "Benefits:";
    const eligibilityLabel = translations[lang]['scheme-detail-eligibility'] || "Eligibility:";
    const docsLabel = translations[lang]['scheme-detail-documents'] || "Required Documents:";
    const processLabel = translations[lang]['scheme-detail-process'] || "Application Process:";
    
    let badgeHTML = '';
    if (item.type) {
      item.type.forEach(t => {
        const typeTransKey = `scheme-filter-${t}`;
        const badgeLabel = translations[lang][typeTransKey] || t;
        badgeHTML += `<span class="scheme-badge scheme-badge-${t}">${badgeLabel}</span>`;
      });
    }

    card.innerHTML = `
      <div class="scheme-card-header">
        <div>
          <h3>${item.name}</h3>
          <p style="font-size:0.9rem; color:var(--text-secondary); margin-top:0.3rem">${item.description}</p>
        </div>
        <button class="bookmark-star-btn ${isStarred ? 'starred' : ''}" onclick="toggleSchemeBookmark('${item.id}')">
          <i class="${starClass}"></i>
        </button>
      </div>
      
      <div class="scheme-badges">
        ${badgeHTML}
      </div>

      <div class="scheme-details-toggle">
        <div class="scheme-detail-item">
          <strong>${benefitsLabel}</strong>
          <p>${item.benefits}</p>
        </div>
        <div class="scheme-detail-item">
          <strong>${eligibilityLabel}</strong>
          <p>${item.eligibility}</p>
        </div>
        <div class="scheme-detail-item">
          <strong>${docsLabel}</strong>
          <p>${item.documents}</p>
        </div>
        <div class="scheme-detail-item">
          <strong>${processLabel}</strong>
          <p>${item.process}</p>
        </div>
      </div>

      <div class="scheme-meta-info">
        <span>Updated: ${item.updated}</span>
        <span>Deadline: ${item.deadline}</span>
      </div>

      <a href="${item.link}" target="_blank" class="scheme-external-link">
        Apply Now <i class="fas fa-external-link-alt"></i>
      </a>
    `;
    container.appendChild(card);
  });
}

function toggleSchemeBookmark(id) {
  let starred = JSON.parse(localStorage.getItem('starred_schemes') || '[]');
  if (starred.includes(id)) {
    starred = starred.filter(sid => sid !== id);
  } else {
    starred.push(id);
  }
  localStorage.setItem('starred_schemes', JSON.stringify(starred));
  renderSchemes();
  renderStarredSchemes();
}

function renderStarredSchemes() {
  const listEl = document.getElementById('bookmarked-schemes-list');
  if (!listEl) return;

  const lang = state.language;
  const list = translations[lang].schemes || [];
  const starredIds = JSON.parse(localStorage.getItem('starred_schemes') || '[]');

  listEl.innerHTML = '';
  const starredSchemes = list.filter(item => starredIds.includes(item.id));

  if (starredSchemes.length === 0) {
    const noFavsMsg = lang === 'ta' ? 'விருப்பமான திட்டங்கள் எதுவும் இல்லை.' : 'No bookmarked schemes.';
    listEl.innerHTML = `<li style="font-size:0.85rem; color:var(--text-secondary); text-align:center; padding:1rem 0">${noFavsMsg}</li>`;
    return;
  }

  starredSchemes.forEach(item => {
    const li = document.createElement('li');
    li.className = 'starred-item';
    li.innerHTML = `
      <a href="${item.link}" target="_blank">${item.name}</a>
      <button class="starred-item-remove" onclick="toggleSchemeBookmark('${item.id}')">
        <i class="fas fa-trash-alt"></i>
      </button>
    `;
    listEl.appendChild(li);
  });
}

// Expose functions globally
window.viewAddressDetails = viewAddressDetails;
window.viewOrderTracking = viewOrderTracking;
window.downloadOrderReceipt = downloadOrderReceipt;
window.toggleSchemeBookmark = toggleSchemeBookmark;
window.submitOrderCheckout = submitOrderCheckout;
window.saveFarmerAddress = saveFarmerAddress;
window.saveBuyerAddress = saveBuyerAddress;
window.initSchemesPage = initSchemesPage;
window.renderSchemes = renderSchemes;
window.renderStarredSchemes = renderStarredSchemes;

