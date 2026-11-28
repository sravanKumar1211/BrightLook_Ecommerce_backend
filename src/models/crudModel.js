const { query } = require('../config/db');
const { ApiError, paging, jsonify } = require('../utils/helpers');

/** Entities exposed through the generic admin CRUD endpoints. */
const ENTITIES = {
  categories: { table: 'categories', search: ['name', 'slug'], order: 'parent_id NULLS FIRST, position, id', roles: ['catalog'] },
  brands: { table: 'brands', search: ['name'], order: 'name', roles: ['catalog'] },
  coupons: { table: 'coupons', search: ['code'], order: 'id DESC', roles: ['finance'] },
  banners: { table: 'banners', search: ['title'], order: 'placement, position', roles: ['catalog'] },
  warehouses: { table: 'warehouses', search: ['name'], order: 'id', roles: ['ops'] },
  pincodes: { table: 'pincodes', pk: 'pincode', search: ['pincode', 'area'], order: 'pincode', roles: ['ops'] },
  riders: { table: 'riders', search: ['name', 'phone'], order: 'id', roles: ['ops'] },
  articles: { table: 'articles', search: ['title', 'slug'], order: 'published_at DESC', roles: ['catalog'] },
  faqs: { table: 'faqs', search: ['question'], order: 'topic, position', roles: ['catalog', 'support'] },
  'content-pages': { table: 'content_pages', search: ['title', 'slug'], order: 'id', roles: ['catalog'] },
  testimonials: { table: 'testimonials', search: ['name'], order: 'position', roles: ['catalog'] },
  'price-lists': { table: 'price_list_pages', search: ['title'], order: 'group_name, title', roles: ['catalog'] },
  'calculator-rates': { table: 'calculator_rates', search: ['city', 'item'], order: 'state, city, item', roles: ['ops', 'finance'] },
};

const columnCache = {};
const columnsOf = async (table) => {
  if (!columnCache[table]) {
    const { rows } = await query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1", [table]);
    columnCache[table] = rows.map((r) => r.column_name);
  }
  return columnCache[table];
};

const get = (entity) => {
  const e = ENTITIES[entity];
  if (!e) throw new ApiError(404, 'Unknown entity');
  return { pk: 'id', ...e };
};

const list = async (entity, q) => {
  const e = get(entity);
  const { limit, offset, page } = paging(q, 50, 500);
  const params = [];
  const conds = [];
  if (q.q) {
    params.push(`%${q.q}%`);
    conds.push('(' + e.search.map((c) => `${c}::text ILIKE $1`).join(' OR ') + ')');
  }
  if (q.filter_col && q.filter_val !== undefined) {
    const cols = await columnsOf(e.table);
    if (cols.includes(q.filter_col)) {
      params.push(q.filter_val);
      conds.push(`${q.filter_col}::text = $${params.length}`);
    }
  }
  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  const total = (await query(`SELECT COUNT(*) AS c FROM ${e.table} ${where}`, params)).rows[0].c;
  params.push(limit, offset);
  const { rows } = await query(`SELECT * FROM ${e.table} ${where} ORDER BY ${e.order} LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
  return { rows, total, page, limit };
};

const one = async (entity, id) => {
  const e = get(entity);
  const r = await query(`SELECT * FROM ${e.table} WHERE ${e.pk}=$1`, [id]);
  if (!r.rows[0]) throw new ApiError(404, 'Not found');
  return r.rows[0];
};

const pick = async (e, body, forUpdate) => {
  const cols = await columnsOf(e.table);
  const data = {};
  for (const [k, v] of Object.entries(body || {})) {
    if (!cols.includes(k)) continue;
    if (k === 'id' && e.pk === 'id') continue;
    if (k === 'created_at' || k === 'updated_at') continue;
    if (forUpdate && k === e.pk) continue;
    data[k] = v === '' ? null : jsonify(v);
  }
  return data;
};

const create = async (entity, body) => {
  const e = get(entity);
  const data = await pick(e, body, false);
  const keys = Object.keys(data);
  if (!keys.length) throw new ApiError(400, 'No data provided');
  const r = await query(`INSERT INTO ${e.table} (${keys.join(',')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`, keys.map((k) => data[k]));
  return r.rows[0];
};

const update = async (entity, id, body) => {
  const e = get(entity);
  const data = await pick(e, body, true);
  const keys = Object.keys(data);
  if (!keys.length) return one(entity, id);
  const r = await query(`UPDATE ${e.table} SET ${keys.map((k, i) => `${k}=$${i + 1}`).join(',')} WHERE ${e.pk}=$${keys.length + 1} RETURNING *`, [...keys.map((k) => data[k]), id]);
  if (!r.rows[0]) throw new ApiError(404, 'Not found');
  return r.rows[0];
};

const remove = async (entity, id) => {
  const e = get(entity);
  await query(`DELETE FROM ${e.table} WHERE ${e.pk}=$1`, [id]);
};

module.exports = { ENTITIES, list, one, create, update, remove };
