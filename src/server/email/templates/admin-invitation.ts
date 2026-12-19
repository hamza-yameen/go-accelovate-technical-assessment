import { appUrl, renderEmail } from "./layout";

export function adminInvitationEmail(data: {
  inviterName: string;
  roleLabel: string;
  token: string;
  expiresIn: string; // e.g. "2 days"
}) {
  return renderEmail({
    subject: "You're invited to the Resource Directory admin portal",
    heading: "You're invited",
    paragraphs: [
      `${data.inviterName} invited you to join the Resource Directory admin portal as ${data.roleLabel}.`,
      "Choose your name and a password to set up your account.",
    ],
    button: { label: "Accept invitation", url: appUrl(`/invite/${data.token}`) },
    footer: `This link works once and expires in ${data.expiresIn}. If you weren't expecting it, you can ignore this email.`,
  });
}
