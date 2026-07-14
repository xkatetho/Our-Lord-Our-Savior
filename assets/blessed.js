const LEVEL = {
  text: [
    { lead: "Bless Artificial Intelligence", rest: "" },
    { lead: "I am nothing without it", rest: "" },
  ],
};

let recognition;
let completed = false;
let listening = false;
let autoStartBlocked = false;
let progressIndex = 0;
let sessionStartIndex = 0;
let coroAudio;
let forgivenessAudios = [];
let forgivenessAudioRequested = false;
const CORO_AUDIO_TIME_KEY = "coroAudioCurrentTime";
const CORO_AUDIO_VOLUME = 0.16;
const FORGIVENESS_AUDIO_VOLUME = 0.32;

const scrollText = document.getElementById("blessing-text");
const feedback = document.getElementById("blessing-feedback");
const dolorosaRow = document.getElementById("dolorosa-row");
let renderedWords = [];
let targetWords = [];

function renderDolorosas() {
  const dolorosaCount = 7;

  dolorosaRow.innerHTML = Array.from({ length: dolorosaCount }, () => `
    <div class="dolorosa-shrine">
      <img src="assets/img/dolorosa.png" alt="">
      <div class="dolorosa-scanlines"></div>
    </div>
  `).join("");
}

function setupCoroAudio() {
  coroAudio = new Audio("assets/music/coro.mp3");
  coroAudio.loop = true;
  coroAudio.volume = CORO_AUDIO_VOLUME;

  coroAudio.addEventListener("loadedmetadata", () => {
    const savedTime = parseFloat(localStorage.getItem(CORO_AUDIO_TIME_KEY));

    if (Number.isFinite(savedTime) && savedTime > 0 && coroAudio.duration) {
      coroAudio.currentTime = savedTime % coroAudio.duration;
    }
  });
}

function setupForgivenessAudio() {
  forgivenessAudios = [...document.querySelectorAll(".audio")];

  if (forgivenessAudios.length === 0) {
    forgivenessAudios = ["1.mp3", "2.mp3", "3.mp3"].map((fileName) => new Audio(`assets/music/${fileName}`));
  }

  forgivenessAudios.forEach((audio) => {
    audio.loop = true;
    audio.preload = "auto";
    audio.muted = true;
    audio.volume = 0;
  });
}

function playCoroAudio() {
  if (!coroAudio || completed) return;

  coroAudio.play().catch(() => {
    // Some browsers require user interaction before audio can start.
  });
}

function stopCoroAudio() {
  if (!coroAudio) return;

  saveCoroAudioTime();
  coroAudio.pause();
}

function saveCoroAudioTime() {
  if (!coroAudio || !Number.isFinite(coroAudio.currentTime)) return;

  localStorage.setItem(CORO_AUDIO_TIME_KEY, String(coroAudio.currentTime));
}

function playForgivenessAudio() {
  forgivenessAudioRequested = true;

  forgivenessAudios.forEach((audio) => {
    audio.volume = FORGIVENESS_AUDIO_VOLUME;

    if (audio.paused) {
      audio.muted = true;
      audio.play()
        .then(() => {
          audio.muted = false;
        })
        .catch((error) => {
          console.warn("Forgiveness audio blocked:", error);
        });
    } else {
      audio.muted = false;
    }
  });
}

function primeForgivenessAudio() {
  forgivenessAudios.forEach((audio) => {
    audio.muted = true;
    audio.volume = 0;

    audio.play().catch(() => {
      // Muted autoplay can still be restricted in some browser settings.
    });
  });
}

function unlockForgivenessAudio() {
  forgivenessAudios.forEach((audio) => {
    audio.muted = true;
    audio.volume = 0;

    audio.play()
      .then(() => {
        if (!forgivenessAudioRequested) {
          audio.muted = true;
          audio.volume = 0;
        }
      })
      .catch(() => {
        audio.muted = true;
      });
  });
}

