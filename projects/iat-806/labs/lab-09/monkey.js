/// drawing the monkey ///
// here I draw a monkey and I define the
class Monkey {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.fur = color(133, 83, 51); // the draker brown
    this.skin = color(232, 191, 148); // the lighter brown used for monkey's body
    this.mood = "gentle"; // the default mood is set as gentle
    this.leftHandX = x - 60;
    this.rightHandX = x + 60;
  }

  setMood(mood) {
    // this method is defined to allow the monkey's mood change
    this.mood = mood;
  }

  update(keyboard, playing) {
    if (playing) {
      this.leftHandX = lerp(this.leftHandX, keyboard.getLeftHandX(), 0.2); //This line moves the monkey's left hand toward the selected key by 0.2 in each frame to reach the selected key
      this.rightHandX = lerp(this.rightHandX, keyboard.getRightHandX(), 0.2); // same here
    }
  }
  /// now I want to draw the body, face , etc.
  displayBody(playing) {
    push();
    translate(this.x, this.y);

    // Curving tail behind the body.// I m using the Bezier urve using four points to draw it
    noFill();
    stroke(this.fur);
    strokeWeight(12);
    strokeCap(ROUND);
    bezier(30, 100, 140, 160, 150, 30, 105, 40 + sin(frameCount * 0.04) * 15); // This sin(framecount *0.04) is for creating the movement for the end of the tail by frame count

    // Body and belly.
    noStroke();
    fill(this.fur);
    ellipse(0, 65, 115, 150);
    fill(this.skin);
    ellipse(0, 70, 75, 95);

    // her we set the head slightly rotatefrom side to side while the music plays.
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

    // Nose and emotional expression on the mouth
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
    } else if (this.mood === "concerned") {
      // Small, sympathetic mouth
      arc(0, 2, 23, 12, PI, TWO_PI);
    } else if (this.mood === "sleepy") {
      // Small relaxed mouth
      ellipse(0, -3, 10, 8);
    } else {
      // Gentle smile
      arc(0, -10, 28, 15, 0, PI);
    }
  }

  displayHands(keyboard, playing) {
    push();
    let handY = keyboard.y + 18;
    let leftY;
    //This line makes the left hand move up and down while the music is playing.
    if (playing) {
      leftY = handY + sin(frameCount * 0.2) * 7;
    } else {
      leftY = handY;
    }
    let rightY;
    if (playing) {
      rightY = handY + sin(frameCount * 0.2) * 7;
    } else {
      rightY = handY;
    }
    // Arms///////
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
    //////hands ////////
    noStroke();
    fill(this.skin);
    ellipse(this.leftHandX, leftY, 34, 23);
    ellipse(this.rightHandX, rightY, 34, 23);
    pop();
  }
}
