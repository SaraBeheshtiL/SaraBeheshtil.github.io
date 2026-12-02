class ExpressionDetector {
  constructor() {
    this.waitTime = 800;
    this.calibrationTime = 2000;

    this.reset();
  }

  // Measure facial features
  measure(face) {
    if (!face || !face.keypoints || face.keypoints.length < 468) {
      return null;
    }

    let points = face.keypoints;

    function distance(a, b) {
      return dist(points[a].x, points[a].y, points[b].x, points[b].y);
    }

    let faceWidth = distance(234, 454);

    if (faceWidth < 1) return null;

    // MOUTH

    let mouthWidth = distance(61, 291) / faceWidth;

    let mouthOpen = distance(13, 14) / faceWidth;

    let cornerY = (points[61].y + points[291].y) / 2;

    let centerY = (points[13].y + points[14].y) / 2;

    let smileAmount = (centerY - cornerY) / faceWidth;

    // EYES

    let leftEye = distance(159, 145) / max(distance(33, 133), 1);

    let rightEye = distance(386, 374) / max(distance(263, 362), 1);

    let eyeOpen = (leftEye + rightEye) / 2;

    // EYEBROWS

    let innerBrowY = (points[107].y + points[336].y) / 2;

    let middleBrowY = (points[105].y + points[334].y) / 2;

    let browRaise = (middleBrowY - innerBrowY) / faceWidth;

    let browEyeDistance =
      (distance(107, 159) + distance(336, 386)) / (2 * faceWidth);

    let browWidth = distance(107, 336) / faceWidth;

    return {
      mouthWidth,
      mouthOpen,
      smileAmount,
      eyeOpen,
      browRaise,
      browEyeDistance,
      browWidth,
    };
  }

  // Record the participant's neutral face
  calibrate(values) {
    if (this.calibrationStart === null) {
      this.calibrationStart = millis();
    }

    this.samples.push(values);

    if (millis() - this.calibrationStart < this.calibrationTime) {
      return;
    }

    this.baseline = {};

    // Calculate the average neutral measurements
    for (let key in values) {
      let total = 0;

      for (let sample of this.samples) {
        total += sample[key];
      }

      this.baseline[key] = total / this.samples.length;
    }

    this.samples = [];

    console.log("Calibration complete");
    console.table(this.baseline);
  }

  // Detect changes relative to the neutral face
  detect(face) {
    let values = this.measure(face);

    if (!values) return null;

    // Calibrate before detecting expressions
    if (!this.baseline) {
      this.calibrate(values);

      return null;
    }

    // Compare the current face to the neutral face

    let smile = values.smileAmount - this.baseline.smileAmount;

    let mouthWidth = values.mouthWidth - this.baseline.mouthWidth;

    let mouthOpen = values.mouthOpen - this.baseline.mouthOpen;

    let eyes = values.eyeOpen / max(this.baseline.eyeOpen, 0.001);

    let brow = values.browRaise - this.baseline.browRaise;

    let browHeight = values.browEyeDistance - this.baseline.browEyeDistance;

    let browWidth = values.browWidth - this.baseline.browWidth;

    // Debugging: display the relative measurements

    if (millis() - this.lastDebugTime > 1000) {
      console.table({
        smile: smile.toFixed(3),
        mouthWidth: mouthWidth.toFixed(3),
        mouthOpen: mouthOpen.toFixed(3),
        eyes: eyes.toFixed(3),
        brow: brow.toFixed(3),
        browHeight: browHeight.toFixed(3),
        browWidth: browWidth.toFixed(3),
      });

      this.lastDebugTime = millis();
    }

    // =========================
    // EXPRESSION CLASSIFICATION
    // =========================

    // CRYING-LIKE:
    // Squinting combined with a frown
    // or raised inner eyebrows.

    if (eyes < 0.65 && (smile < -0.006 || brow > 0.008)) {
      return "crying";
    }

    // ANGRY-LOOKING:
    // Eyebrows lowered or pulled together.

    if (
      (browHeight < -0.012 || browWidth < -0.012 || brow < -0.012) &&
      smile < 0.008
    ) {
      return "angry";
    }

    // SAD-LOOKING:
    // Lowered mouth corners and raised
    // inner eyebrows.

    if (smile < -0.005 && brow > 0.004) {
      return "sad";
    }

    // SURPRISED:
    // Open mouth and widened eyes.

    if (mouthOpen > 0.04 && eyes > 1.05) {
      return "surprised";
    }

    // SMILING:
    // Raised mouth corners or a wider smile.

    if (smile > 0.012 || (mouthWidth > 0.035 && smile > 0.004)) {
      return "smiling";
    }

    // TIRED-LOOKING:
    // Eyes more closed than usual.

    if (eyes < 0.65) {
      return "tired";
    }

    // FROWNING:
    // Lowered mouth corners.

    if (smile < -0.008) {
      return "frowning";
    }

    return "neutral";
  }

  // Accept a stable facial expression
  update(face) {
    let detected = this.detect(face);

    if (!detected) {
      this.candidate = null;
      this.expression = null;
      return null;
    }

    if (detected !== this.candidate) {
      this.candidate = detected;
      this.candidateSince = millis();

      this.expression = null;

      console.log("Possible cue:", detected);
    }

    if (millis() - this.candidateSince >= this.waitTime) {
      if (this.expression !== detected) {
        console.log("Confirmed cue:", detected);
      }

      this.expression = detected;
    }

    return this.expression;
  }

  // Reset the detector and calibration
  reset() {
    this.expression = null;
    this.candidate = null;
    this.candidateSince = 0;

    this.baseline = null;
    this.samples = [];
    this.calibrationStart = null;

    this.lastDebugTime = 0;
  }
}
