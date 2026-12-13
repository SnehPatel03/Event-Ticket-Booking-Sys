import QRCode from "qrcode";

import { formatCurrency, buildIcsCalendarFile } from "../../lib/format";
import type { Booking } from "../booking/types";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

/** Renders the ticket to a PNG entirely with Canvas 2D (no DOM snapshot). */
export async function downloadTicketPng(booking: Booking): Promise<void> {
  const width = 1000;
  const height = 420;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  // Background
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#f0fdfa");
  gradient.addColorStop(1, "#e2e8f0");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#0b1b2d";
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Header
  ctx.fillStyle = "#07111f";
  ctx.fillRect(28, 28, 110, 26);
  ctx.fillStyle = "#5eead4";
  ctx.font = "bold 14px Inter, sans-serif";
  ctx.fillText("VENUX", 46, 46);

  // Event details
  ctx.fillStyle = "#07111f";
  ctx.font = "bold 30px Inter, sans-serif";
  const title = booking.event.name.length > 30 ? `${booking.event.name.slice(0, 29)}…` : booking.event.name;
  ctx.fillText(title, 30, 110);
  ctx.fillStyle = "rgba(7,17,31,0.65)";
  ctx.font = "16px Inter, sans-serif";
  ctx.fillText(`${booking.venue.name} · ${booking.venue.city}`, 30, 138);
  ctx.fillText(new Date(booking.event.dateTime).toLocaleString("en-IN"), 30, 162);

  // Seats
  const seatsText =
    booking.seats.length > 0
      ? booking.seats.map((s) => `${s.section} ${s.rowLabel}${s.seatNumber}`).join("  ·  ")
      : `General admission × ${booking.tickets}`;
  ctx.font = "bold 15px Inter, sans-serif";
  ctx.fillStyle = "rgba(7,17,31,0.8)";
  ctx.fillText(seatsText, 30, 200);

  // Reference + total
  ctx.font = "bold 22px monospace";
  ctx.fillStyle = "#07111f";
  ctx.fillText(booking.reference, 30, 250);
  ctx.font = "14px Inter, sans-serif";
  ctx.fillStyle = "rgba(7,17,31,0.55)";
  ctx.fillText("BOOKING REFERENCE", 30, 270);
  ctx.font = "bold 22px Inter, sans-serif";
  ctx.fillStyle = "#07111f";
  ctx.fillText(formatCurrency(booking.totalPrice), 30, 310);
  ctx.font = "14px Inter, sans-serif";
  ctx.fillStyle = "rgba(7,17,31,0.55)";
  ctx.fillText("TOTAL PAID", 30, 330);

  // Perforation
  ctx.strokeStyle = "rgba(7,17,31,0.3)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(660, 30);
  ctx.lineTo(660, height - 30);
  ctx.stroke();
  ctx.setLineDash([]);

  // QR
  const qrUrl = await QRCode.toDataURL(booking.reference, { margin: 1, width: 260 });
  const qrImage = new Image();
  await new Promise<void>((resolve) => {
    qrImage.onload = () => resolve();
    qrImage.src = qrUrl;
  });
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(710, 70, 240, 240);
  ctx.drawImage(qrImage, 720, 80, 220, 220);

  // Stamp
  ctx.save();
  ctx.translate(830, 350);
  ctx.rotate(-0.09);
  ctx.strokeStyle = "#0f766e";
  ctx.lineWidth = 4;
  ctx.strokeRect(-105, -22, 210, 44);
  ctx.fillStyle = "#0f766e";
  ctx.font = "bold 24px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CONFIRMED", 0, 8);
  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (blob) downloadBlob(blob, `venux-ticket-${booking.reference}.png`);
}

export function downloadCalendarInvite(booking: Booking): void {
  const ics = buildIcsCalendarFile({
    title: `${booking.event.name} — VenuX`,
    description: `Booking ${booking.reference}. ${booking.seats.length > 0 ? booking.seats.map((s) => `${s.section} ${s.rowLabel}${s.seatNumber}`).join(", ") : `General admission × ${booking.tickets}`}`,
    location: `${booking.venue.name}, ${booking.venue.address}`,
    startIso: booking.event.dateTime,
    durationMinutes: 210,
  });
  downloadBlob(new Blob([ics], { type: "text/calendar" }), `venux-${booking.reference}.ics`);
}
