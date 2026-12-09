//// Playing music in each environmental states to give an audio feeling to the interactions
let musicTracks = {};
let currentMusic = null;
let musicStarted = false;
let musicVolume = 0.4;
let musicTransitionDuration = 3; // this variable gives the duration of the volume transition in seconds for an smooth transition between songs

///// initializing the songs with environmental states ////
function initializeMusic() {
  musicTracks = {
    [environmentStates.INDEPENDENT]: new Audio("music/independent.mp3"),
    [environmentStates.HUMAN_ENCOUNTER]: new Audio("music/human-encounter.mp3"),
    [environmentStates.NOURISHMENT]: new Audio("music/nourishment.mp3"),
  };

  for (let state in musicTracks) {
    musicTracks[state].loop = true;
    musicTracks[state].volume = 0;
  }
}

//// now I m connecting rhe music to each environmental transitions ///
function changeMusic(state) {
  let nextMusic = musicTracks[state];
  if (!nextMusic) {
    return;
  }

  if (currentMusic === nextMusic) {
    return;
  }

  currentMusic = nextMusic;

  if (musicStarted) {
    currentMusic.play().catch(function (error) {
      console.log("Music error:", error);
    });
  }
}

/////// this function is defined so that the music will play automatically when the states chnage through keys ....
function startMusic() {
  if (musicStarted) {
    return;
  }
  currentMusic = musicTracks[environmentState];

  if (!currentMusic) {
    return;
  }

  currentMusic.play().then(function () {
    musicStarted = true;
  });
}
////////////////////////////////////////////////
function updateMusic() {
  if (!musicStarted) {
    return;
  }
  let dt = deltaTime / 1000;
  let volumeChange = (musicVolume / musicTransitionDuration) * dt;
  for (let state in musicTracks) {
    let track = musicTracks[state];
    if (track === currentMusic) {
      track.volume = Math.min(musicVolume, track.volume + volumeChange);
    } else {
      track.volume = Math.max(0, track.volume - volumeChange);
      if (track.volume === 0 && !track.paused) {
        track.pause();
      }
    }
  }
}
