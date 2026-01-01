import { createNoise2D } from 'simplex-noise';

// Initialize noise generator
const noise2DGen = createNoise2D();

export const noise2D = (x, y) => noise2DGen(x, y);

export const fbm = (x, z, octaves, persistence, lacunarity) => {
  let total = 0;
  let frequency = 1;
  let amplitude = 1;
  let maxValue = 0;
  for(let i=0;i<octaves;i++) {
      total += noise2D(x * frequency, z * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= persistence;
      frequency *= lacunarity;
  }
  return total;
}

export const getTerrainHeight = (x, z) => {
    // 1. Continental Noise (Very Low Frequency) - Determines Land vs Sea
    // Scale 0.002 = Huge continents
    const continental = noise2D(x * 0.002, z * 0.002);
    
    // 2. Erosion/Valley Noise (Medium Frequency)
    const erosion = noise2D(x * 0.015, z * 0.015);
    
    // 3. Peaks/Detail Noise (High Frequency)
    const peaks = fbm(x * 0.05, z * 0.05, 4, 0.5, 2.0);
    
    let h = 0;
    
    // Continental Shelf Logic
    // Bias towards land: Threshold -0.3 ensures ~65% land.
    if (continental < -0.3) {
        // Ocean
        // Smooth transition at shore
        const t = (continental + 0.3) / 0.2; // 0 at -0.5, 1 at -0.3
        h = continental * 10; 
        
        // Deep ocean flattening
        if (h < -8) h = -8 + (h+8)*0.2;
    } else {
        // Land
        // Base height from continent shape
        let landBase = (continental + 0.3) * 15; // 0 to ~20
        
        // Biome Influence
        // If erosion noise is high, become mountainous
        const mountainFactor = smoothstep(0.2, 0.8, erosion);
        
        // Plains (Low erosion)
        const plainsHeight = landBase + peaks * 1.5;
        
        // Mountains (High erosion)
        // Dramatic peaks
        const mountainHeight = landBase + peaks * 12 + Math.abs(erosion) * 10;
        
        // Blend based on biome
        h = lerp(plainsHeight, mountainHeight, mountainFactor);
        
        // Ensure land is always at least slightly above water or creates beaches
        h = Math.max(0.2, h);
    }
    
    return h;
};

// Helper for linear interpolation
function lerp(start, end, t) {
  return start * (1 - t) + end * t;
}

function smoothstep(min, max, value) {
  const x = Math.max(0, Math.min(1, (value-min)/(max-min)));
  return x*x*(3 - 2*x);
}
