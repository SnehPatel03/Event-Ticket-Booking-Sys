-- AlterEnum
BEGIN;
CREATE TYPE "booking_status_new" AS ENUM ('confirmed', 'cancelled');
ALTER TABLE "bookings" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "bookings" ALTER COLUMN "status" TYPE "booking_status_new" USING ("status"::text::"booking_status_new");
ALTER TYPE "booking_status" RENAME TO "booking_status_old";
ALTER TYPE "booking_status_new" RENAME TO "booking_status";
DROP TYPE "booking_status_old";
ALTER TABLE "bookings" ALTER COLUMN "status" SET DEFAULT 'confirmed';
COMMIT;

-- DropForeignKey
ALTER TABLE "bookings" DROP CONSTRAINT "bookings_event_code_fkey";

-- AlterTable
ALTER TABLE "bookings"
DROP COLUMN "event_code",
DROP COLUMN "quantity",
ADD COLUMN "booked_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "event_id" UUID NOT NULL,
ADD COLUMN "tickets" INTEGER NOT NULL,
ADD COLUMN "total_price" DECIMAL(10,2) NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'confirmed';

-- AlterTable
ALTER TABLE "events"
DROP CONSTRAINT "events_pkey",
DROP COLUMN "available_seats",
DROP COLUMN "ends_at",
DROP COLUMN "starts_at",
ADD COLUMN "date_time" TIMESTAMPTZ(6) NOT NULL,
ADD COLUMN "id" UUID NOT NULL DEFAULT gen_random_uuid(),
ADD COLUMN "seats_available" INTEGER NOT NULL,
ADD CONSTRAINT "events_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE UNIQUE INDEX "events_code_key" ON "events"("code");

-- AddForeignKey
ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_event_id_fkey"
FOREIGN KEY ("event_id") REFERENCES "events"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
