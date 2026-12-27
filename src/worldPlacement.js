const ROAD_CENTRES = [0, 110, -110, 300, -300, 600, -600, 900, -900, 1200, -1200, 1500, -1500];
export function isRoadCorridor(x, z, clearance = 18, halfWidth = 9) {
  const nearRoadX = Math.min(...ROAD_CENTRES.map(center => Math.abs(x - center)));
  const nearRoadZ = Math.min(...ROAD_CENTRES.map(center => Math.abs(z - center)));
  return nearRoadX < halfWidth + clearance || nearRoadZ < halfWidth + clearance;
}
