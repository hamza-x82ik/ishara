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
async function startCamera() {
  try {
    // Ask the browser for the camera (no audio needed)
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false
    });
    video.srcObject = stream;

    // When the video knows its size, make the canvas the same size
    video.addEventListener("loadedmetadata", () => {
      overlay.width  = video.videoWidth;
      overlay.height = video.videoHeight;
      camStatus.textContent = "Camera on ✔";
    });
  } catch (err) {
    console.error(err);
    camStatus.textContent = "Camera error: " + err.message;
  }
}

// ----- 5. RUN ON PAGE LOAD -----
renderSignList();
startCamera();