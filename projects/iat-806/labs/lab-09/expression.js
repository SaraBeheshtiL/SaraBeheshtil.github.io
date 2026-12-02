class ExpressionDetector {
  constructor() {
    this.waitTime = 1500; // time in milliseconds to confirm a detected expression.
    this.calibrationTime = 2000; // this property is used to determine how long the detector should wait before considering the calibration complete.
    this.reset();
  }
  // How to measure facial features and calculate relative values for expression detection.
  measure(face) {
    if (!face || !face.keypoints || face.keypoints.length < 468) {
      return null;
    } //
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
    //// classifying facial expressions based on the relative measurements
    ///////////////////////////////////////////////////////////////////
    // SURPRISED
    // Open your mouth widely and raise your eyebrows.
    // Eyes should also be wider than usual.
    if (mouthOpen > 0.045 && eyes > 1.1 && browHeight > 0.005) {
      return "surprised";
    }

    // SMILING
    // A large, exaggerated smile.
    // Both mouth corners rise and the mouth becomes wider.
    if (smile > 0.015 && mouthWidth > 0.025) {
      return "smiling";
    }

    // CRYING-LIKE
    // Strongly squint your eyes,
    // lower your mouth corners,
    // and raise your inner eyebrows.
    if (eyes < 0.5 && smile < -0.008 && brow > 0.008) {
      return "crying";
    }

    // TIRED-LOOKING
    // Slowly close your eyes,
    // while keeping your mouth and eyebrows relaxed.
    if (
      eyes < 0.4 &&
      mouthOpen < 0.02 &&
      abs(smile) < 0.01 &&
      abs(brow) < 0.008
    ) {
      return "tired";
    }

    // ANGRY-LOOKING
    // Strongly lower your eyebrows
    // and pull them toward each other.
    if (
      browHeight < -0.02 &&
      browWidth < -0.012 &&
      smile < 0.003 &&
      brow < 0.004
    ) {
      return "angry";
    }

    // SAD-LOOKING
    // Lower the corners of your mouth
    // and noticeably raise your inner eyebrows.
    if (smile < -0.01 && brow > 0.008 && eyes > 0.55) {
      return "sad";
    }

    // FROWNING
    // Strongly lower the corners of your mouth
    // without significantly moving your eyebrows.
    if (smile < -0.012 && abs(brow) < 0.008 && eyes > 0.55) {
      return "frowning";
    }

    // NEUTRAL
    // No sufficiently exaggerated expression.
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
