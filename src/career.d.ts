export interface CareerState {
  money: number; ownedCars: string[]; selectedCarId: string; missionIndex: number;
  missionProgress: number; missionComplete: boolean; missionAccepted: boolean; completedMissions: number[];
  totalDistance: number; bestSpeed: number;
}
export const CAR_CATALOG: Array<{id:string;name:string;model:string;paintColor:string;price:number;power:number;grip:number;handling:number;className:string}>;
export const MISSIONS: Array<{id:number;type:string;title:string;description:string;target:number;reward:number}>;
export function createCareerState(saved?: unknown): CareerState;
export function getCurrentMission(state: CareerState): typeof MISSIONS[number];
export function tickCareer(state: CareerState, metrics: {dt:number;distanceMeters:number;speedKmh:number;drifting:boolean}): CareerState;
export function claimMission(state: CareerState): boolean;
export function buyCar(state: CareerState, carId: string): boolean;
export function sellCar(state: CareerState, carId: string): number;
export function selectCar(state: CareerState, carId: string): boolean;

export function acceptMission(state: CareerState, giverIndex: number): boolean;
