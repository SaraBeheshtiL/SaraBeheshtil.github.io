let faceMesh, video, monkey, keyboard, brain, detector, music;

let faces = [];
let notes = [];

let expression = "Waiting";

let modelReady = false;
let started = false;
let starting = false;

let session = 0;
let lastFaceFrame = 0;

// ==============================
// SETUP
// ==============================

async function setup() {
  createCanvas(960, 520).parent("sketch-holder");

  monkey = new Monkey(700, 190);
  keyboard = new Keyboard(525, 320, 350, 80);
  brain = new Brain();
  detector = new ExpressionDetector();
  music = new MusicPlayer();

  select("#start-button").mousePressed(startExperience);

  select("#stop-button").mousePressed(stopExperience);

  select("#audio-button").mousePressed(() => {
    if (started || starting) {
      music.play(brain.music, true);
    }
  });

  try {
    faceMesh = await ml5.faceMesh({
      maxFaces: 1,
      refineLandmarks: false,
    });

    modelReady = true;

    select("#start-button").elt.disabled = false;

    brain.status("Ready! Meet your musical monkey.");
  } catch (error) {
    console.error(error);

    brain.status("FaceMesh could not load: " + error.message);
  }
}

// ==============================
// START EXPERIENCE
// ==============================

function startExperience() {
  if (!modelReady || started || starting) return;

  starting = true;

  let id = ++session;

  faces = [];

  detector.reset();

  brain.start();

  expression = "Starting camera";

  select("#start-button").elt.disabled = true;

  select("#stop-button").elt.disabled = false;

  select("#audio-button").elt.disabled = false;

  brain.status("Please allow camera access.");

  // Start music through a direct button interaction.
  music.play("peaceful");

  try {
    video = createCapture(VIDEO, (stream) => {
      if (id !== session) {
        stream?.getTracks().forEach((track) => {
          track.stop();
        });

        return;
      }

      try {
        started = true;
        starting = false;

        lastFaceFrame = millis();

        faceMesh.detectStart(video, (results) => {
          if (id !== session || !started) return;

          faces = results || [];

          lastFaceFrame = millis();
        });

        brain.status(
          "Relax your face for two seconds. The monkey is learning your facial features.",
        );
      } catch (error) {
        stopExperience();

        brain.status("Face detection failed: " + error.message);
      }
    });

    video.size(400, 300);

    video.hide();
  } catch (error) {
    stopExperience();

    brain.status("Camera error: " + error.message);
  }

  setTimeout(() => {
    if (id === session && starting) {
      stopExperience();

      brain.status("Camera unavailable. Allow camera access and try again.");
    }
  }, 20000);
}

// ==============================
// STOP EXPERIENCE
// ==============================

function stopExperience() {
  session++;

  started = false;
  starting = false;

  brain.stop();

  music.stop();

  if (video) {
    try {
      faceMesh.detectStop();
    } catch (error) {
      console.warn(error);
    }

    video.elt.srcObject?.getTracks().forEach((track) => {
      track.stop();
    });

    video.remove();

    video = null;
  }

  faces = [];
  notes = [];

  detector.reset();

  expression = "Waiting";

  select("#start-button").elt.disabled = !modelReady;

  select("#stop-button").elt.disabled = true;

  select("#audio-button").elt.disabled = true;

  brain.status("See you next time.");

  document.querySelector("#message").textContent = "See you next time, Luv.";
}

// ==============================
// DRAW
// ==============================

