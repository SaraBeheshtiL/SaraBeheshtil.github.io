class MusicPlayer {
  constructor() {
    // Replace the filenames here if your recordings have different names.
    this.tracks = {
      happy: "./music/happy.mp3",
      calming: "./music/calming.mp3",
      playful: "./music/playful.mp3",
      peaceful: "./music/peaceful.mp3",
    };
    // Reuse one audio element to reduce browser autoplay issues.
    this.audio = new Audio();
    this.audio.loop = true;
    this.audio.volume = 0.4;
    this.currentName = "";
    this.playing = false;
    this.requestID = 0;
  }

  async play(name, retry = false) {
    if (!Object.hasOwn(this.tracks, name)) name = "peaceful";
    if (this.currentName === name && !retry) return;
    let id = ++this.requestID;
    this.audio.pause();
    this.playing = false;
    this.currentName = name;
    this.audio.src = this.tracks[name];
    document.querySelector("#audio-status").textContent = "";
    try {
      await this.audio.play();
      if (id === this.requestID) this.playing = true;
    } catch (error) {
      if (id !== this.requestID) return;
      this.playing = false;
      console.error("Audio:", error);
      document.querySelector("#audio-status").textContent =
        "Could not play " +
        this.tracks[name] +
        ". Check the file or click Retry music.";
    }
  }

  stop() {
    this.requestID++;
    this.audio.pause();
    this.audio.currentTime = 0;
    this.playing = false;
    this.currentName = "";
    document.querySelector("#audio-status").textContent = "";
  }
}
