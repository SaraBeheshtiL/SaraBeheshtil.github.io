class ExpressionDetector {
  constructor() {
    this.expression = null;
    this.candidate = null;
    this.candidateSince = 0;
    // Wait for 1 second instead of 3 seconds.
    this.waitTime = 1000;
  }

  detect(face) {
    if (!face || !face.keypoints || face.keypoints.length < 468) {
      return null;
    }
    let points = face.keypoints;

    // Calculate the distance between two facial landmarks.
    function distance(a, b) {
      return dist(points[a].x, points[a].y, points[b].x, points[b].y);
    }

    // Normalize measurements using the width of the face.
    let faceWidth = distance(234, 454);

    if (faceWidth < 1) return null;

    // =========================
    // MOUTH MEASUREMENTS
    // =========================

    let mouthWidth = distance(61, 291) / faceWidth;

    let mouthOpen = distance(13, 14) / faceWidth;

    let cornerY = (points[61].y + points[291].y) / 2;

    let centerY = (points[13].y + points[14].y) / 2;

    let smileAmount = (centerY - cornerY) / faceWidth;

    // =========================
    // EYE MEASUREMENTS
    // =========================

    let leftEyeOpen = distance(159, 145) / max(distance(33, 133), 1);

    let rightEyeOpen = distance(386, 374) / max(distance(263, 362), 1);

    let eyeOpen = (leftEyeOpen + rightEyeOpen) / 2;

    // =========================
    // EYEBROW MEASUREMENTS
    // =========================

    let innerBrowY = (points[107].y + points[336].y) / 2;

    let middleBrowY = (points[105].y + points[334].y) / 2;

    let browRaise = (middleBrowY - innerBrowY) / faceWidth;

    let browEyeDistance =
      (distance(105, 159) + distance(334, 386)) / (2 * faceWidth);

    // =========================
    // DEBUGGING
    // =========================

    // Display measurements approximately once a second.
    if (frameCount % 60 === 0) {
      console.table({
        smileAmount: smileAmount.toFixed(3),
        mouthWidth: mouthWidth.toFixed(3),
        mouthOpen: mouthOpen.toFixed(3),
        eyeOpen: eyeOpen.toFixed(3),
        browRaise: browRaise.toFixed(3),
        browEyeDistance: browEyeDistance.toFixed(3),
      });
    }

    // =========================
    // FACIAL CUE DETECTION
    // =========================

    // Crying-like expression
    if (smileAmount < -0.005 && eyeOpen < 0.19 && browRaise > 0.003) {
      return "crying";
    }

    // Sad-looking expression
    if (smileAmount < -0.005 && browRaise > 0.003) {
      return "sad";
    }

    // Angry-looking expression
    if (browRaise < -0.008 && browEyeDistance < 0.08 && smileAmount < 0) {
      return "angry";
    }

    // Surprised expression
    if (mouthOpen > 0.065 && eyeOpen > 0.2) {
      return "surprised";
    }

    // Smiling
    if (smileAmount > 0.012 && mouthWidth > 0.3) {
      return "smiling";
    }

    // Tired-looking expression
    if (eyeOpen < 0.17) {
      return "tired";
    }

    // Frowning
    if (smileAmount < -0.008) {
      return "frowning";
    }

    // Default expression
    return "neutral";
  }

  // =========================
  // STABILIZE THE EXPRESSION
  // =========================

  update(face) {
    let detected = this.detect(face);

    if (!detected) {
      this.reset();
      return null;
    }

    // If a different expression is detected,
    // restart the timer.
    if (detected !== this.candidate) {
      this.candidate = detected;
      this.candidateSince = millis();
      this.expression = null;
    }

    // Accept the expression after one second.
    if (millis() - this.candidateSince >= this.waitTime) {
      this.expression = this.candidate;
    }

    return this.expression;
  }

  // Reset when no face is detected.
  reset() {
    this.expression = null;
    this.candidate = null;
    this.candidateSince = millis();
  }
}
