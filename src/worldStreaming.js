export function getChunkKey(x, z, chunkSize = 480) {
  const size = Math.max(1, chunkSize);
  return `${Math.floor(x / size)}:${Math.floor(z / size)}`;
}

export function getChunkBounds(chunkX, chunkZ, chunkSize = 480) {
  const size = Math.max(1, chunkSize);
  const minX = chunkX * size;
  const minZ = chunkZ * size;
  return {
    minX,
    maxX: minX + size,
    minZ,
    maxZ: minZ + size,
    centerX: minX + size / 2,
    centerZ: minZ + size / 2
  };
}

export function isChunkWithinRenderDistance(camera, center, chunkSize, renderDistance) {
  const halfDiagonal = Math.SQRT2 * Math.max(1, chunkSize) * 0.5;
  const distance = Math.hypot(center.x - camera.x, center.z - camera.z);
  return distance - halfDiagonal <= Math.max(0, renderDistance);
}

export function getChunkLodTier(distance, renderDistance) {
  const ratio = Math.max(0, distance) / Math.max(1, renderDistance);
  if (ratio < 0.2) return 0;
  if (ratio < 0.55) return 1;
  if (ratio < 0.85) return 2;
  return 3;
}
