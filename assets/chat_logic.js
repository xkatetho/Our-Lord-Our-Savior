let speechRec;
let isListening = false;
let chatWindow;
let currentUserBubble = null;
let confessionReceived = false;
let coroAudio;
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*!?<>[]{}';
const CONFESSION_PROMPT = "CONFESS OUT LOUD\nThe Machine is listening.\nSpeak clearly to begin purification.";
const NEXT_PAGE_AFTER_PRAYERS = "blessed.html";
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

window.addEventListener("pagehide", saveCoroAudioTime);

function setupChat() {
    chatWindow = document.getElementById('chatHistory');

    if (!chatWindow) return;

    setupCoroAudio();
    playCoroAudio();

    if (!p5.SpeechRec) {
        typeText("Reconhecimento de voz indisponivel neste browser.", "assistant");
        return;
    }

    speechRec = new p5.SpeechRec('en-US', gotSpeech);
    
    speechRec.onEnd = () => {
        if (isListening && !confessionReceived) {
            if (currentUserBubble && currentUserBubble.textContent.trim().length > 2) {
                isListening = false;
                confessionReceived = true;
                
                let statusDiv = document.querySelector('.system-status');
                if (statusDiv) statusDiv.remove();

                setTimeout(() => {
                    typeText("Confession received.", "assistant", (receivedBubble) => {
                        setTimeout(() => {
                            scrambleElement(receivedBubble, () => {
                                goToNextPage(NEXT_PAGE_AFTER_PRAYERS);
                            });
                        }, 5000);
                    });
                }, 500);
            } else {
                iniciarEscuta();
            }
        }
    };

    iniciarConfessionario();
}

window.addEventListener("load", setupChat);

document.addEventListener(
    "pointerdown",
    () => {
        playCoroAudio();
    },
    { passive: true },
);

function gerirLinhas() {
    while (chatWindow.children.length > 4) {
        chatWindow.removeChild(chatWindow.firstChild);
    }
}

function iniciarConfessionario() {
    chatWindow.innerHTML = ''; 
    
    typeText(CONFESSION_PROMPT, "assistant", () => {
        iniciarEscuta();
    });
}

function iniciarEscuta() {
    if (isListening || confessionReceived) return;

    try {
        speechRec.start(false, true);
    } catch (error) {
        console.error(error);
    }

    isListening = true;

    let statusDiv = document.createElement("p");
    statusDiv.className = "speechBubble system-status";
    statusDiv.textContent = "[LISTENING...]";
    chatWindow.appendChild(statusDiv);
    gerirLinhas();
}

function gotSpeech() {
    if (!isListening) return;

    if (speechRec.resultValue) {
        if (!currentUserBubble) {
            currentUserBubble = document.createElement("p");
            currentUserBubble.className = "speechBubble user";
            
            let statusDiv = document.querySelector('.system-status');
            if (statusDiv) {
                chatWindow.insertBefore(currentUserBubble, statusDiv);
            } else {
                chatWindow.appendChild(currentUserBubble);
            }
            gerirLinhas();
        }
        
        currentUserBubble.textContent = speechRec.resultString;
    }
}

function typeText(text, sender, callback) {
    let div = document.createElement("p");
    div.className = `speechBubble ${sender}`;
    chatWindow.appendChild(div);
    gerirLinhas();
    
    let i = 0;
    let speed = 10; 

    function typeWriter() {
        if (i < text.length) {
            div.innerHTML += text.charAt(i);
            i++;
            setTimeout(typeWriter, speed);
        } else if (callback) {
            callback(div);
        }
    }
    typeWriter();
}

function scrambleElement(el, callback) {
    const original = el.textContent;
    const letters = original.split('');
    let remaining = letters
        .map((_, i) => i)
        .filter(i => !/\s/.test(original[i]));
    let frame = 0;

    function tick() {
        if (remaining.length === 0) {
            el.textContent = '';
            setTimeout(callback, 1000);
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

        el.textContent = display.join('');
        frame++;
        setTimeout(tick, 60);
    }

    tick();
}
