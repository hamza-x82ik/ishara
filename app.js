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
const video        = document.getElementById("video");
const overlay      = document.getElementById("overlay");
const ctx          = overlay.getContext("2d");
const camStatus    = document.getElementById("camStatus");
const signList     = document.getElementById("signList");
const predictionEl = document.getElementById("prediction");
const confidenceEl = document.getElementById("confidence");
const recordStatus = document.getElementById("recordStatus");
const exportBtn    = document.getElementById("exportBtn");
const importBtn    = document.getElementById("importBtn");
const importFile   = document.getElementById("importFile");
const clearDataBtn = document.getElementById("clearDataBtn");

// ----- 3. SHOW THE SIGN LIST (count + Record + delete) -----
function renderSignList() {
  signList.innerHTML = "";                 // clear old list
  for (const sign of SIGNS) {
    // How many samples do we have for this sign?
    const count = samples[sign.en] ? samples[sign.en].length : 0;
    const doneClass = count >= SAMPLES_PER_SIGN ? "done" : "";

    const li = document.createElement("li");
    li.innerHTML = `
      <span>${sign.emoji} ${sign.en} <span class="urdu">${sign.ur}</span></span>
      <span class="count ${doneClass}">${count}</span>
      <button class="btn-small rec">Record</button>
      <button class="btn-small del">✕</button>`;

    // Record = add 30 more samples for this sign
    li.querySelector(".rec").addEventListener("click", () => startRecording(sign.en));

    // ✕ = delete only this sign's samples
    li.querySelector(".del").addEventListener("click", () => {
      delete samples[sign.en];
      saveSamples();
      renderSignList();
      recordStatus.textContent = `Deleted ${sign.en} samples`;
    });

    signList.appendChild(li);
  }
}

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
let latestLandmarks = null;    // 21 points of the current hand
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

// ----- 6. MAIN LOOP -----
// Runs every frame: find the hand, draw it, record / recognise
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

    handleRecording(latestLandmarks);  // saves a sample if we're recording
    showPrediction(latestLandmarks);   // runs k-NN and shows the result
        updateHold();                      // hold-to-confirm → add to sentence
  }
  requestAnimationFrame(predictLoop);          // ask for the next frame
}

// ----- 7. NORMALISATION -----
// Turn 21 points into 63 numbers that don't depend on where the hand
// is on screen or how big it is. We do NOT remove rotation, so
// thumbs up and thumbs down stay different.
function normaliseLandmarks(points) {
  const wrist = points[0];
  const middleBase = points[9];   // middle finger MCP (knuckle)

  // Hand size = distance from wrist to middle knuckle
  const size = Math.hypot(
    middleBase.x - wrist.x,
    middleBase.y - wrist.y,
    middleBase.z - wrist.z
  ) || 1;                          // "|| 1" avoids dividing by zero

  const out = [];
  for (const p of points) {
    out.push((p.x - wrist.x) / size);   // 1. move wrist to (0,0,0)
    out.push((p.y - wrist.y) / size);   // 2. divide by hand size
    out.push((p.z - wrist.z) / size);
  }
  return out;                           // 63 numbers
}

// ----- 8. TRAINING DATA (record / save / load) -----
const SAMPLES_PER_SIGN = 30;
const STORAGE_KEY = "ishara_samples";
let samples = {};          // e.g. { "Hello": [ [63 numbers], [63 numbers], ... ] }
let recordingSign = null;  // which sign we are recording right now (or null)
let lastRecordTime = 0;
let recordTarget = 0;      // stop recording when we reach this many samples

function saveSamples() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));
}

// Load from localStorage. If nothing is there, try assets/signs.json
async function loadSamples() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    samples = JSON.parse(saved);
    return;
  }
  try {
    const res = await fetch("assets/signs.json");
    if (res.ok) {
      samples = await res.json();
      saveSamples();
      console.log("Loaded samples from assets/signs.json");
    }
  } catch (err) {
    console.log("No assets/signs.json yet");
  }
}

// Called when a Record button is clicked: ADDS 30 more samples
function startRecording(signName) {
  if (recordingSign) return;                         // already recording, ignore
  if (!samples[signName]) samples[signName] = [];    // first time: make an empty list
  recordTarget = samples[signName].length + SAMPLES_PER_SIGN;
  recordStatus.textContent = `Get ready: ${signName}...`;
  // Wait 1 second so you can get your hand in position
  setTimeout(() => {
    recordingSign = signName;
  }, 1000);
}

