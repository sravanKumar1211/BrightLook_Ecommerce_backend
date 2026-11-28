const { query } = require('../config/db');
const { ApiError, round2 } = require('../utils/helpers');
const catalog = require('./catalogModel');

const home = async () => {
  const [banners, tree, deals, tests] = await Promise.all([
    query("SELECT * FROM banners WHERE is_active AND (starts_at IS NULL OR starts_at<=now()) AND (ends_at IS NULL OR ends_at>=now()) ORDER BY position, id"),
    catalog.categoryTree(),
    catalog.listProducts({ deal: true, limit: 14, sort: 'relevance' }),
    query('SELECT * FROM testimonials WHERE is_active ORDER BY position'),
  ]);
  return {
    hero: banners.rows.filter((b) => b.placement === 'home_hero'),
    tiles: banners.rows.filter((b) => b.placement === 'home_tile'),
    categories: tree,
    deals: deals.rows,
    testimonials: tests.rows,
  };
};

const page = async (slug) => (await query('SELECT * FROM content_pages WHERE slug=$1', [slug])).rows[0];
const faqs = async () => (await query('SELECT * FROM faqs WHERE is_active ORDER BY position, id')).rows;
const articles = async () =>
  (await query('SELECT id, slug, title, category, summary, cover_url, published_at FROM articles WHERE is_published ORDER BY published_at DESC')).rows;
const article = async (slug) => (await query('SELECT * FROM articles WHERE slug=$1 AND is_published', [slug])).rows[0];
const priceLists = async () => (await query('SELECT * FROM price_list_pages ORDER BY group_name, title')).rows;

const priceList = async (slug) => {
  const pl = (await query('SELECT * FROM price_list_pages WHERE slug=$1', [slug])).rows[0];
  if (!pl) return null;
  let categoryIds;
  if (pl.category_slug) {
    const c = await catalog.categoryBySlug(pl.category_slug);
    if (c) categoryIds = [c.id, ...c.children.map((x) => x.id)];
  }
  const { rows } = await catalog.listProducts({
    categoryIds, brandSlugs: pl.brand_slug ? [pl.brand_slug] : undefined, limit: 100, sort: 'price_asc',
  });
  return { ...pl, products: rows };
};

const calcOptions = async () => {
  const { rows } = await query('SELECT DISTINCT state, city FROM calculator_rates ORDER BY state, city');
  return rows;
};

const estimate = async ({ state, city, area, unit }) => {
  let sqft = Number(area);
  if (!sqft || sqft <= 0) throw new ApiError(400, 'Enter a valid plot area');
  if (unit === 'sqm') sqft *= 10.7639;
  const { rows } = await query('SELECT item, rate_per_sqft FROM calculator_rates WHERE state=$1 AND city=$2', [state, city]);
  if (!rows.length) throw new ApiError(404, 'No rate card for the selected city');
  const items = rows.map((r) => ({ item: r.item, rate_per_sqft: r.rate_per_sqft, amount: round2(r.rate_per_sqft * sqft) }));
  const total = round2(items.reduce((s, i) => s + i.amount, 0));
  return { built_up_sqft: round2(sqft), items, total, per_sqft: round2(total / sqft) };
};

const createTicket = async (userId, t) =>
  (await query('INSERT INTO support_tickets (user_id, order_id, name, contact, subject, message) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *', [userId || null, t.order_id || null, t.name, t.contact, t.subject, t.message])).rows[0];

const subscribe = async (email) => query('INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT DO NOTHING', [email]);

module.exports = { home, page, faqs, articles, article, priceLists, priceList, calcOptions, estimate, createTicket, subscribe };
