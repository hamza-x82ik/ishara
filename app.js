// MediaPipe Tasks Vision (Apache-2.0) loaded from CDN
import { HandLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

// =====================================================
// Ishara - app.js
// =====================================================

// ----- 1. SIGN LIST (edit here) -----
// en = English, ur = Urdu, hi = Hindi script (for the hi-IN voice), emoji,
// hands = 1 or 2, how = how to make the sign (shown when you hover a sign)
// "PSL-inspired simplified set" of static handshapes
const SIGNS = [
  // ---- One-hand signs ----
  { en: "Hello",     ur: "سلام",       hi: "सलाम",        emoji: "👋", hands: 1, how: "Open palm, fingers spread" },
  { en: "Thank you", ur: "شکریہ",      hi: "शुक्रिया",     emoji: "🙏", hands: 1, how: "Flat palm, fingers together" },
  { en: "Yes",       ur: "ہاں",        hi: "हाँ",          emoji: "👍", hands: 1, how: "Thumbs up" },
  { en: "No",        ur: "نہیں",       hi: "नहीं",         emoji: "👎", hands: 1, how: "Thumbs down" },
  { en: "Help",      ur: "مدد",        hi: "मदद",         emoji: "✊", hands: 1, how: "Fist" },
  { en: "Water",     ur: "پانی",       hi: "पानी",         emoji: "💧", hands: 1, how: "Three fingers up" },
  { en: "Food",      ur: "کھانا",      hi: "खाना",         emoji: "🍽️", hands: 1, how: "Fingertips pinched together" },
  { en: "Washroom",  ur: "واش روم",    hi: "वॉशरूम",       emoji: "🚻", hands: 1, how: "Pinky up" },
  { en: "Pain",      ur: "درد",        hi: "दर्द",          emoji: "🤕", hands: 1, how: "Index finger up" },
  { en: "Doctor",    ur: "ڈاکٹر",      hi: "डॉक्टर",        emoji: "🩺", hands: 1, how: "C shape" },
  { en: "Call me",   ur: "مجھے کال کرو", hi: "मुझे कॉल करो",  emoji: "🤙", hands: 1, how: "Thumb and pinky out" },
  { en: "Good",      ur: "اچھا",       hi: "अच्छा",        emoji: "👌", hands: 1, how: "OK circle" },
  { en: "Wait",      ur: "رکو",        hi: "रुको",         emoji: "✌️", hands: 1, how: "V shape" },
  { en: "Love",      ur: "پیار",       hi: "प्यार",         emoji: "🤟", hands: 1, how: "Thumb, index and pinky out" },
  { en: "Me",        ur: "مجھے",       hi: "मुझे",         emoji: "🙋", hands: 1, how: "Flat hand on chest, fingers sideways" },
  { en: "You",       ur: "آپ",         hi: "आप",          emoji: "🫵", hands: 1, how: "Index finger pointing sideways" },
  { en: "Want",      ur: "چاہیے",      hi: "चाहिए",        emoji: "🫴", hands: 1, how: "Claw: all fingers bent and spread" },

  // ---- Two-hand signs ----
  { en: "Stop",      ur: "بس",         hi: "बस",          emoji: "🛑", hands: 2, how: "Both palms facing camera, hands apart" },
  { en: "Please",    ur: "مہربانی",     hi: "मेहरबानी",     emoji: "🤲", hands: 2, how: "Palms together at chest (small gap)" },
  { en: "Home",      ur: "گھر",        hi: "घर",          emoji: "🏠", hands: 2, how: "Fingertips touching like a roof" },
  { en: "Medicine",  ur: "دوائی",      hi: "दवाई",         emoji: "💊", hands: 2, how: "Middle fingertip on the other palm" },
  { en: "Where",     ur: "کہاں",       hi: "कहाँ",         emoji: "🤷", hands: 2, how: "Both palms up, hands apart" },
  { en: "Time",      ur: "وقت",        hi: "वक़्त",         emoji: "⏰", hands: 2, how: "Index finger touching the other wrist" },
];

// ----- 2. GET PAGE ELEMENTS -----
const video            = document.getElementById("video");
const overlay          = document.getElementById("overlay");
const ctx              = overlay.getContext("2d");
const camStatus        = document.getElementById("camStatus");
const signList         = document.getElementById("signList");
const predictionEl     = document.getElementById("prediction");
const confidenceEl     = document.getElementById("confidence");
const recordStatus     = document.getElementById("recordStatus");
const exportBtn        = document.getElementById("exportBtn");
const importBtn        = document.getElementById("importBtn");
const importFile       = document.getElementById("importFile");
const clearDataBtn     = document.getElementById("clearDataBtn");
const holdFill         = document.getElementById("holdFill");
const sentenceEnEl     = document.getElementById("sentenceEn");
const sentenceUrEl     = document.getElementById("sentenceUr");
const speakBtn         = document.getElementById("speakBtn");
const undoBtn          = document.getElementById("undoBtn");
const clearSentenceBtn = document.getElementById("clearSentenceBtn");
const voiceSelect      = document.getElementById("voiceSelect");
const voiceInfo        = document.getElementById("voiceInfo");
const textInput        = document.getElementById("textInput");
const showSignBtn      = document.getElementById("showSignBtn");
const micBtn           = document.getElementById("micBtn");
const micLang          = document.getElementById("micLang");
const matchInfo        = document.getElementById("matchInfo");
const signCanvas       = document.getElementById("signCanvas");
const sctx             = signCanvas.getContext("2d");
const signWordEl       = document.getElementById("signWord");

// Find the full sign info from its English name
function getSign(name) {
  return SIGNS.find((s) => s.en === name);
}

// ----- 3. SHOW THE SIGN LIST (count + Record + delete) -----
function renderSignList() {
  signList.innerHTML = "";
  for (const sign of SIGNS) {
    const count = samples[sign.en] ? samples[sign.en].length : 0;
    const doneClass = count >= SAMPLES_PER_SIGN ? "done" : "";
    const badge = sign.hands === 2 ? `<span class="hands-badge">2 hands</span>` : "";

    const li = document.createElement("li");
    li.title = sign.how;                     // hover to see how to make the sign
    li.innerHTML = `
      <span>${sign.emoji} ${sign.en}${badge} <span class="urdu">${sign.ur}</span></span>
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
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false
    });
    video.srcObject = stream;

    // WAIT here until the video knows its size
    await new Promise((resolve) => {
      video.onloadedmetadata = resolve;
    });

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
let latestHands = null;        // list of hands in this frame (1 or 2), or null
let lastVideoTime = -1;

// Load the hand model (up to 2 hands). Try the GPU first; if that fails, use the CPU.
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
      numHands: 2
    });
  } catch (err) {
    console.warn("GPU failed, using CPU", err);
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: modelUrl, delegate: "CPU" },
      runningMode: "VIDEO",
      numHands: 2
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
const HAND_COLORS = ["#2bd4a4", "#f0b429"];   // hand 1 green, hand 2 yellow

// Draw one hand (21 points) on the camera overlay
function drawHand(points, color) {
  const w = overlay.width;
  const h = overlay.height;

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  for (const [a, b] of HAND_CONNECTIONS) {
    ctx.beginPath();
    ctx.moveTo(points[a].x * w, points[a].y * h);
    ctx.lineTo(points[b].x * w, points[b].y * h);
    ctx.stroke();
  }

  ctx.fillStyle = "#ffffff";
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ----- 6. MAIN LOOP -----
function predictLoop() {
  if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;

    const result = handLandmarker.detectForVideo(video, performance.now());
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    if (result.landmarks && result.landmarks.length > 0) {
      latestHands = result.landmarks;          // 1 or 2 hands
      latestHands.forEach((hand, i) => drawHand(hand, HAND_COLORS[i]));
    } else {
      latestHands = null;
    }

    camStatus.textContent = `Tracking ✔ | hands: ${latestHands ? latestHands.length : 0}`;

    handleRecording(latestHands);   // saves a sample if recording
    showPrediction(latestHands);    // k-NN
    updateHold();                   // hold-to-confirm → sentence
  }
  requestAnimationFrame(predictLoop);
}

// ----- 7. NORMALISATION + FEATURES -----
// Hand size = distance from wrist (0) to middle knuckle (9)
function handSize(points) {
  return Math.hypot(
    points[9].x - points[0].x,
    points[9].y - points[0].y,
    points[9].z - points[0].z
  ) || 1;
}

// One hand → 63 numbers: wrist at (0,0,0), divided by hand size.
// We do NOT remove rotation, so thumbs up and thumbs down stay different.
function normaliseLandmarks(points) {
  const wrist = points[0];
  const size = handSize(points);
  const out = [];
  for (const p of points) {
    out.push((p.x - wrist.x) / size);
    out.push((p.y - wrist.y) / size);
    out.push((p.z - wrist.z) / size);
  }
  return out;
}

// All hands in the frame → one list of numbers
//   1 hand  → 63 numbers
//   2 hands → 63 (hand A) + 63 (hand B) + 3 (where B is compared to A) = 129 numbers
function makeFeatures(hands) {
  if (hands.length === 1) return normaliseLandmarks(hands[0]);

  // Sort left-to-right on screen, so the order is always the same
  const [a, b] = [...hands].sort((h1, h2) => h1[0].x - h2[0].x);
  const size = handSize(a);
  return [
    ...normaliseLandmarks(a),
    ...normaliseLandmarks(b),
    (b[0].x - a[0].x) / size,
    (b[0].y - a[0].y) / size,
    (b[0].z - a[0].z) / size
  ];
}

// ----- 8. TRAINING DATA (record / save / load) -----
const SAMPLES_PER_SIGN = 30;
const STORAGE_KEY = "ishara_samples";
let samples = {};          // { "Hello": [ [63 numbers], ... ], "Stop": [ [129 numbers], ... ] }
let recordingSign = null;
let lastRecordTime = 0;
let recordTarget = 0;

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

// Record button: ADDS 30 more samples
function startRecording(signName) {
  if (recordingSign) return;
  if (!samples[signName]) samples[signName] = [];
  recordTarget = samples[signName].length + SAMPLES_PER_SIGN;
  recordStatus.textContent = `Get ready: ${signName} (${getSign(signName).how})...`;
  setTimeout(() => {
    recordingSign = signName;
  }, 1000);
}

// Every frame: save one sample every 100 ms while recording
function handleRecording(hands) {
  if (!recordingSign || !hands) return;

  // The sign needs exactly 1 or exactly 2 hands
  const needed = getSign(recordingSign).hands;
  if (hands.length !== needed) {
    recordStatus.textContent = `Show ${needed} hand${needed === 2 ? "s" : ""} for ${recordingSign}...`;
    return;
  }

  const now = performance.now();
  if (now - lastRecordTime < 100) return;
  lastRecordTime = now;

  samples[recordingSign].push(makeFeatures(hands));
  const n = samples[recordingSign].length;
  recordStatus.textContent = `Recording ${recordingSign}: ${n}/${recordTarget}`;

  if (n >= recordTarget) {
    recordStatus.textContent = `Saved ${recordingSign} ✔ (${n} samples)`;
    recordingSign = null;
    saveSamples();
    renderSignList();
  }
}

// ----- 9. k-NN RECOGNITION -----
const K = 5;
const MAX_DISTANCE = 1.2;    // one-hand limit (tune this!)
const MAX_DISTANCE_2 = 2.0;  // two-hand limit, bigger because there are more numbers (tune this!)
let currentSign = null;
let currentConfidence = 0;

function distance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

// k-NN on one list of numbers. Only compares with samples of the same length
// (63 = one-hand signs, 129 = two-hand signs)
function classifyFeatures(input) {
  const all = [];
  for (const signName in samples) {
    for (const sample of samples[signName]) {
      if (sample.length === input.length) {
        all.push({ sign: signName, dist: distance(input, sample) });
      }
    }
  }
  if (all.length === 0) return null;

  all.sort((a, b) => a.dist - b.dist);
  const nearest = all.slice(0, K);

  const votes = {};
  for (const n of nearest) votes[n.sign] = (votes[n.sign] || 0) + 1;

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
    confidence: bestVotes / nearest.length,
    distance: nearest[0].dist,
    twoHands: input.length > 63
  };
}

// Decide which sign is shown
function classify(hands) {
  if (hands.length === 2) {
    // 1. Try the two-hand signs first
    const two = classifyFeatures(makeFeatures(hands));
    if (two && two.distance <= MAX_DISTANCE_2) return two;

    // 2. Not a two-hand sign: maybe one hand is just resting in view,
    //    so try each hand alone against the one-hand signs
    let best = null;
    for (const hand of hands) {
      const one = classifyFeatures(normaliseLandmarks(hand));
      if (one && (!best || one.distance < best.distance)) best = one;
    }
    return best || two;
  }
  return classifyFeatures(normaliseLandmarks(hands[0]));
}

// Show the result in the "Detected sign" card
function showPrediction(hands) {
  currentSign = null;
  currentConfidence = 0;

  if (!hands) {
    predictionEl.textContent = "-";
    confidenceEl.textContent = "No hand";
    return;
  }
  if (recordingSign) {
    predictionEl.textContent = "⏺";
    confidenceEl.textContent = "Recording...";
    return;
  }

  const result = classify(hands);
  if (!result) {
    predictionEl.textContent = "-";
    confidenceEl.textContent = "Record some signs first";
    return;
  }

  const limit = result.twoHands ? MAX_DISTANCE_2 : MAX_DISTANCE;
  if (result.distance > limit) {
    predictionEl.textContent = "?";
    confidenceEl.textContent = `Unknown sign (distance ${result.distance.toFixed(2)})`;
    return;
  }

  currentSign = result.sign;
  currentConfidence = result.confidence;

  const info = getSign(result.sign);
  const emoji = info ? info.emoji : "";
  const urdu = info ? info.ur : "";
  predictionEl.innerHTML = `${emoji} ${result.sign} <span class="urdu">${urdu}</span>`;
  confidenceEl.textContent =
    `Confidence: ${Math.round(result.confidence * 100)}% (distance ${result.distance.toFixed(2)})` +
    (result.twoHands ? " · 2 hands" : "");
}

// ----- 10. EXPORT / IMPORT / CLEAR -----
exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(samples)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "signs.json";
  link.click();
});

importBtn.addEventListener("click", () => importFile.click());

importFile.addEventListener("change", async () => {
  const file = importFile.files[0];
  if (!file) return;
  try {
    samples = JSON.parse(await file.text());
    saveSamples();
    renderSignList();
    drawSignHand(getNeutralHand());
    recordStatus.textContent = "Imported ✔";
  } catch (err) {
    recordStatus.textContent = "That file is not valid JSON";
  }
  importFile.value = "";
});

clearDataBtn.addEventListener("click", () => {
  if (!confirm("Delete ALL recorded samples?")) return;
  samples = {};
  saveSamples();
  renderSignList();
  recordStatus.textContent = "All samples deleted";
});

// ----- 11. HOLD-TO-CONFIRM + SENTENCE -----
const HOLD_TIME = 1000;       // hold a sign for 1 second...
const MIN_CONFIDENCE = 0.8;   // ...at 80% confidence or more

let holdSign = null;
let holdStart = 0;
let lockedSign = null;        // the sign just added (so it isn't added again and again)
let sentence = [];            // e.g. ["Me", "Water", "Want"]

function updateHold() {
  // 1. Different sign shown, or hands removed → unlock
  if (currentSign && currentSign !== lockedSign) lockedSign = null;
  if (!latestHands) lockedSign = null;

  // 2. No sign, not confident, or just added → empty bar
  if (!currentSign || currentConfidence < MIN_CONFIDENCE || lockedSign) {
    holdSign = null;
    holdFill.style.width = "0%";
    return;
  }

  // 3. New sign → start the timer
  if (currentSign !== holdSign) {
    holdSign = currentSign;
    holdStart = performance.now();
  }

  // 4. Fill the bar
  const progress = Math.min((performance.now() - holdStart) / HOLD_TIME, 1);
  holdFill.style.width = progress * 100 + "%";

  // 5. Held long enough → add to sentence and lock
  if (progress >= 1) {
    sentence.push(currentSign);
    lockedSign = currentSign;
    holdSign = null;
    renderSentence();
  }
}

function renderSentence() {
  if (sentence.length === 0) {
    sentenceEnEl.textContent = "...";
    sentenceUrEl.textContent = "...";
    return;
  }
  sentenceEnEl.textContent = sentence.join(" ");
  sentenceUrEl.textContent = sentence.map((w) => getSign(w).ur).join(" ");
}

undoBtn.addEventListener("click", () => {
  sentence.pop();
  renderSentence();
});

clearSentenceBtn.addEventListener("click", () => {
  sentence = [];
  renderSentence();
});

// ----- 12. SPEECH OUTPUT (Web Speech API) -----
let voices = [];

function findHindiVoice() {
  return voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
}

function loadVoices() {
  voices = speechSynthesis.getVoices();
  const hi = findHindiVoice();
  voiceInfo.textContent = hi
    ? `Urdu is spoken with the Hindi voice: ${hi.name}`
    : "No Hindi voice found. Urdu will use the default voice.";
}
speechSynthesis.onvoiceschanged = loadVoices;
loadVoices();

function speak(text, lang) {
  speechSynthesis.cancel();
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
  utter.rate = 0.9;
  speechSynthesis.speak(utter);
}

speakBtn.addEventListener("click", () => {
  if (sentence.length === 0) return;
  if (voiceSelect.value === "ur") {
    speak(sentence.map((w) => getSign(w).hi).join(" "), "ur");
  } else {
    speak(sentence.join(" "), "en");
  }
});

// ----- 13. TEXT → SIGN: KEYWORD MATCHING (not AI) -----
// Words that point to each sign. Add more any time.
const KEYWORDS = {
  "Hello":     ["hello", "hi", "salam", "assalam", "assalamualaikum", "سلام", "السلام"],
  "Thank you": ["thank you", "thanks", "shukriya", "شکریہ"],
  "Yes":       ["yes", "haan", "han", "ہاں", "جی"],
  "No":        ["no", "nahi", "nahin", "نہیں"],
  "Help":      ["help", "madad", "مدد", "بچاؤ"],
  "Water":     ["water", "thirsty", "drink", "pani", "paani", "پانی", "پیاس"],
  "Food":      ["food", "hungry", "eat", "khana", "کھانا", "بھوک"],
  "Washroom":  ["washroom", "toilet", "bathroom", "restroom", "واش روم", "باتھ روم", "ٹوائلٹ"],
  "Pain":      ["pain", "hurt", "hurts", "dard", "درد", "تکلیف"],
  "Doctor":    ["doctor", "ڈاکٹر"],
  "Call me":   ["call me", "call", "phone", "کال", "فون"],
  "Good":      ["good", "ok", "okay", "fine", "acha", "achha", "اچھا", "ٹھیک"],
  "Wait":      ["wait", "ruko", "رکو", "انتظار"],
  "Love":      ["love", "pyar", "پیار", "محبت"],
  "Me":        ["i", "me", "my", "mujhe", "main", "mera", "مجھے", "میں", "میرا"],
  "You":       ["you", "your", "aap", "tum", "آپ", "تم"],
  "Want":      ["want", "need", "chahiye", "چاہیے", "چاہتا", "چاہتی"],
  "Stop":      ["stop", "bas", "بس", "بند"],
  "Please":    ["please", "plz", "meharbani", "مہربانی", "براہ کرم"],
  "Home":      ["home", "house", "ghar", "گھر"],
  "Medicine":  ["medicine", "tablet", "dawai", "dawa", "دوائی", "دوا"],
  "Where":     ["where", "kahan", "کہاں", "کدھر"],
  "Time":      ["time", "waqt", "وقت"],
};

// Find sign names in a sentence, in the order they appear
function textToSigns(text) {
  const clean = " " + text.toLowerCase().replace(/[.,!?؟،۔'"]/g, " ") + " ";
  const found = [];
  for (const signName in KEYWORDS) {
    for (const word of KEYWORDS[signName]) {
      const pos = clean.indexOf(" " + word + " ");
      if (pos !== -1) {
        found.push({ sign: signName, pos: pos });
        break;
      }
    }
  }
  found.sort((a, b) => a.pos - b.pos);
  return found.map((f) => f.sign);
}

// ----- 14. ANIMATED SIGN HAND -----
const ASPECT = 640 / 480;   // camera x and y have different scales, this fixes the shape
let playing = false;

// Average of all recorded samples for one sign, or null
function averageSample(name) {
  const list = samples[name];
  if (!list || list.length === 0) return null;
  const len = list[0].length;            // 63 or 129
  const avg = new Array(len).fill(0);
  for (const s of list) {
    for (let i = 0; i < len; i++) avg[i] += s[i] / list.length;
  }
  return avg;
}

// Neutral open hand = the average "Hello" sample
function getNeutralHand() {
  return averageSample("Hello");
}

// Draw 1 or 2 hands (63 or 129 numbers) in the middle of the sign canvas
function drawSignHand(flat) {
  const w = signCanvas.width;
  const h = signCanvas.height;
  sctx.clearRect(0, 0, w, h);
  if (!flat) {
    sctx.fillStyle = "#a0a6b0";
    sctx.font = "16px Arial";
    sctx.fillText("Record the Hello sign to see the hand", 60, h / 2);
    return;
  }

  const twoHands = flat.length > 63;
  const scale = h * (twoHands ? 0.12 : 0.2);

  // 1. Numbers → points. Hand B is moved by the 3 "where is B" numbers.
  const pts = [];
  for (let i = 0; i < 21; i++) pts.push({ x: flat[i * 3], y: flat[i * 3 + 1] });
  if (twoHands) {
    const rx = flat[126], ry = flat[127];
    for (let i = 0; i < 21; i++) {
      pts.push({ x: flat[63 + i * 3] + rx, y: flat[63 + i * 3 + 1] + ry });
    }
  }

  // 2. Scale to pixels (x flipped so it looks like a mirror)
  for (const p of pts) {
    p.x = -p.x * ASPECT * scale;
    p.y = p.y * scale;
  }

  // 3. Centre the drawing on the canvas
  let mx = 0, my = 0;
  for (const p of pts) { mx += p.x / pts.length; my += p.y / pts.length; }
  for (const p of pts) { p.x += w / 2 - mx; p.y += h / 2 - my; }

  // 4. Lines for each hand
  sctx.lineWidth = 6;
  sctx.lineCap = "round";
  const handCount = pts.length / 21;
  for (let hIdx = 0; hIdx < handCount; hIdx++) {
    const off = hIdx * 21;
    sctx.strokeStyle = HAND_COLORS[hIdx];
    for (const [a, b] of HAND_CONNECTIONS) {
      sctx.beginPath();
      sctx.moveTo(pts[off + a].x, pts[off + a].y);
      sctx.lineTo(pts[off + b].x, pts[off + b].y);
      sctx.stroke();
    }
  }

  // 5. Dots
  sctx.fillStyle = "#ffffff";
  for (const p of pts) {
    sctx.beginPath();
    sctx.arc(p.x, p.y, twoHands ? 5 : 7, 0, Math.PI * 2);
    sctx.fill();
  }
}

// Mix two hands: t=0 → a, t=1 → b
function mixHands(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t);
}

// Smoothly move from one hand shape to another
function animateHand(from, to, ms) {
  return new Promise((resolve) => {
    const start = performance.now();
    function step(now) {
      const t = Math.min((now - start) / ms, 1);
      const smooth = t * t * (3 - 2 * t);   // ease in-out
      drawSignHand(mixHands(from, to, smooth));
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Play a list of signs one after another
async function playSigns(names) {
  if (playing) return;
  playing = true;

  for (const name of names) {
    const info = getSign(name);
    signWordEl.innerHTML = `${info.emoji} ${info.en} <span class="urdu">${info.ur}</span>`;

    const target = averageSample(name);
    let neutral = getNeutralHand();

    // For a two-hand sign, the neutral pose is two open hands in the same places
    if (target && neutral && target.length > 63) {
      neutral = [...neutral, ...neutral, target[126], target[127], target[128]];
    }
    if (!neutral || (target && neutral.length !== target.length)) neutral = target;

    if (target) {
      await animateHand(neutral, target, 600);   // open → sign
      await wait(1000);                          // hold
      await animateHand(target, neutral, 400);   // back to open
    } else {
      drawSignHand(null);
      signWordEl.innerHTML += " <span class='muted'>(not recorded yet)</span>";
      await wait(1500);
    }
  }

  signWordEl.textContent = "Done ✔";
  drawSignHand(getNeutralHand());
  playing = false;
}

function translateText() {
  const text = textInput.value.trim();
  if (!text) return;
  const signs = textToSigns(text);
  if (signs.length === 0) {
    matchInfo.textContent = "No matching sign words found. Try: water, help, doctor, پانی...";
    return;
  }
  matchInfo.textContent = "Keyword match (not AI): " + signs.join(" → ");
  playSigns(signs);
}

showSignBtn.addEventListener("click", translateText);
textInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") translateText();
});

// ----- 15. SPEECH INPUT (Chrome speech recognition) -----
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

micBtn.addEventListener("click", () => {
  if (!SpeechRec) {
    matchInfo.textContent = "Speech input is not supported in this browser. Please type instead.";
    return;
  }
  const rec = new SpeechRec();
  rec.lang = micLang.value;
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  micBtn.textContent = "🎙 Listening...";

  rec.onresult = (e) => {
    const heard = e.results[0][0].transcript;
    textInput.value = heard;
    translateText();
  };
  rec.onerror = (e) => {
    matchInfo.textContent = "Mic error: " + e.error + " (you can type instead)";
  };
  rec.onend = () => {
    micBtn.textContent = "🎤 Speak";
  };

  rec.start();
});

// ----- 16. RUN ON PAGE LOAD -----
async function main() {
  await loadSamples();
  renderSignList();
  drawSignHand(getNeutralHand());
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