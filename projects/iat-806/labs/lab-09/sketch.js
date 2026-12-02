let faceMesh, video, monkey, keyboard, brain, detector, music;

let faces = [];
let notes = [];

let expression = "Waiting";

let modelReady = false;
let started = false;
let starting = false;

let session = 0;
let lastFaceFrame = 0;
let lastFaceSeen = 0;

// ==============================
// SETUP
// ==============================

async function setup() {
  createCanvas(960, 520).parent("sketch-holder");

  // Create the monkey and its piano.

  monkey = new Monkey(700, 190);

  keyboard = new Keyboard(525, 320, 350, 80);

  // Create the musical instrument.

  music = new MusicPlayer();

  // Give the monkey's brain access to the instrument.

  brain = new Brain(music);

  detector = new ExpressionDetector();

  // Interface buttons.

  select("#start-button").mousePressed(startExperience);

  select("#stop-button").mousePressed(stopExperience);

  select("#audio-button").mousePressed(() => {
    if (started || starting) {
      music.unlock();
    }
  });

  // Load the facial recognition model.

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
  notes = [];

  lastFaceFrame = 0;
  lastFaceSeen = 0;

  detector.reset();

  brain.start();

  expression = "Starting camera";

  // Update the buttons.

  select("#start-button").elt.disabled = true;

  select("#stop-button").elt.disabled = false;

  select("#audio-button").elt.disabled = false;

  brain.status("Please allow camera access.");

  // Enable Tone.js audio through a button click.
  // No predefined music is played.

  music.unlock();

  // Start the camera.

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
        lastFaceSeen = millis();

        // Start detecting facial landmarks.

        faceMesh.detectStart(video, (results) => {
          if (id !== session || !started) return;

          faces = results || [];

          lastFaceFrame = millis();

          // Remember when a face was last detected.

          if (faces.length > 0) {
            lastFaceSeen = millis();
          }
        });

        brain.status(
          "Relax your face for two seconds so Monkey can observe your facial features.",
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

  // Handle unavailable camera access.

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

  // Stop AI generation.

  brain.stop();

  // Stop the AI-generated composition.

  music.stop();

  // Stop the webcam.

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

  lastFaceFrame = 0;
  lastFaceSeen = 0;

  detector.reset();

  expression = "Waiting";

  monkey.setMood("gentle");

  // Update the buttons.

  select("#start-button").elt.disabled = !modelReady;

  select("#stop-button").elt.disabled = true;

  select("#audio-button").elt.disabled = true;

  // Clear the previous AI message.
  // No predefined farewell message.

  brain.setMessage("");

  brain.status("Experience ended.");
}

// ==============================
// DRAW
// ==============================

function draw() {
  if (!monkey || !music || !brain || !keyboard) {
    return;
  }

  background(238, 224, 201);

  // Display the participant's camera.

  drawCamera();

  // ==============================
  // MONKEY'S BACKGROUND
  // ==============================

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
    // Check whether the webcam detects a face.

    if (faces.length > 0 && millis() - lastFaceFrame < 2000) {
      let cue = detector.update(faces[0]);

      // STEP 1:
      // Calibrate the participant's neutral face.

      if (!detector.baseline) {
        expression = "Calibrating... Relax your face";
      }

      // STEP 2:
      // Send a confirmed facial cue to Monkey's brain.
      else if (cue && cue !== "Observing") {
        expression = cue;

        if (cue !== brain.expression) {
          console.log("Confirmed facial cue:", cue);
        }

        // AI generates both the composition and message.
        // Brain handles the music playback itself.

        brain.observe(cue);
      }

      // STEP 3:
      // Keep the last confirmed expression while
      // observing a possible new expression.
      else {
        expression = brain.expression || "Observing";
      }
    }

    // STEP 4:
    // Wait before resetting the detector.
    // This prevents brief tracking interruptions
    // from cancelling AI requests immediately.
    else if (millis() - lastFaceSeen > 1500) {
      detector.reset();

      brain.noFace();

      expression = "No face detected";
    } else {
      expression = "Observing";
    }

    // ==============================
    // AI-GENERATED MONKEY BEHAVIOR
    // ==============================

    // The AI chooses Monkey's mood.

    monkey.setMood(brain.mood);

    // Display the message generated by the AI.

    brain.typeMessage();

    // We no longer select or play MP3 files here.
    // Brain sends the generated composition
    // directly to MusicPlayer.
  } else if (starting) {
    expression = "Starting camera";
  }

  // ==============================
  // MONKEY AND KEYBOARD ANIMATION
  // ==============================

  // Update the keyboard using the musical notes
  // that Tone.js is currently playing.

  keyboard.update(music.playing, music.activeKeys);

  // Move Monkey's hands toward the actual keys.

  monkey.update(keyboard, music.playing);

  // Draw Monkey's body.

  monkey.displayBody(music.playing);

  // Draw the piano and highlight active keys.

  keyboard.display(music.playing);

  // Draw Monkey's hands above the piano.

  monkey.displayHands(keyboard, music.playing);

  // ==============================
  // FLOATING MUSIC NOTES
  // ==============================

  if (music.playing && music.activeKeys.length > 0 && frameCount % 30 === 0) {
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

  // Display the detected facial cue.

  text("Facial cue: " + expression, 25, 415);

  // Display the composition generated by AI.

  let title = "Waiting for composition";

  if (started && brain.composition) {
    title = brain.composition.title;
  }

  // Shorten long titles to fit beneath the camera.

  if (title.length > 34) {
    title = title.slice(0, 31) + "...";
  }

  text("Composition: " + title, 25, 440);

  // Display the tempo selected by AI.

  let tempo = "Waiting";

  if (started && brain.composition) {
    tempo = brain.composition.tempo + " BPM";
  }

  text("Tempo: " + tempo, 25, 465);

  // Display Monkey's AI-generated mood.

  text("Monkey mood: " + monkey.mood, 25, 490);

  // ==============================
  // COMPOSITION STATUS
  // ==============================

  textSize(13);

  if (brain.thinking) {
    text("Composing an original piece...", 480, 485);
  } else if (music.playing) {
    text("Performing an original composition", 480, 485);
  } else if (started && brain.composition) {
    text("Composition ready — enable audio if needed.", 480, 485);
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

  // ==============================
  // CALIBRATION INSTRUCTIONS
  // ==============================

  if (
    started &&
    faces.length > 0 &&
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
