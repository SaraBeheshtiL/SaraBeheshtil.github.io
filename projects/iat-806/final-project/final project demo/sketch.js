let agents = [];
let num = 10000; // Keep the original count; try 8000 if FPS is stable.
const targetFPS = 30;
const trailFade = 5;
let organismImage;
let diffusionBuffer;
let lastPersonTime = -Infinity;
let bodyMaskFresh = false;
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

// Trust and friendship are two different stages of the relationship.
let friendshipDuration = 6; // additional seconds of stillness at full trust
let friendshipProgress = 0;
let friendshipEstablished = false;
let friendshipInfluence = 0;
const friendshipTransitionDuration = 3; // camera attraction fades in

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
  frameRate(targetFPS);

  /////// Initializing  BodyPix ////////
  bodySegmentation = await ml5.bodySegmentation("BodyPix", {
    maskType: "background",
  });
  ////// initializing handPose ////////
  handPose = await ml5.handPose({
    maxHands: 2,
  });

  //////////////////////////////////////
  // initializing chemical environment
  chemicalLayer = new Float32Array(width * height);
  organismImage = drawingContext.createImageData(width, height);
  diffusionBuffer = new Float32Array(width * height);
  initializeFriendshipField();

  // Human presence and memory
  bodyMask = new Uint8Array(width * height);
  previousBodyMask = new Uint8Array(width * height);
  memoryLayer = new Float32Array(width * height);
  positiveMemoryLayer = new Float32Array(width * height);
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
  isPinching = false;
  resetFriendship();
  lastPersonTime = -Infinity;
  bodyMaskFresh = false;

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
// Fade the numerical chemical field; no graphics readback is needed.
function fadeChemicalTrails() {
  let decay = 1 - trailFade / 255;
  let suppressHuman =
    environmentState === environmentStates.HUMAN_ENCOUNTER && trust < 1;

  for (let i = 0; i < chemicalLayer.length; i++) {
    let value = chemicalLayer[i] * decay;

    if (suppressHuman && bodyMask[i] === 1) {
      value *= trust;
    }

    chemicalLayer[i] = value < 0.03 ? 0 : value;
  }
}

// Blend chemical into a numerical pixel.
function blendChemicalPixel(x, y, opacity) {
  if (opacity <= 0) return;
  ////// Boundary behavior //////
  if (agentFrame.friendship) {
    // Prevent chemical trails from crossing
    // the walls during Friendship.
    if (x < 0 || x >= width || y < 0 || y >= height) {
      return;
    }
  } else {
    // Preserve the original behavior
    // in all other states.
    x = wrapCoordinate(x, width);
    y = wrapCoordinate(y, height);
  }

  ////// Chemical deposition //////
  let position = y * width + x;
  if (bodyMask[position] === 1) {
    opacity *= trust;
  }

  let structural = getStructuralDeposition(position);
  // Previous experiences still influence growth
  // during Friendship.

  if (agentFrame.friendship && bodyMask[position] === 1) {
    structural = 0.65 + 0.35 * structural;
  }

  opacity *= structural;
  let value = chemicalLayer[position];
  chemicalLayer[position] = value + (255 - value) * opacity;
}
function depositSmoothTrail(x, y, amount) {
  let px = x - 0.5;
  let py = y - 0.5;
  let x0 = Math.floor(px);
  let y0 = Math.floor(py);
  let fx = px - x0;
  let fy = py - y0;
  let opacity = amount / 255;

  blendChemicalPixel(x0, y0, opacity * (1 - fx) * (1 - fy));
  blendChemicalPixel(x0 + 1, y0, opacity * fx * (1 - fy));
  blendChemicalPixel(x0, y0 + 1, opacity * (1 - fx) * fy);
  blendChemicalPixel(x0 + 1, y0 + 1, opacity * fx * fy);
}

// Render the chemical trails in a reusable image buffer.
function renderOrganism() {
  let pixels = organismImage.data;
  let brightness = (visual.brightness * getVisualPulse()) / 255;
  let baseR = visual.r;
  let baseG = visual.g;
  let baseB = visual.b;
  let friendship = isFriendshipActive();
  let memoryWeight = 1 - 0.68 * friendshipInfluence;
  let differenceR = (180 - baseR) * memoryWeight;
  let differenceG = (55 - baseG) * memoryWeight;
  let differenceB = (85 - baseB) * memoryWeight;

  for (let i = 0; i < chemicalLayer.length; i++) {
    let index = i * 4;
    let chemical = chemicalLayer[i];
    // Lift faint golden threads without painting a solid silhouette.
    if (friendship)
      chemical *= 1 + 0.55 * friendshipInfluence * (1 - chemical / 255);
    let intensity = chemical * brightness;
    let memory = memoryLayer[i];

    // A positive encounter leaves a subtle golden trace in the same region.
    let positive = positiveMemoryLayer[i] * 0.5;
    let r = baseR + differenceR * memory;
    let g = baseG + differenceG * memory;
    let b = baseB + differenceB * memory;
    r += (255 - r) * positive;
    g += (234 - g) * positive;
    b += (157 - b) * positive;

    pixels[index] = r * intensity;
    pixels[index + 1] = g * intensity;
    pixels[index + 2] = b * intensity;
    pixels[index + 3] = 255;
  }

  drawingContext.putImageData(organismImage, 0, 0);
}

