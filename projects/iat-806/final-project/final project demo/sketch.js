let agents = [];
let num = 6000;
let chemicalLayer;
const DEG_TO_RAD = Math.PI / 180;
//////Body Pose variables in HUMAN-ENCOUNTER state
let bodySegmentation;
let video;
let bodyMask;
let trust = 0;

let previousBodyMask;
let movement = 0;
let personPresent = false;
let lastMaskTime = 0;
let trustDuration = 8;

let memoryLayer;

////////////////////Variables for webcam and Camera detection ////////
let cameraStarted = false;
let cameraReady = false;
let activeDetection = null;

////// hand tracking variables for NORSIHMENT STATE so that the users can add food resources using their hand //////
let handPose;
let hands = [];
let isPinching = false;
let foodSources = [];
let foodLayer;
let debugHands = true;

/// Different environmnetal states/////
const environmentStates = {
  INDEPENDENT: 1,
  HUMAN_ENCOUNTER: 2,
  NOURISHMENT: 3,
};
let environmentState = environmentStates.INDEPENDENT;

////////////////////////////////Set up Canvas and initialization of Bodypix, handpose, music and visuals/////////////////////////
async function setup() {
  let canvas = createCanvas(640, 480);
  canvas.parent("sketch-holder");
  pixelDensity(1);
  angleMode(DEGREES);

  /////// Initializing  BodyPix ////////
  bodySegmentation = await ml5.bodySegmentation("BodyPix", {
    maskType: "background",
  });
  ////// initializing handPose ////////
  handPose = await ml5.handPose({
    maxHands: 2,
  });

  //////////////////////////////////////
  // Chemical environment
  chemicalLayer = createGraphics(width, height);
  chemicalLayer.pixelDensity(1);
  chemicalLayer.background(0);
  chemicalLayer.noStroke();

  // Human presence and memory
  bodyMask = new Uint8Array(width * height);
  previousBodyMask = new Uint8Array(width * height);
  memoryLayer = new Float32Array(width * height);
  //// a food layer /////
  foodLayer = new Float32Array(width * height);
  ///structuram memory initialization ///// the same position (x,y), can have different chemical, visual memory and structural memroy values.
  structuralMemoryLayer = new Float32Array(width * height);

  // initializing music
  initializeMusic();
  /// initializing visuals ///
  initializeVisuals();

  background(0);

  // Give birth to the organism
  for (let i = 0; i < num; i++) {
    agents[i] = new Agent();
  }
  /// interface initializing //
  initializeInterface();
}
////////////////////////////////////////////////////
function startCamera() {
  if (cameraStarted) {
    return;
  }
  cameraStarted = true;
  let capture = createCapture(VIDEO, function () {
    if (video !== capture || !cameraStarted) {
      let stream = capture.elt.srcObject;

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      capture.remove();
      return;
    }

    cameraReady = true;
    startDetection();
  });

  video = capture;
  video.size(320, 240);
  video.hide();
}
//////////////Does the environment state neeed the camera ////////////
function needsCamera(state) {
  return (
    state === environmentStates.HUMAN_ENCOUNTER || /// the camera is required for Human-Encounter and Nourishment states
    state === environmentStates.NOURISHMENT
  );
}
/////////////////////////////////////////////////////////////////
function startDetection() {
  if (!cameraReady || activeDetection !== null) {
    return;
  }

  switch (environmentState) {
    case environmentStates.HUMAN_ENCOUNTER:
      activeDetection = "body";
      bodySegmentation.detectStart(video, gotResults);
      break;

    case environmentStates.NOURISHMENT:
      activeDetection = "hand";
      handPose.detectStart(video, gotHands);
      break;
  }
}
////////////////////////////////////////////////
function stopDetection() {
  if (encounterMemory.active) {
    endEncounter();
  }

  let previousDetection = activeDetection;
  activeDetection = null;
  switch (previousDetection) {
    case "body":
      bodySegmentation.detectStop();
      break;

    case "hand":
      handPose.detectStop();
      break;
  }

  hands = [];

  bodyMask.fill(0);
  previousBodyMask.fill(0);

  personPresent = false;
  trust = 0;
  movement = 0;
  lastMaskTime = 0;
}
////////////////////////////////////////////////////
/////Stopping detection and stopping the camera are two different actions.
//////This distinction allows us to switch between BodyPix and HandPose without restarting the webcam.
function stopCamera() {
  cameraStarted = false;
  cameraReady = false;

  if (video) {
    let stream = video.elt.srcObject;

    if (stream) {
      for (let track of stream.getTracks()) {
        track.stop();
      }
    }

    video.remove();
    video = null;
  }
}
/////////////////////////////////////////////////////////////
function renderOrganism() {
  loadPixels();
  let chemicalPixels = chemicalLayer.pixels;
  let humanEncounter = environmentState === environmentStates.HUMAN_ENCOUNTER;
  let pulse = getVisualPulse();
  let brightness = (visual.brightness * pulse) / 255;
  let baseR = visual.r;
  let baseG = visual.g;
  let baseB = visual.b;
  let differenceR = 180 - baseR;
  let differenceG = 55 - baseG;
  let differenceB = 85 - baseB;
  for (let i = 0; i < bodyMask.length; i++) {
    let index = i * 4;
    let chemical = chemicalPixels[index];
    if (humanEncounter && bodyMask[i] === 1) {
      chemical *= trust;
      chemicalPixels[index] = chemical;
      chemicalPixels[index + 1] = chemical;
      chemicalPixels[index + 2] = chemical;
    }

    let intensity = chemical * brightness;
    let memory = memoryLayer[i];
    let r = baseR + differenceR * memory;
    let g = baseG + differenceG * memory;
    let b = baseB + differenceB * memory;

    pixels[index] = r * intensity;
    pixels[index + 1] = g * intensity;
    pixels[index + 2] = b * intensity;
    pixels[index + 3] = 255;
  }

  if (humanEncounter) {
    chemicalLayer.updatePixels();
  }

  updatePixels();
}
///////////////////////////////////////////////////////////
function storeMemory() {
  let dt = min(deltaTime / 1000, 0.1);
  for (let i = 0; i < bodyMask.length; i++) {
    if (bodyMask[i] === 1) {
      let experience = 1 - trust;
      memoryLayer[i] += experience * dt * 0.2;
      memoryLayer[i] = constrain(memoryLayer[i], 0, 1);
    }
  }
}
///////////////////////////// KeyPressed function for transition between different environmental states ////////////////////////
// function keyPressed() {
//   switch (
//     key /// Switch helps to transition between different environmental states based on the key pressed by the user
//   ) {
//     case "1":
//       changeEnvironmentState(environmentStates.INDEPENDENT);
//       break;

