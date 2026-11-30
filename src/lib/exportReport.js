"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

function formatRs(amount) {
  const n = Number(amount || 0);
  return n > 0 ? `Rs. ${n.toLocaleString("en-IN")}` : "-";
}

function formatRupee(amount) {
  const n = Number(amount || 0);
  return n > 0 ? `₹${n.toLocaleString("en-IN")}` : "-";
}

function formatDate(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function shareOrDownload(blob, filename, title, text, shareFirst = false) {
  if (shareFirst && typeof navigator !== "undefined" && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: blob.type });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text });
        return "shared";
      }
    } catch (err) {
      if (err?.name === "AbortError") return "cancelled";
    }
  }
  triggerDownload(blob, filename);
  return "downloaded";
}

function splitStudents(students, filter) {
  const unpaid = students.filter((s) => s.fee_status === "unpaid");
  const paid = students.filter((s) => s.fee_status === "paid");

  const unpaidTotal = unpaid.reduce((sum, s) => sum + (Number(s.monthly_fee) || 0), 0);
  const paidTotal = paid.reduce(
    (sum, s) => sum + (Number(s.amount_paid) || Number(s.monthly_fee) || 0),
    0
  );

  return {
    unpaid,
    paid,
    unpaidTotal,
    paidTotal,
    showUnpaid: filter === "both" || filter === "unpaid",
    showPaid: filter === "both" || filter === "paid",
  };
}

/**
 * Generates and downloads/shares a clean A4 PDF report for the PG Owner.
 */
