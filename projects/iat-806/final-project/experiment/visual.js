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