//     case "2":
//       changeEnvironmentState(environmentStates.HUMAN_ENCOUNTER);
//       break;

//     case "3":
//       changeEnvironmentState(environmentStates.NOURISHMENT);
//       break;
//   }
//   startMusic();
// }
////////////////////////////
function mousePressed() {
  startMusic();
}
///////////////////A function which is responsible for states transition //////
function changeEnvironmentState(newState) {
  // Prevent unnecessary transitions
  if (newState === environmentState) {
    return;
  }
  // Exit the previous state
  stopDetection();
  // Update the environmental state
  environmentState = newState;
  changeMusic(environmentState);
  updateInterface();
  // Enter the new state
  if (needsCamera(environmentState)) {
    if (!cameraStarted) {
      startCamera();
    } else if (cameraReady) {
      startDetection();
    }
  } else {
    stopCamera();
  }
}
////////////////////////////////////////////////////////////
function draw() {
  //updateOrganismState();
  if (!chemicalLayer || !memoryLayer) {
    return;
  }
  let t0 = performance.now();

  chemicalLayer.background(0, 5);
  switch (environmentState) {
    case environmentStates.INDEPENDENT:
      break;

    case environmentStates.HUMAN_ENCOUNTER:
      if (personPresent) {
        storeMemory();
      }
      break;

    case environmentStates.NOURISHMENT:
      detectPinch();
      break;
  }
  let t1 = performance.now();
  updateMusic();

  chemicalLayer.loadPixels();
  let t2 = performance.now();
  updateVisuals();
  updatePulse();
  renderOrganism();
  let t3 = performance.now();

  updateBehavior();
  agentsSensingFood = 0;
  for (let i = 0; i < agents.length; i++) {
    agents[i].update();
    if (agents[i].sensesFood) {
      agentsSensingFood++;
    }
  }
  totalFeedingAgents = 0;
  if (foodSources.length > 0) {
    consumeFood();
    removeDepletedFood();
  }

  updateOrganismState();
  let t4 = performance.now();

  for (let i = 0; i < agents.length; i++) {
    agents[i].deposit();
  }
  let t5 = performance.now();
  displayFood();
  if (environmentState === environmentStates.NOURISHMENT && debugHands) {
    displayHands();
  }

  // Print performance measurements every 60 frames
  if (frameCount % 60 === 0) {
    console.table({
      environment: (t1 - t0).toFixed(2),
      loadPixels: (t2 - t1).toFixed(2),
      rendering: (t3 - t2).toFixed(2),
      agentUpdate: (t4 - t3).toFixed(2),
      agentDeposit: (t5 - t4).toFixed(2),
      total: (t5 - t0).toFixed(2),
    });
  }
  /// displaying the statistics and information under the organism
  updateOrganismReadout();
}