export async function exportFeeReportPDF({
  pgName,
  month,
  monthLabel,
  students,
  filter = "both", // "both" | "unpaid" | "paid"
  shareFirst = false,
}) {
  const { unpaid, paid, unpaidTotal, paidTotal, showUnpaid, showPaid } = splitStudents(
    students,
    filter
  );

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const generatedOn = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Top Header Banner
  doc.setFillColor(20, 24, 31);
  doc.roundedRect(14, 12, 182, 24, 4, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(`${pgName || "The Elite Stay PG"} - Fee Report`, 20, 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Month: ${monthLabel}   |   Generated: ${generatedOn}`, 20, 30);

  // Summary Pills Row
  doc.setFillColor(254, 242, 242);
  doc.roundedRect(14, 41, 58, 16, 3, 3, "F");
  doc.setTextColor(190, 18, 60);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(`UNPAID: ${unpaid.length} Students`, 18, 48);
  doc.setFont("helvetica", "normal");
  doc.text(`Pending: ${formatRs(unpaidTotal)}`, 18, 53.5);

  doc.setFillColor(236, 253, 245);
  doc.roundedRect(76, 41, 58, 16, 3, 3, "F");
  doc.setTextColor(4, 120, 87);
  doc.setFont("helvetica", "bold");
  doc.text(`PAID: ${paid.length} Students`, 80, 48);
  doc.setFont("helvetica", "normal");
  doc.text(`Collected: ${formatRs(paidTotal)}`, 80, 53.5);

  doc.setFillColor(241, 245, 249);
  doc.roundedRect(138, 41, 58, 16, 3, 3, "F");
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "bold");
  doc.text(`TOTAL: ${students.length} Students`, 142, 48);
  doc.setFont("helvetica", "normal");
  doc.text(`Report: ${filter.toUpperCase()}`, 142, 53.5);

  let cursorY = 65;

  if (showUnpaid) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(190, 18, 60);
    doc.text(`Unpaid Students (${unpaid.length})`, 14, cursorY);

    autoTable(doc, {
      startY: cursorY + 3,
      head: [["#", "Student Name", "Phone Number", "Room No", "Monthly Fee", "Status"]],
      body:
        unpaid.length > 0
          ? unpaid.map((s, idx) => [
              idx + 1,
              s.name,
              `+${s.phone}`,
              s.room_no || "-",
              formatRs(s.monthly_fee),
              "UNPAID",
            ])
          : [["-", "No unpaid students for this month", "-", "-", "-", "-"]],
      styles: { fontSize: 9, cellPadding: 2.8 },
      headStyles: { fillColor: [190, 18, 60], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [255, 248, 248] },
      margin: { left: 14, right: 14 },
    });

    cursorY = (doc.lastAutoTable?.finalY || cursorY + 20) + 10;
  }

  if (showPaid) {
    if (cursorY > 250) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(4, 120, 87);
    doc.text(`Submitted / Paid Students (${paid.length})`, 14, cursorY);

    autoTable(doc, {
      startY: cursorY + 3,
      head: [["#", "Student Name", "Phone Number", "Room No", "Fee Paid", "Paid Date"]],
      body:
        paid.length > 0
          ? paid.map((s, idx) => [
              idx + 1,
              s.name,
              `+${s.phone}`,
              s.room_no || "-",
              formatRs(Number(s.amount_paid) || Number(s.monthly_fee)),
              formatDate(s.paid_at),
            ])
          : [["-", "No paid students recorded yet", "-", "-", "-", "-"]],
      styles: { fontSize: 9, cellPadding: 2.8 },
      headStyles: { fillColor: [13, 124, 83], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [243, 252, 248] },
      margin: { left: 14, right: 14 },
    });
  }

  const blob = doc.output("blob");
  const filename = `PG-Fee-Report-${month}-${filter}.pdf`;
  return shareOrDownload(
    blob,
    filename,
    `${pgName} - ${monthLabel} Fee Report`,
    `${monthLabel}: ${paid.length} Paid, ${unpaid.length} Unpaid`,
    shareFirst
  );
}

function drawRoundedRect(ctx, x, y, w, h, r, fill, stroke = null) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/**
 * Generates and downloads/shares a crisp PNG Image report for WhatsApp forwarding to the PG Owner.
 * Uses pure HTML5 Canvas (hex colors) so it works smoothly on every mobile & desktop browser.
 */
export async function exportFeeReportImage({
  pgName,
  month,
  monthLabel,
  students,
  filter = "both", // "both" | "unpaid" | "paid"
  shareFirst = false,
}) {
  const { unpaid, paid, unpaidTotal, paidTotal, showUnpaid, showPaid } = splitStudents(
    students,
    filter
  );

  const width = 1080;
  const pad = 44;
  const rowH = 48;
  const headerH = 270;
  const unpaidRows = Math.max(unpaid.length, 1);
  const paidRows = Math.max(paid.length, 1);

  let totalHeight = headerH + 60;
  if (showUnpaid) totalHeight += 110 + unpaidRows * rowH + 36;
  if (showPaid) totalHeight += 110 + paidRows * rowH + 36;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext("2d");

  // Warm cream background
  ctx.fillStyle = "#f6f4ee";
  ctx.fillRect(0, 0, width, totalHeight);

  // Top Header Card
  drawRoundedRect(ctx, pad, 34, width - pad * 2, 118, 24, "#14181f");
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 34px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${pgName || "The Elite Stay PG"}`, pad + 30, 86);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 21px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Fee Report (${monthLabel})  •  ${new Date().toLocaleDateString("en-IN")}`, pad + 30, 124);

  // 3 Summary Cards
  const cardW = (width - pad * 2 - 32) / 3;
  const cards = [
    {
      title: "UNPAID",
      count: `${unpaid.length} Students`,
      sub: formatRupee(unpaidTotal),
      bg: "#fff1f2",
      border: "#fecdd3",
      color: "#be123c",
    },
    {
      title: "SUBMITTED",
      count: `${paid.length} Students`,
      sub: formatRupee(paidTotal),
      bg: "#ecfdf5",
      border: "#a7f3d0",
      color: "#047857",
    },
    {
      title: "TOTAL",
      count: `${students.length} Students`,
      sub: filter.toUpperCase(),
      bg: "#ffffff",
      border: "#e2e8f0",
      color: "#1e293b",
    },
  ];

  cards.forEach((c, idx) => {
    const x = pad + idx * (cardW + 16);
    drawRoundedRect(ctx, x, 172, cardW, 96, 20, c.bg, c.border);
    ctx.fillStyle = c.color;
    ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.title, x + 22, 202);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.count, x + 22, 234);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 17px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.sub, x + 22, 257);
  });

  let y = 304;

  function drawSection(title, rows, accentColor, headerBg, isPaidSection) {
    ctx.fillStyle = accentColor;
    ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
    ctx.fillText(title, pad, y);
    y += 18;

    const tableW = width - pad * 2;
    const count = Math.max(rows.length, 1);
    const boxH = 52 + count * rowH;
    drawRoundedRect(ctx, pad, y, tableW, boxH, 18, "#ffffff", "#e2e8f0");

    // Table Header
    drawRoundedRect(ctx, pad, y, tableW, 52, [18, 18, 0, 0], headerBg);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px system-ui, -apple-system, sans-serif";
    ctx.fillText("#", pad + 20, y + 32);
    ctx.fillText("Name", pad + 76, y + 32);
    ctx.fillText("Phone Number", pad + 370, y + 32);
    ctx.fillText("Room", pad + 620, y + 32);
    ctx.fillText("Fee", pad + 750, y + 32);
    ctx.fillText(isPaidSection ? "Paid Date" : "Status", pad + 880, y + 32);

    y += 52;

    if (rows.length === 0) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 19px system-ui, -apple-system, sans-serif";
      ctx.fillText("No students in this list", pad + 24, y + 30);
      y += rowH + 34;
      return;
    }

    rows.forEach((s, idx) => {
      if (idx % 2 === 1) {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(pad + 2, y, tableW - 4, rowH);
      }
      ctx.fillStyle = "#64748b";
      ctx.font = "600 18px system-ui, -apple-system, sans-serif";
      ctx.fillText(String(idx + 1), pad + 20, y + 30);

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 19px system-ui, -apple-system, sans-serif";
      ctx.fillText(String(s.name || "").slice(0, 22), pad + 76, y + 30);

      ctx.fillStyle = "#334155";
      ctx.font = "500 18px monospace";
      ctx.fillText(`+${s.phone}`, pad + 370, y + 30);

      ctx.font = "600 18px system-ui, -apple-system, sans-serif";
      ctx.fillText(String(s.room_no || "-").slice(0, 8), pad + 620, y + 30);

      const feeVal = isPaidSection
        ? Number(s.amount_paid) || Number(s.monthly_fee)
        : Number(s.monthly_fee);
      ctx.fillText(formatRupee(feeVal), pad + 750, y + 30);

      ctx.fillStyle = isPaidSection ? "#047857" : "#be123c";
      ctx.font = "bold 17px system-ui, -apple-system, sans-serif";
      ctx.fillText(isPaidSection ? formatDate(s.paid_at) : "UNPAID", pad + 880, y + 30);

      y += rowH;
    });

    y += 34;
  }

  if (showUnpaid) {
    drawSection(`Unpaid Students (${unpaid.length})`, unpaid, "#be123c", "#be123c", false);
  }
  if (showPaid) {
    drawSection(`Submitted / Paid Students (${paid.length})`, paid, "#047857", "#0d7c53", true);
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Image generation failed.");

  const filename = `PG-Fee-Report-${month}-${filter}.png`;
  return shareOrDownload(
    blob,
    filename,
    `${pgName} - ${monthLabel} Fee Report`,
    `${monthLabel}: ${paid.length} Paid, ${unpaid.length} Unpaid`,
    shareFirst
  );
}
