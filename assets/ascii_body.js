const CHAR_SIZE = 20;
const DENSITY = '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI█▓▒░';

let videoEl, cols, rows;
let maskCanvas, maskCtx;
let videoCanvas, videoCtx;
let backgroundImg;

function preload() {
    backgroundImg = loadImage('assets/img/igreja_1.jpeg');
}

function setup() {
    let canvas = createCanvas(windowWidth, windowHeight);
    const asciiLayer = document.getElementById('ascii-layer');

    if (asciiLayer) {
        canvas.parent(asciiLayer);
    }

    textFont('Courier New');
    textStyle(BOLD);
    textSize(CHAR_SIZE);
    textAlign(LEFT, TOP);

    videoCanvas = document.createElement('canvas');
    videoCanvas.width = 64;
    videoCanvas.height = 48;
    videoCtx = videoCanvas.getContext('2d', { willReadFrequently: true });

    maskCanvas = document.createElement('canvas');
    maskCanvas.width = 640;
    maskCanvas.height = 480;
    maskCtx = maskCanvas.getContext('2d');

    initCamera();
}

function draw() {
    image(backgroundImg, 0, 0, width, height);

    if (!window.segMask || !videoEl || videoEl.readyState < 2) return;

    videoCtx.drawImage(videoEl, 0, 0, 64, 48);
    const videoPixels = videoCtx.getImageData(0, 0, 64, 48);

    const cellW = CHAR_SIZE * 0.7;
    const cellH = CHAR_SIZE;
    cols = Math.ceil(width / cellW) + 2;
    rows = Math.ceil(height / cellH) + 2;

    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            let posX = x * cellW;
            let posY = y * cellH;

            let maskCol = Math.floor(((cols - 1 - x) / cols) * 640);
            let maskRow = Math.floor((y / rows) * 480);
            let mIdx = (maskRow * 640 + maskCol) * 4;

            if (window.segMask.data && window.segMask.data[mIdx] > 50) {
                let videoX = Math.floor(((cols - 1 - x) / cols) * 64);
                let videoY = Math.floor((y / rows) * 48);
                let videoIdx = (videoY * 64 + videoX) * 4;

                let r = videoPixels.data[videoIdx];
                let g = videoPixels.data[videoIdx + 1];
                let b = videoPixels.data[videoIdx + 2];
                let avg = (r + g + b) / 3;

                let charIndex = floor(map(avg, 0, 255, 0, DENSITY.length));
                let c = DENSITY.charAt(charIndex);
                if (c === ' ') c = '·';

                fill(0, 0, 0);
                noStroke();
                rect(posX, posY, cellW, cellH);

                fill(255);
                text(c, posX, posY);
            }
        }
    }
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 640 }, height: { ideal: 480 } }
        });
        videoEl = document.createElement('video');
        videoEl.srcObject = stream;
        videoEl.setAttribute('playsinline', '');
        videoEl.setAttribute('muted', '');
        videoEl.play();

        videoEl.oncanplay = () => {
            if (typeof SelfieSegmentation === 'undefined') {
                console.error('SelfieSegmentation library not loaded. Check script include.');
                return;
            }
            initSegmentation();
        };
    } catch (error) {
        console.error(error);
    }
}

function initSegmentation() {
    const selfieSegmentation = new SelfieSegmentation({
        locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1/${f}`
    });

    selfieSegmentation.setOptions({
        modelSelection: 1,
        selfieMode: false
    });

    selfieSegmentation.onResults(results => {
        if (!results.segmentationMask) return;
        try {
            maskCtx.clearRect(0, 0, 640, 480);
            maskCtx.drawImage(results.segmentationMask, 0, 0, 640, 480);
            window.segMask = maskCtx.getImageData(0, 0, 640, 480);
        } catch (e) {
            console.error(e);
        }
    });

    const sendFrame = async () => {
        try {
            if (videoEl && videoEl.readyState >= 2) {
                await selfieSegmentation.send({ image: videoEl });
            }
        } catch (e) {
            console.error(e);
        }
        requestAnimationFrame(sendFrame);
    };

    setTimeout(sendFrame, 500);
}
