import {
  cancelBooking,
  findBookingsByUser,
} from "./bookings.repository.js";

export async function getMyBookings(userId: string) {
  return findBookingsByUser(userId);
}

export async function cancelMyBooking(
  bookingId: string,
  userId: string,
) {
  return cancelBooking(bookingId, userId);
}
