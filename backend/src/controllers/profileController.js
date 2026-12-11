const { getDb } = require('../db/database');

function computeProfileCompletion(user, business) {
  const fields = [
    Boolean(user.full_name && user.full_name.trim()),
    Boolean(user.email && user.email.trim()),
    Boolean(user.phone && user.phone.trim()),
    Boolean(business && business.business_name && business.business_name.trim()),
    Boolean(business && business.business_type && business.business_type.trim()),
    Boolean(business && business.location && business.location.trim()),
  ];
  const completed = fields.filter(Boolean).length;
  const percent = Math.round((completed / fields.length) * 100);
  return {
    completedFields: completed,
    totalFields: fields.length,
    percent,
    status: percent === 100 ? 'Complete' : 'Incomplete',
  };
}

function getProfile(req, res) {
  const db = getDb();
  const user = db
    .prepare('SELECT id, full_name, email, phone, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  const business = db
    .prepare('SELECT id, business_name, business_type, location, updated_at FROM businesses WHERE user_id = ?')
    .get(req.user.id);

  return res.status(200).json({
    user,
    business,
    completion: computeProfileCompletion(user, business),
  });
}

function updateProfile(req, res) {
  const { fullName, phone, businessName, businessType, location } = req.body || {};

  if (!fullName || String(fullName).trim().length < 2) {
    return res.status(400).json({ error: 'Owner full name must be at least 2 characters.' });
  }
  if (!businessName || String(businessName).trim().length < 2) {
    return res.status(400).json({ error: 'Business name must be at least 2 characters.' });
  }
  if (!businessType || String(businessType).trim().length < 2) {
    return res.status(400).json({ error: 'Business type is required.' });
  }
  if (!location || String(location).trim().length < 2) {
    return res.status(400).json({ error: 'Business location is required.' });
  }

  const db = getDb();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE users SET full_name = ?, phone = ? WHERE id = ?').run(
      String(fullName).trim(),
      String(phone || '').trim(),
      req.user.id
    );

    db.prepare(
      `UPDATE businesses
       SET business_name = ?, business_type = ?, location = ?, updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(
      String(businessName).trim(),
      String(businessType).trim(),
      String(location).trim(),
      req.user.id
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getProfile(req, res);
}

module.exports = {
  getProfile,
  updateProfile,
  computeProfileCompletion,
};
