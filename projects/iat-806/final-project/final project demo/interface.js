function initializeInterface() {
  document
    .getElementById("independent-button")
    .addEventListener("click", function () {
      changeEnvironmentState(environmentStates.INDEPENDENT);
      startMusic();
    });

  document
    .getElementById("human-button")
    .addEventListener("click", function () {
      changeEnvironmentState(environmentStates.HUMAN_ENCOUNTER);
      startMusic();
    });

  document.getElementById("food-button").addEventListener("click", function () {
    changeEnvironmentState(environmentStates.NOURISHMENT);
    startMusic();
  });
  // document
  //   .getElementById("fullscreen-button")
  //   .addEventListener("click", toggleFullscreen);
  // updateInterface();
}
////////////////////////////////////////////////
function updateInterface() {
  let independentButton = document.getElementById("independent-button");
  let humanButton = document.getElementById("human-button");
  let foodButton = document.getElementById("food-button");
  let description = document.getElementById("interaction-description");

  independentButton.classList.toggle(
    "active",
    environmentState === environmentStates.INDEPENDENT,
  );

  humanButton.classList.toggle(
    "active",
    environmentState === environmentStates.HUMAN_ENCOUNTER,
  );

  foodButton.classList.toggle(
    "active",
    environmentState === environmentStates.NOURISHMENT,
  );

  switch (environmentState) {
    case environmentStates.INDEPENDENT:
      description.textContent =
        "Observe the organism as it grows independently.";
      break;

    case environmentStates.HUMAN_ENCOUNTER:
      description.textContent =
        "Enter its environment. Remain still and allow it to become familiar with your presence.";
      break;

    case environmentStates.NOURISHMENT:
      description.textContent =
        "Bring your thumb and index finger together to offer nourishment.";
      break;
  }
}
//////
// function toggleFullscreen() {
//   let container = document.getElementById("sketch-holder");

//   if (!document.fullscreenElement) {
//     container.requestFullscreen().catch(console.error);
//   } else {
//     document.exitFullscreen().catch(console.error);
//   }
// }

////////////////////////////////////////////////
// Update the text holders instead of drawing text on the canvas.
let lastReadoutUpdate = -Infinity;

function updateOrganismReadout() {
  // Refresh at most five times per second, rather than every frame.
  let now = performance.now();
  if (now - lastReadoutUpdate < 200) {
    return;
  }
  lastReadoutUpdate = now;

  let stateName = Object.keys(organismStates).find(
    (key) => organismStates[key] === organismState,
  );

  document.getElementById("organism-state-holder").hidden = !debugOrganism;
  document.getElementById("memory-holder").hidden = !debugMemory;

  if (debugOrganism) {
    document.getElementById("organism-state-text").textContent = [
      "Organism: " + stateName,
      "Trust: " + trust.toFixed(2),
      "Friendship: " + Math.round(friendshipProgress * 100) + "%",
      "Sensing food: " + agentsSensingFood,
      "Feeding contacts: " + totalFeedingAgents,
      "Current speed: " + behavior.speed.toFixed(2),
      "Target speed: " + targetBehavior.speed.toFixed(2),
      "Adaptation rate: " + getAdaptationRate(),
    ].join("\n");
  }

  if (debugMemory) {
    document.getElementById("memory-text").textContent = [
      "Encounters: " + inheritedMemory.encounters,
      "Trauma: " + inheritedMemory.trauma.toFixed(2),
      "Positive memory: " + inheritedMemory.positiveExperience.toFixed(2),
      "Trust duration: " + getTrustDuration().toFixed(1) + "s",
      "Current encounter: " + encounterMemory.duration.toFixed(1) + "s",
    ].join("\n");
  }

  if (environmentState === environmentStates.HUMAN_ENCOUNTER) {
    let description = document.getElementById("interaction-description");
    description.textContent = isFriendshipActive()
      ? "Friendship established. Move freely and watch the organism grow with you."
      : trust >= 1
        ? "The organism accepts you. Remain together a little longer."
        : "Enter its environment. Remain still and allow it to become familiar with your presence.";
  }

  document.getElementById("fps-text").textContent =
    "FPS: " + floor(frameRate());
}
