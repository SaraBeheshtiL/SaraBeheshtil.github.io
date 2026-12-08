// IAT 806 · Lab 10 starter
// ------------------------------------------------------------
// The creature sketch from class. Creatures wander around, chase
// their target when it comes close, and run away when you click
// near them.
//
// The three places you can change it:
//
//   1. STATES   → the STATES list, the switch in update(), and show()
//   2. TARGET   → draw() decides what the creatures react to
//   3. PERSONALITIES → personalities.js. How each kind of creature
//                     chases, flees, and what colour it is.
// ------------------------------------------------------------

// every state a creature can be in
const STATES = {
  wandering: "wandering",
  chasing: "chasing",
  fleeing: "fleeing",
  dancing: "dancing",
};

let creatures = [];

/// Adding handpose as the target for the creatures to chase
let handPose;
let video;
let hands = [];

/// using an image for my target
let targetImage;

async function setup() {
  let canvas = createCanvas(640, 480);
  canvas.parent("sketch-holder"); // put the canvas inside <div id="sketch-holder">
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();
  // Load the HandPose model.
  handPose = await ml5.handPose();
  handPose.detectStart(video, gotHands);
  targetImage = await loadImage("ball.png"); // Load your target image

  for (let i = 0; i < 30; i++) {
    creatures.push(
      new Creature(random(width), random(height), randomPersonality()),
    );
  }
}

function gotHands(results) {
  hands = results;
}

function draw() {
  background(0);
  //image(video, 0, 0);
  let target = {
    x: 0,
    y: 0,
  };
  if (hands.length > 0) {
    // Get the index finger tip coordinates of the first hand.
    let fingerX = hands[0].index_finger_tip.x;
    let fingerY = hands[0].index_finger_tip.y;
    let thumbX = hands[0].thumb_tip.x; // I want to get the thumb tip coordinates as well for the pinch gesture
    let thumbY = hands[0].thumb_tip.y;
    // then change the target to be the index finger tip
    target = { x: fingerX, y: fingerY };
    image(targetImage, fingerX, fingerY, 50, 50);
    // Check for a pinch
    pinchEscape(fingerX, fingerY, thumbX, thumbY);
  }

  for (let c of creatures) {
    c.update(target);
    c.show(target);
  }
  noStroke();
  fill(255);
  textSize(12);
  text("move your finger· Pinch to scare them", 10, 20);
}

function pinchEscape(fingerX, fingerY, thumbX, thumbY) {
  let isPinching = dist(fingerX, fingerY, thumbX, thumbY) < 30;

  if (isPinching) {
    for (let c of creatures) {
      c.state = STATES.fleeing;
    }
  }
}

class Creature {
  constructor(x, y, personality) {
    this.x = x;
    this.y = y;
    this.personality = personality; // a Brave, a Timid, ... from personalities.js
    this.state = STATES.wandering;
    this.rotation = 0; // this the the rotation angle of creatures
  }

  update(target) {
    let d = dist(this.x, this.y, target.x, target.y);

    switch (this.state) {
      case STATES.wandering:
        this.wander();
        if (d < 100) {
          this.state = STATES.chasing;
        }
        break;

      case STATES.chasing:
        this.personality.chase(this, target);
        if (d > 150) {
          this.state = STATES.wandering;
        } else if (d < 40 && this.personality.canDance) {
          // Begin dancing while facing the target
          this.rotation = atan2(target.y - this.y, target.x - this.x);
          this.state = STATES.dancing;
        }
        break;

      case STATES.dancing:
        this.personality.dance(this, target);
        if (d > 50) {
          this.state = STATES.chasing;
        }
        break;

      case STATES.fleeing:
        this.personality.flee(this, target); // ask the personality
        if (d > 200) {
          this.state = STATES.wandering;
        }
        break;
    }

    // stay on the canvas
    this.x = constrain(this.x, 15, width - 15);
    this.y = constrain(this.y, 15, height - 15);
  }

  // jitter around
  wander() {
    this.x += random(-2, 2);
    this.y += random(-2, 2);
  }

  show(target) {
    push();
    translate(this.x, this.y);
    stroke(0);
    strokeWeight(1);
    let angle = atan2(target.y - this.y, target.x - this.x);

    if (this.state === STATES.dancing) {
      // Rotate the entire two-eyed face
      rotate(this.rotation);
      // Body
      fill(this.personality.color);
      circle(0, 0, 30);
      // Two eyes
      fill(255);
      circle(-8, -4, 12);
      circle(8, -4, 12);
      // Two pupils
      fill(0);
      circle(-6, -4, 5);
      circle(6, -4, 5);
      //a smily lip
      fill(0);
      strokeWeight(2);
      arc(0, 8, 10, 3, 0, PI);
    } else {
      // Face the target
      rotate(angle);
      // Body
      if (this.state === STATES.fleeing) {
        fill(0);
      } else {
        fill(this.personality.color);
      }

      circle(0, 0, 30);
      // One eye
      fill(255);
      circle(6, 0, 12);
      // Pupil
      fill(0);
      circle(8, 0, 5);
    }

    pop();
  }
}
