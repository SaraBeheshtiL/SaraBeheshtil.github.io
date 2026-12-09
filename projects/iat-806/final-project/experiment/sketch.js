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

//////// Variables related to the music ////////
let music;

/// Different environmnetal states/////
const environmentStates = {
  INDEPENDENT: 1,
  HUMAN_ENCOUNTER: 2,
  NOURISHMENT: 3,
  DISTURBANCE: 4,
};
let environmentState = environmentStates.INDEPENDENT;

////////////////////////////////Set up Canvas and initialize the BodyPix/////////////////////////
async function setup() {
  createCanvas(640, 480);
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

  // Music
  music = new Audio("music/ing - Mahan Farzad.mp3");
  music.loop = true;
  music.volume = 0.4;

  background(0);

  // Give birth to the organism
  for (let i = 0; i < num; i++) {
    agents[i] = new Agent();
  }

  // Start the music
  music.play().catch(function (error) {
    console.log("Music error:", error);
  });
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

  for (let i = 0; i < bodyMask.length; i++) {
    let index = i * 4;

    let chemical = chemicalPixels[index];

    if (humanEncounter && bodyMask[i] === 1) {
      chemical *= trust;

      chemicalPixels[index] = chemical;
      chemicalPixels[index + 1] = chemical;
      chemicalPixels[index + 2] = chemical;
    }

    let intensity = chemical / 255;
    let memory = memoryLayer[i];

    let r = 232 - 52 * memory;
    let g = 197 - 142 * memory;
    let b = 27 + 58 * memory;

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
function keyPressed() {
  switch (
    key /// Switch helps to transition between different environmental states based on the key pressed by the user
  ) {
    case "1":
      changeEnvironmentState(environmentStates.INDEPENDENT);
      break;

    case "2":
      changeEnvironmentState(environmentStates.HUMAN_ENCOUNTER);
      break;

    case "3":
      changeEnvironmentState(environmentStates.NOURISHMENT);
      break;

    case "4":
      changeEnvironmentState(environmentStates.DISTURBANCE);
      break;
  }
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

  console.log("Environmental state:", environmentState);
}
////////////////////////////////////////////////////////////
// function draw() {
//   if (!chemicalLayer || !memoryLayer) {
//     return;
//   }

//   // Chemical evaporation
//   chemicalLayer.background(0, 5);

//   // Environmental state machine
//   switch (environmentState) {
//     case environmentStates.INDEPENDENT:
//       break;

//     case environmentStates.HUMAN_ENCOUNTER:
//       if (personPresent) {
//         storeMemory();
//       }
//       break;

//     case environmentStates.NOURISHMENT:
//       detectPinch();
//       break;

//     case environmentStates.DISTURBANCE:
//       break;
//   }

//   chemicalLayer.loadPixels();
//   renderOrganism();

//   // Update agents
//   for (let i = 0; i < agents.length; i++) {
//     agents[i].update();
//   }

//   // Deposit chemical trails
//   for (let i = 0; i < agents.length; i++) {
//     agents[i].deposit();
//   }

//   // Display hands AFTER rendering the organism
//   if (environmentState === environmentStates.NOURISHMENT) {
//     displayHands();
//   }

//   displayFPS();
// }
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

    case environmentStates.DISTURBANCE:
      break;
  }
  let t1 = performance.now();

  chemicalLayer.loadPixels();
  let t2 = performance.now();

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

  displayFPS();
  if (debugOrganism) {
    displayOrganismState();
  }
  if (debugMemory) {
    displayMemory();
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
////////// class Agent //////////////////////////
class Agent {
  constructor() {
    let anglee = random(360);
    let radius = 10 * sqrt(random(1));
    this.x = width / 2 + radius * cos(anglee); // initial position of the agent on camvas
    this.y = height / 2 + radius * sin(anglee); // same
    this.r = 0.5;
    this.speed = 2;

    this.heading = random(360); // this is the degree or the direction of the agent movement
    this.velx = cos(this.heading) * this.speed; // this defines the velocity of the agent in x direction
    this.vely = sin(this.heading) * this.speed; // this defines the velocity of the agent in y direction
    this.rotatingAngle = 45;

    // For simulating slime mold movement, I'm going to define three sensors(front, right & left) for our agent which comes from a computational model developed by Jeff Jones, published in 2010.
    //It is a computational abstraction of a biological phenomenon called chemotaxis. (as physerum or slime mold is sensitive to chemical gradients in its environment.  )
    this.rSensorPos = createVector(0, 0); // this is a predefined function which gives the vector for our sensor // right sensor
    this.lSensorPos = createVector(0, 0); // left sensor
    this.fSensorPos = createVector(0, 0); // front sensor

    this.sensorAngle = 30; // this gives the sensor angle // if it is the front, left or right sensor
    this.sensorMag = 10; // this gives the sensor magnitude (the distance which can be sensed by the agnet)

    this.sensesFood = false; //an individual agent detects food in its surroundings or not
  }

  getSensorValue(sensor) {
    let x = Math.floor(sensor.x);
    let y = Math.floor(sensor.y);
    let position = y * width + x;
    let index = 4 * position;

    // Attraction toward existing chemical trails
    let chemical = chemicalLayer.pixels[index];

    // Attraction toward food
    let foodAttraction = foodLayer[position] * behavior.foodSensitivity;
    if (foodLayer[position] > 0) {
      ///check if the original food signal is being detected
      this.sensesFood = true;
    }

    // Repulsion from human presence
    let human = bodyMask[position];
    let memory = memoryLayer[position];
    let sensitivity =
      (behavior.humanSensitivity + memory * 200) * getTraumaSensitivity();
    let repulsion = human * sensitivity * (1 - trust);
    let structuralAvoidance = getStructuralAvoidance(position);
    return chemical + foodAttraction - repulsion - structuralAvoidance;
  }

  update() {
    this.sensesFood = false;
    this.speed = behavior.speed;
    this.rotatingAngle = behavior.rotatingAngle;
    this.sensorAngle = behavior.sensorAngle;
    this.sensorMag = behavior.sensorMag;
    let angle = this.heading * DEG_TO_RAD;
    this.velx = Math.cos(angle) * this.speed;
    this.vely = Math.sin(angle) * this.speed;

    // this.velx = cos(this.heading) * this.speed;
    // this.vely = sin(this.heading) * this.speed;
    this.x = (this.x + this.velx + width) % width; // movement in x direction // adding % makes the agent get back when it reaches the horizontal wall
    this.y = (this.y + this.vely + height) % height; // movement in y direction // same in vertical walls

    this.getSensorPos(this.rSensorPos, this.heading + this.sensorAngle); // this function helps to get the position of the right sensor
    this.getSensorPos(this.lSensorPos, this.heading - this.sensorAngle); //for left sensor
    this.getSensorPos(this.fSensorPos, this.heading); // & for front sensor
    let r = this.getSensorValue(this.rSensorPos);
    let l = this.getSensorValue(this.lSensorPos);
    let f = this.getSensorValue(this.fSensorPos);

    // defining the heading direction for the agent, like giving it a direction to move
    if (f > l && f > r) {
      this.heading += 0; // the agent moves in the same direction
    } else if (f < l && f < r) {
      if (random(1) < 0.5) {
        // giving 50% probability to move to the right or left
        this.heading += this.rotatingAngle;
      } else {
        this.heading -= this.rotatingAngle;
      }
    } else if (l > r) {
      this.heading += -this.rotatingAngle; // moving toward the left
    } else if (r > l) {
      this.heading += this.rotatingAngle; // moving toward the right
    }
  }

  display() {
    noStroke();
    fill(30, 100, 255);
    circle(this.x, this.y, this.r * 2);
  }

  getSensorPos(sensor, angle) {
    let radians = angle * DEG_TO_RAD;
    sensor.x = (this.x + this.sensorMag * Math.cos(radians) + width) % width;
    sensor.y = (this.y + this.sensorMag * Math.sin(radians) + height) % height;
  }

  deposit() {
    let x = Math.floor(this.x);
    let y = Math.floor(this.y);
    let position = y * width + x;
    let human = bodyMask[position];
    let amount = behavior.depositAmount;

    if (human === 1) {
      amount *= trust;
    }

    amount *= getStructuralDeposition(position);

    if (amount > 0) {
      //The organism reinforces its network differently depending on its previous experiences.
      chemicalLayer.fill(255, amount);
      chemicalLayer.circle(this.x, this.y, this.r * 2);
    }
  }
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
