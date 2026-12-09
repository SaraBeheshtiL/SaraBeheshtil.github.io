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
  document
    .getElementById("fullscreen-button")
    .addEventListener("click", toggleFullscreen);
  updateInterface();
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
function toggleFullscreen() {
  let container = document.getElementById("sketch-holder");

  if (!document.fullscreenElement) {
    container.requestFullscreen().catch(console.error);
  } else {
    document.exitFullscreen().catch(console.error);
  }
}
