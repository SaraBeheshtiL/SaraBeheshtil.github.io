/// the monkey ///
class Monkey {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.fur = color(133, 83, 51);
    this.skin = color(232, 191, 148);
    this.mood = "gentle";
    this.leftHandX = x - 60;
    this.rightHandX = x + 60;
  }

  setMood(mood) {
    this.mood = mood;
  }

  update(keyboard, playing) {
    if (playing) {
      this.leftHandX = lerp(this.leftHandX, keyboard.getLeftHandX(), 0.2);
      this.rightHandX = lerp(this.rightHandX, keyboard.getRightHandX(), 0.2);
    }
  }

  displayBody(playing) {
    push();
    translate(this.x, this.y);

    // Curving tail behind the body.
    noFill();
    stroke(this.fur);
    strokeWeight(12);
    strokeCap(ROUND);
    bezier(30, 100, 140, 160, 150, 30, 105, 40 + sin(frameCount * 0.04) * 15);

    // Body and belly.
    noStroke();
    fill(this.fur);
    ellipse(0, 65, 115, 150);
    fill(this.skin);
    ellipse(0, 70, 75, 95);

    // Sway the head gently while music plays.
    push();
    if (playing) rotate(sin(frameCount * 0.035) * 0.06);
    this.displayFace(playing);
    pop();
    pop();
  }

  displayFace(playing) {
    noStroke();
    // Ears and head.
    fill(this.fur);
    circle(-51, -40, 45);
    circle(51, -40, 45);
    fill(this.skin);
    circle(-51, -40, 28);
    circle(51, -40, 28);
    fill(this.fur);
    ellipse(0, -40, 120, 115);
    fill(this.skin);
    ellipse(-22, -45, 57, 75);
    ellipse(22, -45, 57, 75);
    ellipse(0, -15, 90, 60);

    // Eyes blink or close gently while playing soft music.
    let blinking = frameCount % 180 < 8;
    if (blinking || (playing && this.mood === "gentle")) {
      noFill();
      stroke(45, 30, 20);
      strokeWeight(3);
      arc(-22, -44, 18, 12, 0, PI);
      arc(22, -44, 18, 12, 0, PI);
    } else {
      noStroke();
      fill(45, 30, 20);
      ellipse(-22, -45, 12, 20);
      ellipse(22, -45, 12, 20);
    }

    // Nose and expressive mouth.
    noStroke();
    fill(65, 40, 25);
    ellipse(-6, -23, 6, 4);
    ellipse(6, -23, 6, 4);
    noFill();
    stroke(65, 40, 25);
    strokeWeight(3);
    if (this.mood === "happy") {
      arc(0, -13, 42, 30, 0, PI);
    } else if (this.mood === "curious") {
      ellipse(0, -4, 15, 18);
    } else {
      arc(0, -10, 28, 15, 0, PI);
    }
  }

  // Draw AFTER the keyboard so the hands appear on top of its keys.
  displayHands(keyboard, playing) {
    push();
    let handY = keyboard.y + 18;
    let leftY = handY + (playing ? sin(frameCount * 0.2) * 7 : 0);
    let rightY = handY + (playing ? cos(frameCount * 0.2) * 7 : 0);
    noFill();
    stroke(this.fur);
    strokeWeight(23);
    strokeCap(ROUND);
    bezier(
      this.x - 43,
      this.y + 25,
      this.x - 85,
      this.y + 60,
      this.leftHandX,
      leftY - 25,
      this.leftHandX,
      leftY,
    );
    bezier(
      this.x + 43,
      this.y + 25,
      this.x + 85,
      this.y + 60,
      this.rightHandX,
      rightY - 25,
      this.rightHandX,
      rightY,
    );
    noStroke();
    fill(this.skin);
    ellipse(this.leftHandX, leftY, 34, 23);
    ellipse(this.rightHandX, rightY, 34, 23);
    stroke(170, 125, 90);
    strokeWeight(1.5);
    for (let i = -1; i <= 1; i++) {
      line(
        this.leftHandX + i * 7,
        leftY + 2,
        this.leftHandX + i * 7,
        leftY + 9,
      );
      line(
        this.rightHandX + i * 7,
        rightY + 2,
        this.rightHandX + i * 7,
        rightY + 9,
      );
    }
    pop();
  }
}