///////////////////////////////////
function displayHands() {
  for (let hand of hands) {
    for (let keypoint of hand.keypoints) {
      let x = width - map(keypoint.x, 0, video.width, 0, width);

      let y = map(keypoint.y, 0, video.height, 0, height);

      noStroke();
      fill(0, 255, 100);
      circle(x, y, 8);
    }
  }
}
//////////////////////////////////////////
function detectPinch() {
  if (hands.length === 0) {
    isPinching = false;
    return;
  }

  let hand = hands[0];
  let thumb = hand.keypoints[4];
  let index = hand.keypoints[8];
  let distance = dist(thumb.x, thumb.y, index.x, index.y);
  if (distance < 25 && !isPinching) {
    isPinching = true;

    let x = (thumb.x + index.x) / 2;
    let y = (thumb.y + index.y) / 2;
    x = width - map(x, 0, video.width, 0, width);
    y = map(y, 0, video.height, 0, height);
    let food = new Food(x, y);
    foodSources.push(food);
    updateFoodLayer();
  }

  if (distance > 35) {
    isPinching = false;
  }
}
////////////////////////////////////////
function displayFPS() {
  push();

  noStroke();
  fill(255);
  textSize(14);

  text("FPS: " + floor(frameRate()), 10, height - 15);

  pop();
}

///////////////////////////Callbaack function for bodyPix/////////////////////////////////
function gotResults(result) {
  if (activeDetection !== "body") {
    return;
  }
  previousBodyMask.set(bodyMask);
  if (!result.mask) return;

  let mask = result.mask;

  // Ensure the mask matches the canvas size
  if (mask.width !== width || mask.height !== height) {
    mask.resize(width, height);
  }
  mask.loadPixels();
  for (let i = 0; i < width * height; i++) {
    let alpha = mask.pixels[i * 4 + 3];
    if (alpha > 127) {
      bodyMask[i] = 1;
    } else {
      bodyMask[i] = 0;
    }
  }
  updateTrust();
}
//////////////////Call back function for handPose ///////
function gotHands(results) {
  if (activeDetection !== "hand") {
    return;
  }

  hands = results;
}

