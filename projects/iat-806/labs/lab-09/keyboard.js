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
      // when it plays and the milliseconds since the sketch started running minus th elast time the keys were changed is more than 250 milliseconds the key board selects new keys. (I would say since the sketch started and the music is playing, every 250ms the keys on th ekeyboard will change to create a sense of playing keyboard)
      this.leftKey = floor(random(1, 6)); // the left keys will be a random integer number between 1 to 6 (left keys)
      this.rightKey = floor(random(8, 13)); // same for the right keys
      this.lastChange = millis(); // storing the new lastChange time
    }
  }
  /// below methods help to set a place for the left hand and right hand of the monkey on the keyboard
  getLeftHandX() {
    return this.x + this.leftKey * this.keyWidth + this.keyWidth / 2; // this method is used to locate the center of the left key which has changed color (the monkey's hand will land on it)
  }
  getRightHandX() {
    return this.x + this.rightKey * this.keyWidth + this.keyWidth / 2; // same
  }

  ///////now I'm defining a method to draw the keyboard ///
  display(playing) {
    // th eplaying boolean here identify whether some keys should be in another color
    push();
    translate(this.x, this.y); // this moves the coordinate origins from (0,0) to (this.x, this.y) // it helps to draw relative to the keyboard's position rather than (0,0)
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
    // drawing the black keys
    let blackKeys = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]; // these are the white keys indices after which a black key will appear
    noStroke();
    fill(30);
    for (let i of blackKeys) {
      rect((i + 0.7) * this.keyWidth, 0, this.keyWidth * 0.6, this.h * 0.6, 2);
    }
    pop();
  }
}
