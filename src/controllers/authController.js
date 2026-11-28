const { asyncHandler, ApiError } = require('../utils/helpers');
const users = require('../models/userModel');
const { signToken } = require('../middleware/auth');

exports.sendOtp = asyncHandler(async (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) throw new ApiError(400, 'Enter a valid 10-digit mobile number');
  const devOtp = await users.sendOtp(phone);
  res.json({ message: 'OTP sent', phone, devOtp });
});

exports.verifyOtp = asyncHandler(async (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '').slice(-10);
  const user = await users.verifyOtp(phone, req.body.otp, req.body.name);
  res.json({ token: signToken(user), user: users.publicUser(user) });
});

exports.adminLogin = asyncHandler(async (req, res) => {
  const user = await users.adminLogin(req.body.email || '', req.body.password || '');
  res.json({ token: signToken(user), user: users.publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => res.json({ user: users.publicUser(req.user) }));
