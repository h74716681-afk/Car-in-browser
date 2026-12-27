export function createProceduralSurfaceMaps(size = 64, seed = 1) {
  const dimension = Math.max(2, Math.min(256, Math.floor(size)));
  const normal = new Uint8Array(dimension * dimension * 4);
  const roughness = new Uint8Array(dimension * dimension * 4);
  let state = (seed >>> 0) || 1;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const height = new Float32Array(dimension * dimension);
  for (let i = 0; i < height.length; i++) height[i] = random();
  for (let y = 0; y < dimension; y++) {
    for (let x = 0; x < dimension; x++) {
      const index = (y * dimension + x) * 4;
      const left = height[y * dimension + (x + dimension - 1) % dimension];
      const right = height[y * dimension + (x + 1) % dimension];
      const up = height[((y + dimension - 1) % dimension) * dimension + x];
      const down = height[((y + 1) % dimension) * dimension + x];
      normal[index] = Math.round(128 + (left - right) * 95);
      normal[index + 1] = Math.round(128 + (up - down) * 95);
      normal[index + 2] = 250;
      normal[index + 3] = 255;
      const rough = Math.round(150 + height[y * dimension + x] * 95);
      roughness[index] = rough;
      roughness[index + 1] = rough;
      roughness[index + 2] = rough;
      roughness[index + 3] = 255;
    }
  }
  return { size: dimension, normal, roughness };
}

export function createProceduralAtlas(size = 128, tiles = 4, seed = 1) {
  const dimension = Math.max(tiles * 8, Math.min(512, Math.floor(size)));
  const grid = Math.max(1, Math.min(8, Math.floor(tiles)));
  const pixels = new Uint8Array(dimension * dimension * 4);
  let state = (seed >>> 0) || 1;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const tileValues = Array.from({ length: grid * grid }, () => 90 + random() * 130);
  const tileSize = dimension / grid;
  for (let y = 0; y < dimension; y++) {
    for (let x = 0; x < dimension; x++) {
      const tileX = Math.floor(x / tileSize);
      const tileY = Math.floor(y / tileSize);
      const tile = tileValues[tileY * grid + tileX];
      const grain = (random() - 0.5) * 46;
      const value = Math.max(0, Math.min(255, Math.round(tile + grain)));
      const index = (y * dimension + x) * 4;
      pixels[index] = value;
      pixels[index + 1] = value;
      pixels[index + 2] = value;
      pixels[index + 3] = 255;
    }
  }
  return { size: dimension, tiles: grid, pixels };
}
