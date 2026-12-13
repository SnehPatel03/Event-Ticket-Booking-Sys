export function remainingHoldMs(expiresAt: string, now: number, serverOffsetMs: number) {
  return new Date(expiresAt).getTime() - serverOffsetMs - now;
}

export function isHoldUrgent(remainingMs: number) {
  return remainingMs <= 60_000 && remainingMs > 0;
}

export function isHoldExpired(remainingMs: number) {
  return remainingMs <= 0;
}
