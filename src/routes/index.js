const router = require('express').Router();
const { auth, optionalAuth, staff } = require('../middleware/auth');
const authC = require('../controllers/authController');
const store = require('../controllers/storeController');
const account = require('../controllers/accountController');
const admin = require('../controllers/adminController');

// ---------- auth ----------
router.post('/auth/otp', authC.sendOtp);
router.post('/auth/verify', authC.verifyOtp);
router.post('/auth/admin-login', authC.adminLogin);
router.get('/auth/me', auth, authC.me);

// ---------- storefront (public) ----------
router.get('/home', store.home);
router.get('/categories', store.categories);
router.get('/collections/:slug', store.collection);
router.get('/products/:handle', store.product);
router.get('/search', store.search);
router.get('/search/suggest', store.suggest);
router.get('/serviceability/:pincode', store.serviceability);
router.post('/cart/price', optionalAuth, store.priceCart);
router.get('/pages/:slug', store.page);
router.get('/faqs', store.faqs);
router.get('/articles', store.articles);
router.get('/articles/:slug', store.article);
router.get('/price-lists', store.priceLists);
router.get('/price-lists/:slug', store.priceList);
router.get('/calculator/options', store.calcOptions);
router.post('/calculator/estimate', store.estimate);
router.post('/support', optionalAuth, store.ticket);
router.post('/newsletter', store.subscribe);

// ---------- customer account ----------
router.put('/account/profile', auth, account.updateProfile);
router.get('/account/addresses', auth, account.addresses);
router.post('/account/addresses', auth, account.addAddress);
router.put('/account/addresses/:id', auth, account.updateAddress);
router.delete('/account/addresses/:id', auth, account.deleteAddress);
router.get('/account/wallet', auth, account.wallet);
router.post('/orders', auth, account.placeOrder);
router.get('/orders', auth, account.orders);
router.get('/orders/:id', auth, account.order);
router.post('/orders/:id/cancel', auth, account.cancel);
router.post('/orders/:id/return', auth, account.returnItem);

// ---------- admin ----------
const a = require('express').Router();
a.use(staff());
a.get('/dashboard', staff('ops', 'finance', 'support', 'catalog'), admin.dashboard);
a.get('/lookups', admin.lookups);

a.get('/products', staff('catalog', 'ops'), admin.products);
a.post('/products', staff('catalog'), admin.createProduct);
a.get('/products/:id', staff('catalog', 'ops'), admin.product);
a.put('/products/:id', staff('catalog'), admin.updateProduct);
a.delete('/products/:id', staff('catalog'), admin.archiveProduct);

a.get('/orders', staff('ops', 'finance', 'support'), admin.orders);
a.get('/orders/:id', staff('ops', 'finance', 'support'), admin.order);
a.patch('/orders/:id/status', staff('ops'), admin.orderStatus);

a.get('/inventory', staff('ops', 'catalog'), admin.inventory);
a.post('/inventory/adjust', staff('ops'), admin.adjustStock);
a.get('/inventory/movements', staff('ops'), admin.stockMovements);

a.get('/customers', staff('support', 'ops', 'finance'), admin.customers);
a.get('/customers/:id', staff('support', 'ops', 'finance'), admin.customer);
a.patch('/customers/:id/block', staff('support'), admin.blockCustomer);
a.post('/customers/:id/wallet', staff('finance', 'support'), admin.walletAdjust);

a.get('/returns', staff('support', 'finance', 'ops'), admin.returns);
a.patch('/returns/:id', staff('support', 'finance'), admin.updateReturn);
a.get('/tickets', staff('support'), admin.tickets);
a.patch('/tickets/:id', staff('support'), admin.updateTicket);

a.get('/settings', admin.settings);
a.put('/settings/:key', staff(), admin.setSetting);
a.get('/audit-logs', staff(), admin.audit);
a.get('/staff', staff(), admin.staff);

a.get('/crud/:entity', admin.crudGuard, admin.crudList);
a.post('/crud/:entity', admin.crudGuard, admin.crudCreate);
a.get('/crud/:entity/:id', admin.crudGuard, admin.crudOne);
a.put('/crud/:entity/:id', admin.crudGuard, admin.crudUpdate);
a.delete('/crud/:entity/:id', admin.crudGuard, admin.crudDelete);

router.use('/admin', a);

module.exports = router;
