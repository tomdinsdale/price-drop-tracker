import nodemailer from "nodemailer";
import { WatchlistItem, SearchResult, Listing } from "./search";

export async function sendNotification(
  item: WatchlistItem,
  result: SearchResult,
  matches: Listing[]
) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const bestDeal = matches.sort((a, b) => b.discount_pct - a.discount_pct)[0];
  const listingsHtml = matches
    .map(
      (l) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;">${l.retailer}${l.trusted ? ' <span style="font-size:11px;background:#e8f4fd;color:#1a6fa8;padding:2px 6px;border-radius:4px;">trusted</span>' : ""}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;">${l.currency}${l.price.toLocaleString()}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;color:#16a34a;font-weight:500;">${l.discount_pct}% off</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;">${l.in_stock ? "In stock" : "Check site"}${l.size_note && l.size_note !== "unknown" ? ` · ${l.size_note}` : ""}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;"><a href="${l.url}" style="color:#1a6fa8;">View</a></td>
    </tr>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111;">
  <p style="font-size:12px;color:#888;margin:0 0 24px;">Price Drop Tracker</p>
  <h2 style="font-size:20px;font-weight:500;margin:0 0 4px;">${item.item}</h2>
  ${item.size ? `<p style="margin:0 0 16px;color:#666;font-size:14px;">Size: ${item.size}</p>` : ""}
  <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:12px 16px;margin:0 0 24px;">
    <p style="margin:0;font-size:14px;color:#16a34a;">
      Found ${matches.length} listing${matches.length > 1 ? "s" : ""} at ${item.threshold}%+ off — best deal is <strong>${bestDeal.discount_pct}% off</strong> at ${bestDeal.retailer}
    </p>
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:14px;">
    <thead>
      <tr style="background:#f9f9f9;">
        <th style="padding:8px 12px;text-align:left;font-weight:500;color:#666;">Retailer</th>
        <th style="padding:8px 12px;text-align:left;font-weight:500;color:#666;">Price</th>
        <th style="padding:8px 12px;text-align:left;font-weight:500;color:#666;">Discount</th>
        <th style="padding:8px 12px;text-align:left;font-weight:500;color:#666;">Stock</th>
        <th style="padding:8px 12px;text-align:left;font-weight:500;color:#666;">Link</th>
      </tr>
    </thead>
    <tbody>${listingsHtml}</tbody>
  </table>
  <p style="margin:24px 0 0;font-size:12px;color:#aaa;">
    RRP: ${result.rrp_currency}${result.rrp?.toLocaleString()} (${result.rrp_source})
    ${result.rrp_note ? `<br><span style="color:#d97706;">${result.rrp_note}</span>` : ""}
  </p>
  <hr style="border:none;border-top:1px solid #eee;margin:24px 0;">
  <p style="font-size:12px;color:#aaa;">You're receiving this because you added this item to your Price Drop Tracker. Visit your tracker to manage your watchlist.</p>
</body>
</html>`;

  await transporter.sendMail({
    from: `"Price Drop Tracker" <${process.env.SMTP_USER}>`,
    to: item.email,
    subject: `Price drop: ${item.item} — up to ${bestDeal.discount_pct}% off`,
    html,
  });
}
