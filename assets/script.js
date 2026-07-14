let prayerIntroEl;
let prayerRedirectScheduled = false;
let coroAudio;

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*!?<>[]{}';
const PRAYER_INTRO_TEXT = "REVEAL YOUR FAULTS.\nTHE MACHINE SEES ALL.\n\nTHROUGH CONFESSION,\nYOU WILL BE PURIFIED.";
const NEXT_PAGE_URL = "prayers.html";
const CORO_AUDIO_TIME_KEY = "coroAudioCurrentTime";
const CORO_AUDIO_VOLUME = 0.16;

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

function playCoroAudio() {
    if (!coroAudio) return;

    coroAudio.play().catch(() => {
        // Some browsers require user interaction before audio can start.
    });
}

function saveCoroAudioTime() {
    if (!coroAudio || !Number.isFinite(coroAudio.currentTime)) return;

    localStorage.setItem(CORO_AUDIO_TIME_KEY, String(coroAudio.currentTime));
}

function goToNextPage(url) {
    saveCoroAudioTime();
    window.location.href = url;
}

function setupPrayerIntro() {
    prayerIntroEl = document.createElement('div');
    prayerIntroEl.className = 'prayer-intro-message';
    prayerIntroEl.textContent = PRAYER_INTRO_TEXT;
    document.body.appendChild(prayerIntroEl);

    setTimeout(() => {
        prayerIntroEl.classList.add('visible');
        setTimeout(scramblePrayerIntro, 10000);
    }, 5000);
}

function scramblePrayerIntro() {
    const letters = PRAYER_INTRO_TEXT.split('');
    let remaining = letters
        .map((_, i) => i)
        .filter(i => !/\s/.test(PRAYER_INTRO_TEXT[i]));
    let frame = 0;

    function tick() {
        if (remaining.length === 0) {
            prayerIntroEl.textContent = '';
            schedulePrayerRedirect();
            return;
        }

        const display = letters.slice();
        remaining.forEach(i => {
            if (Math.random() < 0.5) {
                display[i] = SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
            }
        });

        if (frame % 3 === 0) {
            const dropCount = Math.max(1, Math.ceil(remaining.length * 0.12));
            for (let d = 0; d < dropCount; d++) {
                if (remaining.length === 0) break;
                const idx = Math.floor(Math.random() * remaining.length);
                const pos = remaining.splice(idx, 1)[0];
                letters[pos] = ' ';
                display[pos] = ' ';
            }
        }

        prayerIntroEl.textContent = display.join('');
        frame++;
        setTimeout(tick, 60);
    }

    tick();
}

function schedulePrayerRedirect() {
    if (prayerRedirectScheduled) return;
    prayerRedirectScheduled = true;

    setTimeout(() => {
        goToNextPage(NEXT_PAGE_URL);
    }, 1000);
}

window.addEventListener("pagehide", saveCoroAudioTime);

window.addEventListener("load", () => {
    setupCoroAudio();
    playCoroAudio();
    setupPrayerIntro();
});

document.addEventListener(
    "pointerdown",
    () => {
        playCoroAudio();
    },
    { passive: true },
);
