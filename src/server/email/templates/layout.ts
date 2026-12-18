import type { EmailContent } from "../mailer";

type Email = {
  subject: string;
  heading: string;
  paragraphs: string[];
  button: { label: string; url: string };
  footer?: string;
};

export function appUrl(path: string) {
  return new URL(path, process.env.APP_URL || "http://localhost:3000").toString();
}

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderEmail({ subject, heading, paragraphs, button, footer }: Email): EmailContent {
  const text = [
    heading,
    "",
    ...paragraphs.flatMap((p) => [p, ""]),
    `${button.label}: ${button.url}`,
    ...(footer ? ["", footer] : []),
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
      <p style="margin:0 0 24px;font-size:14px;color:#71717a">Resource Directory</p>
      <h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(heading)}</h1>
      ${paragraphs.map((p) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.5">${escapeHtml(p)}</p>`).join("\n      ")}
      <p style="margin:24px 0">
        <a href="${escapeHtml(button.url)}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:15px">${escapeHtml(button.label)}</a>
      </p>
      <p style="margin:0 0 16px;font-size:13px;color:#71717a;word-break:break-all">Or open this link: ${escapeHtml(button.url)}</p>
      ${footer ? `<p style="margin:0;font-size:13px;color:#71717a">${escapeHtml(footer)}</p>` : ""}
    </div>
  </body>
</html>`;

  return { subject, text, html };
}
