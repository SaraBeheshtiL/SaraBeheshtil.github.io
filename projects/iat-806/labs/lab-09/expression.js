class ExpressionDetector {
  constructor() {
    this.expression = "Observing";
    this.candidate = "";
    this.candidateSince = 0;
    this.waitTime = 3000;
  }

  detect(face) {
    if (!face || !face.keypoints || face.keypoints.length < 468) {
      return "Observing";
    }

    let points = face.keypoints;

    // Calculate distance between two landmarks
    function distance(a, b) {
      return dist(points[a].x, points[a].y, points[b].x, points[b].y);
    }

    let faceWidth = distance(234, 454);

    if (faceWidth < 1) return "Observing";

    // -------------------------
    // MOUTH
    // -------------------------

    let mouthWidth = distance(61, 291) / faceWidth;

    let mouthOpen = distance(13, 14) / faceWidth;

    let cornerY = (points[61].y + points[291].y) / 2;

    let centerY = (points[13].y + points[14].y) / 2;

    let smileAmount = (centerY - cornerY) / faceWidth;

    // -------------------------
    // EYES
    // -------------------------

    let leftEyeOpen = distance(159, 145) / max(distance(33, 133), 1);

    let rightEyeOpen = distance(386, 374) / max(distance(263, 362), 1);

    let eyeOpen = (leftEyeOpen + rightEyeOpen) / 2;

    // -------------------------
    // EYEBROWS
    // -------------------------

    let innerBrowY = (points[107].y + points[336].y) / 2;

    let middleBrowY = (points[105].y + points[334].y) / 2;

    // Inner eyebrows raised
    let browRaise = (middleBrowY - innerBrowY) / faceWidth;

    // Distance between eyebrows and eyes
    let browEyeDistance =
      (distance(105, 159) + distance(334, 386)) / (2 * faceWidth);

    // -------------------------
    // RECOGNIZE EXPRESSIONS
    // -------------------------

    // Smiling
    if (smileAmount > 0.015 && mouthWidth > 0.35) {
      return "smiling";
    }

    // Crying-like expression
    if (smileAmount < -0.01 && eyeOpen < 0.15 && browRaise > 0.008) {
      return "crying";
    }

    // Sad-looking expression
    if (smileAmount < -0.008 && browRaise > 0.008) {
      return "sad";
    }

    // Angry-looking expression
    if (browRaise < -0.015 && browEyeDistance < 0.065 && smileAmount < 0) {
      return "angry";
    }

    // Surprised expression
    if (mouthOpen > 0.075 && eyeOpen > 0.2) {
      return "surprised";
    }

    // Tired-looking expression
    if (eyeOpen < 0.12) {
      return "tired";
    }

    // Frowning
    if (smileAmount < -0.012) {
      return "frowning";
    }

    return "neutral";
  }

  update(face) {
    let detected = this.detect(face);

    if (detected === "Observing") {
      this.reset();
      return this.expression;
    }

    if (detected !== this.candidate) {
      this.candidate = detected;
      this.candidateSince = millis();
      this.expression = "Observing";
    }

    // Accept only stable expressions
    if (millis() - this.candidateSince >= this.waitTime) {
      this.expression = this.candidate;
    }

    return this.expression;
  }

  reset() {
    this.expression = "Observing";
    this.candidate = "";
    this.candidateSince = millis();
  }
}