// Called every frame: saves one sample every 100 ms while recording
function handleRecording(points) {
  if (!recordingSign || !points) return;      // not recording, or no hand

  const now = performance.now();
  if (now - lastRecordTime < 100) return;     // too soon, wait
  lastRecordTime = now;

  samples[recordingSign].push(normaliseLandmarks(points));
  const n = samples[recordingSign].length;
  recordStatus.textContent = `Recording ${recordingSign}: ${n}/${recordTarget}`;

  if (n >= recordTarget) {
    recordStatus.textContent = `Saved ${recordingSign} ✔ (${n} samples)`;
    recordingSign = null;
    saveSamples();
    renderSignList();                         // update the counts
  }
}

// ----- 9. k-NN RECOGNITION -----
const K = 5;               // look at the 5 closest samples
const MAX_DISTANCE = 1.2;  // closest sample further than this → "?" unknown (tune this!)
let currentSign = null;    // used in Phase 4
let currentConfidence = 0; // used in Phase 4

// Straight-line distance between two lists of 63 numbers
function distance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

// Returns { sign, confidence, distance } or null if no samples
function classify(points) {
  const input = normaliseLandmarks(points);

  // 1. Measure distance to EVERY saved sample
  const all = [];
  for (const signName in samples) {
    for (const sample of samples[signName]) {
      all.push({ sign: signName, dist: distance(input, sample) });
    }
  }
  if (all.length === 0) return null;

  // 2. Sort closest first, keep the top K
  all.sort((a, b) => a.dist - b.dist);
  const nearest = all.slice(0, K);

  // 3. Count votes
  const votes = {};
  for (const n of nearest) {
    votes[n.sign] = (votes[n.sign] || 0) + 1;
  }

  // 4. The sign with the most votes wins
  let bestSign = null;
  let bestVotes = 0;
  for (const signName in votes) {
    if (votes[signName] > bestVotes) {
      bestSign = signName;
      bestVotes = votes[signName];
    }
  }

  return {
    sign: bestSign,
    confidence: bestVotes / nearest.length,   // e.g. 4/5 = 0.8
    distance: nearest[0].dist
  };
}

// Show the result in the "Detected sign" card
function showPrediction(points) {
  currentSign = null;
  currentConfidence = 0;

  if (!points) {
    predictionEl.textContent = "-";
    confidenceEl.textContent = "No hand";
    return;
  }
  if (recordingSign) {
    predictionEl.textContent = "⏺";
    confidenceEl.textContent = "Recording...";
    return;
  }

  const result = classify(points);
  if (!result) {
    predictionEl.textContent = "-";
    confidenceEl.textContent = "Record some signs first";
    return;
  }
  if (result.distance > MAX_DISTANCE) {
    predictionEl.textContent = "?";
    confidenceEl.textContent = `Unknown sign (distance ${result.distance.toFixed(2)})`;
    return;
  }

  currentSign = result.sign;
  currentConfidence = result.confidence;

  const info = SIGNS.find((s) => s.en === result.sign);
  const emoji = info ? info.emoji : "";
  const urdu = info ? info.ur : "";
  predictionEl.innerHTML = `${emoji} ${result.sign} <span class="urdu">${urdu}</span>`;
  confidenceEl.textContent =
    `Confidence: ${Math.round(result.confidence * 100)}% (distance ${result.distance.toFixed(2)})`;
}

// ----- 10. EXPORT / IMPORT / CLEAR -----
// Export: download samples as signs.json (then move it into assets/)
exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(samples)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "signs.json";
  link.click();
});

// Import: the button opens the hidden file picker
importBtn.addEventListener("click", () => importFile.click());

importFile.addEventListener("change", async () => {
  const file = importFile.files[0];
  if (!file) return;
  try {
    samples = JSON.parse(await file.text());
    saveSamples();
    renderSignList();
    recordStatus.textContent = "Imported ✔";
  } catch (err) {
    recordStatus.textContent = "That file is not valid JSON";
  }
  importFile.value = "";   // so the same file can be picked again
});

// Clear: delete all samples (asks first)
clearDataBtn.addEventListener("click", () => {
  if (!confirm("Delete ALL recorded samples?")) return;
  samples = {};
  saveSamples();
  renderSignList();
  recordStatus.textContent = "All samples deleted";
});

