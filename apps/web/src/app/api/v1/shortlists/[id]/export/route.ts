import { NextResponse } from "next/server";
import { checkQuota } from "@pse/billing";
import { getWorkspaceState } from "@/lib/workspace-store";
import { formatCurrency, formatDate, VERIFICATION_STATUS_META } from "@/lib/format";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const state = getWorkspaceState();
  const shortlist = state.shortlists.find((s) => s.id === id);

  if (!shortlist) {
    return NextResponse.json({ error: "Shortlist not found" }, { status: 404 });
  }

  const quota = checkQuota(
    state.organisation.subscriptionPlan,
    "pdfExports",
    state.usage.pdfExports
  );
  if (!quota.allowed) {
    return NextResponse.json({ error: quota.message, quota }, { status: 429 });
  }

  const client = state.clients.find((c) => c.id === shortlist.clientId);
  const props = state.properties.filter((p) => shortlist.propertyIds.includes(p.id));

  state.usage.pdfExports += 1;

  const itemsHtml = props
    .map((p, idx) => {
      const status = VERIFICATION_STATUS_META[p.verificationStatus].label;
      const srcLink =
        shortlist.includeSourceLinks && p.sources[0]
          ? `<p><a href="${escapeHtml(p.sources[0].originalUrl)}" target="_blank" rel="noopener noreferrer">Original Advertisement Link</a></p>`
          : "";
      const note = shortlist.itemNotes[p.id]
        ? `<p><strong>Agent Note:</strong> ${escapeHtml(shortlist.itemNotes[p.id])}</p>`
        : "";
      return `
        <section style="border:1px solid #d4d4ce;border-radius:8px;padding:16px;margin-bottom:16px;page-break-inside:avoid;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
            <div>
              <div style="font-size:11px;color:#5c635e;">Option ${idx + 1}</div>
              <h3 style="margin:4px 0 0;font-size:16px;">${escapeHtml(p.title)}</h3>
            </div>
            <div style="text-align:right;">
              <div style="font-size:16px;font-weight:700;">${escapeHtml(formatCurrency(p.askingPrice, p.currency))}</div>
              <div style="font-size:11px;color:#184b36;font-weight:600;">${escapeHtml(status)}</div>
            </div>
          </div>
          <p style="font-size:12px;color:#5c635e;margin:8px 0;">
            ${escapeHtml(p.locationArea)}${p.locationSubArea ? `, ${escapeHtml(p.locationSubArea)}` : ""} &middot;
            ${p.bedrooms ?? "—"} Bed / ${p.bathrooms ?? "—"} Bath &middot;
            Advertised Title: ${escapeHtml(p.advertisedTitle ?? "Unknown")} &middot;
            Published: ${escapeHtml(formatDate(p.dates.originalPublicationDate))}
          </p>
          ${note}
          ${srcLink}
        </section>
      `;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(shortlist.title)} — Abundance Abode Realty</title>
</head>
<body style="font-family:Inter,Arial,sans-serif;color:#141715;max-width:820px;margin:0 auto;padding:32px;">
  <header style="border-bottom:2px solid #184b36;padding-bottom:16px;margin-bottom:24px;">
    <div style="font-size:11px;letter-spacing:0.18em;font-weight:700;color:#184b36;">ABUNDANCE ABODE REALTY &middot; PROPERTY SHORTLIST</div>
    <h1 style="font-family:Georgia,serif;font-size:26px;margin:8px 0 4px;">${escapeHtml(shortlist.title)}</h1>
    <div style="font-size:12px;color:#5c635e;">
      Report Ref: ${escapeHtml(shortlist.referenceCode)} &middot;
      Client Ref: ${escapeHtml(client?.referenceCode ?? "N/A")}
      ${client ? `(${escapeHtml(client.fullName)})` : ""} &middot;
      Generated: ${escapeHtml(formatDate(new Date().toISOString()))}
    </div>
  </header>
  <div style="background:#f2f2ee;border-radius:6px;padding:12px 16px;margin-bottom:24px;font-size:13px;">
    <strong>Search Requirements:</strong> ${escapeHtml(shortlist.searchRequirements)}
  </div>
  ${itemsHtml}
  <footer style="border-top:1px solid #d4d4ce;padding-top:14px;margin-top:24px;font-size:11px;color:#5c635e;line-height:1.5;">
    <strong>Disclaimer:</strong> Advertised asking prices and title claims are compiled from public listings and agent disclosures. They do not constitute independent legal title verification or a certified market valuation. Always confirm availability and instruct a qualified solicitor prior to financial commitment.
  </footer>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${shortlist.referenceCode}.html"`,
    },
  });
}
