import "server-only";

import { createTransport } from "nodemailer";

import { getSiteOrigin } from "@/lib/site-origin";

const MAX_RECIPIENTS_PER_MESSAGE = 50;

export function getTeamUpdateMailConfig() {
  const user = process.env.BUSINESS_MANDATE_SMTP_USER?.trim();
  const pass = process.env.BUSINESS_MANDATE_SMTP_APP_PASSWORD?.replace(
    /\s/g,
    "",
  );
  return user && pass ? { user, pass } : null;
}

const emailHtmlCharacters: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) => emailHtmlCharacters[character],
  );
}

function formatTeamUpdateEmail(update: { title: string; message: string }) {
  const siteUrl = getSiteOrigin();
  const dashboardUrl = siteUrl
    ? new URL("/business-mandate/dashboard", siteUrl).href
    : null;
  const reason =
    "You’re receiving this update because you are the lead of a registered Business Mandate team.";
  const button = dashboardUrl
    ? `<p style="margin:24px 0 0"><a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;border-radius:8px;background:#181818;color:#ffffff;font-size:15px;font-weight:bold;line-height:22px;padding:12px 18px;text-decoration:none">Open team dashboard</a></p>`
    : "";
  const text = [
    update.title,
    "Hi team,",
    update.message,
    ...(dashboardUrl ? [`View your team dashboard: ${dashboardUrl}`] : []),
    "E-Cell, MIT Manipal",
    reason,
  ].join("\n\n");

  return {
    subject: `[Business Mandate] ${update.title}`,
    text,
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(update.title)}</title>
</head>
<body style="margin:0;background:#f1f0ed;color:#161616;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f0ed">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;border:1px solid #e2e0db;border-radius:12px;background:#ffffff">
        <tr><td style="border-radius:11px 11px 0 0;background:#181818;padding:20px 24px;color:#ffffff">
          <p style="margin:0;font-size:18px;font-weight:bold;line-height:24px">Business Mandate</p>
          <p style="margin:4px 0 0;color:#e0e0e0;font-size:13px;line-height:19px">E-Cell, MIT Manipal</p>
        </td></tr>
        <tr><td style="padding:24px">
          <h1 style="margin:0 0 18px;font-size:25px;line-height:32px;overflow-wrap:anywhere">${escapeHtml(update.title)}</h1>
          <p style="margin:0 0 12px;font-size:16px;line-height:25px">Hi team,</p>
          <p style="margin:0;font-size:16px;line-height:25px;overflow-wrap:anywhere">${escapeHtml(update.message).replace(/\r\n?|\n/g, "<br>")}</p>
          ${button}
        </td></tr>
        <tr><td style="border-top:1px solid #e2e0db;padding:16px 24px;color:#535353;font-size:13px;line-height:20px">${reason}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  };
}

export async function sendTeamUpdateEmail(
  auth: NonNullable<ReturnType<typeof getTeamUpdateMailConfig>>,
  recipients: string[],
  update: { title: string; message: string },
) {
  const transport = createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    auth,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  const message = formatTeamUpdateEmail(update);
  let accepted = 0;
  let attempted = 0;
  const sendUntil = Date.now() + 25_000;

  for (
    let index = 0;
    index < recipients.length;
    index += MAX_RECIPIENTS_PER_MESSAGE
  ) {
    if (Date.now() >= sendUntil) break;
    const bcc = recipients.slice(index, index + MAX_RECIPIENTS_PER_MESSAGE);
    attempted += bcc.length;
    try {
      const delivery = await transport.sendMail({
        from: { name: "E-Cell, MIT Manipal", address: auth.user },
        bcc,
        ...message,
      });
      accepted += delivery.accepted.length;
    } catch (error) {
      // Log the SMTP status without logging credentials or recipient addresses.
      const smtpError = error as { code?: string; responseCode?: number };
      console.error("Business Mandate update SMTP failed", {
        code: smtpError.code,
        responseCode: smtpError.responseCode,
      });
    }
  }
  transport.close();

  return { accepted, attempted, total: recipients.length };
}