// ----- 12. HOLD-TO-CONFIRM + SENTENCE -----
const holdFill         = document.getElementById("holdFill");
const sentenceEnEl     = document.getElementById("sentenceEn");
const sentenceUrEl     = document.getElementById("sentenceUr");
const speakBtn         = document.getElementById("speakBtn");
const undoBtn          = document.getElementById("undoBtn");
const clearSentenceBtn = document.getElementById("clearSentenceBtn");
const voiceSelect      = document.getElementById("voiceSelect");
const voiceInfo        = document.getElementById("voiceInfo");

const HOLD_TIME = 1000;       // hold a sign for 1 second...
const MIN_CONFIDENCE = 0.8;   // ...at 80% confidence or more

let holdSign = null;          // the sign we are currently timing
let holdStart = 0;            // when we started timing it
let lockedSign = null;        // the sign just added (so it isn't added again and again)
let sentence = [];            // list of English sign names, e.g. ["Water", "Help"]

// Find the full sign info (Urdu, Hindi, emoji) from its English name
function getSign(name) {
  return SIGNS.find((s) => s.en === name);
}

// Called every frame from predictLoop
function updateHold() {
  // 1. If you showed a different sign, or removed your hand, unlock
  if (currentSign && currentSign !== lockedSign) lockedSign = null;
  if (!latestLandmarks) lockedSign = null;

  // 2. No sign, not confident enough, or just added → empty bar
  if (!currentSign || currentConfidence < MIN_CONFIDENCE || lockedSign) {
    holdSign = null;
    holdFill.style.width = "0%";
    return;
  }

  // 3. A new sign appeared → start the timer
  if (currentSign !== holdSign) {
    holdSign = currentSign;
    holdStart = performance.now();
  }

  // 4. Fill the bar (0% → 100% over HOLD_TIME)
  const progress = Math.min((performance.now() - holdStart) / HOLD_TIME, 1);
  holdFill.style.width = progress * 100 + "%";

  // 5. Held long enough → add it to the sentence and lock it
  if (progress >= 1) {
    sentence.push(currentSign);
    lockedSign = currentSign;
    holdSign = null;
    renderSentence();
  }
}

// Show the sentence in English and Urdu
function renderSentence() {
  if (sentence.length === 0) {
    sentenceEnEl.textContent = "...";
    sentenceUrEl.textContent = "...";
    return;
  }
  sentenceEnEl.textContent = sentence.join(" ");
  sentenceUrEl.textContent = sentence.map((w) => getSign(w).ur).join(" ");
}

// Undo: remove the last word
undoBtn.addEventListener("click", () => {
  sentence.pop();
  renderSentence();
});

// Clear: remove all words
clearSentenceBtn.addEventListener("click", () => {
  sentence = [];
  renderSentence();
});

// ----- 13. SPEECH OUTPUT (Web Speech API) -----
let voices = [];

// Find a Hindi voice (used to speak Urdu)
function findHindiVoice() {
  return voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
}

// Chrome loads voices a little late, so we listen for them
function loadVoices() {
  voices = speechSynthesis.getVoices();
  const hi = findHindiVoice();
  voiceInfo.textContent = hi
    ? `Urdu is spoken with the Hindi voice: ${hi.name}`
    : "No Hindi voice found. Urdu will use the default voice.";
}
speechSynthesis.onvoiceschanged = loadVoices;
loadVoices();

// Speak some text. lang = "ur" (Hindi voice) or "en" (English voice)
function speak(text, lang) {
  speechSynthesis.cancel();                       // stop anything already talking
  const utter = new SpeechSynthesisUtterance(text);
  if (lang === "ur") {
    utter.lang = "hi-IN";
    const hi = findHindiVoice();
    if (hi) utter.voice = hi;
  } else {
    utter.lang = "en-US";
    const en = voices.find((v) => v.lang.startsWith("en"));
    if (en) utter.voice = en;
  }
  utter.rate = 0.9;                               // a little slower = clearer
  speechSynthesis.speak(utter);
}

// Speak button: Urdu mode speaks the Hindi-script words, English mode the English words
speakBtn.addEventListener("click", () => {
  if (sentence.length === 0) return;
  if (voiceSelect.value === "ur") {
    speak(sentence.map((w) => getSign(w).hi).join(" "), "ur");
  } else {
    speak(sentence.join(" "), "en");
  }
});

// ----- 11. RUN ON PAGE LOAD -----
async function main() {
  await loadSamples();     // load saved samples first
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