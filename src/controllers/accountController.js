const { asyncHandler, ApiError, required } = require('../utils/helpers');
const users = require('../models/userModel');
const orders = require('../models/orderModel');

exports.updateProfile = asyncHandler(async (req, res) => res.json({ user: users.publicUser(await users.updateProfile(req.user.id, req.body)) }));

exports.addresses = asyncHandler(async (req, res) => res.json(await users.addresses(req.user.id)));
exports.addAddress = asyncHandler(async (req, res) => {
  required(req.body, ['line1', 'pincode']);
  res.status(201).json(await users.saveAddress(req.user.id, null, req.body));
});
exports.updateAddress = asyncHandler(async (req, res) => {
  required(req.body, ['line1', 'pincode']);
  res.json(await users.saveAddress(req.user.id, Number(req.params.id), req.body));
});
exports.deleteAddress = asyncHandler(async (req, res) => {
  await users.deleteAddress(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
exports.wallet = asyncHandler(async (req, res) => res.json(await users.wallet(req.user.id)));

exports.placeOrder = asyncHandler(async (req, res) => {
  required(req.body, ['address_id']);
  res.status(201).json(await orders.create(req.user, req.body));
});
exports.orders = asyncHandler(async (req, res) => res.json(await orders.listForUser(req.user.id)));
exports.order = asyncHandler(async (req, res) => {
  const o = await orders.detail(Number(req.params.id), req.user.id);
  if (!o) throw new ApiError(404, 'Order not found');
  res.json(o);
});
exports.cancel = asyncHandler(async (req, res) => res.json(await orders.customerCancel(Number(req.params.id), req.user)));
exports.returnItem = asyncHandler(async (req, res) => {
  required(req.body, ['reason']);
  res.status(201).json(await orders.requestReturn(Number(req.params.id), req.user, req.body));
});
