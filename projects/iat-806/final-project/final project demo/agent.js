////////// class Agent //////////////////////////
////// the simulation and the patterns are created by 6000 of these agents which are autonomous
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
