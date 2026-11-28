const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { ApiError } = require('../utils/helpers');

const DEV = process.env.NODE_ENV !== 'production' || process.env.DEMO_OTP === 'true';
const hashOtp = (otp) => bcrypt.hashSync(otp, 8);

const sendOtp = async (phone) => {
  const otp = DEV ? '123456' : String(Math.floor(100000 + Math.random() * 900000));
  await query('UPDATE otp_codes SET used=true WHERE phone=$1 AND used=false', [phone]);
  await query("INSERT INTO otp_codes (phone, code_hash, expires_at) VALUES ($1,$2, now() + interval '10 minutes')", [phone, hashOtp(otp)]);
  // TODO: integrate an SMS provider in production. In dev the OTP is always 123456.
  if (DEV) console.log(`[OTP] ${phone} -> ${otp}`);
  return DEV ? otp : undefined;
};

const verifyOtp = async (phone, otp, name) => {
  const { rows } = await query('SELECT * FROM otp_codes WHERE phone=$1 AND used=false AND expires_at > now() ORDER BY id DESC LIMIT 1', [phone]);
  const rec = rows[0];
  if (!rec || !bcrypt.compareSync(String(otp), rec.code_hash)) throw new ApiError(400, 'Invalid or expired OTP');
  await query('UPDATE otp_codes SET used=true WHERE id=$1', [rec.id]);
  let { rows: urows } = await query('SELECT * FROM users WHERE phone=$1', [phone]);
  if (!urows[0]) {
    urows = (await query("INSERT INTO users (phone, name, role) VALUES ($1,$2,'customer') RETURNING *", [phone, name || null])).rows;
  } else if (name && !urows[0].name) {
    urows = (await query('UPDATE users SET name=$1 WHERE id=$2 RETURNING *', [name, urows[0].id])).rows;
  }
  if (urows[0].is_blocked) throw new ApiError(403, 'Your account has been blocked. Contact support.');
  return urows[0];
};

const adminLogin = async (email, password) => {
  const { rows } = await query("SELECT * FROM users WHERE LOWER(email)=LOWER($1) AND role <> 'customer'", [email]);
  const u = rows[0];
  if (!u || !u.password_hash || !bcrypt.compareSync(password, u.password_hash)) throw new ApiError(401, 'Invalid email or password');
  if (u.is_blocked) throw new ApiError(403, 'Account disabled');
  return u;
};

const publicUser = (u) => ({ id: u.id, name: u.name, phone: u.phone, email: u.email, role: u.role });

const updateProfile = async (id, { name, email }) => {
  const { rows } = await query('UPDATE users SET name=COALESCE($1,name), email=COALESCE($2,email), updated_at=now() WHERE id=$3 RETURNING *', [name, email, id]);
  return rows[0];
};

// addresses
const addresses = async (userId) => (await query('SELECT * FROM addresses WHERE user_id=$1 ORDER BY is_default DESC, id DESC', [userId])).rows;

const saveAddress = async (userId, id, a) => {
  if (!/^\d{6}$/.test(String(a.pincode || ''))) throw new ApiError(400, 'Enter a valid 6-digit pincode');
  if (a.is_default) await query('UPDATE addresses SET is_default=false WHERE user_id=$1', [userId]);
  const vals = [a.label || 'Site', a.contact_name || null, a.contact_phone || null, a.line1, a.line2 || null, a.city || 'Bangalore', a.state || 'Karnataka', a.pincode, !!a.is_default];
  if (id) {
    const r = await query(
      `UPDATE addresses SET label=$1, contact_name=$2, contact_phone=$3, line1=$4, line2=$5, city=$6, state=$7, pincode=$8, is_default=$9, updated_at=now()
       WHERE id=$10 AND user_id=$11 RETURNING *`,
      [...vals, id, userId]
    );
    if (!r.rows[0]) throw new ApiError(404, 'Address not found');
    return r.rows[0];
  }
  const first = (await query('SELECT COUNT(*) AS c FROM addresses WHERE user_id=$1', [userId])).rows[0].c === 0;
  vals[8] = vals[8] || first;
  return (await query(
    `INSERT INTO addresses (label, contact_name, contact_phone, line1, line2, city, state, pincode, is_default, user_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [...vals, userId]
  )).rows[0];
};

const deleteAddress = async (userId, id) => query('DELETE FROM addresses WHERE id=$1 AND user_id=$2', [id, userId]);

const wallet = async (userId) => {
  const [bal, tx] = await Promise.all([
    query('SELECT COALESCE(SUM(amount),0) AS balance FROM wallet_transactions WHERE user_id=$1', [userId]),
    query('SELECT * FROM wallet_transactions WHERE user_id=$1 ORDER BY id DESC LIMIT 100', [userId]),
  ]);
  return { balance: bal.rows[0].balance, transactions: tx.rows };
};

module.exports = { sendOtp, verifyOtp, adminLogin, publicUser, updateProfile, addresses, saveAddress, deleteAddress, wallet };
