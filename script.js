const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const gestureOutput = document.getElementById('gesture-output');
const statusBadge = document.getElementById('system-status');
const startBtn = document.getElementById('start-btn');
const startScreen = document.getElementById('start-screen');
const loadingOverlay = document.getElementById('loading-overlay');
const indicatorDot = document.querySelector('.dot');
const indicatorText = document.getElementById('detection-text');

let lastX = 0;
let lastTime = Date.now();
let speed = 0;

function onResults(results) {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        indicatorDot.classList.add('active');
        indicatorText.innerText = "Hand Detected";
        
        const landmarks = results.multiHandLandmarks[0];
        
        // Draw standard landmarks
        drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {color: '#3b82f6', lineWidth: 4});
        drawLandmarks(canvasCtx, landmarks, {color: '#ffffff', lineWidth: 1, radius: 3});
        
        const now = Date.now();
        const wrist = landmarks[0];
        const dx = Math.abs(wrist.x - lastX);
        const dt = now - lastTime;
        if (dt > 0) speed = speed * 0.8 + (dx / dt) * 0.2;
        lastX = wrist.x;
        lastTime = now;

        const thumbTip = landmarks[4], thumbBase = landmarks[2];
        const indexTip = landmarks[8], indexBase = landmarks[5];
        const middleTip = landmarks[12], middleBase = landmarks[9];
        const ringTip = landmarks[16], ringBase = landmarks[13];
        const pinkyTip = landmarks[20], pinkyBase = landmarks[17];

        const isIndexUp = indexTip.y < indexBase.y;
        const isMiddleUp = middleTip.y < middleBase.y;
        const isRingUp = ringTip.y < ringBase.y;
        const isPinkyUp = pinkyTip.y < pinkyBase.y;
        const isThumbOut = Math.abs(thumbTip.x - thumbBase.x) > 0.1;
        const isThumbDown = thumbTip.y > thumbBase.y + 0.05;

        let message = "Scanning...";
        const isPalmOpen = isIndexUp && isMiddleUp && isRingUp && isPinkyUp;
        const isFist = !isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp && !isThumbOut;

        if (isPalmOpen) message = "Stop ✋";
        else if (isFist || speed > 0.002) message = "Hi! ✊👋";
        else if (isThumbDown && !isIndexUp) message = "No 👎";
        else if (isIndexUp && isThumbOut) message = "Thanks ✌️";
        else if (!isIndexUp && isThumbOut) message = "Done 👍";
        else if (isIndexUp && !isThumbOut) message = "Good ☝️";

        gestureOutput.innerText = message;
    } else {
        indicatorDot.classList.remove('active');
        indicatorText.innerText = "No Hand Detected";
        gestureOutput.innerText = "Waiting...";
    }
    canvasCtx.restore();
}

const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

hands.onResults(onResults);

startBtn.addEventListener('click', async () => {
    startScreen.style.display = 'none';
    loadingOverlay.style.display = 'flex';
    
    const camera = new Camera(videoElement, {
        onFrame: async () => {
            await hands.send({image: videoElement});
        },
        width: 1280,
        height: 720
    });

    try {
        await camera.start();
        loadingOverlay.style.display = 'none';
        statusBadge.innerText = "System Live";
        statusBadge.style.color = "#10b981";
    } catch (err) {
        alert("Camera error! Please allow webcam access.");
    }
});

function resize() {
    canvasElement.width = canvasElement.clientWidth;
    canvasElement.height = canvasElement.clientHeight;
}
window.addEventListener('resize', resize);
resize();