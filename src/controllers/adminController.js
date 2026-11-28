const { asyncHandler, ApiError } = require('../utils/helpers');
const admin = require('../models/adminModel');
const crud = require('../models/crudModel');
const orders = require('../models/orderModel');
const { query } = require('../config/db');
const { staff } = require('../middleware/auth');

const log = (req, action, entity, id, diff) => admin.audit(req.user.id, action, entity, id, diff);

exports.dashboard = asyncHandler(async (req, res) => res.json(await admin.dashboard()));

// products
exports.products = asyncHandler(async (req, res) => res.json(await admin.listProducts(req.query)));
exports.product = asyncHandler(async (req, res) => res.json(await admin.getProduct(Number(req.params.id))));
exports.createProduct = asyncHandler(async (req, res) => {
  const id = await admin.saveProduct(null, req.body);
  log(req, 'product.create', 'product', id);
  res.status(201).json(await admin.getProduct(id));
});
exports.updateProduct = asyncHandler(async (req, res) => {
  const id = await admin.saveProduct(Number(req.params.id), req.body);
  log(req, 'product.update', 'product', id);
  res.json(await admin.getProduct(id));
});
exports.archiveProduct = asyncHandler(async (req, res) => {
  await admin.archiveProduct(Number(req.params.id));
  log(req, 'product.archive', 'product', req.params.id);
  res.json({ ok: true });
});

// orders
exports.orders = asyncHandler(async (req, res) => res.json(await admin.listOrders(req.query)));
exports.order = asyncHandler(async (req, res) => {
  const o = await orders.detail(Number(req.params.id));
  if (!o) throw new ApiError(404, 'Order not found');
  res.json(o);
});
exports.orderStatus = asyncHandler(async (req, res) => {
  const o = await orders.changeStatus(Number(req.params.id), req.body.status, { note: req.body.note, actor: 'admin:' + req.user.id, riderId: req.body.rider_id });
  log(req, 'order.status', 'order', req.params.id, { status: req.body.status });
  res.json(o);
});

// inventory
exports.inventory = asyncHandler(async (req, res) => res.json(await admin.listInventory(req.query)));
exports.adjustStock = asyncHandler(async (req, res) => {
  const r = await admin.adjustStock(req.user.id, req.body);
  log(req, 'stock.adjust', 'inventory', r.id, req.body);
  res.json(r);
});
exports.stockMovements = asyncHandler(async (req, res) => res.json(await admin.stockMovements()));

// customers
exports.customers = asyncHandler(async (req, res) => res.json(await admin.listCustomers(req.query)));
exports.customer = asyncHandler(async (req, res) => res.json(await admin.customerDetail(Number(req.params.id))));
exports.blockCustomer = asyncHandler(async (req, res) => {
  const r = await admin.setBlocked(Number(req.params.id), req.body.blocked);
  log(req, req.body.blocked ? 'customer.block' : 'customer.unblock', 'user', req.params.id);
  res.json(r);
});
exports.walletAdjust = asyncHandler(async (req, res) => {
  const r = await admin.walletAdjust(Number(req.params.id), req.body.amount, req.body.note);
  log(req, 'wallet.adjust', 'user', req.params.id, req.body);
  res.json(r);
});

// returns / tickets
exports.returns = asyncHandler(async (req, res) => res.json(await admin.listReturns()));
exports.updateReturn = asyncHandler(async (req, res) => {
  const r = await admin.updateReturn(Number(req.params.id), req.body.status);
  log(req, 'return.' + req.body.status, 'return', req.params.id);
  res.json(r);
});
exports.tickets = asyncHandler(async (req, res) => res.json(await admin.listTickets()));
exports.updateTicket = asyncHandler(async (req, res) => res.json(await admin.updateTicket(Number(req.params.id), req.body.status)));

// settings / audit / staff / lookups
exports.settings = asyncHandler(async (req, res) => res.json(await admin.settings()));
exports.setSetting = asyncHandler(async (req, res) => {
  const r = await admin.setSetting(req.params.key, req.body.value);
  log(req, 'setting.update', 'setting', req.params.key, req.body);
  res.json(r);
});
exports.audit = asyncHandler(async (req, res) => res.json(await admin.auditLogs()));
exports.staff = asyncHandler(async (req, res) => res.json(await admin.listStaff()));
exports.lookups = asyncHandler(async (req, res) => {
  const [categories, brands, warehouses, riders] = await Promise.all([
    query('SELECT id, name, parent_id FROM categories ORDER BY parent_id NULLS FIRST, position'),
    query('SELECT id, name FROM brands ORDER BY name'),
    query('SELECT id, name FROM warehouses ORDER BY id'),
    query('SELECT id, name, status, warehouse_id FROM riders ORDER BY id'),
  ]);
  res.json({ categories: categories.rows, brands: brands.rows, warehouses: warehouses.rows, riders: riders.rows });
});

// generic CRUD
const guard = (req, res, next) => {
  const e = crud.ENTITIES[req.params.entity];
  if (!e) return next(new ApiError(404, 'Unknown entity'));
  return staff(...e.roles)(req, res, next);
};
exports.crudGuard = guard;
exports.crudList = asyncHandler(async (req, res) => res.json(await crud.list(req.params.entity, req.query)));
exports.crudOne = asyncHandler(async (req, res) => res.json(await crud.one(req.params.entity, req.params.id)));
exports.crudCreate = asyncHandler(async (req, res) => {
  const r = await crud.create(req.params.entity, req.body);
  log(req, 'create', req.params.entity, r.id || r.pincode);
  res.status(201).json(r);
});
exports.crudUpdate = asyncHandler(async (req, res) => {
  const r = await crud.update(req.params.entity, req.params.id, req.body);
  log(req, 'update', req.params.entity, req.params.id);
  res.json(r);
});
exports.crudDelete = asyncHandler(async (req, res) => {
  await crud.remove(req.params.entity, req.params.id);
  log(req, 'delete', req.params.entity, req.params.id);
  res.json({ ok: true });
});