/////////////////////////////////////////////////////////////
function updateTrust() {
  let changedPixels = 0;
  let occupiedPixels = 0;
  let combinedPixels = 0;

  for (let i = 0; i < bodyMask.length; i++) {
    if (bodyMask[i] !== previousBodyMask[i]) {
      changedPixels++;
    }
    if (bodyMask[i] === 1) {
      occupiedPixels++;
    }
    if (bodyMask[i] === 1 || previousBodyMask[i] === 1) {
      combinedPixels++;
    }
  }
  movement = changedPixels / max(1, combinedPixels);
  personPresent = occupiedPixels > width * height * 0.005;

  // Time since the previous segmentation
  let now = millis();
  let dt = lastMaskTime === 0 ? 0 : min((now - lastMaskTime) / 1000, 0.5);
  lastMaskTime = now;
  if (!personPresent) {
    // Prepare for the next visitor
    trust = 0;
  } else if (movement < 0.04) {
    // The human is standing relatively still
    trust += dt / getTrustDuration();
  } else {
    // Movement makes the organism defensive again
    trust -= dt * 0.8;
  }
  trust = constrain(trust, 0, 1);
  updateEncounterMemory(dt); //the memory system receives updated movement and trust information from the body segmentation model.
  storeStructuralMemory(dt); //structural memory updates whenever new body segmentation information becomes available.
}
//////////////////////////////////////////
////////////////////////////////////////////////
//////////Food Class ////////////////////
class Food {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = 5;
    this.nutrients = 100;
    this.maxNutrients = 100;
    this.consumptionRate = 0.5;
    this.attractionRadius = 120;
    this.strength = 300;
  }

  display() {
    push();
    noStroke();
    fill(180, 220, 100);
    let radius = this.getRadius();
    circle(this.x, this.y, radius * 2);
    pop();
  }

  releaseChemical() {
    let r = this.attractionRadius;
    let minX = Math.max(0, Math.floor(this.x - r));
    let maxX = Math.min(width - 1, Math.ceil(this.x + r));
    let minY = Math.max(0, Math.floor(this.y - r));
    let maxY = Math.min(height - 1, Math.ceil(this.y + r));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        let dx = x - this.x;
        let dy = y - this.y;
        let distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < r) {
          let attraction = this.strength * (1 - distance / r);
          let position = y * width + x;
          foodLayer[position] += attraction;
        }
      }
    }
  }

  consume(amount) {
    this.nutrients -= amount;
    this.nutrients = Math.max(0, this.nutrients);
  }

  getRadius() {
    let remaining = this.nutrients / this.maxNutrients;
    return this.r * Math.sqrt(remaining);
  }
  contains(agent) {
    let dx = agent.x - this.x;
    let dy = agent.y - this.y;
    let radius = this.getRadius();
    return dx * dx + dy * dy <= radius * radius;
  }
}

//////////////////////////////////
function displayFood() {
  for (let food of foodSources) {
    food.display();
  }
}

/////////////////////////////////////
function updateFoodLayer() {
  foodLayer.fill(0);
  for (let food of foodSources) {
    food.releaseChemical();
  }
}
//////////////////////////////////////
function consumeFood() {
  let dt = Math.min(deltaTime / 1000, 0.1);
  totalFeedingAgents = 0;

  for (let food of foodSources) {
    let feedingAgents = 0;
    for (let agent of agents) {
      if (food.contains(agent)) {
        feedingAgents++;
      }
    }
    totalFeedingAgents += feedingAgents;
    let consumed = feedingAgents * food.consumptionRate * dt;
    food.consume(consumed);
  }
}
///////////////////////////////////////
function removeDepletedFood() {
  let previousLength = foodSources.length;
  foodSources = foodSources.filter(function (food) {
    return food.nutrients > 0;
  });
  if (foodSources.length !== previousLength) {
    updateFoodLayer();
  }
}
