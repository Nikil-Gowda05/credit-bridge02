const jwt = require('jsonwebtoken');
const { getDb } = require('../db/database');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'creditbridge-hackathon-dev-secret-change-in-prod';
}

function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const payload = jwt.verify(match[1], getJwtSecret());
    const db = getDb();
    const user = db
      .prepare('SELECT id, full_name, email, phone, created_at FROM users WHERE id = ?')
      .get(payload.userId);

    if (!user) {
      return res.status(401).json({ error: 'Invalid session. Account no longer exists.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

module.exports = {
  authenticate,
  signToken,
};
