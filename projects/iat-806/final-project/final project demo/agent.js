////////// class Agent //////////////////////////
////// the simulation and the patterns are created by 10000 of these agents which are autonomous

// Compute shared values once per frame,
// instead of for each agent and sensor.
const agentFrame = {
  sensorCos: 0,
  sensorSin: 0,
  humanInfluence: 0,
  depositSteps: 1,
  friendship: false,
  friendshipInfluence: 0,
};

function prepareAgentFrame() {
  let angle = behavior.sensorAngle * DEG_TO_RAD;
  agentFrame.sensorCos = Math.cos(angle) * behavior.sensorMag;
  agentFrame.sensorSin = Math.sin(angle) * behavior.sensorMag;
  agentFrame.friendship = isFriendshipActive();
  agentFrame.friendshipInfluence = friendshipInfluence;
  agentFrame.humanInfluence = (1 - trust) * getTraumaSensitivity();
  agentFrame.depositSteps = Math.max(1, Math.ceil(behavior.speed));
}

////////////////////////////////////////////////////////
// WRAPPING COORDINATES
////////////////////////////////////////////////////////
function wrapCoordinate(value, size) {
  if (value < 0) return value + size;
  if (value >= size) return value - size;
  return value;
}

////////////////////////////////////////////////////////
// AGENT CLASS
////////////////////////////////////////////////////////

class Agent {
  constructor() {
    let anglee = random(360);
    let radius = 10 * sqrt(random(1));
    // Initial position of the agent.
    this.x = width / 2 + radius * cos(anglee);
    this.y = height / 2 + radius * sin(anglee);
    this.r = 0.5;
    this.speed = 2;

    ////// Movement properties //////

    this.heading = random(360);
    this.velx = cos(this.heading) * this.speed;

    this.vely = sin(this.heading) * this.speed;

    this.rotatingAngle = 45;

    ////// Agent sensors //////

    // Three sensors based on Jeff Jones's
    // computational model of Physarum chemotaxis.

    this.rSensorPos = createVector(0, 0);
    this.lSensorPos = createVector(0, 0);

    this.fSensorPos = createVector(0, 0);

    this.sensorAngle = 30;

    this.sensorMag = 10;

    this.sensesFood = false;
  }

  //////////////////////////////////////////////////////
  // GET SENSOR VALUE
  //////////////////////////////////////////////////////

  getSensorValue(sensor) {
    // Sensors outside the canvas cannot
    // detect chemical trails.

    if (
      sensor.x < 0 ||
      sensor.x >= width ||
      sensor.y < 0 ||
      sensor.y >= height
    ) {
      return -1000;
    }

    let x = Math.floor(sensor.x);

    let y = Math.floor(sensor.y);

    let position = y * width + x;

    ////// Attraction toward chemical trails //////

    let chemical = chemicalLayer[position];

    ////// Attraction toward food //////

    let foodAttraction = foodLayer[position] * behavior.foodSensitivity;

    if (foodLayer[position] > 0) {
      this.sensesFood = true;
    }

    ////// Structural and positive memory //////

    let structuralAvoidance = getStructuralAvoidance(position);

    let positiveAttraction = positiveMemoryLayer[position] * 25;

    ////////////////////////////////////////////////////
    // FRIENDSHIP BEHAVIOR
    ////////////////////////////////////////////////////

    if (agentFrame.friendship) {
      let cameraSignal = getFriendshipSignal(x, y);

      let strength = agentFrame.friendshipInfluence;

      // The organism still follows its own
      // chemical trails while responding to the human.

      return (
        chemical * (1 - 0.35 * strength) +
        foodAttraction +
        positiveAttraction +
        cameraSignal * strength -
        structuralAvoidance * (1 - 0.7 * strength)
      );
    }

    ////////////////////////////////////////////////////
    // HUMAN REPULSION BEFORE FRIENDSHIP
    ////////////////////////////////////////////////////

    let human = bodyMask[position];

    let memory = memoryLayer[position];

    let repulsion =
      human === 1
        ? (behavior.humanSensitivity + memory * 200) * agentFrame.humanInfluence
        : 0;

    return (
      chemical +
      foodAttraction +
      positiveAttraction -
      repulsion -
      structuralAvoidance
    );
  }

  //////////////////////////////////////////////////////
  // UPDATE AGENT
  //////////////////////////////////////////////////////

