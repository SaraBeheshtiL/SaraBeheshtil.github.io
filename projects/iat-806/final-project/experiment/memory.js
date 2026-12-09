//// this is the conceptual part of the project ////
////// Organism's memory //////

///// The long term memory properties ///////
let inheritedMemory = {
  trauma: 0, /// accumulated negative experiences (0 to 1)
  positiveExperience: 0, // accumulated positive and safe experiences (0 to 1)
  encounters: 0, // number of completed encounters
};

//// temperory encounter memory ///
//Temporary memory of the current visitor //
//Duration, stillness, movement, trust
let encounterMemory = {
  active: false,
  duration: 0,
  negativeExperience: 0,
  positiveExperience: 0,
};

//// calculating the begining of an ancounter ////
function beginEncounter() {
  // in fact every new encounter begins with an empty temperory memory
  encounterMemory.active = true;
  encounterMemory.duration = 0;
  encounterMemory.negativeExperience = 0;
  encounterMemory.positiveExperience = 0;
}

////// recording experineces during the encounter /////
//When the visitor moves, the organism accumulates a negative experience proportional to the detected movement.
//When the visitor remains still, it accumulates a positive experience proportional to its current trust.
function recordEncounter(dt) {
  encounterMemory.duration += dt;
  if (movement >= 0.04) {
    encounterMemory.negativeExperience += movement * dt;
  } else {
    encounterMemory.positiveExperience += trust * dt;
  }
}

//When a visitor leaves, we want the organism to reflect its experience in its long-term memory.
function endEncounter() {
  if (!encounterMemory.active) {
    return;
  }
  encounterMemory.active = false;
  if (encounterMemory.duration < 2) {
    return;
  }
  inheritedMemory.encounters = inheritedMemory.encounters + 1; // this adds one to the encounters in inherited memory
  let negativeScore =
    encounterMemory.negativeExperience / encounterMemory.duration;
  let positiveScore =
    encounterMemory.positiveExperience / encounterMemory.duration;

  let traumaLearningRate = 0.3;
  let positiveLearningRate = 0.15;
  inheritedMemory.trauma += negativeScore * traumaLearningRate; // calculating the trauma after an encouneter
  inheritedMemory.positiveExperience += positiveScore * positiveLearningRate; // calculating the positiveExperince  after an encouneter

  ///the organism doesn't want to accumulate negative experiences indefinitely without any possibility of recovery.
  let recoveryRate = 0.08; // this helps the gradual reduction of trauma
  inheritedMemory.trauma -= positiveScore * recoveryRate;
  /// constrain both valuse (trauma and postive experinece) between 0 & 1
  inheritedMemory.trauma = constrain(inheritedMemory.trauma, 0, 1);
  inheritedMemory.positiveExperience = constrain(
    inheritedMemory.positiveExperience,
    0,
    1,
  );
}

////// managing the entire encounter lifecycle ////
function updateEncounterMemory(dt) {
  let humanPresent =
    environmentState === environmentStates.HUMAN_ENCOUNTER && personPresent;
  if (humanPresent) {
    if (!encounterMemory.active) {
      beginEncounter();
    }
    recordEncounter(dt);
  } else {
    if (encounterMemory.active) {
      endEncounter();
    }
  }
}

//// building a new function so that the organism's history influence how long it takes to trust a human
function getTrustDuration() {
  let traumaInfluence = inheritedMemory.trauma * 3;
  let positiveInfluence = inheritedMemory.positiveExperience * 0.3;
  let duration = trustDuration * (1 + traumaInfluence - positiveInfluence);
  return Math.max(2, duration);
}
