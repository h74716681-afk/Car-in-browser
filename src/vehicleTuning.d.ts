export declare function getDriveForce(throttle: number, speed: number): number;
export declare function getSteeringLimit(speed: number): number;
export declare function getDriftGrip(isRear: boolean, handbrake: boolean, baseGrip: number): number;

export declare function getHandbrakeBrakeForce(speed: number): number;
export declare function getDriftYawTorque(steering:number,speed:number,handbrake:boolean,groundedWheels:number): number;
