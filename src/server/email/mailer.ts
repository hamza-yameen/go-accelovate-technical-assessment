import "server-only";
import nodemailer from "nodemailer";

export type EmailContent = { subject: string; text: string; html: string };

const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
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
