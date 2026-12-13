export interface StadiumLayout {
  pitch: { width: number; depth: number };
  stripes: Array<{ x: number; width: number; depth: number; dark: boolean }>;
  tiers: Array<{ y: number; inner: number; outer: number }>;
  floodlights: Array<{ x: number; z: number }>;
}

export function getStadiumLayout(): StadiumLayout {
  const pitch = { width: 15, depth: 9 };
  const stripeWidth = 0.84;
  const stripes = Array.from({ length: 9 }, (_, index) => ({
    x: -6.7 + index * 1.68,
    width: stripeWidth,
    depth: 8.7,
    dark: index % 2 === 1,
  }));
  const tiers = [
    { y: 1.2, inner: 11, outer: 13.2 },
    { y: 3.4, inner: 12.4, outer: 14.6 },
    { y: 5.6, inner: 13.8, outer: 16 },
  ];
  const floodlights = [
    { x: -17, z: -12 },
    { x: 17, z: -12 },
    { x: -17, z: 12 },
    { x: 17, z: 12 },
  ];
  return { pitch, stripes, tiers, floodlights };
}
