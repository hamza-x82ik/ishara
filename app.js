// MediaPipe Tasks Vision (Apache-2.0) loaded from CDN
import { HandLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
// =====================================================
// Ishara - app.js
// =====================================================

// ----- 1. SIGN LIST (edit here) -----
// en = English word, ur = Urdu word, hi = Hindi-script word (for the hi-IN voice), emoji
// "PSL-inspired simplified set" (one hand, static handshapes)
const SIGNS = [
  { en: "Hello",     ur: "سلام",       hi: "सलाम",        emoji: "👋" },
  { en: "Thank you", ur: "شکریہ",      hi: "शुक्रिया",     emoji: "🙏" },
  { en: "Yes",       ur: "ہاں",        hi: "हाँ",          emoji: "👍" },
  { en: "No",        ur: "نہیں",       hi: "नहीं",         emoji: "👎" },
  { en: "Help",      ur: "مدد",        hi: "मदद",         emoji: "✊" },
  { en: "Water",     ur: "پانی",       hi: "पानी",         emoji: "💧" },
  { en: "Food",      ur: "کھانا",      hi: "खाना",         emoji: "🍽️" },
  { en: "Washroom",  ur: "واش روم",    hi: "वॉशरूम",       emoji: "🚻" },
  { en: "Pain",      ur: "درد",        hi: "दर्द",          emoji: "🤕" },
  { en: "Doctor",    ur: "ڈاکٹر",      hi: "डॉक्टर",        emoji: "🩺" },
  { en: "Call me",   ur: "مجھے کال کرو", hi: "मुझे कॉल करो",  emoji: "🤙" },
  { en: "Good",      ur: "اچھا",       hi: "अच्छा",        emoji: "👌" },
  { en: "Wait",      ur: "رکو",        hi: "रुको",         emoji: "✌️" },
  { en: "Love",      ur: "پیار",       hi: "प्यार",         emoji: "🤟" },
];

// ----- 2. GET PAGE ELEMENTS -----
const video     = document.getElementById("video");
const overlay   = document.getElementById("overlay");
const ctx       = overlay.getContext("2d");   // used for drawing in Phase 2
const camStatus = document.getElementById("camStatus");
const signList  = document.getElementById("signList");

// ----- 3. SHOW THE SIGN LIST ON THE PAGE -----
function renderSignList() {
  signList.innerHTML = "";               // clear old list
  for (const sign of SIGNS) {
    const li = document.createElement("li");
    li.innerHTML = `<span>${sign.emoji} ${sign.en}</span>
                    <span class="urdu">${sign.ur}</span>`;
    signList.appendChild(li);
  }
}

// ----- 4. START THE WEBCAM -----
// ----- 4. START THE WEBCAM -----
async function startCamera() {
  try {
    // Ask the browser for the camera (no audio needed)
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false
    });
    video.srcObject = stream;

    // WAIT here until the video knows its size
    await new Promise((resolve) => {
      video.onloadedmetadata = resolve;
    });

    // Make the canvas the same size as the video
    overlay.width  = video.videoWidth;
    overlay.height = video.videoHeight;
    camStatus.textContent = "Camera on ✔";
  } catch (err) {
    console.error(err);
    camStatus.textContent = "Camera error: " + err.message;
  }
}

// ----- 5. HAND TRACKING (MediaPipe) -----
let handLandmarker = null;     // the MediaPipe model
let latestLandmarks = null;    // 21 points of the current hand (used in Phase 3)
let lastVideoTime = -1;        // so we don't process the same frame twice

// Load the hand model. Try the GPU first; if that fails, use the CPU.
async function loadHandModel() {
  camStatus.textContent = "Loading hand model...";
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );
  const modelUrl =
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

  try {
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: modelUrl, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 1
    });
  } catch (err) {
    console.warn("GPU failed, using CPU", err);
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: modelUrl, delegate: "CPU" },
      runningMode: "VIDEO",
      numHands: 1
    });
  }
  camStatus.textContent = "Hand tracking on ✔";
}

// Pairs of point numbers to connect with lines (MediaPipe's 21-point hand)
const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],         // thumb
  [0,5],[5,6],[6,7],[7,8],         // index finger
  [5,9],[9,10],[10,11],[11,12],    // middle finger
  [9,13],[13,14],[14,15],[15,16],  // ring finger
  [13,17],[17,18],[18,19],[19,20], // pinky
  [0,17]                           // palm base
];

// Draw the 21 points and their connecting lines on the overlay canvas
function drawHand(points) {
  const w = overlay.width;
  const h = overlay.height;

  // Lines
  ctx.strokeStyle = "#2bd4a4";
  ctx.lineWidth = 3;
  for (const [a, b] of HAND_CONNECTIONS) {
    ctx.beginPath();
    ctx.moveTo(points[a].x * w, points[a].y * h);  // x,y are 0..1, so scale to pixels
    ctx.lineTo(points[b].x * w, points[b].y * h);
    ctx.stroke();
  }

  // Dots
  ctx.fillStyle = "#ffffff";
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Runs every frame: find the hand, then draw it
function predictLoop() {
  // Only run when the video has a new frame ready
  if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;

    const result = handLandmarker.detectForVideo(video, performance.now());

    ctx.clearRect(0, 0, overlay.width, overlay.height); // wipe last frame

    if (result.landmarks && result.landmarks.length > 0) {
      latestLandmarks = result.landmarks[0];   // first (only) hand
      drawHand(latestLandmarks);
    } else {
      latestLandmarks = null;                  // no hand visible
    }
  }
  requestAnimationFrame(predictLoop);          // ask for the next frame
}

// ----- 6. RUN ON PAGE LOAD -----
// ----- 6. RUN ON PAGE LOAD -----
async function main() {
  renderSignList();
  await startCamera();
  try {
    await loadHandModel();
    predictLoop();
  } catch (err) {
    console.error(err);
    camStatus.textContent = "Hand model error: " + err.message;
  }
}
main();