export const ROLES = [
  "Viewer",
  "Security",
  "UIUX",
  "CMO",
  "CTO",
  "Frontend",
  "Backend",
  "Full-Stack",
  "Flutter",
  "Co-Founder",
  "Founder",
  "CEO",
] as const;

export type AdminRole = (typeof ROLES)[number];

export const PRIVILEGED_ROLES: readonly string[] = [
  "CEO",
  "Founder",
  "Co-Founder",
  "CTO",
];

export const ADMIN_MANAGER_ROLES: readonly string[] = [
  "CEO",
  "Founder",
  "Co-Founder",
];

export function canManageAdmin(
  actorRole: string | null | undefined,
  actorId: string | null | undefined,
  targetId: string | null | undefined,
  targetRole: string | null | undefined
): boolean {
  if (actorId && targetId && String(actorId) === String(targetId)) {
    return true;
  }

  if (!actorRole || !ADMIN_MANAGER_ROLES.includes(actorRole)) {
    return false;
  }

  if (actorRole === "CEO") return true;
  if (actorRole === "Founder") return targetRole !== "CEO";
  if (actorRole === "Co-Founder") {
    return targetRole !== "CEO" && targetRole !== "Founder";
  }

  return false;
}

export function canAssignRole(
  actorRole: string | null | undefined,
  targetRole: string
): boolean {
  if (!actorRole) return false;
  if (actorRole === "CEO") return true;
  if (actorRole === "Founder") return targetRole !== "CEO";
  if (actorRole === "Co-Founder") {
    return targetRole !== "CEO" && targetRole !== "Founder";
  }
  return false;
}

export function getAssignableRoles(
  actorRole: string | null | undefined
): string[] {
  return ROLES.filter((role) => canAssignRole(actorRole, role));
}
