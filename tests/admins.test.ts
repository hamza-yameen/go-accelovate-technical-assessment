import { describe, expect, it } from "vitest";
import {
  acceptInviteSchema,
  blockedChange,
  expiryLabel,
  inviteExpiryHours,
  inviteState,
} from "@/validators/admins";

describe("inviteState", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  const later = new Date("2026-12-20T12:00:00Z");
  const earlier = new Date("2026-12-17T12:00:00Z");

  it("tells valid, expired, used and unknown links apart", () => {
    expect(inviteState(null, now)).toBe("invalid");
    expect(inviteState({ usedAt: null, expiresAt: later }, now)).toBe("valid");
    expect(inviteState({ usedAt: null, expiresAt: earlier }, now)).toBe("expired");
    expect(inviteState({ usedAt: earlier, expiresAt: later }, now)).toBe("used");
    // A used invite says "used" even after it expires.
    expect(inviteState({ usedAt: earlier, expiresAt: earlier }, now)).toBe("used");
  });
});

describe("blockedChange", () => {
  const superAdmin = { id: "s", role: "SUPER_ADMIN" as const };
  const admin = { id: "a", role: "ADMIN" as const };
  const active = { role: "ADMIN" as const, status: "ACTIVE" as const };

  it("never deletes, disables or demotes a super admin", () => {
    expect(blockedChange(superAdmin, "other", "delete")).toBe("Super admins can't be deleted.");
    expect(blockedChange(superAdmin, "other", { role: "SUPER_ADMIN", status: "DISABLED" })).toBe(
      "Super admins can't be disabled.",
    );
    expect(blockedChange(superAdmin, "other", active)).toBe(
      "Super admins can't be changed to Admin.",
    );
    expect(blockedChange(superAdmin, "other", { role: "SUPER_ADMIN", status: "ACTIVE" })).toBe(
      null,
    );
  });

  it("stops you deleting or disabling yourself", () => {
    expect(blockedChange(admin, "a", "delete")).toBe("You can't delete your own account.");
    expect(blockedChange(admin, "a", { ...active, status: "DISABLED" })).toBe(
      "You can't disable your own account.",
    );
  });

  it("lets a super admin manage other admins", () => {
    expect(blockedChange(admin, "s", "delete")).toBe(null);
    expect(blockedChange(admin, "s", { ...active, status: "DISABLED" })).toBe(null);
    expect(blockedChange(admin, "s", { role: "SUPER_ADMIN", status: "ACTIVE" })).toBe(null);
  });
});

describe("acceptInviteSchema", () => {
  it("needs matching passwords of at least 8 characters", () => {
    const ok = { name: "Ada", password: "long-enough", confirmPassword: "long-enough" };
    expect(acceptInviteSchema.safeParse(ok).success).toBe(true);
    expect(acceptInviteSchema.safeParse({ ...ok, confirmPassword: "different!" }).success).toBe(
      false,
    );
    expect(
      acceptInviteSchema.safeParse({ ...ok, password: "short", confirmPassword: "short" }).success,
    ).toBe(false);
  });
});

describe("invite expiry", () => {
  it("reads INVITE_EXPIRY_HOURS and falls back to 48 for missing or bad values", () => {
    expect(inviteExpiryHours("72")).toBe(72);
    expect(inviteExpiryHours(undefined)).toBe(48);
    expect(inviteExpiryHours("abc")).toBe(48);
    expect(inviteExpiryHours("0")).toBe(48);
    expect(inviteExpiryHours("1.5")).toBe(48);
  });

  it("shows whole days as days and the rest as hours", () => {
    expect(expiryLabel(48)).toBe("2 days");
    expect(expiryLabel(24)).toBe("1 day");
    expect(expiryLabel(36)).toBe("36 hours");
    expect(expiryLabel(1)).toBe("1 hour");
  });
});
