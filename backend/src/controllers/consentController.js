const { getDb } = require('../db/database');

function getConsent(req, res) {
  const db = getDb();
  const consent = db
    .prepare('SELECT consent_status, consent_date, revoked_at, updated_at FROM consent WHERE user_id = ?')
    .get(req.user.id);

  return res.status(200).json({
    consent: consent || { consent_status: 'pending', consent_date: null, revoked_at: null },
  });
}

function updateConsent(req, res) {
  const { status } = req.body || {};
  if (!['accepted', 'revoked'].includes(status)) {
    return res.status(400).json({ error: 'Consent status must be "accepted" or "revoked".' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM consent WHERE user_id = ?').get(req.user.id);

  if (!existing) {
    db.prepare(
      `INSERT INTO consent (user_id, consent_status, consent_date, revoked_at)
       VALUES (?, ?, CASE WHEN ? = 'accepted' THEN datetime('now') ELSE NULL END, CASE WHEN ? = 'revoked' THEN datetime('now') ELSE NULL END)`
    ).run(req.user.id, status, status, status);
  } else if (status === 'accepted') {
    db.prepare(
      `UPDATE consent
       SET consent_status = 'accepted', consent_date = datetime('now'), revoked_at = NULL, updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(req.user.id);
  } else {
    db.prepare(
      `UPDATE consent
       SET consent_status = 'revoked', revoked_at = datetime('now'), updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(req.user.id);
  }

  const updated = db
    .prepare('SELECT consent_status, consent_date, revoked_at, updated_at FROM consent WHERE user_id = ?')
    .get(req.user.id);

  return res.status(200).json({
    message:
      status === 'accepted'
        ? 'Consent recorded. You can review or revoke it anytime in Privacy Settings.'
        : 'Consent has been revoked. New imports are paused until consent is granted again.',
    consent: updated,
  });
}

function deleteAccount(req, res) {
  const db = getDb();
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Account not found.' });
  }
  return res.status(200).json({ message: 'Your account and all associated data have been permanently deleted.' });
}

module.exports = {
  getConsent,
  updateConsent,
  deleteAccount,
};
