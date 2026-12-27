export const CAR_CATALOG = [
  { id: "redline-r", paintColor: "#b81724", name: "Redline R", model: "https://mint.gg/api/moving-packs/free/red-sports-car", price: 0, power: 1, grip: 1, handling: 1, className: "STARTER" },
  { id: "silver-gt", paintColor: "#aebbc5", name: "Silver GT", model: "https://mint.gg/api/moving-packs/free/silver-sedan-car", price: 18000, power: 1.04, grip: 1.02, handling: 1.04, className: "SPORT" },
  { id: "night-runner", paintColor: "#17212b", name: "Night Runner", model: "https://mint.gg/api/moving-packs/free/black-sports-car", price: 32000, power: 1.12, grip: 1.08, handling: 1.08, className: "SPORT+" },
  { id: "track-beast", paintColor: "#e5e8ed", name: "Track Beast", model: "https://mint.gg/api/moving-packs/free/gt-race-car", price: 58000, power: 1.2, grip: 1.18, handling: 1.14, className: "RACE" },
  { id: "urban-x", paintColor: "#20272d", name: "Urban X", model: "https://mint.gg/api/moving-packs/free/black-suv", price: 44000, power: .94, grip: 1.12, handling: .9, className: "SUV" },
  { id: "volt-gt", paintColor: "#d8edf5", name: "Volt GT", model: "https://mint.gg/api/moving-packs/free/electric-hypercar", price: 92000, power: 1.32, grip: 1.2, handling: 1.2, className: "HYPER" },
  { id: "jdm-legend", paintColor: "#6543b5", name: "JDM Legend", model: "https://mint.gg/api/moving-packs/free/jdm-tuner-sports-car", price: 72000, power: 1.18, grip: 1.16, handling: 1.24, className: "TUNER" },
  { id: "street-90", paintColor: "#e1b83b", name: "Street 90", model: "https://mint.gg/api/moving-packs/free/2000s-sport-compact-car", price: 26000, power: 1.08, grip: 1.08, handling: 1.16, className: "TUNER" }
];

const MISSION_TYPES = [
  { type: "distance", title: "Open Road", description: "Drive {target} metres without stopping.", base: 900, step: 65, reward: 450 },
  { type: "speed", title: "Speed Rush", description: "Reach {target} km/h.", base: 85, step: 2.5, reward: 600 },
  { type: "drift", title: "Sideways Master", description: "Hold a drift for {target} seconds.", base: 3, step: .18, reward: 750 },
  { type: "time", title: "Time on Road", description: "Drive for {target} seconds.", base: 45, step: 3, reward: 500 },
  { type: "distance", title: "Long Haul", description: "Cover {target} metres.", base: 1800, step: 90, reward: 850 }
];

export const MISSIONS = Array.from({ length: 100 }, (_, index) => {
  const template = MISSION_TYPES[index % MISSION_TYPES.length];
  const tier = Math.floor(index / MISSION_TYPES.length);
  const target = Math.round((template.base + tier * template.step) * 10) / 10;
  return {
    id: index + 1,
    type: template.type,
    title: `${String(index + 1).padStart(3, "0")} · ${template.title}`,
    description: template.description.replace("{target}", String(target)),
    target,
    reward: Math.round(template.reward + tier * 85)
  };
});

export function createCareerState(saved) {
  const source = saved && typeof saved === "object" ? saved : {};
  const ownedCars = Array.isArray(source.ownedCars) ? [...new Set(source.ownedCars.filter(id => CAR_CATALOG.some(car => car.id === id)))] : [];
  if (!ownedCars.includes(CAR_CATALOG[0].id)) ownedCars.unshift(CAR_CATALOG[0].id);
  const selectedCarId = ownedCars.includes(source.selectedCarId) ? source.selectedCarId : CAR_CATALOG[0].id;
  return {
    money: Number.isFinite(source.money) ? Math.max(0, Math.floor(source.money)) : 5000,
    ownedCars,
    selectedCarId,
    missionIndex: Math.max(0, Math.min(MISSIONS.length, Math.floor(source.missionIndex || 0))),
    missionProgress: source.missionAccepted ? Math.max(0, Number(source.missionProgress) || 0) : 0,
    missionComplete: Boolean(source.missionComplete) && Boolean(source.missionAccepted),
    missionAccepted: Boolean(source.missionAccepted),
    completedMissions: Array.isArray(source.completedMissions) ? source.completedMissions.filter(n => Number.isInteger(n) && n > 0 && n <= 100) : [],
    totalDistance: Math.max(0, Number(source.totalDistance) || 0),
    bestSpeed: Math.max(0, Number(source.bestSpeed) || 0)
  };
}

export function getCurrentMission(state) {
  return MISSIONS[state.missionIndex];
}

export function tickCareer(state, metrics) {
  const dt = Math.max(0, Math.min(.1, Number(metrics.dt) || 0));
  const distance = Math.max(0, Number(metrics.distanceMeters) || 0);
  const speed = Math.max(0, Number(metrics.speedKmh) || 0);
  state.totalDistance += distance;
  state.bestSpeed = Math.max(state.bestSpeed, speed);
  if (!state.missionAccepted || state.missionComplete || state.missionIndex >= MISSIONS.length) return state;
  const mission = getCurrentMission(state);
  if (mission.type === "distance") state.missionProgress += distance;
  if (mission.type === "speed") state.missionProgress = Math.max(state.missionProgress, speed);
  if (mission.type === "drift" && metrics.drifting) state.missionProgress += dt;
  if (mission.type === "time") state.missionProgress += distance > 0.01 || speed > 1 ? dt : 0;
  state.missionComplete = state.missionProgress >= mission.target;
  return state;
}

export function acceptMission(state, giverIndex) {
  if (state.missionAccepted || state.missionComplete || state.missionIndex >= MISSIONS.length) return false;
  if (Math.floor(state.missionIndex / 20) !== giverIndex) return false;
  state.missionAccepted = true;
  return true;
}

export function claimMission(state) {
  if (!state.missionAccepted || !state.missionComplete || state.missionIndex >= MISSIONS.length) return false;
  const mission = MISSIONS[state.missionIndex];
  state.money += mission.reward;
  state.completedMissions.push(mission.id);
  state.missionIndex += 1;
  state.missionProgress = 0;
  state.missionComplete = false;
  state.missionAccepted = false;
  return true;
}

export function buyCar(state, carId) {
  const car = CAR_CATALOG.find(item => item.id === carId);
  if (!car || state.ownedCars.includes(carId) || state.money < car.price) return false;
  state.money -= car.price;
  state.ownedCars.push(carId);
  state.selectedCarId = carId;
  return true;
}

export function sellCar(state, carId) {
  const car = CAR_CATALOG.find(item => item.id === carId);
  if (!car || carId === CAR_CATALOG[0].id || !state.ownedCars.includes(carId)) return 0;
  state.ownedCars = state.ownedCars.filter(id => id !== carId);
  if (state.selectedCarId === carId) state.selectedCarId = CAR_CATALOG[0].id;
  const resale = Math.floor(car.price * .65);
  state.money += resale;
  return resale;
}

export function selectCar(state, carId) {
  if (!state.ownedCars.includes(carId)) return false;
  state.selectedCarId = carId;
  return true;
}
