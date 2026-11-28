const { asyncHandler, ApiError, paging, required } = require('../utils/helpers');
const catalog = require('../models/catalogModel');
const content = require('../models/contentModel');
const cart = require('../models/cartModel');
const { pool } = require('../config/db');

const list = (v) => (v === undefined ? [] : Array.isArray(v) ? v : String(v).split(','));

// Reads "f=Type:PPC&f=Grade:53" style attribute filters
const parseFilters = (f) => {
  const out = {};
  for (const item of list(f)) {
    const i = item.indexOf(':');
    if (i < 1) continue;
    const k = item.slice(0, i);
    (out[k] = out[k] || []).push(item.slice(i + 1));
  }
  return out;
};

exports.home = asyncHandler(async (req, res) => res.json(await content.home()));
exports.categories = asyncHandler(async (req, res) => res.json(await catalog.categoryTree()));

exports.collection = asyncHandler(async (req, res) => {
  const category = await catalog.categoryBySlug(req.params.slug);
  if (!category) throw new ApiError(404, 'Collection not found');
  const categoryIds = [category.id, ...category.children.map((c) => c.id)];
  const { limit, offset, page } = paging(req.query, 24, 60);
  const opts = {
    categoryIds,
    brandSlugs: list(req.query.brand),
    filters: parseFilters(req.query.f),
    minPrice: req.query.min_price ? Number(req.query.min_price) : undefined,
    maxPrice: req.query.max_price ? Number(req.query.max_price) : undefined,
    sort: req.query.sort,
    limit,
    offset,
  };
  const [products, facets] = await Promise.all([catalog.listProducts(opts), catalog.facets({ categoryIds })]);
  res.json({ category, products: products.rows, total: products.total, page, limit, facets });
});

exports.product = asyncHandler(async (req, res) => {
  const p = await catalog.productByHandle(req.params.handle);
  if (!p) throw new ApiError(404, 'Product not found');
  res.json(p);
});

exports.search = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const { limit, offset, page } = paging(req.query, 24, 60);
  const opts = { q, brandSlugs: list(req.query.brand), filters: parseFilters(req.query.f), sort: req.query.sort, limit, offset };
  const [products, facets] = await Promise.all([catalog.listProducts(opts), catalog.facets({ q })]);
  res.json({ q, products: products.rows, total: products.total, page, limit, facets });
});

exports.suggest = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  res.json(q.length < 2 ? { products: [], categories: [] } : await catalog.suggest(q));
});

exports.serviceability = asyncHandler(async (req, res) => {
  if (!/^\d{6}$/.test(req.params.pincode)) throw new ApiError(400, 'Enter a valid 6-digit pincode');
  res.json(await catalog.serviceability(req.params.pincode));
});

exports.priceCart = asyncHandler(async (req, res) => {
  res.json(await cart.priceCart(pool, { ...req.body, userId: req.user && req.user.id }));
});

exports.page = asyncHandler(async (req, res) => {
  const p = await content.page(req.params.slug);
  if (!p) throw new ApiError(404, 'Page not found');
  res.json(p);
});
exports.faqs = asyncHandler(async (req, res) => res.json(await content.faqs()));
exports.articles = asyncHandler(async (req, res) => res.json(await content.articles()));
exports.article = asyncHandler(async (req, res) => {
  const a = await content.article(req.params.slug);
  if (!a) throw new ApiError(404, 'Article not found');
  res.json(a);
});
exports.priceLists = asyncHandler(async (req, res) => res.json(await content.priceLists()));
exports.priceList = asyncHandler(async (req, res) => {
  const p = await content.priceList(req.params.slug);
  if (!p) throw new ApiError(404, 'Price list not found');
  res.json(p);
});
exports.calcOptions = asyncHandler(async (req, res) => res.json(await content.calcOptions()));
exports.estimate = asyncHandler(async (req, res) => res.json(await content.estimate(req.body)));
exports.ticket = asyncHandler(async (req, res) => {
  required(req.body, ['subject', 'message']);
  res.status(201).json(await content.createTicket(req.user && req.user.id, req.body));
});
exports.subscribe = asyncHandler(async (req, res) => {
  if (!/^\S+@\S+\.\S+$/.test(req.body.email || '')) throw new ApiError(400, 'Enter a valid email');
  await content.subscribe(req.body.email);
  res.json({ message: 'Subscribed' });
});
