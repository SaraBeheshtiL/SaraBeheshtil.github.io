class Monkey {
  constructor(x, y) {
    this.x = x;
    this.y = y;

    this.fur = color(133, 83, 51);
    this.skin = color(232, 191, 148);

    // Angles for upper and lower limbs
    this.angles = {
      leftArm: [1.2, 1.5],
      rightArm: [1.9, 1.6],
      leftLeg: [1.3, 1.5],
      rightLeg: [1.8, 1.6],
    };
  }

  update(pose, reaction) {
    // Refuse to copy the human
    if (reaction === "refuse") {
      return;
    }

    // Update each limb using human keypoints
    this.trackLimb(
      pose,
      "left_shoulder",
      "left_elbow",
      "left_wrist",
      "leftArm",
      reaction,
    );

    this.trackLimb(
      pose,
      "right_shoulder",
      "right_elbow",
      "right_wrist",
      "rightArm",
      reaction,
    );

    this.trackLimb(
      pose,
      "left_hip",
      "left_knee",
      "left_ankle",
      "leftLeg",
      reaction,
    );

    this.trackLimb(
      pose,
      "right_hip",
      "right_knee",
      "right_ankle",
      "rightLeg",
      reaction,
    );
  }

  trackLimb(pose, joint1, joint2, joint3, limb, reaction) {
    let a = getPoint(pose, joint1);
    let b = getPoint(pose, joint2);
    let c = getPoint(pose, joint3);

    if (!a || !b || !c) return;

    if (a.confidence < 0.3 || b.confidence < 0.3 || c.confidence < 0.3) {
      return;
    }

    // Calculate the angles between joints.
    // Reverse x to match the mirrored webcam.
    let angle1 = atan2(b.y - a.y, a.x - b.x);
    let angle2 = atan2(c.y - b.y, b.x - c.x);

    if (reaction === "exaggerate") {
      angle1 += sin(frameCount * 0.08) * 0.5;
      angle2 += sin(frameCount * 0.1) * 0.7;
    }

    // Smooth the movement
    this.angles[limb][0] = this.smoothAngle(this.angles[limb][0], angle1);

    this.angles[limb][1] = this.smoothAngle(this.angles[limb][1], angle2);
  }

  smoothAngle(current, target) {
    let difference = atan2(sin(target - current), cos(target - current));

    return current + difference * 0.15;
  }

  drawLimb(x, y, angles, length1, length2) {
    // Calculate the middle joint
    let middleX = x + cos(angles[0]) * length1;
    let middleY = y + sin(angles[0]) * length1;

    // Calculate the end of the limb
    let endX = middleX + cos(angles[1]) * length2;
    let endY = middleY + sin(angles[1]) * length2;

    stroke(this.fur);
    strokeWeight(20);
    strokeCap(ROUND);

    line(x, y, middleX, middleY);
    line(middleX, middleY, endX, endY);

    // Hand or foot
    noStroke();
    fill(this.skin);
    ellipse(endX, endY, 25, 28);
  }

  display(reaction) {
    push();
    translate(this.x, this.y);

    // Dancing movement
    if (reaction === "dance") {
      rotate(sin(frameCount * 0.08) * 0.2);
      translate(0, sin(frameCount * 0.15) * 10);
    }

    // Tail
    noFill();
    stroke(this.fur);
    strokeWeight(10);

    bezier(25, 85, 140, 150, 140, 0, 105, 35 + sin(frameCount * 0.05) * 15);

    // Legs
    this.drawLimb(22, 85, this.angles.leftLeg, 45, 45);

    this.drawLimb(-22, 85, this.angles.rightLeg, 45, 45);

    // Arms
    this.drawLimb(32, 0, this.angles.leftArm, 55, 60);

    this.drawLimb(-32, 0, this.angles.rightArm, 55, 60);

    // Body
    noStroke();
    fill(this.fur);
    ellipse(0, 40, 85, 115);

    fill(this.skin);
    ellipse(0, 45, 55, 75);

    // Ears
    fill(this.fur);
    circle(-43, -48, 38);
    circle(43, -48, 38);

    fill(this.skin);
    circle(-43, -48, 23);
    circle(43, -48, 23);

    // Head
    fill(this.fur);
    ellipse(0, -48, 100, 100);

    // Face
    fill(this.skin);
    ellipse(-19, -52, 48, 65);
    ellipse(19, -52, 48, 65);
    ellipse(0, -30, 75, 50);

    // Eyes
    fill(35, 25, 20);

    let eyeHeight = 18;

    // Blink occasionally
    if (frameCount % 180 < 7) {
      eyeHeight = 2;
    }

    ellipse(-18, -56, 10, eyeHeight);
    ellipse(18, -56, 10, eyeHeight);

    // Nose
    ellipse(-5, -35, 5, 4);
    ellipse(5, -35, 5, 4);

    // Mouth changes with AI reaction
    noFill();
    stroke(65, 40, 25);
    strokeWeight(3);

    if (reaction === "refuse") {
      arc(0, -15, 25, 15, PI, TWO_PI);
    } else if (reaction === "dance") {
      ellipse(0, -18, 15, 20);
    } else {
      arc(0, -24, 30, 20, 0, PI);
    }

    pop();
  }
}
