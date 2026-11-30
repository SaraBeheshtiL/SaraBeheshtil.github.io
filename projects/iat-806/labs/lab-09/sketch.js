let bodyPose;
let video;
let poses = [];

let monkey;
let brain;

let gesture = "resting";

let cameraWidth = 480;
let cameraHeight = 480;

async function setup() {
  let canvas = createCanvas(960, 480);
  canvas.parent("canvas-container");

  // Load the ML5 body detection model
  bodyPose = await ml5.bodyPose("MoveNet");

  // Set up the webcam
  video = createCapture(VIDEO);
  video.size(cameraWidth, cameraHeight);
  video.hide();

  // Start detecting the human body
  bodyPose.detectStart(video, gotPoses);

  // Create the monkey and its AI brain
  monkey = new Monkey(720, 180);
  brain = new Brain();

  select("#ai-button").mousePressed(() => {
    brain.enabled = true;
    brain.lastGesture = "";
    select("#ai-button").html("AI personality enabled");
  });
}

function gotPoses(results) {
  poses = results;
}

function draw() {
  background(25);

  // Display the mirrored webcam
  push();
  translate(cameraWidth, 0);
  scale(-1, 1);
  image(video, 0, 0, cameraWidth, cameraHeight);
  pop();

  // Monkey's environment
  noStroke();
  fill(238, 224, 197);
  rect(480, 0, 480, 480);

  // Ground
  fill(205, 190, 160);
  ellipse(720, 420, 250, 30);

  if (poses.length > 0) {
    let pose = poses[0];

    gesture = recognizeGesture(pose);

    brain.observe(gesture);

    monkey.update(pose, brain.reaction);
  } else {
    gesture = "No person detected";
  }

  monkey.display(brain.reaction);

  // Interface labels
  fill(255);
  textSize(15);
  textAlign(LEFT);
  text("YOU", 20, 30);

  fill(60);
  text("THE MONKEY", 500, 30);
  text("Gesture: " + gesture, 500, 450);
  text("Reaction: " + brain.reaction, 500, 470);
}

// Identify a keypoint using its name
function getPoint(pose, name) {
  return pose.keypoints.find((point) => point.name === name);
}

// Recognize simple gestures
function recognizeGesture(pose) {
  let leftWrist = getPoint(pose, "left_wrist");
  let rightWrist = getPoint(pose, "right_wrist");

  let leftShoulder = getPoint(pose, "left_shoulder");
  let rightShoulder = getPoint(pose, "right_shoulder");

  let points = [leftWrist, rightWrist, leftShoulder, rightShoulder];

  // Ignore uncertain keypoints
  if (points.some((p) => !p || p.confidence < 0.3)) {
    return "unclear";
  }

  let leftUp = leftWrist.y < leftShoulder.y - 25;
  let rightUp = rightWrist.y < rightShoulder.y - 25;

  if (leftUp && rightUp) {
    return "both arms raised";
  }

  if (leftUp || rightUp) {
    return "one arm raised";
  }

  if (
    abs(leftWrist.x - rightWrist.x) >
    abs(leftShoulder.x - rightShoulder.x) * 2
  ) {
    return "arms spread";
  }

  return "resting";
}
