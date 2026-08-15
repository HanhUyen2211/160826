(function () {
  "use strict";

  const content = window.LETTER_CONTENT || {};
  const experience = document.getElementById("experience");
  const openButton = document.getElementById("openLetter");
  const closeButton = document.getElementById("closeLetter");
  const soundButton = document.getElementById("soundToggle");
  const letterLayer = document.getElementById("letterLayer");
  const letter = document.getElementById("letter");
  const statusMessage = document.getElementById("statusMessage");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const musicConfig = content.music || {};
  const configuredVolume = Number(musicConfig.volume);
  const musicVolume = Number.isFinite(configuredVolume)
    ? Math.min(1, Math.max(0, configuredVolume))
    : 0.22;

  let state = "closed";
  let soundMuted = false;
  let animationTimer;
  let audioContext;
  let backgroundMusic;
  let ambientBus;
  let ambientTimer;
  let ambientPhrase = 0;
  let musicActive = false;

  if (musicConfig.src) {
    backgroundMusic = new Audio(musicConfig.src);
    backgroundMusic.loop = true;
    backgroundMusic.preload = "metadata";
    backgroundMusic.volume = musicVolume;
  }

  function setText(selector, value) {
    document.querySelectorAll(selector).forEach((element) => {
      element.textContent = value || "";
      element.hidden = !value;
    });
  }

  function renderContent() {
    document.title = content.pageTitle || "Một lá thư dành cho bạn";
    setText('[data-letter="recipient"]', content.recipient || "Bạn");
    setText('[data-letter="place"]', content.place);
    setText('[data-letter="date"]', content.date);
    setText('[data-letter="greeting"]', content.greeting || "Gửi bạn,");
    setText('[data-letter="closing"]', content.closing);
    setText('[data-letter="signature"]', content.signature);
    setText('[data-letter="postscript"]', content.postscript);

    const paragraphs = document.querySelector('[data-letter="paragraphs"]');
    paragraphs.replaceChildren();

    (content.paragraphs || [])
      .flatMap((paragraph) => paragraph.split(/\r?\n/))
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .forEach((paragraph) => {
        const node = document.createElement("p");
        node.textContent = paragraph;
        paragraphs.appendChild(node);
      });
  }

  function getAudioContext() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;

    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  }

  function scheduleAmbientPhrase() {
    if (!musicActive || !audioContext || !ambientBus) return;

    const phrases = [
      [220, 329.63, 261.63, 392],
      [196, 293.66, 246.94, 329.63]
    ];
    const notes = phrases[ambientPhrase % phrases.length];
    const startAt = audioContext.currentTime + 0.05;

    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const noteGain = audioContext.createGain();
      const noteAt = startAt + index * 1.8;
      const noteEnd = noteAt + 4.2;

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      noteGain.gain.setValueAtTime(0.0001, noteAt);
      noteGain.gain.exponentialRampToValueAtTime(0.05, noteAt + 0.8);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
      oscillator.connect(noteGain).connect(ambientBus);
      oscillator.start(noteAt);
      oscillator.stop(noteEnd + 0.1);
    });

    ambientPhrase += 1;
  }

  function startBackgroundMusic() {
    if (soundMuted || musicActive) return;

    if (backgroundMusic) {
      backgroundMusic.volume = musicVolume;
      backgroundMusic.play().then(() => {
        musicActive = true;
      }).catch(() => {});
      return;
    }

    const context = getAudioContext();
    if (!context) return;

    const filter = context.createBiquadFilter();
    ambientBus = context.createGain();
    filter.type = "lowpass";
    filter.frequency.value = 1200;
    ambientBus.gain.setValueAtTime(0.0001, context.currentTime);
    ambientBus.gain.linearRampToValueAtTime(musicVolume, context.currentTime + 1.4);
    ambientBus.connect(filter).connect(context.destination);
    musicActive = true;
    scheduleAmbientPhrase();
    ambientTimer = window.setInterval(scheduleAmbientPhrase, 7200);
  }

  function stopBackgroundMusic(reset = false) {
    musicActive = false;

    if (backgroundMusic) {
      backgroundMusic.pause();
      if (reset) backgroundMusic.currentTime = 0;
    }

    window.clearInterval(ambientTimer);
    ambientTimer = undefined;

    if (ambientBus && audioContext) {
      const now = audioContext.currentTime;
      ambientBus.gain.cancelScheduledValues(now);
      ambientBus.gain.setValueAtTime(Math.max(0.0001, ambientBus.gain.value), now);
      ambientBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
      ambientBus = undefined;
    }
  }

  function paperSound(direction) {
    if (soundMuted) return;

    const context = getAudioContext();
    if (!context) return;

    const duration = direction === "open" ? 0.82 : 0.45;
    const sampleCount = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
    const samples = buffer.getChannelData(0);

    for (let index = 0; index < sampleCount; index += 1) {
      const progress = index / sampleCount;
      const envelope = Math.sin(Math.PI * progress) * (1 - progress * 0.35);
      samples[index] = (Math.random() * 2 - 1) * envelope;
    }

    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = direction === "open" ? 1050 : 720;
    filter.Q.value = 0.7;
    gain.gain.value = direction === "open" ? 0.035 : 0.025;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
  }

  function openLetter() {
    if (state !== "closed") return;

    state = "opening";
    paperSound("open");
    startBackgroundMusic();
    experience.classList.add("is-opening");
    openButton.disabled = true;
    statusMessage.textContent = "Lá thư đang mở.";

    const duration = reduceMotion.matches ? 20 : 4100;
    animationTimer = window.setTimeout(() => {
      state = "reading";
      experience.classList.remove("is-opening");
      experience.classList.add("is-reading");
      letterLayer.setAttribute("aria-hidden", "false");
      statusMessage.textContent = "Lá thư đã mở.";
      letter.focus({ preventScroll: true });
    }, duration);
  }

  function closeLetter() {
    if (state === "closed" || state === "closing") return;

    window.clearTimeout(animationTimer);
    paperSound("close");
    stopBackgroundMusic(true);
    state = "closing";
    experience.classList.remove("is-opening", "is-reading");
    experience.classList.add("is-closing");
    letterLayer.setAttribute("aria-hidden", "true");
    statusMessage.textContent = "Lá thư đang đóng.";

    const duration = reduceMotion.matches ? 20 : 2500;
    animationTimer = window.setTimeout(() => {
      state = "closed";
      experience.classList.remove("is-closing");
      openButton.disabled = false;
      statusMessage.textContent = "Lá thư đã đóng.";
      openButton.focus({ preventScroll: true });
    }, duration);
  }

  function toggleSound() {
    soundMuted = !soundMuted;
    soundButton.setAttribute("aria-pressed", String(soundMuted));
    soundButton.setAttribute("aria-label", soundMuted ? "Bật âm thanh" : "Tắt âm thanh");
    soundButton.setAttribute("title", soundMuted ? "Bật âm thanh" : "Tắt âm thanh");

    if (soundMuted) {
      stopBackgroundMusic();
    } else {
      paperSound("close");
      if (state === "opening" || state === "reading") startBackgroundMusic();
    }
  }

  openButton.addEventListener("click", openLetter);
  closeButton.addEventListener("click", closeLetter);
  soundButton.addEventListener("click", toggleSound);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state !== "closed" && state !== "closing") closeLetter();
  });

  renderContent();
})();
