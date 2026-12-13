export function getTheatreLayout() {
  return {
    proscenium: { width: 12.8, height: 5.8, z: -10.5 },
    stallsTiers: 3,
    boxes: [-5, 5] as const,
    spots: [-5, 0, 5] as const,
  };
}
