//// Organism has a personality ////////
/// The Organism has its own behavior in different states ///
//// I'm using State Machine to give a pesonality to this alive organism, as though it is a real entity who experineces states and make decisions//////
const organismStates = {
  EXPLORING: 1,
  DEFENSIVE: 2,
  CAUTIOUS: 3,
  TRUSTING: 4,
  FORAGING: 5,
  FEEDING: 6,
  STRESSED: 7,
};
// a default state
let organismState = organismStates.EXPLORING;

//// instead of defining global variables I m defining a group of properties as an agent's behavior
let behavior = {
  speed: 2,
  rotatingAngle: 45,
  sensorAngle: 30,
  sensorMag: 10,
  humanSensitivity: 300,
  foodSensitivity: 1,
  depositAmount: 255,
};

//// now all the properties (behavior of an agent) in different organism states////
const behavioralProfiles = {
  [organismStates.EXPLORING]: {
    speed: 2,
    rotatingAngle: 45,
    sensorAngle: 30,
    sensorMag: 10,
    humanSensitivity: 300,
    foodSensitivity: 1,
    depositAmount: 255,
  },

  [organismStates.DEFENSIVE]: {
    speed: 3,
    rotatingAngle: 70,
    sensorAngle: 45,
    sensorMag: 15,
    humanSensitivity: 600,
    foodSensitivity: 0.2,
    depositAmount: 180,
  },

  [organismStates.CAUTIOUS]: {
    speed: 0.8,
    rotatingAngle: 30,
    sensorAngle: 40,
    sensorMag: 15,
    humanSensitivity: 350,
    foodSensitivity: 0.5,
    depositAmount: 150,
  },

  [organismStates.TRUSTING]: {
    speed: 1.5,
    rotatingAngle: 30,
    sensorAngle: 25,
    sensorMag: 10,
    humanSensitivity: 100,
    foodSensitivity: 1,
    depositAmount: 255,
  },

  [organismStates.FORAGING]: {
    speed: 2.5,
    rotatingAngle: 35,
    sensorAngle: 40,
    sensorMag: 18,
    humanSensitivity: 300,
    foodSensitivity: 2,
    depositAmount: 220,
  },

  [organismStates.FEEDING]: {
    speed: 0.8,
    rotatingAngle: 25,
    sensorAngle: 25,
    sensorMag: 8,
    humanSensitivity: 300,
    foodSensitivity: 2.5,
    depositAmount: 255,
  },

  [organismStates.STRESSED]: {
    // all agent's properties in defensive behavioral state
    speed: 3.5,
    rotatingAngle: 90,
    sensorAngle: 60,
    sensorMag: 8,
    humanSensitivity: 700,
    foodSensitivity: 0.1,
    depositAmount: 80,
  },
};

///// defining a function which changes agents'behavior (organism state)
function changeOrganismState(newState) {
  if (organismState === newState) {
    return;
  }
  organismState = newState;
  let profile = behavioralProfiles[newState]; ///getting or retrieving the behavorial profile associated with the new state
  behavior = { ...profile };
}
