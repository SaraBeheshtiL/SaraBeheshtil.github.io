/// drawing the keyboard (Piano)///
class Keyboard {
  constructor(x, y, w, h) {
    // introduing the parameters for drawing the keyboard
    this.x = x; // (x, y) is the point P5.js needs for drawing the rect (main rectangle of thekeyboard)
    this.y = y;
    this.w = w;
    this.h = h;
    this.numberOfKeys = 14; // the number of the keys for the keyboard
    this.keyWidth = w / this.numberOfKeys;
    // the initial keys that the monekey's left and right hands are positioned.
    this.leftKey = 3;
    this.rightKey = 9;
    this.lastChange = 0; // the time when the selected keys were last changed color & initially it is 0.
  }

  update(playing) {
    // playing is a boolean variable which is true or false and this method updates the
    if (playing === false) return; // if the music is not playing the function don't perform without changing anything
    // Select new keys every 250 milliseconds
    if (millis() - this.lastChange > 250) {
      // when it plays
      this.leftKey = floor(random(1, 6));
      this.rightKey = floor(random(8, 13));
      this.lastChange = millis();
    }
  }
  getLeftHandX() {
    return this.x + this.leftKey * this.keyWidth + this.keyWidth / 2;
  }
  getRightHandX() {
    return this.x + this.rightKey * this.keyWidth + this.keyWidth / 2;
  }
  display(playing) {
    push();
    translate(this.x, this.y);
    // Keyboard frame
    noStroke();
    fill(50, 45, 40);
    rect(-8, -12, this.w + 16, this.h + 24, 8);

    // White keys
    for (let i = 0; i < this.numberOfKeys; i++) {
      stroke(80);
      strokeWeight(1);
      if (playing && (i === this.leftKey || i === this.rightKey)) {
        fill(220, 180, 110);
      } else {
        fill(255, 250, 240);
      }
      rect(i * this.keyWidth, 0, this.keyWidth, this.h);
    }

    // Black keys
    let blackKeys = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12];

    noStroke();
    fill(30);

    for (let i of blackKeys) {
      rect((i + 0.7) * this.keyWidth, 0, this.keyWidth * 0.6, this.h * 0.6, 2);
    }
    pop();
  }
}
