const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { ApiError, asyncHandler } = require('../utils/helpers');

const STAFF = ['admin', 'ops', 'catalog', 'support', 'finance'];

const readToken = (req) => {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
};

const load = async (req) => {
  const token = readToken(req);
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
    const { rows } = await query('SELECT id, phone, email, name, role, is_blocked FROM users WHERE id=$1', [id]);
    const u = rows[0];
    if (!u || u.is_blocked) return null;
    return u;
  } catch {
    return null;
  }
};

const auth = asyncHandler(async (req, res, next) => {
  const u = await load(req);
  if (!u) throw new ApiError(401, 'Please login to continue');
  req.user = u;
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  req.user = await load(req);
  next();
});

/** Staff only. Pass roles to further restrict (admin is always allowed). */
const staff = (...roles) =>
  asyncHandler(async (req, res, next) => {
    const u = req.user || (await load(req));
    if (!u) throw new ApiError(401, 'Please login to continue');
    if (!STAFF.includes(u.role)) throw new ApiError(403, 'Admin access required');
    if (roles.length && u.role !== 'admin' && !roles.includes(u.role)) throw new ApiError(403, 'You do not have permission for this section');
    req.user = u;
    next();
  });

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

module.exports = { auth, optionalAuth, staff, signToken, STAFF };
