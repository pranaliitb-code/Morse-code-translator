/**
 * script.js
 * ---------
 * Frontend logic for the Morse Code Translator.
 *
 * Responsibilities:
 *  - Track the current conversion mode (Morse -> English / English -> Morse)
 *  - Talk to the Flask REST API via fetch()
 *  - Manage counters, errors, copy/clear/swap actions
 *  - Play Morse code as audio using the Web Audio API
 *  - Persist the light/dark theme preference in localStorage
 *  - Auto-activate a "love mode" (floating hearts + heartbeat pulse)
 *    whenever the input text contains the word "love"
 */

/* ---------------------------------------------------------------------
 * MorsePlayer: turns a Morse code string into audible beeps using the
 * Web Audio API. No external audio files are required.
 * ------------------------------------------------------------------- */
class MorsePlayer {
  constructor() {
    this.audioCtx = null;
    this.timeouts = [];
    this.isPlaying = false;
  }

  _ensureContext() {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    }
    return this.audioCtx;
  }

  _beep(duration, startTime) {
    const ctx = this._ensureContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = 600;
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    gainNode.gain.setValueAtTime(0.2, startTime);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  }

  /**
   * Play a Morse code string.
   * Dot = short beep, Dash = long beep, single space = short pause,
   * '/' = longer pause (word gap).
   */
  play(morseText, onFinished) {
    this.stop();
    const ctx = this._ensureContext();
    const unit = 0.08; // seconds — base "dot" duration
    let time = ctx.currentTime + 0.1;
    this.isPlaying = true;

    for (const symbol of morseText) {
      if (symbol === '.') {
        this._beep(unit, time);
        time += unit * 2;
      } else if (symbol === '-') {
        this._beep(unit * 3, time);
        time += unit * 4;
      } else if (symbol === '/') {
        time += unit * 5;
      } else if (symbol === ' ') {
        time += unit * 2;
      }
    }

    const totalMs = Math.max(0, (time - ctx.currentTime) * 1000);
    const timeoutId = setTimeout(() => {
      this.isPlaying = false;
      if (onFinished) {
        onFinished();
      }
    }, totalMs);
    this.timeouts.push(timeoutId);
  }

  stop() {
    this.timeouts.forEach((id) => clearTimeout(id));
    this.timeouts = [];
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
    this.isPlaying = false;
  }
}

/* ---------------------------------------------------------------------
 * Main application logic
 * ------------------------------------------------------------------- */