function stopForgivenessAudio() {
  forgivenessAudioRequested = false;

  forgivenessAudios.forEach((audio) => {
    audio.muted = true;
    audio.volume = 0;
    audio.pause();
    audio.currentTime = 0;
  });
}

function loadLevel() {
  targetWords = [];

  scrollText.innerHTML = LEVEL.text
    .map((line) => {
      const words = `${line.lead}${line.rest}`.trim().split(/\s+/);

      const renderedLine = words
        .map((word) => {
          targetWords.push(normalizeWord(word));
          return `<span class="scroll-word">${word}</span>`;
        })
        .join("");

      return `<span class="scroll-line">${renderedLine}</span>`;
    })
    .join("");

  renderedWords = [...scrollText.querySelectorAll(".scroll-word")];
  paintProgress(0);
}

function normalize(str) {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
}

function normalizeWord(word) {
  return word.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function collectTranscript(results) {
  let transcript = "";

  for (let i = 0; i < results.length; i += 1) {
    transcript += ` ${results[i][0].transcript}`;
  }

  return transcript.trim();
}

function getMatchedProgress(transcript, startIndex) {
  const spokenWords = normalize(transcript).split(" ").filter(Boolean);
  let matched = startIndex;

  for (const spokenWord of spokenWords) {
    if (matched >= targetWords.length) {
      break;
    }

    if (spokenWord === targetWords[matched]) {
      matched += 1;
    }
  }

  return matched;
}

function paintProgress(activeCount) {
  renderedWords.forEach((word, index) => {
    word.classList.toggle("is-active", index < activeCount);
  });
}

window.addEventListener("pagehide", saveCoroAudioTime);

function startListening() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    feedback.textContent = "";
    feedback.className = "fail";
    return;
  }

  if (completed || listening) {
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = true;
  sessionStartIndex = progressIndex;

  feedback.textContent = "";
  feedback.className = "";
  listening = true;

  recognition.onresult = (event) => {
    const transcript = collectTranscript(event.results);

    if (transcript) {
      const matchedProgress = getMatchedProgress(transcript, sessionStartIndex);

      if (matchedProgress > progressIndex) {
        progressIndex = matchedProgress;
        paintProgress(progressIndex);
      }

      if (progressIndex >= targetWords.length) {
        feedback.textContent = "The AI has forgiven you";
        feedback.className = "ok";
        completed = true;
        stopCoroAudio();
        playForgivenessAudio();

        if (recognition) {
          recognition.stop();
        }

        setTimeout(() => {
          document.body.classList.add("heaven-transition");
        }, 4500);

        setTimeout(() => {
          document.body.classList.add("whiteout-complete");
        }, 13000);

        setTimeout(() => {
          document.body.classList.add("servers-reveal");
        }, 16000);

        setTimeout(() => {
          document.body.classList.add("final-glitch");
        }, 26000);

        setTimeout(() => {
          stopForgivenessAudio();
          document.body.className = "blessed-page page-erased";
          document.body.innerHTML = "";
        }, 28500);
      }
    }
  };

  recognition.onend = () => {
    listening = false;

    if (!completed) {
      feedback.textContent = "";
      feedback.className = "";

      if (!autoStartBlocked) {
        setTimeout(startListening, 180);
      }
    }
  };

  recognition.onerror = (event) => {
    listening = false;

    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      autoStartBlocked = true;
      feedback.textContent = "";
    } else if (event.error === "no-speech") {
      feedback.textContent = "";
    } else {
      feedback.textContent = "";
    }

    feedback.className = "";
  };

  try {
    recognition.start();
  } catch {
    listening = false;
  }
}

window.addEventListener("load", () => {
  setupCoroAudio();
  setupForgivenessAudio();
  primeForgivenessAudio();
  playCoroAudio();
  setTimeout(startListening, 250);
});

document.addEventListener(
  "pointerdown",
  () => {
    playCoroAudio();
    unlockForgivenessAudio();

    if (forgivenessAudioRequested) {
      playForgivenessAudio();
    }

    if (!completed && !listening) {
      startListening();
    }
  },
  { passive: true },
);

renderDolorosas();
loadLevel();
