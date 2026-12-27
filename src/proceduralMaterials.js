function smooth(value) {
  return value * value * (3 - 2 * value);
}

function hash2(x, y, seed) {
  let value = Math.imul(x + seed, 0x45d9f3b) ^ Math.imul(y - seed, 0x119de1f3);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function periodicValueNoise(x, y, dimension, grid, seed) {
  const gx = (x / dimension) * grid;
  const gy = (y / dimension) * grid;
  const x0 = Math.floor(gx) % grid;
  const y0 = Math.floor(gy) % grid;
  const x1 = (x0 + 1) % grid;
  const y1 = (y0 + 1) % grid;
  const tx = smooth(gx - Math.floor(gx));
  const ty = smooth(gy - Math.floor(gy));
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  const top = a + (b - a) * tx;
  const bottom = c + (d - c) * tx;
  return top + (bottom - top) * ty;
}

export function createProceduralSurfaceMaps(size = 256, seed = 1) {
  const dimension = Math.max(2, Math.min(512, Math.floor(size)));
  const normal = new Uint8Array(dimension * dimension * 4);
  const roughness = new Uint8Array(dimension * dimension * 4);
  const ao = new Uint8Array(dimension * dimension * 4);
  const height = new Float32Array(dimension * dimension);

  for (let y = 0; y < dimension; y++) {
    for (let x = 0; x < dimension; x++) {
      const broad = periodicValueNoise(x, y, dimension, 4, seed);
      const medium = periodicValueNoise(x, y, dimension, 13, seed + 17);
      const fine = periodicValueNoise(x, y, dimension, 31, seed + 43);
      height[y * dimension + x] = 0.5 + (broad - 0.5) * 0.52 + (medium - 0.5) * 0.2 + (fine - 0.5) * 0.055;
    }
  }

  for (let y = 0; y < dimension; y++) {
    for (let x = 0; x < dimension; x++) {
      const index = (y * dimension + x) * 4;
      const left = height[y * dimension + (x + dimension - 1) % dimension];
      const right = height[y * dimension + (x + 1) % dimension];
      const up = height[((y + dimension - 1) % dimension) * dimension + x];
      const down = height[((y + 1) % dimension) * dimension + x];
      normal[index] = Math.max(0, Math.min(255, Math.round(128 + (left - right) * 760)));
      normal[index + 1] = Math.max(0, Math.min(255, Math.round(128 + (up - down) * 760)));
      normal[index + 2] = 255;
      normal[index + 3] = 255;

      const surfaceNoise = height[y * dimension + x];
      const puddle = surfaceNoise > 0.72;
      const wet = !puddle && surfaceNoise > 0.58;
      const rough = puddle ? 0 : wet ? 51 : 204;
      roughness[index] = rough;
      roughness[index + 1] = rough;
      roughness[index + 2] = rough;
      roughness[index + 3] = 255;
      const occlusion = Math.max(148, Math.min(255, Math.round(238 - Math.abs(surfaceNoise - .5) * 72)));
      ao[index] = occlusion; ao[index + 1] = occlusion; ao[index + 2] = occlusion; ao[index + 3] = 255;
    }
  }
  return { size: dimension, normal, roughness, ao };
}

export function createProceduralAtlas(size = 256, tiles = 4, seed = 1) {
  const grid = Math.max(1, Math.min(8, Math.floor(tiles)));
  const dimension = Math.max(grid * 8, Math.min(512, Math.floor(size)));
  const pixels = new Uint8Array(dimension * dimension * 4);
  let state = (seed >>> 0) || 1;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const tileValues = Array.from({ length: grid * grid }, () => 108 + random() * 104);
  const tileSize = dimension / grid;

  for (let y = 0; y < dimension; y++) {
    for (let x = 0; x < dimension; x++) {
      const tileX = Math.floor(x / tileSize);
      const tileY = Math.floor(y / tileSize);
      const tileIndex = tileY * grid + tileX;
      const tile = tileValues[tileIndex];
      const localY = (y % tileSize) / tileSize;
      const localX = (x % tileSize) / tileSize;
      const broadSurface = Math.sin(localY * Math.PI * 14 + tileIndex * 0.7) * 3.2;
      const verticalWear = Math.sin(localX * Math.PI * 5 + tileIndex) * 1.6;
      const grain = (random() - 0.5) * 7;
      const value = Math.max(0, Math.min(255, Math.round(tile + broadSurface + verticalWear + grain)));
      const index = (y * dimension + x) * 4;
      pixels[index] = value;
      pixels[index + 1] = value;
      pixels[index + 2] = value;
      pixels[index + 3] = 255;
    }
  }
  return { size: dimension, tiles: grid, pixels };
}
