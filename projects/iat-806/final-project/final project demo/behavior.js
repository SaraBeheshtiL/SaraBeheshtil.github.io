//// Organism has a personality ////////
/// The Organism has its own behavior in different states ///
//// I'm using State Machine to give a pesonality to this alive organism, as though it is a real entity who experineces states and make decisions//////
const organismStates = {
  // organismStates is an object which can take these 8 behavorial states
  EXPLORING: 1,
  DEFENSIVE: 2,
  CAUTIOUS: 3,
  TRUSTING: 4,
  FORAGING: 5,
  FEEDING: 6,
  STRESSED: 7,
  FRIENDSHIP: 8,
};
// a default state
let organismState = organismStates.EXPLORING; // this is the organsim current and default state

//// instead of defining global variables I m defining a group of properties as an agent's behavior
let behavior = {
  // these are the properties of the agent in Exploring state.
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
    speed: 0.5,
    rotatingAngle: 30,
    sensorAngle: 25,
    sensorMag: 10,
    humanSensitivity: 100,
    foodSensitivity: 1,
    depositAmount: 255,
  },

  [organismStates.FRIENDSHIP]: {
    speed: 0.8,
    rotatingAngle: 38,
    sensorAngle: 38,
    sensorMag: 12,
    humanSensitivity: 0,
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

/////// targetBehavior is defined to help the gradual transition between current state and target state
let targetBehavior = {
  ...behavioralProfiles[organismStates.EXPLORING],
};

//////////individual agents experincing things ////
let agentsSensingFood = 0;
let totalFeedingAgents = 0;
///////////////////displaying the organism states by text at tope of the screen ////////////////////
let debugOrganism = true;
function displayOrganismState() {
  push();
  noStroke();
  fill(255);
  textSize(10);
  let stateName = Object.keys(organismStates).find(
    (key) => organismStates[key] === organismState,
  );
  text("Organism: " + stateName, 15, 25);
  text("Trust: " + trust.toFixed(2), 15, 45);
  text("Sensing food: " + agentsSensingFood, 15, 65);
  text("Feeding contacts: " + totalFeedingAgents, 15, 85);
  text("Current speed: " + behavior.speed.toFixed(2), 15, 105);
  text("Target speed: " + targetBehavior.speed.toFixed(2), 15, 125);
  text("Adaptation rate: " + getAdaptationRate(), 15, 145);
  pop();
}
///////////////////////////////////

///// defining a function which changes agents'behavior (organism state)
function changeOrganismState(newState) {
  if (organismState === newState) {
    return;
  }
  organismState = newState;
  let profile = behavioralProfiles[newState];
  targetBehavior = { ...profile };
}
//////////////////////human encounter behavior && Food related behavior function ////////
function updateOrganismState() {
  ///// human encounter state ////////
  /// Defenisve state
  if (environmentState === environmentStates.HUMAN_ENCOUNTER && personPresent) {
    if (isFriendshipActive()) {
      changeOrganismState(organismStates.FRIENDSHIP);
    } else if (trust < 0.3) {
      changeOrganismState(organismStates.DEFENSIVE);
    } else if (trust < 0.7) {
      /// Cautious State
      changeOrganismState(organismStates.CAUTIOUS);
    } else {
      /// Trsuting states
      changeOrganismState(organismStates.TRUSTING);
    }
    return;
  }
  /////// Nourishment Staet///////////
  //// Feeding state
  if (foodSources.length > 0 && totalFeedingAgents > 0) {
    changeOrganismState(organismStates.FEEDING);
    return;
  } ////Foraging state
  if (foodSources.length > 0 && agentsSensingFood > 0) {
    changeOrganismState(organismStates.FORAGING);
    return;
  }
  /// if there is any condition satisfied, the default state of the agents is exploring
  changeOrganismState(organismStates.EXPLORING);
}

//////// defining a gradual updated behavior by using "lerp" ///////
function updateBehavior() {
  let dt = deltaTime / 1000;
  let adaptationRate = getAdaptationRate();
  let transitionSpeed = 1 - Math.exp(-adaptationRate * dt);

  for (let property in behavior) {
    behavior[property] = lerp(
      behavior[property],
      targetBehavior[property],
      transitionSpeed,
    );
  }
}

/////////////////each behavioral state has a different adaptation rate///////////////////
//transition durations for behavioral parameters, separate from your existing trust-building duration.
function getAdaptationRate() {
  switch (organismState) {
    case organismStates.DEFENSIVE:
      return 5;

    case organismStates.CAUTIOUS:
      return 0.8 * getRecoveryMultiplier();

    case organismStates.TRUSTING:
      return 0.5 * getRecoveryMultiplier();

    case organismStates.FRIENDSHIP:
      return 2;

    case organismStates.FORAGING:
      return 2;

    case organismStates.FEEDING:
      return 1.5;

    case organismStates.STRESSED:
      return 6;

    case organismStates.EXPLORING:
      return 1 * getRecoveryMultiplier();

    default:
      return 2;
  }
}
