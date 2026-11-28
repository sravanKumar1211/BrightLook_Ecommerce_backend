const { query } = require('../config/db');

const CARD_SELECT = `
SELECT p.id, p.handle, p.title, p.spec_tag, p.sold_label, p.is_new, p.is_deal, p.tags, p.attributes,
  p.popularity, p.created_at, b.name AS brand, b.slug AS brand_slug,
  d.variant_id, d.price, d.mrp, d.bulk_price, d.bulk_min_qty, d.variant_count,
  COALESCE((SELECT url FROM product_images WHERE product_id=p.id ORDER BY position, id LIMIT 1), d.image_url) AS image_url,
  EXISTS (SELECT 1 FROM inventory i JOIN variants v2 ON v2.id=i.variant_id
          WHERE v2.product_id=p.id AND v2.is_active AND i.qty_on_hand - i.qty_reserved > 0) AS in_stock
FROM products p
LEFT JOIN brands b ON b.id = p.brand_id
JOIN LATERAL (
  SELECT v.id AS variant_id, v.price, v.mrp, v.image_url,
    (SELECT COUNT(*) FROM variants WHERE product_id=p.id AND is_active) AS variant_count,
    (SELECT bp.price FROM bulk_prices bp WHERE bp.variant_id=v.id ORDER BY bp.min_qty LIMIT 1) AS bulk_price,
    (SELECT bp.min_qty FROM bulk_prices bp WHERE bp.variant_id=v.id ORDER BY bp.min_qty LIMIT 1) AS bulk_min_qty
  FROM variants v WHERE v.product_id=p.id AND v.is_active ORDER BY v.price, v.id LIMIT 1
) d ON true`;

const SORTS = {
  relevance: 'popularity DESC, id',
  price_asc: 'price ASC, id',
  price_desc: 'price DESC, id',
  newest: 'created_at DESC, id',
  discount: '(mrp - price) / NULLIF(mrp,0) DESC NULLS LAST, id',
};

/**
 * opts: categoryIds, q, brandSlugs[], filters{key:[vals]}, minPrice, maxPrice, deal, brandSlugForce, sort, limit, offset
 */
const buildWhere = (opts) => {
  const where = ["p.status = 'active'"];
  const params = [];
  const add = (v) => { params.push(v); return `$${params.length}`; };

  if (opts.categoryIds) where.push(`p.id IN (SELECT product_id FROM product_categories WHERE category_id = ANY(${add(opts.categoryIds)}))`);
  if (opts.deal) where.push('p.is_deal = true');
  if (opts.brandSlugs && opts.brandSlugs.length) where.push(`b.slug = ANY(${add(opts.brandSlugs)})`);
  if (opts.q) {
    for (const w of String(opts.q).trim().split(/\s+/).filter(Boolean).slice(0, 6)) {
      const p = add(`%${w}%`);
      where.push(`(p.title ILIKE ${p} OR b.name ILIKE ${p} OR p.attributes::text ILIKE ${p} OR EXISTS (SELECT 1 FROM product_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.product_id=p.id AND c.name ILIKE ${p}))`);
    }
  }
  for (const [k, vals] of Object.entries(opts.filters || {})) {
    if (vals.length) where.push(`p.attributes ->> ${add(k)} = ANY(${add(vals)})`);
  }
  return { where: where.join(' AND '), params };
};

const listProducts = async (opts = {}) => {
  const { where, params } = buildWhere(opts);
  const outer = [];
  if (opts.minPrice != null) { params.push(opts.minPrice); outer.push(`price >= $${params.length}`); }
  if (opts.maxPrice != null) { params.push(opts.maxPrice); outer.push(`price <= $${params.length}`); }
  params.push(opts.limit || 24, opts.offset || 0);
  const sql = `
    SELECT *, COUNT(*) OVER() AS total FROM (${CARD_SELECT} WHERE ${where}) t
    ${outer.length ? 'WHERE ' + outer.join(' AND ') : ''}
    ORDER BY ${SORTS[opts.sort] || SORTS.relevance}
    LIMIT $${params.length - 1} OFFSET $${params.length}`;
  const { rows } = await query(sql, params);
  return { rows: rows.map(({ total, ...r }) => r), total: rows[0] ? rows[0].total : 0 };
};

