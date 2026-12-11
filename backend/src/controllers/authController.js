const bcrypt = require('bcryptjs');
const { getDb } = require('../db/database');
const { signToken } = require('../middleware/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildUserResponse(db, userId) {
  const user = db
    .prepare('SELECT id, full_name, email, phone, created_at FROM users WHERE id = ?')
    .get(userId);
  const business = db
    .prepare('SELECT id, business_name, business_type, location, updated_at FROM businesses WHERE user_id = ?')
    .get(userId);
  const consent = db
    .prepare('SELECT consent_status, consent_date, revoked_at, updated_at FROM consent WHERE user_id = ?')
    .get(userId);

  return {
    user,
    business,
    consent: consent || { consent_status: 'pending', consent_date: null, revoked_at: null },
  };
}

function register(req, res) {
  const {
    fullName,
    businessName,
    email,
    phone = '',
    password,
    confirmPassword,
    businessType,
    businessLocation,
  } = req.body || {};

  const errors = [];
  if (!fullName || String(fullName).trim().length < 2) {
    errors.push('Full name must be at least 2 characters.');
  }
  if (!businessName || String(businessName).trim().length < 2) {
    errors.push('Business name must be at least 2 characters.');
  }
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    errors.push('Please provide a valid email address.');
  }
  if (!password || String(password).length < 8) {
    errors.push('Password must be at least 8 characters.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.push('Password and confirmation password do not match.');
  }
  if (!businessType || String(businessType).trim().length < 2) {
    errors.push('Business type is required.');
  }
  if (!businessLocation || String(businessLocation).trim().length < 2) {
    errors.push('Business location is required.');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0], errors });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email address already exists.' });
  }

  const passwordHash = bcrypt.hashSync(String(password), 10);

  db.exec('BEGIN');
  let userId;
  try {
    const userResult = db
      .prepare('INSERT INTO users (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)')
      .run(
        String(fullName).trim(),
        normalizedEmail,
        String(phone || '').trim(),
        passwordHash
      );
    userId = Number(userResult.lastInsertRowid);

    db.prepare(
      'INSERT INTO businesses (user_id, business_name, business_type, location) VALUES (?, ?, ?, ?)'
    ).run(
      userId,
      String(businessName).trim(),
      String(businessType).trim(),
      String(businessLocation).trim()
    );

    db.prepare(
      "INSERT INTO consent (user_id, consent_status) VALUES (?, 'pending')"
    ).run(userId);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const profileData = buildUserResponse(db, userId);
  const token = signToken(profileData.user);

  return res.status(201).json({
    message: 'Account registered successfully.',
    token,
    ...profileData,
  });
}

function login(req, res) {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email address or password.' });
  }

  const profileData = buildUserResponse(db, user.id);
  const token = signToken(profileData.user);

  return res.status(200).json({
    message: 'Logged in successfully.',
    token,
    ...profileData,
  });
}

function me(req, res) {
  const db = getDb();
  const profileData = buildUserResponse(db, req.user.id);
  return res.status(200).json(profileData);
}

function logout(_req, res) {
  // JWT stateless logout acknowledgement; client discards token
  return res.status(200).json({ message: 'Logged out successfully.' });
}

function changePassword(req, res) {
  const { currentPassword, newPassword, confirmNewPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required.' });
  }
  if (String(newPassword).length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  }
  if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
    return res.status(400).json({ error: 'New password and confirmation do not match.' });
  }

  const db = getDb();
  const user = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!user || !bcrypt.compareSync(String(currentPassword), user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  const newHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user.id);

  return res.status(200).json({ message: 'Password updated successfully.' });
}

module.exports = {
  register,
  login,
  me,
  logout,
  changePassword,
  buildUserResponse,
};
