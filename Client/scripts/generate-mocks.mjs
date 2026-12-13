import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../src/mocks");
mkdirSync(root, { recursive: true });

function vec(x, y, z) {
  return { x, y, z };
}

function stadiumSections() {
  const names = ["101", "102", "103", "104", "105", "106", "107", "108", "109", "110", "111", "112"];
  return names.map((name, index) => {
    const angle = (index / names.length) * Math.PI * 2 - Math.PI / 2;
    const radius = 18;
    return {
      id: `stadium-${name}`,
      name: `Section ${name}`,
      order: index + 1,
      cameraPosition: vec(Math.cos(angle) * radius, 11, Math.sin(angle) * radius),
      cameraTarget: vec(0, 0.4, 0),
      priceFrom: index % 3 === 0 ? 4500 : index % 3 === 1 ? 3200 : 2100,
    };
  });
}

function auditoriumSections() {
  const items = [
    ["aud-orchestra-c", "Orchestra Centre", 0, 8, 14],
    ["aud-orchestra-l", "Orchestra Left", -8, 7, 12],
    ["aud-orchestra-r", "Orchestra Right", 8, 7, 12],
    ["aud-mezzanine", "Mezzanine", 0, 12, 18],
    ["aud-balcony-l", "Balcony Left", -7, 14, 16],
    ["aud-balcony-r", "Balcony Right", 7, 14, 16],
  ];
  return items.map(([id, name, x, y, z], index) => ({
    id,
    name,
    order: index + 1,
    cameraPosition: vec(x, y, z),
    cameraTarget: vec(0, 1.4, -12),
    priceFrom: [6500, 4800, 4800, 3200, 1800, 1800][index],
  }));
}

function theatreSections() {
  const items = [
    ["th-stalls", "Stalls", 0, 6, 12],
    ["th-dress", "Dress Circle", 0, 10, 14],
    ["th-upper", "Upper Circle", 0, 14, 16],
    ["th-box-l", "Box Left", -8, 8, 6],
    ["th-box-r", "Box Right", 8, 8, 6],
  ];
  return items.map(([id, name, x, y, z], index) => ({
    id,
    name,
    order: index + 1,
    cameraPosition: vec(x, y, z),
    cameraTarget: vec(0, 1.6, -10),
    priceFrom: [7200, 5400, 2800, 9800, 9800][index],
  }));
}

const events = [
  {
    id: "event-1",
    eventCode: "EVT-VENUX-001",
    name: "VenuX Arena Night",
    venue: "VenuX Stadium",
    category: "sport",
    dateTime: "2030-06-14T18:30:00Z",
    ticketPrice: 2100,
    seatsAvailable: 86,
    seatingMode: "ASSIGNED",
    imageUrl: null,
    venueDetails: {
      name: "VenuX Stadium",
      city: "Mumbai",
      address: "1 Floodlight Drive",
      venueType: "STADIUM",
    },
    layout: { modelUrl: "" },
    sections: stadiumSections(),
  },
  {
    id: "event-auditorium",
    eventCode: "EVT-VENUX-002",
    name: "Symphony under Glass",
    venue: "VenuX Hall",
    category: "concert",
    dateTime: "2030-09-03T19:00:00Z",
    ticketPrice: 1800,
    seatsAvailable: 54,
    seatingMode: "ASSIGNED",
    imageUrl: null,
    venueDetails: {
      name: "VenuX Hall",
      city: "Bengaluru",
      address: "12 Stage Lane",
      venueType: "AUDITORIUM",
    },
    layout: { modelUrl: "" },
    sections: auditoriumSections(),
  },
  {
    id: "event-theatre",
    eventCode: "EVT-VENUX-003",
    name: "Midnight Proscenium",
    venue: "VenuX Theatre",
    category: "theatre",
    dateTime: "2030-11-21T18:00:00Z",
    ticketPrice: 2800,
    seatsAvailable: 40,
    seatingMode: "ASSIGNED",
    imageUrl: null,
    venueDetails: {
      name: "VenuX Theatre",
      city: "Delhi",
      address: "8 Curtain Row",
      venueType: "THEATRE",
    },
    layout: { modelUrl: "" },
    sections: theatreSections(),
  },
];

