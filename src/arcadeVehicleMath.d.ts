export interface AckermannAngles { inner: number; outer: number; }
export interface TyreForce { longitudinal: number; lateral: number; }
export interface AntiRollForce { left: number; right: number; }
export interface AngularVector { x: number; y: number; z: number; }
export declare function getAckermannAngles(steerAngle: number, wheelBase: number, trackWidth: number): AckermannAngles;
export declare function calculateSuspensionForce(compression: number, compressionVelocity: number, springRate: number, damperRate: number, maxForce: number): number;
export declare function clampFrictionCircle(longitudinalForce: number, lateralForce: number, maxGrip: number): TyreForce;
export declare function getWheelGrip(isRear: boolean, handbrake: boolean, baseGrip: number): number;
export declare function calculateAntiRollForce(leftCompression: number, rightCompression: number, stiffness: number): AntiRollForce;
export declare function getAirStabilization(groundedWheelCount: number, angularVelocity: AngularVector, strength: number): AngularVector;