/** Facets (brand + attribute values + price range) for a category/search set */
const facets = async (opts = {}) => {
  const { where, params } = buildWhere({ categoryIds: opts.categoryIds, q: opts.q, deal: opts.deal });
  const base = `FROM products p LEFT JOIN brands b ON b.id=p.brand_id WHERE ${where}`;
  const [br, at, pr] = await Promise.all([
    query(`SELECT b.name, b.slug, COUNT(*) AS count ${base} AND b.id IS NOT NULL GROUP BY b.id ORDER BY b.name`, params),
    query(`SELECT a.key, a.value, COUNT(*) AS count FROM products p LEFT JOIN brands b ON b.id=p.brand_id, jsonb_each_text(p.attributes) a WHERE ${where} GROUP BY a.key, a.value ORDER BY a.key, a.value`, params),
    query(`SELECT MIN(v.price) AS min, MAX(v.price) AS max FROM variants v WHERE v.is_active AND v.product_id IN (SELECT p.id ${base})`, params),
  ]);
  const attributes = {};
  for (const r of at.rows) (attributes[r.key] = attributes[r.key] || []).push({ value: r.value, count: r.count });
  return { brands: br.rows, attributes, price: pr.rows[0] };
};

const categoryTree = async () => {
  const { rows } = await query('SELECT * FROM categories WHERE is_active ORDER BY position, id');
  const groups = rows.filter((c) => !c.parent_id).map((g) => ({ ...g, children: rows.filter((c) => c.parent_id === g.id) }));
  return groups;
};

const categoryBySlug = async (slug) => {
  const { rows } = await query(
    `SELECT c.*, p.name AS parent_name, p.slug AS parent_slug,
       COALESCE((SELECT json_agg(x ORDER BY x.position) FROM categories x WHERE x.parent_id=c.id AND x.is_active),'[]') AS children
     FROM categories c LEFT JOIN categories p ON p.id=c.parent_id WHERE c.slug=$1 AND c.is_active`,
    [slug]
  );
  return rows[0];
};

const productByHandle = async (handle) => {
  const { rows } = await query(
    `SELECT p.*, b.name AS brand, b.slug AS brand_slug FROM products p LEFT JOIN brands b ON b.id=p.brand_id
     WHERE p.handle=$1 AND p.status <> 'archived'`,
    [handle]
  );
  const p = rows[0];
  if (!p) return null;
  const [vars, imgs, cats] = await Promise.all([
    query(
      `SELECT v.*,
        COALESCE((SELECT json_agg(json_build_object('min_qty',bp.min_qty,'price',bp.price) ORDER BY bp.min_qty) FROM bulk_prices bp WHERE bp.variant_id=v.id),'[]') AS bulk_prices,
        COALESCE((SELECT SUM(i.qty_on_hand - i.qty_reserved) FROM inventory i WHERE i.variant_id=v.id),0) AS stock
       FROM variants v WHERE v.product_id=$1 AND v.is_active ORDER BY v.position, v.id`,
      [p.id]
    ),
    query('SELECT id, url, variant_id FROM product_images WHERE product_id=$1 ORDER BY position, id', [p.id]),
    query(
      `SELECT c.id, c.name, c.slug, g.name AS parent_name, g.slug AS parent_slug FROM product_categories pc
       JOIN categories c ON c.id=pc.category_id LEFT JOIN categories g ON g.id=c.parent_id WHERE pc.product_id=$1`,
      [p.id]
    ),
  ]);
  p.variants = vars.rows;
  p.images = imgs.rows;
  p.categories = cats.rows;
  if (cats.rows[0]) {
    const rel = await listProducts({ categoryIds: [cats.rows[0].id], limit: 9, sort: 'relevance' });
    p.related = rel.rows.filter((r) => r.id !== p.id).slice(0, 8);
  } else p.related = [];
  return p;
};

const suggest = async (q) => {
  const [prods, cats] = await Promise.all([
    query(
      `SELECT p.handle, p.title FROM products p LEFT JOIN brands b ON b.id=p.brand_id
       WHERE p.status='active' AND (p.title ILIKE $1 OR b.name ILIKE $1) ORDER BY p.popularity DESC LIMIT 6`,
      [`%${q}%`]
    ),
    query('SELECT name, slug FROM categories WHERE is_active AND name ILIKE $1 AND parent_id IS NOT NULL LIMIT 4', [`%${q}%`]),
  ]);
  return { products: prods.rows, categories: cats.rows };
};

const serviceability = async (pincode) => {
  const { rows } = await query(
    'SELECT p.pincode, p.area, p.city, p.eta_minutes, p.is_serviceable, p.warehouse_id FROM pincodes p WHERE p.pincode=$1',
    [pincode]
  );
  const r = rows[0];
  if (!r || !r.is_serviceable || !r.warehouse_id) return { serviceable: false, pincode };
  return { serviceable: true, pincode, area: r.area, city: r.city, eta_minutes: r.eta_minutes, warehouse_id: r.warehouse_id };
};

module.exports = { CARD_SELECT, listProducts, facets, categoryTree, categoryBySlug, productByHandle, suggest, serviceability };
