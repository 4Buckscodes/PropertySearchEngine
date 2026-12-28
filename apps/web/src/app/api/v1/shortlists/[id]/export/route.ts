import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { checkQuota } from "@pse/billing";
import { getWorkspaceState } from "@/lib/workspace-store";
import { formatCurrency, formatDate, VERIFICATION_STATUS_META } from "@/lib/format";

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

  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: "A4" });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Header
    doc
      .fillColor("#184b36")
      .fontSize(10)
      .font("Helvetica-Bold")
      .text("ABUNDANCE ABODE REALTY  ·  PROPERTY SHORTLIST", { characterSpacing: 1.2 });

    doc.moveDown(0.4);
    doc
      .fillColor("#141715")
      .fontSize(20)
      .font("Helvetica-Bold")
      .text(shortlist.title);

    doc.moveDown(0.3);
    doc
      .fillColor("#5c635e")
      .fontSize(9)
      .font("Helvetica")
      .text(
        `Report Ref: ${shortlist.referenceCode}  |  Client Ref: ${client?.referenceCode ?? "N/A"}${client ? ` (${client.fullName})` : ""}  |  Generated: ${formatDate(new Date().toISOString())}`
      );

    doc.moveDown(0.8);
    doc
      .moveTo(48, doc.y)
      .lineTo(547, doc.y)
      .strokeColor("#184b36")
      .lineWidth(1.5)
      .stroke();

    doc.moveDown(0.8);

    // Search Requirements
    if (shortlist.searchRequirements) {
      doc
        .fillColor("#141715")
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("Search Requirements");
      doc.moveDown(0.2);
      doc
        .fillColor("#5c635e")
        .fontSize(9)
        .font("Helvetica")
        .text(shortlist.searchRequirements, { lineGap: 2 });
      doc.moveDown(1);
    }

    // Properties
    props.forEach((p, idx) => {
      if (doc.y > 680) {
        doc.addPage();
      }
      const status = VERIFICATION_STATUS_META[p.verificationStatus].label;
      doc
        .fillColor("#5c635e")
        .fontSize(8)
        .font("Helvetica-Bold")
        .text(`OPTION ${idx + 1}  ·  ${status.toUpperCase()}`);

      doc.moveDown(0.15);
      doc
        .fillColor("#141715")
        .fontSize(13)
        .font("Helvetica-Bold")
        .text(p.title);

      doc.moveDown(0.2);
      doc
        .fillColor("#184b36")
        .fontSize(12)
        .font("Helvetica-Bold")
        .text(formatCurrency(p.askingPrice, p.currency));

      doc.moveDown(0.2);
      doc
        .fillColor("#5c635e")
        .fontSize(9)
        .font("Helvetica")
        .text(
          `${p.locationArea}${p.locationSubArea ? `, ${p.locationSubArea}` : ""}, ${p.city}  |  ${p.bedrooms ?? "—"} Bed / ${p.bathrooms ?? "—"} Bath  |  Title: ${p.advertisedTitle ?? "Unknown"}  |  Published: ${formatDate(p.dates.originalPublicationDate)}`
        );

      if (shortlist.itemNotes[p.id]) {
        doc.moveDown(0.25);
        doc
          .fillColor("#141715")
          .fontSize(9)
          .font("Helvetica")
          .text(`Agent Note: ${shortlist.itemNotes[p.id]}`);
      }

      if (shortlist.includeSourceLinks && p.sources[0]) {
        doc.moveDown(0.2);
        doc
          .fillColor("#184b36")
          .fontSize(9)
          .font("Helvetica")
          .text("Original Advertisement Link", {
            link: p.sources[0].originalUrl,
            underline: true,
          });
      }

      doc.moveDown(0.6);
      doc
        .moveTo(48, doc.y)
        .lineTo(547, doc.y)
        .strokeColor("#e4e4de")
        .lineWidth(0.75)
        .stroke();
      doc.moveDown(0.6);
    });

    // Comparison Summary
    if (shortlist.comparisonSummary) {
      doc.moveDown(0.4);
      doc
        .fillColor("#141715")
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("Comparison Summary");
      doc.moveDown(0.2);
      doc
        .fillColor("#5c635e")
        .fontSize(9)
        .font("Helvetica")
        .text(shortlist.comparisonSummary, { lineGap: 2 });
    }

    // Disclaimer
    doc.moveDown(1.2);
    doc
      .fillColor("#5c635e")
      .fontSize(8)
      .font("Helvetica")
      .text(
        "Disclaimer: Advertised asking prices and title claims are compiled from public listings and agent disclosures. They do not constitute independent legal title verification or a certified market valuation. Always confirm availability and instruct a qualified solicitor prior to financial commitment.",
        { lineGap: 1.5 }
      );

    doc.end();
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${shortlist.referenceCode}.pdf"`,
      "Content-Length": String(pdfBuffer.length),
    },
  });
}
