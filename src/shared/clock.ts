export interface Clock {
  now(): Date;
}

export function systemClock(): Clock {
  return {
    now: () => new Date(),
  };
}

export function fixedClock(date: Date): Clock {
  return {
    now: () => new Date(date),
  };
}
