import QRCode from "qrcode";
import { useEffect, useState } from "react";

import type { ApiBooking } from "../../api/client";

export function TicketCard({ booking }: { booking: ApiBooking }) {
  const [qrCode, setQrCode] = useState("");
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(booking.reference, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 180,
      color: { dark: "#07111f", light: "#ffffff" },
    }).then((data) => { if (active) setQrCode(data); });
    return () => { active = false; };
  }, [booking.reference]);

  function addToCalendar() {
    const start = new Date(booking.event.dateTime);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const utc = (date: Date) => date.toISOString().replaceAll("-", "").replaceAll(":", "").replace(/\.\d{3}Z$/, "Z");
    const content = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//VenuX//Tickets//EN", "BEGIN:VEVENT",
      `UID:${booking.reference}@venux`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(start)}`, `DTEND:${utc(end)}`,
      `SUMMARY:${booking.event.name.replaceAll(",", "\\,")}`,
      `LOCATION:${booking.event.venue.replaceAll(",", "\\,")}`,
      `DESCRIPTION:VenuX ticket ${booking.reference}`, "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${booking.reference}.ics`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <article className="ticket-card mx-auto w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-[#f5f7f7] text-[#0b1b2d] shadow-2xl">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0b1b2d] via-[#123542] to-[#105c61] px-6 py-8 text-white md:px-10">
        <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border border-teal-200/15" />
        <div className="absolute -right-5 -top-9 h-44 w-44 rounded-full border border-teal-200/15" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div><p className="text-xs font-bold uppercase tracking-[0.3em] text-teal-200">VenuX · Entry pass</p><h2 className="mt-5 max-w-xl text-3xl font-black md:text-4xl">{booking.event.name}</h2><p className="mt-3 text-slate-200">{booking.event.venue}</p><p className="mt-1 text-sm text-teal-100/80">{new Date(booking.event.dateTime).toLocaleString()}</p></div>
          <div className="rounded-full border border-emerald-200/40 bg-emerald-300/10 px-4 py-2 text-xs font-bold tracking-[0.2em] text-emerald-100">CONFIRMED</div>
        </div>
      </div>
      <div className="ticket-perforation relative grid gap-6 px-6 py-8 md:grid-cols-[1fr_auto] md:px-10">
        <div>
          <div className="grid grid-cols-2 gap-5">
            <TicketField label="Booking reference" value={booking.reference} />
            <TicketField label="Tickets" value={String(booking.tickets)} />
            <TicketField label="Status" value={booking.status} />
            <TicketField label="Total paid" value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(booking.totalPrice)} />
          </div>
          {booking.seats.length > 0 && <div className="mt-7"><p className="text-xs font-bold uppercase tracking-widest text-slate-500">Your seats</p><div className="mt-3 flex flex-wrap gap-2">{booking.seats.map((seat) => <span key={seat.eventSeatId} className="rounded-lg border border-teal-700/15 bg-teal-700/5 px-3 py-2 text-sm font-semibold">{seat.sectionName} · {seat.rowLabel}{seat.seatNumber}</span>)}</div></div>}
          <p className="mt-8 border-t border-dashed border-slate-300 pt-5 text-xs text-slate-500">Booked {new Date(booking.bookedAt).toLocaleString()} · Keep this ticket ready at the entrance.</p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-4 shadow-sm">
          {qrCode ? <img src={qrCode} width="160" height="160" alt={`QR code for booking ${booking.reference}`} /> : <div className="h-40 w-40 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" aria-label="Generating ticket QR code" />}
          <span className="mt-2 text-[10px] font-bold tracking-[0.22em] text-slate-500">SCAN AT ENTRY</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 border-t border-slate-200 bg-white px-6 py-5 md:px-10 print:hidden">
        <button type="button" onClick={() => window.print()} className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-navy-950">Download / print ticket</button>
        <button type="button" onClick={addToCalendar} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Add to calendar</button>
      </div>
    </article>
  );
}

function TicketField({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</p><p className="mt-1 break-all text-sm font-bold text-[#0b1b2d]">{value}</p></div>;
}
