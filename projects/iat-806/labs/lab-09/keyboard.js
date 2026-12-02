class Keyboard {
  constructor(x, y, w, h) {
    this.x = x;
    this.y = y;

    this.w = w;
    this.h = h;

    this.numberOfKeys = 14;

    this.keyWidth = w / this.numberOfKeys;

    this.leftKey = 3;
    this.rightKey = 9;

    this.activeKeys = [];

    this.noteNames = [
      "C3",
      "D3",
      "E3",
      "F3",
      "G3",
      "A3",
      "B3",

      "C4",
      "D4",
      "E4",
      "F4",
      "G4",
      "A4",
      "B4",
    ];
  }

  // Update the keyboard using actual musical notes.

  update(playing, activeKeys) {
    if (!playing) {
      this.activeKeys = [];

      return;
    }

    this.activeKeys = activeKeys || [];

    // Lower octave: left hand.

    let left = this.activeKeys.find((key) => key < 7);

    // Higher octave: right hand.

    let right = this.activeKeys.find((key) => key >= 7);

    if (left !== undefined) {
      this.leftKey = left;
    }

    if (right !== undefined) {
      this.rightKey = right;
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

    // Keyboard frame.

    noStroke();

    fill(50, 45, 40);

    rect(-8, -12, this.w + 16, this.h + 24, 8);

    // Draw white keys.

    for (let i = 0; i < this.numberOfKeys; i++) {
      stroke(80);

      strokeWeight(1);

      // Highlight actual notes being played.

      if (playing && this.activeKeys.includes(i)) {
        fill(220, 180, 110);
      } else {
        fill(255, 250, 240);
      }

      rect(i * this.keyWidth, 0, this.keyWidth, this.h);

      // Display the name of each note.

      noStroke();

      fill(100, 80, 60);

      textAlign(CENTER, CENTER);

      textSize(9);

      text(
        this.noteNames[i],
        i * this.keyWidth + this.keyWidth / 2,
        this.h - 10,
      );
    }

    // Draw black keys.

    let blackKeys = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12];

    noStroke();

    fill(30);

    for (let i of blackKeys) {
      rect((i + 0.7) * this.keyWidth, 0, this.keyWidth * 0.6, this.h * 0.6, 2);
    }

    pop();
  }
}
