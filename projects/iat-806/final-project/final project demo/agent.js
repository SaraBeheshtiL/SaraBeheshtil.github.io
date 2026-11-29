class Agent {
  constructor() {
    let anglee = random(360);
    let radius = 10 * sqrt(random(1));
    this.x = width / 2 + radius * cos(anglee);
    this.y = height / 2 + radius * sin(anglee);
    this.r = 0.5;

    this.heading = random(360); // this is the degree or the direction of the agent movement
    this.velx = cos(this.heading); // this defines the velocity of the agent in x direction
    this.vely = sin(this.heading); // this defines the velocity of the agent in y direction
    this.rotatingAngle = 45;

    // For simulating slime mold movement, I'm going to define three sensors(front, right & left) for our agent which comes from a computational model developed by Jeff Jones, published in 2010.
    //It is a computational abstraction of a biological phenomenon called chemotaxis. (as physerum or slime mold is sensitive to chemical gradients in its environment.  )
    this.rSensorPos = createVector(0, 0); // this is a predefined function which gives the vector for our sensor // right sensor
    this.lSensorPos = createVector(0, 0); // left sensor
    this.fSensorPos = createVector(0, 0); // front sensor

    this.sensorAngle = 45; // this gives the sensor angle // if it is the front, left or right sensor
    this.sensorMag = 10; // this gives the sensor magnitude (the distance which can be sensed by the agnet)
  }

  update() {
    this.velx = cos(this.heading);
    this.vely = sin(this.heading);
    this.x = (this.x + this.velx + width) % width; // movement in x direction // adding % makes the agent get back when it reaches the horizontal wall
    this.y = (this.y + this.vely + height) % height; // movement in y direction // same in vertical walls

    this.getSensorPos(this.rSensorPos, this.heading + this.sensorAngle);
    this.getSensorPos(this.lSensorPos, this.heading - this.sensorAngle);
    this.getSensorPos(this.fSensorPos, this.heading);

    // this.rSensorPos.x = //position of the right sensor
    //   this.x + this.sensorMag * cos(this.heading + this.sensorAngle);
    // this.rSensorPos.y =
    //   this.y + this.sensorMag * sin(this.heading + this.sensorAngle);

    // this.lSensorPos.x = // position of the left sensor
    //   this.x + this.sensorMag * cos(this.heading - this.sensorAngle);
    // this.lSensorPos.y =
    //   this.y + this.sensorMag * sin(this.heading - this.sensorAngle);

    // this.fSensorPos.x = this.x + this.sensorMag * cos(this.heading); // position of rhe front sensor
    // this.fSensorPos.y = this.y + this.sensorMag * sin(this.heading);

    let index, r, l, f; // defining these three variables to help identify the pixels which the sensors are located on canvas
    index = // the pixel in which the righet sensor is located
      4 * (density * floor(this.rSensorPos.y)) * (density * width) +
      4 * (density * floor(this.rSensorPos.x));
    r = pixels[index]; // this reads the red color value of the pixel under the right sensor

    index = // th epixel in which the left sensor located
      4 * (density * floor(this.lSensorPos.y)) * (density * width) +
      4 * (density * floor(this.lSensorPos.x));
    l = pixels[index]; // this reads the red color value of the pixel under left sensor

    index = // the pixel inwhich the front sensor is licated
      4 * (density * floor(this.fSensorPos.y)) * (density * width) +
      4 * (density * floor(this.fSensorPos.x));
    f = pixels[index]; // this reads the red color value of the pixel under the front sensor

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
    fill(232, 197, 27);
    circle(this.x, this.y, this.r * 2);
  }

  getSensorPos(sensor, angle) {
    sensor.x = (this.x + this.sensorMag * cos(angle) + width) % width;
    sensor.y = (this.y + this.sensorMag * sin(angle) + height) % height;
  }
}
