const roles = require("./roles");

const ALL_ROLES = Object.values(roles);

// Roles with elevated access to general dashboard resources (blogs, projects, pricing, stats, tasks, messages)
const PRIVILEGED_ROLES = [
  roles.ceo,
  roles.founder,
  roles.coFounder,
  roles.cto,
];

// Roles permitted to edit/delete other admin accounts
const ADMIN_MANAGER_ROLES = [
  roles.ceo,
  roles.founder,
  roles.coFounder,
];

/**
 * Determine whether `actorRole` (with `actorId`) can edit or delete `targetRole` (with `targetId`).
 * - Any admin can manage their own profile.
 * - Only CEO, Founder, and Co-Founder can manage other admins.
 * - Founder can manage everyone except CEO.
 * - Co-Founder can manage everyone except CEO and Founder.
 */
function canManageTargetAdmin(actorRole, actorId, targetId, targetRole) {
  if (actorId && targetId && String(actorId) === String(targetId)) {
    return true;
  }

  if (!ADMIN_MANAGER_ROLES.includes(actorRole)) {
    return false;
  }

  if (actorRole === roles.ceo) {
    return true;
  }

  if (actorRole === roles.founder) {
    return targetRole !== roles.ceo;
  }

  if (actorRole === roles.coFounder) {
    return targetRole !== roles.ceo && targetRole !== roles.founder;
  }

  return false;
}

/**
 * Determine whether `actorRole` is allowed to assign `targetRole` to an admin.
 * Prevents privilege escalation (e.g. Co-Founder assigning Founder or CEO).
 */
function canAssignRole(actorRole, targetRole) {
  if (!ALL_ROLES.includes(targetRole)) {
    return false;
  }

  if (actorRole === roles.ceo) {
    return true;
  }

  if (actorRole === roles.founder) {
    return targetRole !== roles.ceo;
  }

  if (actorRole === roles.coFounder) {
    return targetRole !== roles.ceo && targetRole !== roles.founder;
  }

  return false;
}

module.exports = {
  ALL_ROLES,
  PRIVILEGED_ROLES,
  ADMIN_MANAGER_ROLES,
  canManageTargetAdmin,
  canAssignRole,
};