function seatsForSection(section, venueType) {
  const rows = ["A", "B", "C", "D"];
  const seatsPerRow = 6;
  const seats = [];
  const order = section.order - 1;
  for (let row = 0; row < rows.length; row += 1) {
    for (let number = 1; number <= seatsPerRow; number += 1) {
      const index = row * seatsPerRow + (number - 1);
      let posX;
      let posY;
      let posZ;
      let rotation = 0;
      if (venueType === "STADIUM") {
        const angle = (order / 12) * Math.PI * 2 - Math.PI / 2;
        const radius = 11.6 + row * 0.55;
        const spread = (number - 3.5) * 0.22;
        posX = Math.cos(angle + spread) * radius;
        posY = 1.1 + row * 0.35;
        posZ = Math.sin(angle + spread) * radius;
        rotation = angle + Math.PI;
      } else if (venueType === "AUDITORIUM") {
        posX = (section.cameraPosition.x || 0) * 0.35 + (number - 3.5) * 0.9;
        posY = 0.4 + row * 0.42;
        posZ = 2 + row * 1.15 + order * 0.2;
        rotation = 0;
      } else {
        posX = (section.cameraPosition.x || 0) * 0.2 + (number - 3.5) * 0.8;
        posY = 0.5 + row * 0.38;
        posZ = 1.5 + row * 0.9;
        rotation = 0;
      }
      const sold = index === 0 && order === 0;
      const held = index === 1 && order === 0;
      seats.push({
        eventSeatId: `${section.id}-${rows[row]}-${number}`,
        rowLabel: rows[row],
        seatNumber: String(number),
        posX: Number(posX.toFixed(3)),
        posY: Number(posY.toFixed(3)),
        posZ: Number(posZ.toFixed(3)),
        rotation: Number(rotation.toFixed(4)),
        status: sold ? "SOLD" : held ? "HELD" : "AVAILABLE",
        price: section.priceFrom,
        heldByMe: false,
        viewMetadata: {
          eyeHeight: 1.45,
          lookAt: venueType === "STADIUM" ? vec(0, 0.2, 0) : vec(0, 1.5, -10),
        },
      });
    }
  }
  return seats;
}

const seatsBySection = {};
for (const event of events) {
  for (const section of event.sections) {
    seatsBySection[section.id] = seatsForSection(section, event.venueDetails.venueType);
  }
}

const firstAvailable = Object.values(seatsBySection)
  .flat()
  .find((seat) => seat.status === "AVAILABLE");

const hold = {
  eventSeatIds: [firstAvailable.eventSeatId],
  expiresAt: "2030-01-01T09:05:00Z",
};

const booking = {
  id: "booking-1",
  reference: "VNX-2048-ALPHA",
  status: "CONFIRMED",
  tickets: 2,
  totalPrice: 6400,
  bookedAt: "2030-01-01T08:50:00Z",
  canCancel: true,
  event: {
    id: "event-1",
    name: "VenuX Arena Night",
    venue: "VenuX Stadium",
    dateTime: "2030-06-14T18:30:00Z",
  },
  venue: {
    name: "VenuX Stadium",
    city: "Mumbai",
    address: "1 Floodlight Drive",
  },
  seats: [
    {
      eventSeatId: "stadium-101-A-3",
      sectionName: "Section 101",
      rowLabel: "A",
      seatNumber: "3",
      price: 4500,
    },
    {
      eventSeatId: "stadium-101-A-4",
      sectionName: "Section 101",
      rowLabel: "A",
      seatNumber: "4",
      price: 1900,
    },
  ],
};

function write(name, value) {
  writeFileSync(join(root, name), `${JSON.stringify(value, null, 2)}\n`);
}

write("events.json", events);
write("seats-by-section.json", seatsBySection);
write("hold.json", hold);
write("booking.json", booking);
write("event-detail.json", events[0]);
write("seats.json", seatsBySection["stadium-101"]);
