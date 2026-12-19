import { describe, expect, it } from "vitest";
import { adminInvitationEmail } from "@/server/email/templates/admin-invitation";
import { adminJoinedEmail } from "@/server/email/templates/admin-joined";

describe("email templates", () => {
  it("puts the invite link in both the HTML and the text version", () => {
    const email = adminInvitationEmail({
      inviterName: "Ada",
      roleLabel: "Admin",
      token: "tok123",
      expiresIn: "2 days",
    });
    expect(email.text).toContain("http://localhost:3000/invite/tok123");
    expect(email.html).toContain('href="http://localhost:3000/invite/tok123"');
    expect(email.text).toContain("expires in 2 days");
  });

  it("escapes names so they can't add HTML", () => {
    const email = adminJoinedEmail({
      name: "<b>Eve</b>",
      email: "e@example.com",
      roleLabel: "Admin",
    });
    expect(email.html).toContain("&lt;b&gt;Eve&lt;/b&gt;");
    expect(email.html).not.toContain("<b>Eve</b>");
    expect(email.text).toContain("<b>Eve</b> (e@example.com)"); // plain text needs no escaping
  });
});
