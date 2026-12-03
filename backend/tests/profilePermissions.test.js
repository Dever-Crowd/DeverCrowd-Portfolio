const { describe, it, afterEach } = require("node:test");
const assert = require("node:assert/strict");

const roles = require("../utils/roles");
const httpResponse = require("../utils/httpResponse");
const bcrypt = require("bcryptjs");
const Admin = require("../models/admin.schema");
const cache = require("../utils/cache");
const profileService = require("../services/profile.service");
const {
  canManageTargetAdmin,
  canAssignRole,
} = require("../utils/rolePermissions");

describe("Roles & RBAC hierarchy", () => {
  it("includes Founder, Co-Founder, and Full-Stack in roles and Admin schema enum", () => {
    assert.equal(roles.founder, "Founder");
    assert.equal(roles.coFounder, "Co-Founder");
    assert.equal(roles.fullStack, "Full-Stack");

    const enumValues = Admin.schema.path("role").enumValues;
    assert.ok(enumValues.includes("Founder"));
    assert.ok(enumValues.includes("Co-Founder"));
    assert.ok(enumValues.includes("Full-Stack"));
  });

  it("enforces self-only access for non-manager roles and hierarchy for CEO, Founder, Co-Founder", () => {
    // Self access is allowed for all roles
    assert.equal(canManageTargetAdmin(roles.fullStack, "u1", "u1", roles.fullStack), true);
    assert.equal(canManageTargetAdmin(roles.viewer, "u2", "u2", roles.viewer), true);

    // Non-manager roles (including CTO, Frontend, Full-Stack) cannot manage others
    assert.equal(canManageTargetAdmin(roles.cto, "u1", "u2", roles.frontend), false);
    assert.equal(canManageTargetAdmin(roles.fullStack, "u1", "u2", roles.viewer), false);

    // CEO can manage everyone
    assert.equal(canManageTargetAdmin(roles.ceo, "u1", "u2", roles.founder), true);
    assert.equal(canManageTargetAdmin(roles.ceo, "u1", "u3", roles.coFounder), true);

    // Founder can manage everyone except CEO
    assert.equal(canManageTargetAdmin(roles.founder, "u1", "u2", roles.coFounder), true);
    assert.equal(canManageTargetAdmin(roles.founder, "u1", "u3", roles.fullStack), true);
    assert.equal(canManageTargetAdmin(roles.founder, "u1", "u4", roles.ceo), false);

    // Co-Founder can manage others except CEO and Founder
    assert.equal(canManageTargetAdmin(roles.coFounder, "u1", "u2", roles.cto), true);
    assert.equal(canManageTargetAdmin(roles.coFounder, "u1", "u3", roles.fullStack), true);
    assert.equal(canManageTargetAdmin(roles.coFounder, "u1", "u4", roles.founder), false);
    assert.equal(canManageTargetAdmin(roles.coFounder, "u1", "u5", roles.ceo), false);
  });

  it("prevents privilege escalation in role assignment", () => {
    assert.equal(canAssignRole(roles.ceo, roles.ceo), true);
    assert.equal(canAssignRole(roles.ceo, roles.founder), true);

    assert.equal(canAssignRole(roles.founder, roles.coFounder), true);
    assert.equal(canAssignRole(roles.founder, roles.ceo), false);

    assert.equal(canAssignRole(roles.coFounder, roles.fullStack), true);
    assert.equal(canAssignRole(roles.coFounder, roles.founder), false);
    assert.equal(canAssignRole(roles.coFounder, roles.ceo), false);

    assert.equal(canAssignRole(roles.cto, roles.frontend), false);
  });
});

