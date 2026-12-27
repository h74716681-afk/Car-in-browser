export interface SteeringState {
  wheelAngle: number;
  yawRate: number;
}
export interface BrakingState {
  forwardSpeed: number;
  lateralSpeed: number;
}
export declare function getSteeringState(
  steerInput: number,
  forwardSpeed: number,
  currentWheelAngle?: number | null
): SteeringState;
export declare function applyBrakeAndGrip(
  forwardSpeed: number,
  lateralSpeed: number,
  serviceBrake: boolean,
  handbrake: boolean,
  dt: number
): BrakingState;
