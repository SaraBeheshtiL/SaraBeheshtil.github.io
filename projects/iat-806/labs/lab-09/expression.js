class ExpressionDetector {
  constructor() {
    this.waitTime = 3000;
    this.reset();
  }

  detect(face) {
    if (!face?.keypoints || face.keypoints.length < 468) return null;
    let p = face.keypoints;
    let faceWidth = dist(p[234].x, p[234].y, p[454].x, p[454].y);
    if (faceWidth < 1) return null;

    // Mouth measurements, normalized by face width.
    let mouthWidth = dist(p[61].x, p[61].y, p[291].x, p[291].y) / faceWidth;
    let mouthOpen = dist(p[13].x, p[13].y, p[14].x, p[14].y) / faceWidth;
    let cornerY = (p[61].y + p[291].y) / 2;
    let centerY = (p[13].y + p[14].y) / 2;
    let smileAmount = (centerY - cornerY) / faceWidth;

    // Heuristic facial cues, NOT a reliable emotion classifier.
    if (smileAmount > 0.015 && mouthWidth > 0.35) return "smiling";
    if (mouthOpen > 0.075) return "surprised";
    if (smileAmount < -0.012) return "frowning";
    return "neutral";
  }

  update(face) {
    let cue = this.detect(face);
    if (!cue) {
      this.reset();
      return null;
    }
    if (cue !== this.candidate) {
      this.candidate = cue;
      this.candidateSince = millis();
      this.expression = null;
    }
    if (millis() - this.candidateSince >= this.waitTime) {
      this.expression = cue;
    }
    return this.expression;
  }

  reset() {
    this.expression = null;
    this.candidate = null;
    this.candidateSince = millis();
  }
}
