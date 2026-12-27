export interface CameraShakeOffset { x: number; y: number; z: number; }
export declare function getCameraShake(speedKmh: number, drifting: boolean, timeSeconds: number): CameraShakeOffset;
