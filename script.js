// ============================================================
//  QUYON AI — Ramazon's Bunny Assistant
// ============================================================

// ElevenLabs API key — shu yerga yozing, ekranda ko'rinmaydi     

console.log("Script yuklandi");
// ---- DOM ----
const bunnyEl   = document.getElementById("bunny");
const rippleEl  = document.getElementById("ripple");
const bubbleEl  = document.getElementById("bubble");
const bubbleText= document.getElementById("bubble-text");

// ---- STATE ----
let isListening = false;
let isPlaying   = false;
let recognition = null;
let currentAudio= null;

// ============================================================
//  INIT — sahifa yuklangach darhol eshita boshlaydi
// ============================================================
window.addEventListener("DOMContentLoaded", () => {
  createStars();
  startContinuousListening();
});

// ============================================================
//  CONTINUOUS LISTENING — tugmasisiz, doim yoqiq
// ============================================================
function startContinuousListening() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showBubble("Chrome yoki Edge ishlatib ko'ring 🐰");
    return;
  }

  recognition = new SR();
  recognition.continuous     = false;
  recognition.interimResults = false;
  recognition.lang = "uz-UZ";

  recognition.onstart = () => {
    isListening = true;
    setBunnyState("listening");
  };

  recognition.onresult = async (e) => {
    const said = e.results[0][0].transcript.trim();
    if (!said) { restartListening(); return; }

    setBunnyState("thinking");
    showBubble(said);

    const reply = await askClaude(said);
    showBubble(reply);
    await speak(reply);
    // ovoz tugagach qayta eshitishga o'tadi (onSpeakEnd ichida)
  };

  recognition.onerror = (e) => {
    // "no-speech" — odatiy, shunchaki qayta boshlash

    isListening = false;
    if (e.error !== "no-speech" && e.error !== "aborted") {
      showBubble("Mikrofon ruxsatini bering 🐰");
    }
    if (!isPlaying) setTimeout(restartListening, 800);
  };

  recognition.onend = () => {
    isListening = false;
    if (!isPlaying) setTimeout(restartListening, 400);
  };

  recognition.start();
}

function restartListening() {
  if (isListening || isPlaying) return;
  try { recognition.start(); } catch(e) {}
}

// ============================================================
//  BUNNY STATES
// ============================================================
function setBunnyState(state) {
  bunnyEl.classList.remove("listening", "talking");
  rippleEl.classList.remove("active");

  document.getElementById("mouth-idle").classList.remove("hidden");
  document.getElementById("mouth-talk").classList.add("hidden");

  if (state === "listening") {
    bunnyEl.classList.add("listening");
    rippleEl.classList.add("active");
  } else if (state === "talking") {
    bunnyEl.classList.add("talking");
    document.getElementById("mouth-idle").classList.add("hidden");
    document.getElementById("mouth-talk").classList.remove("hidden");
  }
  // thinking = idle animation (float)
}

// ============================================================
//  SPEECH BUBBLE
// ============================================================
function showBubble(text) {
  bubbleEl.classList.remove("hidden");
  // restart animation
  bubbleEl.style.animation = "none";
  void bubbleEl.offsetWidth;
  bubbleEl.style.animation = "";
  bubbleText.textContent = text;
}

function hideBubble() {
  bubbleEl.classList.add("hidden");
}

// ============================================================
//  CLAUDE API
// ============================================================


const API_BASE_URL = "https://quyon-ai.onrender.com";

async function askClaude(userMessage) {
  const res = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: userMessage
    })
  });

  const data = await res.json();

  return data.reply;   // Faqat reply matnini qaytaradi
}

// ============================================================
//  TEXT TO SPEECH
// ============================================================
async function speak(text) {
  isPlaying = true;
  setBunnyState("talking");

  try {
    const res = await fetch(`${API_BASE_URL}/api/tts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text })
    });

    try {
      recognition.stop();
    } catch (e) {}

    if (!res.ok) {
      throw new Error("TTS server error");
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);

    currentAudio = new Audio(url);
    currentAudio.play();

    currentAudio.onended = () => {
      URL.revokeObjectURL(url);
      restartListening();
      onSpeakEnd();
    };

  } catch (err) {
    console.log("ElevenLabs ishlamadi, browser ovoziga o'tildi.");
    fallbackSpeak(text);
  }
}

function fallbackSpeak(text) {
  speechSynthesis.cancel();
  const utter   = new SpeechSynthesisUtterance(text);
  utter.rate    = 1.0;
  utter.pitch   = 1.15;
  utter.onend   = onSpeakEnd;
  utter.onerror = onSpeakEnd;
  speechSynthesis.speak(utter);
}

function onSpeakEnd() {
  isPlaying    = false;
  currentAudio = null;
  setBunnyState("idle");
  setTimeout(hideBubble, 2200);
  setTimeout(restartListening, 300);
}

// ============================================================
//  STARS
// ============================================================
function createStars() {
  const container = document.getElementById("stars");
  for (let i = 0; i < 100; i++) {
    const s    = document.createElement("div");
    s.className = "star";
    const size  = Math.random() * 2.4 + 0.4;
    s.style.cssText = `
      left:${Math.random()*100}%;
      top:${Math.random()*100}%;
      width:${size}px; height:${size}px;
      --d:${(Math.random()*3+2).toFixed(1)}s;
      --dl:${(Math.random()*5).toFixed(1)}s;
    `;
    container.appendChild(s);
  }
}

// Voices preload
if ('speechSynthesis' in window) speechSynthesis.getVoices();
