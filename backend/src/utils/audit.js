const AuditLog = require('../models/AuditLog');

async function recordAudit({ tenant_id = null, branch_id = null, user_id, action, entity_type, entity_id = null, details = {} }) {
  try {
    await AuditLog.create({
      tenant_id,
      branch_id,
      user_id,
      action,
      entity_type,
      entity_id,
      details,
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

module.exports = { recordAudit };

