-- CreateEnum
CREATE TYPE "seating_mode" AS ENUM ('GENERAL_ADMISSION', 'ASSIGNED');
CREATE TYPE "event_seat_status" AS ENUM ('AVAILABLE', 'HELD', 'SOLD');
CREATE TYPE "booking_seat_status" AS ENUM ('confirmed', 'cancelled');

-- AlterTable
ALTER TABLE "events"
ADD COLUMN "layout_id" UUID,
ADD COLUMN "seating_mode" "seating_mode" NOT NULL DEFAULT 'GENERAL_ADMISSION',
ADD COLUMN "venue_id" UUID;

-- CreateTable
CREATE TABLE "venue_layouts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "venue_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "model_url" TEXT NOT NULL,
    "camera_position" JSONB,
    "camera_target" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "venue_layouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "layout_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "order" INTEGER NOT NULL,
    "camera_position" JSONB,
    "camera_target" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "physical_seats" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "section_id" UUID NOT NULL,
    "row" VARCHAR(50) NOT NULL,
    "number" VARCHAR(50) NOT NULL,
    "pos_x" DOUBLE PRECISION NOT NULL,
    "pos_y" DOUBLE PRECISION NOT NULL,
    "pos_z" DOUBLE PRECISION NOT NULL,
    "rotation" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "view_metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "physical_seats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_seats" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "seat_id" UUID NOT NULL,
    "status" "event_seat_status" NOT NULL DEFAULT 'AVAILABLE',
    "price" DECIMAL(10,2) NOT NULL,
    "hold_user_id" UUID,
    "hold_expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "event_seats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_seats" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_id" UUID NOT NULL,
    "event_seat_id" UUID NOT NULL,
    "price_snapshot" DECIMAL(10,2) NOT NULL,
    "status" "booking_seat_status" NOT NULL DEFAULT 'confirmed',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "booking_seats_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sections_layout_id_order_key" ON "sections"("layout_id", "order");
CREATE UNIQUE INDEX "physical_seats_section_id_row_number_key" ON "physical_seats"("section_id", "row", "number");
CREATE INDEX "event_seats_event_id_status_idx" ON "event_seats"("event_id", "status");
CREATE UNIQUE INDEX "event_seats_event_id_seat_id_key" ON "event_seats"("event_id", "seat_id");
CREATE UNIQUE INDEX "booking_seats_booking_id_event_seat_id_key" ON "booking_seats"("booking_id", "event_seat_id");
CREATE UNIQUE INDEX "booking_seats_confirmed_event_seat_key"
ON "booking_seats"("event_seat_id")
WHERE "status" = 'confirmed';

ALTER TABLE "events"
ADD CONSTRAINT "events_venue_id_fkey"
FOREIGN KEY ("venue_id") REFERENCES "venues"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "events"
ADD CONSTRAINT "events_layout_id_fkey"
FOREIGN KEY ("layout_id") REFERENCES "venue_layouts"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "venue_layouts"
ADD CONSTRAINT "venue_layouts_venue_id_fkey"
FOREIGN KEY ("venue_id") REFERENCES "venues"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sections"
ADD CONSTRAINT "sections_layout_id_fkey"
FOREIGN KEY ("layout_id") REFERENCES "venue_layouts"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "physical_seats"
ADD CONSTRAINT "physical_seats_section_id_fkey"
FOREIGN KEY ("section_id") REFERENCES "sections"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_seats"
ADD CONSTRAINT "event_seats_event_id_fkey"
FOREIGN KEY ("event_id") REFERENCES "events"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_seats"
ADD CONSTRAINT "event_seats_seat_id_fkey"
FOREIGN KEY ("seat_id") REFERENCES "physical_seats"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "booking_seats"
ADD CONSTRAINT "booking_seats_booking_id_fkey"
FOREIGN KEY ("booking_id") REFERENCES "bookings"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "booking_seats"
ADD CONSTRAINT "booking_seats_event_seat_id_fkey"
FOREIGN KEY ("event_seat_id") REFERENCES "event_seats"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
