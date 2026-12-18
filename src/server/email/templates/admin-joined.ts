import { appUrl, renderEmail } from "./layout";

export function adminJoinedEmail(data: { name: string; email: string; roleLabel: string }) {
  return renderEmail({
    subject: "A new admin joined the Resource Directory",
    heading: "A new admin joined",
    paragraphs: [
      `${data.name} (${data.email}) accepted their invitation and joined as ${data.roleLabel}.`,
    ],
    button: { label: "Manage admins", url: appUrl("/admin/admins") },
  });
}