function draw() {
  if (!monkey || !music) return;

  background(238, 224, 201);

  drawCamera();

  // Monkey's background

  noStroke();

  fill(225, 208, 180);

  rect(480, 65, 450, 390, 15);

  fill(247, 234, 211);

  circle(700, 210, 260);

  fill(190, 170, 145);

  ellipse(700, 430, 380, 25);

  // ==============================
  // FACIAL EXPRESSION DETECTION
  // ==============================

  if (started) {
    // Check whether a face is detected.

    if (faces.length && millis() - lastFaceFrame < 2000) {
      let cue = detector.update(faces[0]);

      // STEP 1: Calibrate the participant's neutral face.

      if (!detector.baseline) {
        expression = "Calibrating... Relax your face";
      }

      // STEP 2: Accept a confirmed facial expression.
      else if (cue && cue !== "Observing") {
        expression = cue;

        // Display debugging information only
        // when a new expression is accepted.

        if (cue !== brain.expression) {
          console.log("Confirmed expression:", cue);
        }

        // Send the expression to the monkey's brain.

        brain.observe(cue);
      }

      // STEP 3: Keep the previous expression
      // while a possible new expression stabilizes.
      else {
        expression = brain.expression || "Observing";
      }
    }

    // STEP 4: Reset only when the face is absent.
    else {
      detector.reset();

      brain.noFace();

      expression = "No face detected";
    }

    // ==============================
    // MUSIC SELECTION
    // ==============================

    // Play a different recording when the brain
    // selects a different music category.

    if (brain.music !== music.currentName) {
      console.log("Selected music:", brain.music);

      music.play(brain.music);
    }

    // Update the monkey's mood.

    monkey.setMood(brain.mood);

    // Display the monkey's message.

    brain.typeMessage();
  } else if (starting) {
    expression = "Starting camera";
  }

  // ==============================
  // MONKEY AND KEYBOARD ANIMATION
  // ==============================

  keyboard.update(music.playing);

  monkey.update(keyboard, music.playing);

  monkey.displayBody(music.playing);

  keyboard.display(music.playing);

  monkey.displayHands(keyboard, music.playing);

  // ==============================
  // FLOATING MUSIC NOTES
  // ==============================

  if (music.playing && frameCount % 30 === 0) {
    notes.push(new MusicNote(random(560, 850), 300));
  }

  for (let i = notes.length - 1; i >= 0; i--) {
    notes[i].update();

    notes[i].display();

    if (notes[i].alpha <= 0) {
      notes.splice(i, 1);
    }
  }

  // ==============================
  // DISPLAY INFORMATION
  // ==============================

  noStroke();

  fill(85, 65, 45);

  textAlign(LEFT, BASELINE);

  textSize(18);

  text("YOU", 25, 42);

  text("YOUR MUSICAL MONKEY", 480, 42);

  textSize(14);

  // Current detected facial cue.

  text("Facial cue: " + expression, 25, 415);

  // Music selected by the brain.

  text("Selected music: " + brain.music, 25, 440);

  // Music actually playing.

  text(
    "Playing: " + (music.playing ? music.currentName : "Not playing"),
    25,
    465,
  );

  // Monkey's current mood.

  text("Monkey mood: " + monkey.mood, 25, 490);

  // Display AI processing status.

  if (brain.thinking) {
    text("Choosing a response...", 480, 485);
  }
}

// ==============================
// DISPLAY CAMERA
// ==============================

function drawCamera() {
  push();

  noStroke();

  fill(45, 40, 35);

  rect(25, 65, 420, 320, 12);

  if (video && video.elt.readyState >= 2) {
    translate(435, 75);

    scale(-1, 1);

    image(video, 0, 0, 400, 300);
  } else {
    fill(210);

    textAlign(CENTER, CENTER);

    textSize(16);

    text("Your camera will appear here", 235, 220);
  }

  pop();

  // Display calibration instructions over the camera.

  if (
    started &&
    faces.length &&
    millis() - lastFaceFrame < 2000 &&
    !detector.baseline
  ) {
    push();

    noStroke();

    fill(0, 150);

    rect(35, 320, 400, 55, 8);

    fill(255);

    textAlign(CENTER, CENTER);

    textSize(15);

    text("Learning your facial features...", 235, 338);

    textSize(12);

    text("Keep your face relaxed", 235, 358);

    pop();
  }
}

// ==============================
// MUSIC NOTE CLASS
// ==============================

class MusicNote {
  constructor(x, y) {
    this.x = x;
    this.y = y;

    this.alpha = 255;

    this.speed = random(0.4, 1.2);

    this.size = random(20, 32);

    this.symbol = random(["♪", "♫", "♩"]);
  }

  update() {
    this.y -= this.speed;

    this.x += sin(frameCount * 0.05) * 0.4;

    this.alpha -= 1.5;
  }

  display() {
    noStroke();

    fill(140, 105, 65, this.alpha);

    textSize(this.size);

    text(this.symbol, this.x, this.y);
  }
}