  update() {
    this.sensesFood = false;

    ////// Behavioral properties //////

    this.speed = behavior.speed;

    this.rotatingAngle = behavior.rotatingAngle;

    this.sensorAngle = behavior.sensorAngle;

    this.sensorMag = behavior.sensorMag;

    ////// Movement direction //////

    let angle = this.heading * DEG_TO_RAD;

    let dx = Math.cos(angle);

    let dy = Math.sin(angle);

    this.velx = dx * this.speed;

    this.vely = dy * this.speed;

    let nextX = this.x + this.velx;

    let nextY = this.y + this.vely;

    ////////////////////////////////////////////////////
    // BOUNDARY BEHAVIOR DURING FRIENDSHIP
    ////////////////////////////////////////////////////

    if (agentFrame.friendship) {
      let previousX = this.x;

      let previousY = this.y;

      // Check whether the agent reaches a wall.

      let hitX = nextX < 0 || nextX >= width;

      let hitY = nextY < 0 || nextY >= height;

      ////// Horizontal walls //////

      if (hitX) {
        dx *= -1;
      }

      ////// Vertical walls //////

      if (hitY) {
        dy *= -1;
      }

      // Keep the agent inside the environment.

      this.x = constrain(nextX, 0, width - 0.001);

      this.y = constrain(nextY, 0, height - 0.001);

      // Reflect the heading when reaching a wall.

      if (hitX || hitY) {
        this.heading = wrapCoordinate(Math.atan2(dy, dx) / DEG_TO_RAD, 360);
      }

      // Store the actual movement of the agent
      // for accurate chemical deposition.

      this.velx = this.x - previousX;

      this.vely = this.y - previousY;
    }

    ////////////////////////////////////////////////////
    // ORIGINAL MOVEMENT IN OTHER STATES
    ////////////////////////////////////////////////////
    else {
      this.x = wrapCoordinate(nextX, width);

      this.y = wrapCoordinate(nextY, height);
    }

    ////////////////////////////////////////////////////
    // CALCULATE SENSOR POSITIONS
    ////////////////////////////////////////////////////

    let c = agentFrame.sensorCos;

    let s = agentFrame.sensorSin;

    ////// Right sensor //////

    this.getSensorPos(this.rSensorPos, dx * c - dy * s, dy * c + dx * s);

    ////// Left sensor //////

    this.getSensorPos(this.lSensorPos, dx * c + dy * s, dy * c - dx * s);

    ////// Front sensor //////

    this.getSensorPos(
      this.fSensorPos,
      dx * this.sensorMag,
      dy * this.sensorMag,
    );

    ////////////////////////////////////////////////////
    // READ SENSOR VALUES
    ////////////////////////////////////////////////////

    let r = this.getSensorValue(this.rSensorPos);

    let l = this.getSensorValue(this.lSensorPos);

    let f = this.getSensorValue(this.fSensorPos);

    ////////////////////////////////////////////////////
    // CHEMOTAXIS
    ////////////////////////////////////////////////////

    // If the highest chemical concentration
    // is in front, keep moving forward.

    if (f > l && f > r) {
      this.heading += 0;
    }

    // If both side sensors detect stronger
    // concentrations, randomly choose a side.
    else if (f < l && f < r) {
      if (random(1) < 0.5) {
        this.heading += this.rotatingAngle;
      } else {
        this.heading -= this.rotatingAngle;
      }
    }

    // Move toward the left.
    else if (l > r) {
      this.heading -= this.rotatingAngle;
    }

    // Move toward the right.
    else if (r > l) {
      this.heading += this.rotatingAngle;
    }

    // Keep the heading between 0 and 360 degrees.

    this.heading = wrapCoordinate(this.heading, 360);
  }

  //////////////////////////////////////////////////////
  // DISPLAY
  //////////////////////////////////////////////////////

  display() {
    noStroke();

    fill(232, 197, 27);

    circle(this.x, this.y, this.r * 2);
  }

  //////////////////////////////////////////////////////
  // CALCULATE SENSOR POSITIONS
  //////////////////////////////////////////////////////

  getSensorPos(sensor, offsetX, offsetY) {
    if (agentFrame.friendship) {
      // Agents cannot sense chemical concentrations
      // through the opposite walls in Friendship.

      sensor.x = this.x + offsetX;

      sensor.y = this.y + offsetY;
    } else {
      // Preserve the original sensor behavior
      // in all other states.

      sensor.x = wrapCoordinate(this.x + offsetX, width);

      sensor.y = wrapCoordinate(this.y + offsetY, height);
    }
  }

  //////////////////////////////////////////////////////
  // CHEMICAL DEPOSITION
  //////////////////////////////////////////////////////

  deposit() {
    let amount = behavior.depositAmount;

    if (amount <= 0) {
      return;
    }

    // Fill gaps between successive agent positions.

    let steps = agentFrame.depositSteps;

    amount /= steps;

    for (let n = 1; n <= steps; n++) {
      let remaining = 1 - n / steps;

      depositSmoothTrail(
        this.x - this.velx * remaining,

        this.y - this.vely * remaining,

        amount,
      );
    }
  }
}
