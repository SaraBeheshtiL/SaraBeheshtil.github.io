//// this is being used for the better visual perception of the audience////
//// the user or audence will grasb the behavoral states of the organism by the visual codes ////
let visualProfiles;
//the organism's current visual appearance.
let visual = {
  r: 232,
  g: 197,
  b: 27,
  brightness: 1,
  pulseStrength: 0,
  pulseSpeed: 1,
};

function initializeVisuals() {
  visualProfiles = {
    [organismStates.EXPLORING]: {
      r: 232,
      g: 197,
      b: 27,
      brightness: 1,
      pulseStrength: 0.05,
      pulseSpeed: 1,
    },

    [organismStates.DEFENSIVE]: {
      r: 206,
      g: 101,
      b: 56,
      brightness: 0.85,
      pulseStrength: 0.2,
      pulseSpeed: 4,
    },

    [organismStates.CAUTIOUS]: {
      r: 187,
      g: 160,
      b: 82,
      brightness: 0.65,
      pulseStrength: 0.08,
      pulseSpeed: 1.5,
    },

    [organismStates.TRUSTING]: {
      r: 244,
      g: 220,
      b: 135,
      brightness: 1.2,
      pulseStrength: 0.08,
      pulseSpeed: 0.7,
    },

    [organismStates.FRIENDSHIP]: {
      r: 255,
      g: 234,
      b: 157,
      brightness: 1.28,
      pulseStrength: 0.04,
      pulseSpeed: 0.65,
    },

    [organismStates.FORAGING]: {
      r: 196,
      g: 215,
      b: 93,
      brightness: 1,
      pulseStrength: 0.1,
      pulseSpeed: 2,
    },

    [organismStates.FEEDING]: {
      r: 228,
      g: 236,
      b: 155,
      brightness: 1.3,
      pulseStrength: 0.12,
      pulseSpeed: 1,
    },

    [organismStates.STRESSED]: {
      r: 190,
      g: 55,
      b: 45,
      brightness: 0.7,
      pulseStrength: 0.3,
      pulseSpeed: 5,
    },
  };
}

///// transition between visual states should happen gradually like the music and behavior
//////////this function helps the smoothness in the visual transition
function updateVisuals() {
  let target = visualProfiles[organismState];
  if (!target) return;
  let dt = deltaTime / 1000;
  let rate = getAdaptationRate();
  let transitionSpeed = 1 - Math.exp(-rate * dt);
  for (let property in visual) {
    visual[property] = lerp(
      visual[property],
      target[property],
      transitionSpeed,
    );
  }
}
/////// these two functions are creating the breathing rythem for the organism
let pulsePhase = 0;
function updatePulse() {
  let dt = deltaTime / 1000;
  pulsePhase += dt * visual.pulseSpeed;
}
function getVisualPulse() {
  return 1 + Math.sin(pulsePhase) * visual.pulseStrength;
}