function storeMemory() {
  let dt = min(deltaTime / 1000, 0.1);
  let increase = (1 - trust) * dt * 0.2;
  if (increase <= 0) return;

  for (let i = 0; i < bodyMask.length; i++) {
    if (bodyMask[i] === 1) {
      memoryLayer[i] = Math.min(1, memoryLayer[i] + increase);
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
  if (!chemicalLayer || !organismImage || !memoryLayer) return;

  let t0 = performance.now();
  fadeChemicalTrails();

  switch (environmentState) {
    case environmentStates.HUMAN_ENCOUNTER:
      if (personPresent) storeMemory();
      break;
    case environmentStates.NOURISHMENT:
      detectPinch();
      break;
  }

  // Friendship is gradually expressed through the camera attraction.
  if (isFriendshipActive()) {
    friendshipInfluence = Math.min(
      1,
      friendshipInfluence +
        Math.min(deltaTime / 1000, 0.1) / friendshipTransitionDuration,
    );
    updateFriendshipField();
  } else {
    friendshipInfluence = 0;
  }

  updateMusic();
  let t1 = performance.now();

  // Human states are determined before agents sense the field.
  if (environmentState === environmentStates.HUMAN_ENCOUNTER && personPresent) {
    updateOrganismState();
  }
  updateBehavior();
  prepareAgentFrame();

  agentsSensingFood = 0;
  for (let agent of agents) {
    agent.update();
    if (agent.sensesFood) agentsSensingFood++;
  }

  totalFeedingAgents = 0;
  if (foodSources.length > 0) {
    consumeFood();
    removeDepletedFood();
  }
  updateOrganismState();

  let t2 = performance.now();

  for (let agent of agents) {
    agent.deposit();
  }
  if (isFriendshipActive() && frameCount % 2 === 0) diffuseFriendshipTrails();
  let t3 = performance.now();

  updateVisuals();
  updatePulse();
  renderOrganism();

  let t4 = performance.now();
  displayFood();
  if (environmentState === environmentStates.HUMAN_ENCOUNTER) {
    displayCameraPreview();
  }
  if (environmentState === environmentStates.NOURISHMENT && debugHands) {
    displayHands();
  }

  updateOrganismReadout();

  if (frameCount % 120 === 0) {
    console.table({
      environment: (t1 - t0).toFixed(2),
      agentUpdate: (t2 - t1).toFixed(2),
      agentDeposit: (t3 - t2).toFixed(2),
      rendering: (t4 - t3).toFixed(2),
      total: (t4 - t0).toFixed(2),
    });
  }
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
  if (!result || !result.mask) return;
  previousBodyMask.set(bodyMask);

  let mask = result.mask;
  mask.loadPixels();
  if (!mask.pixels || mask.pixels.length < mask.width * mask.height * 4) return;

  // Read the original mask directly instead of resizing it every callback.
  // Mirror it to match the camera attraction field and hand interaction.
  for (let y = 0; y < height; y++) {
    let sy = Math.min(mask.height - 1, Math.floor((y * mask.height) / height));
    for (let x = 0; x < width; x++) {
      let sx = mask.width - 1 - Math.floor((x * mask.width) / width);
      let index = (sy * mask.width + sx) * 4;
      bodyMask[y * width + x] = mask.pixels[index + 3] > 127 ? 1 : 0;
    }
  }
  bodyMaskFresh = true;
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
  let detectedPerson = occupiedPixels > width * height * 0.005;
  let now = millis();
  if (detectedPerson) lastPersonTime = now;
  // A short grace period avoids ending a friendship due to one missed mask.
  personPresent =
    detectedPerson || (friendshipEstablished && now - lastPersonTime < 700);

  // Time since the previous segmentation
  let dt = lastMaskTime === 0 ? 0 : min((now - lastMaskTime) / 1000, 0.5);
  lastMaskTime = now;
  if (!personPresent) {
    // A different visitor must build their own relationship.
    trust = 0;
    resetFriendship();
  } else if (friendshipEstablished) {
    // After friendship, movement does not break trust.
    trust = 1;
  } else if (movement < 0.04) {
    if (trust >= 1) {
      // Trust is already complete. Start the separate friendship interval.
      friendshipProgress = Math.min(
        1,
        friendshipProgress + dt / friendshipDuration,
      );
      if (friendshipProgress >= 1 - 0.000001) {
        friendshipProgress = 1;
        friendshipEstablished = true;
      }
    } else {
      trust += dt / getTrustDuration();
    }
  } else {
    // Movement during the trusting phase interrupts friendship-building.
    trust -= dt * 0.8;
    friendshipProgress = 0;
  }
  trust = constrain(trust, 0, 1);
  updateEncounterMemory(dt); //the memory system receives updated movement and trust information from the body segmentation model.
  storeStructuralMemory(dt); //structural memory updates whenever new body segmentation information becomes available.
  if (detectedPerson) storePositiveMemory(dt);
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

////////////////////////////////////////////////////////
// FRIENDSHIP: CAMERA AS A CHEMICAL ATTRACTION FIELD
////////////////////////////////////////////////////////

// These parameters can be adjusted without changing the Agent class.
const friendshipSettings = {
  sampleInterval: 80, // camera updates at most 12.5 times/sec
  sampleSize: 4, // 640 x 480 -> 160 x 120
  bodyAttraction: 110,
  lightAttraction: 75,
  edgeAttraction: 100,
  movementAttraction: 60,
  fieldSmoothing: 0.55,
  diffusion: 0.12, // slight spreading of the golden network
};

let friendshipCanvas;
let friendshipContext;
let friendshipCols;
let friendshipRows;
let friendshipField;
let previousLuminance;
let cameraLuminance;
let friendshipFieldReady = false;
let lastFriendshipSample = -Infinity;

function isFriendshipActive() {
  return (
    environmentState === environmentStates.HUMAN_ENCOUNTER &&
    personPresent &&
    friendshipEstablished
  );
}

function resetFriendship() {
  friendshipProgress = 0;
  friendshipEstablished = false;
  friendshipInfluence = 0;
  clearFriendshipField();
}

function initializeFriendshipField() {
  friendshipCols = Math.ceil(width / friendshipSettings.sampleSize);
  friendshipRows = Math.ceil(height / friendshipSettings.sampleSize);
  let size = friendshipCols * friendshipRows;

  friendshipField = new Float32Array(size);
  cameraLuminance = new Float32Array(size);
  previousLuminance = new Float32Array(size);

  // Small hidden canvas; we never draw the camera on the artwork.
  friendshipCanvas = document.createElement("canvas");
  friendshipCanvas.width = friendshipCols;
  friendshipCanvas.height = friendshipRows;
  friendshipContext = friendshipCanvas.getContext("2d", {
    willReadFrequently: true,
  });
}

function clearFriendshipField() {
  if (friendshipField) friendshipField.fill(0);
  friendshipFieldReady = false;
  lastFriendshipSample = -Infinity;
}

function updateFriendshipField() {
  let now = performance.now();
  if (now - lastFriendshipSample < friendshipSettings.sampleInterval) return;
  lastFriendshipSample = now;
  if (!friendshipContext || !bodyMaskFresh) return;

  let cameraValid = video && video.elt && video.elt.readyState >= 2;
  let data = null;

  if (cameraValid) {
    // Mirror the image to match the segmentation coordinates.
    try {
      friendshipContext.setTransform(-1, 0, 0, 1, friendshipCols, 0);
      friendshipContext.drawImage(
        video.elt,
        0,
        0,
        friendshipCols,
        friendshipRows,
      );
      friendshipContext.setTransform(1, 0, 0, 1, 0, 0);
      data = friendshipContext.getImageData(
        0,
        0,
        friendshipCols,
        friendshipRows,
      ).data;
    } catch (error) {
      // Use the body mask alone until a camera frame can be sampled.
      cameraValid = false;
    }
  }

  let n = friendshipField.length;
  for (let i = 0; i < n; i++) {
    let p = i * 4;
    cameraLuminance[i] = data
      ? (data[p] * 0.2126 + data[p + 1] * 0.7152 + data[p + 2] * 0.0722) / 255
      : 0.5;
  }

  let settings = friendshipSettings;
  let scale = settings.sampleSize;

  for (let y = 0; y < friendshipRows; y++) {
    let y0 = Math.max(0, y - 1);
    let y1 = Math.min(friendshipRows - 1, y + 1);
    for (let x = 0; x < friendshipCols; x++) {
      let p = y * friendshipCols + x;
      let sx = Math.min(width - 1, x * scale + Math.floor(scale / 2));
      let sy = Math.min(height - 1, y * scale + Math.floor(scale / 2));
      let body = bodyMask[sy * width + sx];

      let left = cameraLuminance[y * friendshipCols + Math.max(0, x - 1)];
      let right =
        cameraLuminance[
          y * friendshipCols + Math.min(friendshipCols - 1, x + 1)
        ];
      let top = cameraLuminance[y0 * friendshipCols + x];
      let bottom = cameraLuminance[y1 * friendshipCols + x];
      let edge = Math.min(
        1,
        (Math.abs(right - left) + Math.abs(bottom - top)) * 2,
      );
      let motion =
        friendshipFieldReady && cameraValid
          ? Math.min(1, Math.abs(cameraLuminance[p] - previousLuminance[p]) * 3)
          : 0;

      // Inside the silhouette the camera signal is strongest.
      // Outside, a small lighting influence retains the surrounding network.
      // No video pixels are directly rendered.
      let facialDetail =
        settings.lightAttraction * cameraLuminance[p] +
        settings.edgeAttraction * edge +
        settings.movementAttraction * motion;

      let target = body
        ? settings.bodyAttraction + facialDetail
        : facialDetail * 0.12;

      friendshipField[p] = friendshipFieldReady
        ? friendshipField[p] +
          (target - friendshipField[p]) * settings.fieldSmoothing
        : target;
    }
  }

  previousLuminance.set(cameraLuminance);
  friendshipFieldReady = true;
}

// Called by the three existing sensors; no camera readback occurs here.
function getFriendshipSignal(x, y) {
  if (!friendshipFieldReady) {
    return bodyMask[y * width + x] * friendshipSettings.bodyAttraction;
  }

  // Bilinear sampling keeps movement smooth between camera cells.
  let fx = x / friendshipSettings.sampleSize;
  let fy = y / friendshipSettings.sampleSize;
  let x0 = Math.floor(fx);
  let y0 = Math.floor(fy);
  let x1 = Math.min(friendshipCols - 1, x0 + 1);
  let y1 = Math.min(friendshipRows - 1, y0 + 1);
  let tx = fx - x0;
  let ty = fy - y0;

  let a = friendshipField[y0 * friendshipCols + x0];
  let b = friendshipField[y0 * friendshipCols + x1];
  let c = friendshipField[y1 * friendshipCols + x0];
  let d = friendshipField[y1 * friendshipCols + x1];

  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}

// A small, separable-like local average widens delicate filaments.
// Reuse the buffer; no new image or array is allocated per frame.
////////////////////////////////////////////////////////
// FRIENDSHIP CHEMICAL DIFFUSION
////////////////////////////////////////////////////////

function diffuseFriendshipTrails() {
  let strength = friendshipSettings.diffusion;

  if (strength <= 0) return;

  if (!diffusionBuffer) return;

  let w = width;

  let h = height;

  for (let y = 0; y < h; y++) {
    let row = y * w;

    // Prevent vertical diffusion across walls.

    let above = Math.max(0, y - 1) * w;

    let below = Math.min(h - 1, y + 1) * w;

    for (let x = 0; x < w; x++) {
      let i = row + x;

      // Prevent horizontal diffusion across walls.

      let left = row + Math.max(0, x - 1);

      let right = row + Math.min(w - 1, x + 1);

      // Calculate the average chemical concentration
      // of neighboring pixels.

      let average =
        (chemicalLayer[left] +
          chemicalLayer[right] +
          chemicalLayer[above + x] +
          chemicalLayer[below + x]) *
        0.25;

      // Gradually diffuse the chemical trails.

      diffusionBuffer[i] =
        chemicalLayer[i] + (average - chemicalLayer[i]) * strength;
    }
  }

  // Reuse the numerical arrays.

  let temp = chemicalLayer;

  chemicalLayer = diffusionBuffer;

  diffusionBuffer = temp;
}

////// Adding a webcan for creating video
function displayCameraPreview() {
  if (!cameraReady || !video) return;

  let previewWidth = 160;
  let previewHeight = 120;
  let margin = 10;

  let x = width - previewWidth - margin;
  let y = height - previewHeight - margin;

  push();

  // Mirror the webcam to match the human silhouette.
  translate(x + previewWidth, y);
  scale(-1, 1);

  image(video, 0, 0, previewWidth, previewHeight);

  pop();

  // A subtle golden border around the webcam.
  push();

  noFill();
  stroke(232, 197, 27, 150);
  strokeWeight(1);

  rect(x, y, previewWidth, previewHeight);

  pop();
}
