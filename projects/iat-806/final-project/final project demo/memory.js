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

//// I am adding structurammemorylayer so that the shape and growth of the organism can change after encounters and recovery from them ///// like a real organism
let structuralMemoryLayer;
// Positive spatial memory is separate from the visual scars.
let positiveMemoryLayer;

function storePositiveMemory(dt) {
  if (!isFriendshipActive()) return;
  let increase = dt * 0.12;
  for (let i = 0; i < bodyMask.length; i++) {
    if (bodyMask[i] === 1) {
      positiveMemoryLayer[i] = Math.min(1, positiveMemoryLayer[i] + increase);
    }
  }
}
let structuralMemorySettings = {
  learningRate: 0.15,
  healingRate: 0.05,
  avoidanceStrength: 100,
  depositionReduction: 0.7,
};

/////// debuggind function
let debugMemory = true;
function displayMemory() {
  push();
  noStroke();
  fill(255);
  textSize(10);
  let x = width - 230;
  let y = 25;
  text("Encounters: " + inheritedMemory.encounters, x, y);
  text("Trauma: " + inheritedMemory.trauma.toFixed(2), x, y + 20);
  text(
    "Positive memory: " + inheritedMemory.positiveExperience.toFixed(2),
    x,
    y + 40,
  );
  text("Trust duration: " + getTrustDuration().toFixed(1) + "s", x, y + 60);
  text(
    "Current encounter: " + encounterMemory.duration.toFixed(1) + "s",
    x,
    y + 80,
  );
  pop();
}

//// debugging fir structural memory ///
let debugStructuralMemory = false;

function displayStructuralMemory() {
  push();

  noStroke();

  for (let y = 0; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      let position = y * width + x;

      let memory = structuralMemoryLayer[position];

      if (memory > 0.01) {
        fill(80, 150, 255, memory * 255);

        rect(x, y, 4, 4);
      }
    }
  }

  pop();
}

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
  if (isFriendshipActive()) {
    // Movement is no longer interpreted as threatening after trust is earned.
    encounterMemory.positiveExperience += trust * dt;
  } else if (movement >= 0.04) {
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

//// building a function that makes inherited trauma influence defensive sensitivity ////
function getTraumaSensitivity() {
  return 1 + inheritedMemory.trauma * 1.5; // this will give us a number between 1 to 2.5 which we use for defensive sensitivity
}

///get a recovery rate based on trauma and the organism negative history
///its recovery becomes increasingly slow depending on its history.
function getRecoveryMultiplier() {
  return 1 / (1 + inheritedMemory.trauma * 2);
}

/////storing structural memory ///////
// this way I can modify structural memory in locations occupied by the human figure right now....
function storeStructuralMemory(dt) {
  if (!personPresent) {
    return;
  }
  let negativeExperience = 0;
  let positiveExperience = 0;
  if (isFriendshipActive()) {
    positiveExperience = trust;
  } else if (movement >= 0.04) {
    negativeExperience = movement * (1 - trust);
  } else {
    positiveExperience = trust;
  }
  // The same learning and healing rates apply to every occupied pixel.
  let increase =
    negativeExperience * structuralMemorySettings.learningRate * dt;
  let decrease = positiveExperience * structuralMemorySettings.healingRate * dt;
  if (increase === 0 && decrease === 0) return;
  for (let i = 0; i < bodyMask.length; i++) {
    if (bodyMask[i] === 1) {
      //structural memory increases during disruptive movement and decreases during safe, trusting interactions.
      structuralMemoryLayer[i] = Math.max(
        0,
        Math.min(1, structuralMemoryLayer[i] + increase - decrease),
      );
    }
  }
}

//// this function helps make memory influence agent movement ////
// it returns a penalty between 0 and 100 based on the structural memory of a specific position
function getStructuralAvoidance(position) {
  let structuralMemory = structuralMemoryLayer[position];
  return structuralMemory * structuralMemorySettings.avoidanceStrength;
}

////this function gives a variable (deposition variable) which will be between 0 & 1 and the stringer the structural memory of a position is, the less this value is
function getStructuralDeposition(position) {
  let structuralMemory = structuralMemoryLayer[position];
  let reduction =
    structuralMemory * structuralMemorySettings.depositionReduction;
  return 1 - reduction;
}