(function () {
  'use strict';

  const inputText = document.getElementById('input-text');
  const outputText = document.getElementById('output-text');
  const convertBtn = document.getElementById('convert-btn');
  const clearBtn = document.getElementById('clear-btn');
  const copyBtn = document.getElementById('copy-btn');
  const swapBtn = document.getElementById('swap-btn');
  const playBtn = document.getElementById('play-btn');
  const stopBtn = document.getElementById('stop-btn');
  const errorMessage = document.getElementById('error-message');
  const themeToggle = document.getElementById('theme-toggle');
  const themeToggleIcon = themeToggle.querySelector('span[aria-hidden]');
  const themeToggleText = themeToggle.querySelector('.theme-toggle-text');
  const heartsContainer = document.getElementById('hearts-container');
  const modeMorseToEnglishBtn = document.getElementById('mode-morse-to-english');
  const modeEnglishToMorseBtn = document.getElementById('mode-english-to-morse');

  const inputCharCount = document.getElementById('input-char-count');
  const inputWordCount = document.getElementById('input-word-count');
  const outputCharCount = document.getElementById('output-char-count');
  const outputWordCount = document.getElementById('output-word-count');

  const MODES = {
    MORSE_TO_ENGLISH: 'morseToEnglish',
    ENGLISH_TO_MORSE: 'englishToMorse',
  };

  const ENDPOINTS = {
    [MODES.MORSE_TO_ENGLISH]: '/api/morse-to-english',
    [MODES.ENGLISH_TO_MORSE]: '/api/english-to-morse',
  };

  // Word-boundary match so "love" triggers it but "glove" or "lovely" don't
  const LOVE_REGEX = /\blove\b/i;
  const HEART_SYMBOLS = ['💗', '💖', '❤️', '💕', '💓'];
  const HEART_SPAWN_INTERVAL_MS = 260;

  let currentMode = MODES.MORSE_TO_ENGLISH;
  const morsePlayer = new MorsePlayer();

  // ------------------------------ Helpers -------------------------------

  function countWords(text) {
    const trimmed = text.trim();
    return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
  }

  function updateCounters() {
    inputCharCount.textContent = `Characters: ${inputText.value.length}`;
    inputWordCount.textContent = `Words: ${countWords(inputText.value)}`;
    outputCharCount.textContent = `Characters: ${outputText.value.length}`;
    outputWordCount.textContent = `Words: ${countWords(outputText.value)}`;
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('visible');
  }

  function clearError() {
    errorMessage.textContent = '';
    errorMessage.classList.remove('visible');
  }

  function setMode(mode) {
    currentMode = mode;
    const isMorseToEnglish = mode === MODES.MORSE_TO_ENGLISH;

    modeMorseToEnglishBtn.classList.toggle('active', isMorseToEnglish);
    modeMorseToEnglishBtn.setAttribute('aria-pressed', String(isMorseToEnglish));
    modeEnglishToMorseBtn.classList.toggle('active', !isMorseToEnglish);
    modeEnglishToMorseBtn.setAttribute('aria-pressed', String(!isMorseToEnglish));

    inputText.placeholder = isMorseToEnglish
      ? 'Type Morse code here, e.g. .... .. / - .... . .-. .'
      : 'Type English text here...';

    updatePlayButtonState();
  }

  function isLikelyMorse(text) {
    const trimmed = text.trim();
    return trimmed !== '' && /^[.\-/\s]+$/.test(trimmed);
  }

  function getMorseSource() {
    return currentMode === MODES.MORSE_TO_ENGLISH ? inputText.value : outputText.value;
  }

  function updatePlayButtonState() {
    const canPlay = isLikelyMorse(getMorseSource()) && !morsePlayer.isPlaying;
    playBtn.disabled = !canPlay;
    stopBtn.disabled = !morsePlayer.isPlaying;
  }

  function setLoading(isLoading) {
    convertBtn.disabled = isLoading;
    convertBtn.textContent = isLoading ? 'Converting…' : 'Convert';
  }

  // --------------------------- Core actions -------------------------------

  async function handleConvert() {
    clearError();
    const text = inputText.value;

    if (text.trim() === '') {
      showError('Please enter something to convert.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(ENDPOINTS[currentMode], {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseErr) {
        throw new Error('Malformed server response');
      }

      if (!response.ok || !data.success) {
        showError(data.error || 'Something went wrong while converting.');
        outputText.value = '';
      } else {
        outputText.value = data.result;
      }
    } catch (err) {
      showError('Unable to connect to the server. Please make sure the Flask backend is running.');
      outputText.value = '';
    } finally {
      setLoading(false);
      updateCounters();
      updatePlayButtonState();
    }
  }

  function handleClear() {
    inputText.value = '';
    outputText.value = '';
    clearError();
    morsePlayer.stop();
    updateCounters();
    updatePlayButtonState();
    checkLoveMode();
    inputText.focus();
  }

  async function handleCopy() {
    if (!outputText.value) {
      return;
    }
    try {
      await navigator.clipboard.writeText(outputText.value);
      const originalLabel = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = originalLabel;
      }, 1500);
    } catch (err) {
      showError('Could not copy to clipboard. Please copy the text manually.');
    }
  }

  function handleSwap() {
    const newInput = outputText.value;
    inputText.value = newInput;
    outputText.value = '';
    clearError();
    setMode(
      currentMode === MODES.MORSE_TO_ENGLISH
        ? MODES.ENGLISH_TO_MORSE
        : MODES.MORSE_TO_ENGLISH
    );
    updateCounters();
    updatePlayButtonState();
    checkLoveMode();
  }

  function handlePlay() {
    const source = getMorseSource();
    if (!isLikelyMorse(source)) {
      return;
    }
    playBtn.disabled = true;
    stopBtn.disabled = false;
    morsePlayer.play(source.trim(), () => {
      updatePlayButtonState();
    });
  }

  function handleStop() {
    morsePlayer.stop();
    updatePlayButtonState();
  }

  // ------------------------------- Theme -----------------------------------
  //
  // There are three visual themes: 'light', 'dark', and 'love'. Only
  // 'light'/'dark' are user-selectable (via the toggle button) and
  // persisted to localStorage as the "manual" preference. 'love' is an
  // easter egg: it activates automatically whenever the input text
  // contains the word "love", temporarily overriding the manual choice,
  // and reverts to it as soon as "love" is no longer in the input.

  let manualTheme = 'light';
  let loveModeActive = false;
  let heartSpawnTimer = null;

  function updateThemeToggleLabel(appliedTheme) {
    if (appliedTheme === 'love') {
      themeToggleIcon.textContent = '💗';
      themeToggleText.textContent = 'Love Mode';
    } else if (appliedTheme === 'dark') {
      themeToggleIcon.textContent = '☀️';
      themeToggleText.textContent = 'Light Mode';
    } else {
      themeToggleIcon.textContent = '🌙';
      themeToggleText.textContent = 'Dark Mode';
    }
    themeToggle.setAttribute('aria-pressed', String(appliedTheme !== 'light'));
  }

  function applyVisualTheme(theme) {
    if (theme === 'light') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
    updateThemeToggleLabel(theme);
  }

  function initTheme() {
    const savedTheme = localStorage.getItem('morse-translator-theme');
    manualTheme = savedTheme === 'dark' ? 'dark' : 'light';
    applyVisualTheme(manualTheme);
  }

  function toggleTheme() {
    manualTheme = manualTheme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('morse-translator-theme', manualTheme);
    // If love mode currently has visual priority, the manual choice still
    // takes effect the moment love mode ends.
    if (!loveModeActive) {
      applyVisualTheme(manualTheme);
    }
  }

  // ---------------------------- Love mode -----------------------------------

  function spawnHeart() {
    const heart = document.createElement('span');
    heart.className = 'floating-heart';
    heart.textContent = HEART_SYMBOLS[Math.floor(Math.random() * HEART_SYMBOLS.length)];
    heart.style.left = `${Math.random() * 100}%`;
    heart.style.setProperty('--drift', `${Math.random() * 80 - 40}px`);
    heart.style.fontSize = `${1 + Math.random() * 1.3}rem`;
    heart.style.animationDuration = `${3.5 + Math.random() * 2.5}s`;
    heart.addEventListener('animationend', () => heart.remove());
    heartsContainer.appendChild(heart);
  }

  function startHeartRain() {
    if (heartSpawnTimer) {
      return;
    }
    spawnHeart();
    heartSpawnTimer = setInterval(spawnHeart, HEART_SPAWN_INTERVAL_MS);
  }

  function stopHeartRain() {
    if (heartSpawnTimer) {
      clearInterval(heartSpawnTimer);
      heartSpawnTimer = null;
    }
    heartsContainer.innerHTML = '';
  }

  function checkLoveMode() {
    const shouldActivate = LOVE_REGEX.test(inputText.value);

    if (shouldActivate && !loveModeActive) {
      loveModeActive = true;
      applyVisualTheme('love');
      startHeartRain();
    } else if (!shouldActivate && loveModeActive) {
      loveModeActive = false;
      stopHeartRain();
      applyVisualTheme(manualTheme);
    }
  }

  // ---------------------------- Event wiring --------------------------------

  modeMorseToEnglishBtn.addEventListener('click', () => setMode(MODES.MORSE_TO_ENGLISH));
  modeEnglishToMorseBtn.addEventListener('click', () => setMode(MODES.ENGLISH_TO_MORSE));

  convertBtn.addEventListener('click', handleConvert);
  clearBtn.addEventListener('click', handleClear);
  copyBtn.addEventListener('click', handleCopy);
  swapBtn.addEventListener('click', handleSwap);
  playBtn.addEventListener('click', handlePlay);
  stopBtn.addEventListener('click', handleStop);
  themeToggle.addEventListener('click', toggleTheme);

  inputText.addEventListener('input', () => {
    updateCounters();
    updatePlayButtonState();
    checkLoveMode();
  });

  inputText.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      handleConvert();
    }
  });

  // -------------------------------- Init -------------------------------------

  initTheme();
  setMode(MODES.MORSE_TO_ENGLISH);
  updateCounters();
  updatePlayButtonState();
  checkLoveMode();
})();
