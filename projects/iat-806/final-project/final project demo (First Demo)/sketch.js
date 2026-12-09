let agents = [];
let num = 14000;
let density;

function setup() {
  createCanvas(640, 480);
  angleMode(DEGREES); // I want to use the angles in degrees not PI formats
  density = pixelDensity();

  for (let i = 0; i < num; i = i + 1) {
    agents[i] = new Agent();
  }
  frameRate(20);
}
function draw() {
  background(0, 5);
  //filter(BLUR, 1);
  loadPixels();

  for (let i = 0; i < num; i = i + 1) {
    agents[i].update();
    agents[i].display();
  }
}
