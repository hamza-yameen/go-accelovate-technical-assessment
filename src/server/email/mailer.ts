import "server-only";
import nodemailer from "nodemailer";

export type EmailContent = { subject: string; text: string; html: string };

const port = Number(process.env.SMTP_PORT) || 587;

const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 is TLS from the start; 587 and 2525 upgrade with STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      // Fail in seconds, not Nodemailer's default 2 minutes, when the mail server can't be
      // reached (for example a host that blocks outbound SMTP ports), so the admin isn't left waiting.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    })
  : null;

export async function sendEmail(to: string, content: EmailContent) {
  if (!transport) {
    console.log(`Email (SMTP not set) to ${to}: ${content.subject}\n${content.text}`);
    return;
  }
  await transport.sendMail({
    from: process.env.SMTP_FROM || "Resource Directory <no-reply@example.com>",
    to,
    ...content,
  });
}
