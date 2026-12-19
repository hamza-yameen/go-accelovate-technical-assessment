import { describe, expect, it } from "vitest";
import { AUDIT_LABELS } from "@/config/audit";
import { AuditAction } from "@/generated/prisma/enums";

describe("audit labels", () => {
  it("has a label for every action, so the Logs page never shows a blank badge", () => {
    for (const action of Object.values(AuditAction)) expect(AUDIT_LABELS[action]).toBeTruthy();
  });
});