describe("Profile service RBAC enforcement", () => {
  const originalFindById = Admin.findById;
  const originalFindOne = Admin.findOne;
  const originalFindByIdAndDelete = Admin.findByIdAndDelete;
  const originalDelKeys = cache.delKeys;

  afterEach(() => {
    Admin.findById = originalFindById;
    Admin.findOne = originalFindOne;
    Admin.findByIdAndDelete = originalFindByIdAndDelete;
    cache.delKeys = originalDelKeys;
  });

  it("blocks non-CEO/Founder/Co-Founder from editing another user", async () => {
    Admin.findById = async () => ({
      _id: "target-1",
      username: "targetuser",
      role: roles.frontend,
      email: "t@devercrowd.com",
      nickname: "Target",
    });

    await assert.rejects(
      () =>
        profileService.updateProfileById({
          actor: { id: "actor-1", role: roles.cto },
          targetId: "target-1",
          payload: { nickname: "Hacked" },
        }),
      (err) => err.statusCode === httpResponse.status.unauthorized
    );
  });

  it("blocks Co-Founder from editing or deleting Founder", async () => {
    Admin.findById = async () => ({
      _id: "founder-1",
      username: "founderuser",
      role: roles.founder,
      email: "f@devercrowd.com",
      nickname: "Founder",
    });

    await assert.rejects(
      () =>
        profileService.updateProfileById({
          actor: { id: "cofounder-1", role: roles.coFounder },
          targetId: "founder-1",
          payload: { nickname: "Changed" },
        }),
      (err) => err.statusCode === httpResponse.status.unauthorized
    );

    await assert.rejects(
      () =>
        profileService.deleteProfileById({
          actor: { id: "cofounder-1", role: roles.coFounder },
          targetId: "founder-1",
        }),
      (err) => err.statusCode === httpResponse.status.unauthorized
    );
  });

  it("blocks self role-escalation for non-manager users", async () => {
    Admin.findById = async () => ({
      _id: "user-1",
      username: "devuser",
      role: roles.fullStack,
      email: "dev@devercrowd.com",
      nickname: "Dev",
    });

    await assert.rejects(
      () =>
        profileService.updateProfileById({
          actor: { id: "user-1", role: roles.fullStack },
          targetId: "user-1",
          payload: { role: roles.ceo },
        }),
      (err) => err.statusCode === httpResponse.status.unauthorized
    );
  });

  it("allows self profile update and issues refreshed token when username changes", async () => {
    process.env.JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || "test-secret-key";
    let saved = false;
    const mockDoc = {
      _id: "user-1",
      username: "oldname",
      role: roles.fullStack,
      email: "dev@devercrowd.com",
      nickname: "Dev",
      pic: null,
      tokenVersion: 0,
      save: async () => {
        saved = true;
      },
      toObject() {
        return { ...this };
      },
    };

    Admin.findById = async () => mockDoc;
    Admin.findOne = () => ({
      select: () => ({
        lean: async () => null,
      }),
    });
    cache.delKeys = async () => {};

    const result = await profileService.updateProfileById({
      actor: { id: "user-1", role: roles.fullStack },
      targetId: "user-1",
      payload: { username: "newname", nickname: "Updated" },
    });

    assert.equal(saved, true);
    assert.equal(result.user.username, "newname");
    assert.equal(result.user.nickname, "Updated");
    assert.ok(typeof result.token === "string" && result.token.length > 0);
  });

  it("blocks even CEO from changing their own role", async () => {
    Admin.findById = async () => ({
      _id: "ceo-1",
      username: "ceouser",
      role: roles.ceo,
      email: "ceo@devercrowd.com",
      nickname: "CEO",
    });

    await assert.rejects(
      () =>
        profileService.updateProfileById({
          actor: { id: "ceo-1", role: roles.ceo },
          targetId: "ceo-1",
          payload: { role: roles.founder },
        }),
      (err) => err.statusCode === httpResponse.status.unauthorized
    );
  });

  it("requires valid currentPassword when updating own password", async () => {
    process.env.JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || "test-secret-key";
    const oldHash = await bcrypt.hash("OldPass@1", 10);
    const mockDoc = {
      _id: "user-1",
      username: "devuser",
      role: roles.fullStack,
      email: "dev@devercrowd.com",
      nickname: "Dev",
      password: oldHash,
      pic: null,
      tokenVersion: 0,
      save: async () => {},
      toObject() {
        return { ...this };
      },
    };

    Admin.findById = async () => mockDoc;
    cache.delKeys = async () => {};

    // Missing currentPassword -> 400
    await assert.rejects(
      () =>
        profileService.updateProfileById({
          actor: { id: "user-1", role: roles.fullStack },
          targetId: "user-1",
          payload: { password: "NewPass@1" },
        }),
      (err) => err.statusCode === httpResponse.status.badrequest
    );

    // Wrong currentPassword -> 400
    await assert.rejects(
      () =>
        profileService.updateProfileById({
          actor: { id: "user-1", role: roles.fullStack },
          targetId: "user-1",
          payload: { currentPassword: "WrongPass@1", password: "NewPass@1" },
        }),
      (err) => err.statusCode === httpResponse.status.badrequest
    );

    // Valid currentPassword -> succeeds
    const result = await profileService.updateProfileById({
      actor: { id: "user-1", role: roles.fullStack },
      targetId: "user-1",
      payload: { currentPassword: "OldPass@1", password: "NewPass@1" },
    });
    assert.ok(typeof result.token === "string" && result.token.length > 0);
  });
});
