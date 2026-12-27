export type RenderQuality = "low" | "medium" | "high";
export declare function getLodTier(distance: number, quality?: RenderQuality): 0 | 1 | 2;
export declare function quantizeAttributeValue(value: number, step?: number): number;
export declare function createSeededRandom(seed: number): () => number;
