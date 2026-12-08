let agents = [];
let num = 15000;
let chemicalLayer;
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

/// growth
let growthDuration = 120000; // 60 seconds
let growthStartTime;
let cameraStarted = false;

/// music
let music;

async function setup() {
  createCanvas(640, 480);
  pixelDensity(1);
  angleMode(DEGREES);

  // Initialize BodyPix
  bodySegmentation = await ml5.bodySegmentation("BodyPix", {
    maskType: "background",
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

  // Music
  music = new Audio("music/ing - Mahan Farzad.mp3");
  music.loop = true;
  music.volume = 0.4;

  background(0);

  // Give birth to the organism
  for (let i = 0; i < num; i++) {
    agents[i] = new Agent();
  }

  // Record the organism's birth time
  growthStartTime = millis();

  // Start the music
  music.play().catch(function (error) {
    console.log("Music error:", error);
  });
}
////////////////////////////////////////////////////
function startCamera() {
  cameraStarted = true;
  video = createCapture(VIDEO, function () {
    bodySegmentation.detectStart(video, gotResults);
  });
  video.size(width, height);
  video.hide();

  console.log("Camera requested");
}
/////////////////////////////////////////////////////////////
function renderOrganism() {
  loadPixels();
  for (let i = 0; i < width * height; i++) {
    let index = i * 4;
    let chemical = chemicalLayer.pixels[index];
    // Remove chemical trails inside the human body
    if (bodyMask[i] === 1) {
      chemical *= trust;
      chemicalLayer.pixels[index] = chemical;
      chemicalLayer.pixels[index + 1] = chemical;
      chemicalLayer.pixels[index + 2] = chemical;
    }
    let intensity = chemical / 255;
    let memory = memoryLayer[i];
    let r = lerp(232, 180, memory);
    let g = lerp(197, 55, memory);
    let b = lerp(27, 85, memory);

    pixels[index] = r * intensity;
    pixels[index + 1] = g * intensity;
    pixels[index + 2] = b * intensity;
  }

  chemicalLayer.updatePixels();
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
////////////////////////////////////////////////////////////
function draw() {
  let age = millis() - growthStartTime;

  if (age >= growthDuration && !cameraStarted) {
    startCamera();
  }

  // Chemical evaporation
  chemicalLayer.background(0, 5);
  chemicalLayer.loadPixels();

  if (!cameraStarted) {
    // Simple rendering during independent growth
    background(0);

    tint(232, 197, 27);
    image(chemicalLayer, 0, 0);
    noTint();
  } else {
    // Complex rendering after camera activation
    if (personPresent) {
      storeMemory();
    }

    renderOrganism();
  }

  // Update agents
  for (let i = 0; i < num; i++) {
    agents[i].update();
  }

  // Deposit chemical trails
  for (let i = 0; i < num; i++) {
    agents[i].deposit();
  }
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
  }

  getSensorValue(sensor) {
    let x = floor(sensor.x);
    let y = floor(sensor.y);
    let position = y * width + x;
    let index = 4 * position;

    // Chemical attraction
    let chemical = chemicalLayer.pixels[index];

    // Human repulsion
    let human = bodyMask[position];
    let memory = memoryLayer[position];
    let sensitivity = 300 + memory * 200;
    let repulsion = human * sensitivity * (1 - trust);

    return chemical - repulsion;
  }

  update() {
    this.velx = cos(this.heading) * this.speed;
    this.vely = sin(this.heading) * this.speed;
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
    sensor.x = (this.x + this.sensorMag * cos(angle) + width) % width;
    sensor.y = (this.y + this.sensorMag * sin(angle) + height) % height;
  }
  deposit() {
    let x = floor(this.x);
    let y = floor(this.y);
    let position = y * width + x;
    let human = bodyMask[position];
    let amount = 255;
    if (human === 1) {
      amount = 255 * trust;
    }
    if (amount > 0) {
      chemicalLayer.fill(255, amount);
      chemicalLayer.circle(this.x, this.y, this.r * 2);
    }
  }
}
////////////////////////////////////////////////////////////
function gotResults(result) {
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
    trust += dt / trustDuration;
  } else {
    // Movement makes the organism defensive again
    trust -= dt * 0.8;
  }

  trust = constrain(trust, 0, 1);
}
