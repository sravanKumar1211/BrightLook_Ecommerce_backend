class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const paging = (q, def = 20, max = 100) => {
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || def, 1), max);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  return { limit, page, offset: (page - 1) * limit };
};

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const required = (body, fields) => {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
  if (missing.length) throw new ApiError(400, `Missing required field(s): ${missing.join(', ')}`);
};

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// Current time in IST as { hh, mm } for operating-hours checks
const istNow = () => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { hh: get('hour') % 24, mm: get('minute') };
};

const jsonify = (v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

module.exports = { ApiError, asyncHandler, paging, slugify, required, round2, istNow, jsonify };
