/**
 * Rock Paper Scissors — Vanilla JavaScript Game Engine
 * Modular, accessible, and dependency-free implementation.
 */
(function () {
  "use strict";

  /* ========================================================================
     Constants & Configuration
     ======================================================================== */
  const CHOICES = ["rock", "paper", "scissors"];

  const CHOICE_META = {
    rock: { label: "Rock", emoji: "✊" },
    paper: { label: "Paper", emoji: "✋" },
    scissors: { label: "Scissors", emoji: "✌️" },
  };

  // Lookup table: key beats value
  const WIN_RULES = {
    rock: "scissors",
    paper: "rock",
    scissors: "paper",
  };

  const BEST_OF_FIVE_TARGET = 3; // First to 3 round wins
  const THINK_DELAY_MS = 550;    // Computer "thinking" shake duration

  const STORAGE_KEYS = {
    HIGH_SCORE: "rps_high_score",
    TOTAL_WINS: "rps_total_wins",
    THEME: "rps_theme",
    MUTED: "rps_muted",
  };

  /* ========================================================================
     Application State
     ======================================================================== */
  const state = {
    playerScore: 0,
    computerScore: 0,
    draws: 0,
    round: 1,
    currentStreak: 0,
    highScore: 0,
    totalWins: 0,
    isBestOfFive: true,
    isMuted: false,
    isProcessing: false,
    isMatchOver: false,
    thinkTimerId: null,
  };

  /* ========================================================================
     DOM Element References
     ======================================================================== */
  const dom = {
    html: document.documentElement,
    modeToggle: document.getElementById("mode-toggle"),
    modeLabel: document.getElementById("mode-label"),
    soundToggle: document.getElementById("sound-toggle"),
    soundIcon: document.getElementById("sound-icon"),
    themeToggle: document.getElementById("theme-toggle"),
    themeIcon: document.getElementById("theme-icon"),

    roundNumber: document.getElementById("round-number"),
    roundTarget: document.getElementById("round-target"),
    highScore: document.getElementById("high-score"),
    totalWins: document.getElementById("total-wins"),

    playerScore: document.getElementById("player-score"),
    drawScore: document.getElementById("draw-score"),
    computerScore: document.getElementById("computer-score"),

    playerCard: document.getElementById("player-card"),
    computerCard: document.getElementById("computer-card"),
    playerChoiceIcon: document.getElementById("player-choice-icon"),
    playerChoiceLabel: document.getElementById("player-choice-label"),
    computerChoiceIcon: document.getElementById("computer-choice-icon"),
    computerChoiceLabel: document.getElementById("computer-choice-label"),

    resultBanner: document.getElementById("result-banner"),
    resultMessage: document.getElementById("result-message"),

    choiceButtons: document.querySelectorAll(".choice-btn"),
    matchOverPanel: document.getElementById("match-over-panel"),
    finalWinnerHeading: document.getElementById("final-winner-heading"),
    finalWinnerSummary: document.getElementById("final-winner-summary"),
    playAgainBtn: document.getElementById("play-again-btn"),
    resetBtn: document.getElementById("reset-btn"),
  };

  /* ========================================================================
     Web Audio API Synthesizer (No external audio files required)
     ======================================================================== */
  let audioCtx = null;

  /**
   * Lazily initializes and returns the shared AudioContext.
   * @returns {AudioContext|null}
   */
  function getAudioContext() {
    if (state.isMuted) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  /**
   * Plays a short synthesized tone sequence for game feedback.
   * @param {"win"|"lose"|"draw"|"matchWin"|"click"} type
   */
  function playSound(type) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    function playTone(freq, startOffset, duration, waveType, gainPeak) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = waveType;
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    }

    switch (type) {
      case "click":
        playTone(440, 0, 0.06, "sine", 0.08);
        break;
      case "win":
        playTone(523.25, 0, 0.12, "triangle", 0.14);      // C5
        playTone(659.25, 0.09, 0.18, "triangle", 0.14);   // E5
        break;
      case "lose":
        playTone(330, 0, 0.14, "sawtooth", 0.07);         // E4
        playTone(246.94, 0.12, 0.22, "sawtooth", 0.07);   // B3
        break;
      case "draw":
        playTone(440, 0, 0.1, "sine", 0.09);
        playTone(440, 0.12, 0.1, "sine", 0.09);
        break;
      case "matchWin":
        playTone(523.25, 0, 0.12, "triangle", 0.15);      // C5
        playTone(659.25, 0.1, 0.12, "triangle", 0.15);    // E5
        playTone(783.99, 0.2, 0.28, "triangle", 0.16);    // G5
        break;
      default:
        break;
    }
  }

  /* ========================================================================
     LocalStorage Persistence
     ======================================================================== */
  /**
   * Reads saved stats and user preferences from localStorage safely.
   */
  function loadPersistedData() {
    try {
      const savedHigh = parseInt(localStorage.getItem(STORAGE_KEYS.HIGH_SCORE), 10);
      const savedWins = parseInt(localStorage.getItem(STORAGE_KEYS.TOTAL_WINS), 10);
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      const savedMuted = localStorage.getItem(STORAGE_KEYS.MUTED);

      state.highScore = Number.isNaN(savedHigh) ? 0 : savedHigh;
      state.totalWins = Number.isNaN(savedWins) ? 0 : savedWins;
      state.isMuted = savedMuted === "true";

      if (savedTheme === "dark" || savedTheme === "light") {
        applyTheme(savedTheme);
      } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        applyTheme("dark");
      }
    } catch {
      // Fail gracefully if localStorage is restricted
    }
  }

  /**
   * Persists high score and total wins to localStorage.
   */
  function savePersistedStats() {
    try {
      localStorage.setItem(STORAGE_KEYS.HIGH_SCORE, String(state.highScore));
      localStorage.setItem(STORAGE_KEYS.TOTAL_WINS, String(state.totalWins));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  /* ========================================================================
     Core Game Logic Functions
     ======================================================================== */
  /**
   * Randomly selects 'rock', 'paper', or 'scissors' for the computer.
   * @returns {"rock"|"paper"|"scissors"}
   */
  function getComputerChoice() {
    const randomIndex = Math.floor(Math.random() * CHOICES.length);
    return CHOICES[randomIndex];
  }

  /**
   * Determines the round outcome from the player's perspective.
   * @param {"rock"|"paper"|"scissors"} playerChoice
   * @param {"rock"|"paper"|"scissors"} computerChoice
   * @returns {"win"|"lose"|"draw"}
   */
  function determineWinner(playerChoice, computerChoice) {
    if (playerChoice === computerChoice) {
      return "draw";
    }
    return WIN_RULES[playerChoice] === computerChoice ? "win" : "lose";
  }

  /**
   * Updates round scores, win streak, high score, and total wins.
   * @param {"win"|"lose"|"draw"} outcome
   */
  function updateScore(outcome) {
    if (outcome === "win") {
      state.playerScore += 1;
      state.currentStreak += 1;
      state.totalWins += 1;
      if (state.currentStreak > state.highScore) {
        state.highScore = state.currentStreak;
      }
      savePersistedStats();
    } else if (outcome === "lose") {
      state.computerScore += 1;
      state.currentStreak = 0;
    } else {
      state.draws += 1;
    }

    state.round += 1;
    renderScoreboard();
  }

  /**
   * Executes a single round when the player selects a move.
   * Disables buttons during the computer's "thinking" animation.
   * @param {"rock"|"paper"|"scissors"} playerChoice
   */
  function playRound(playerChoice) {
    if (state.isProcessing || state.isMatchOver) return;

    state.isProcessing = true;
    setButtonsDisabled(true);
    playSound("click");

    // Clear previous outcome highlights and start shaking animation
    clearArenaHighlights();
    dom.playerChoiceIcon.textContent = CHOICE_META[playerChoice].emoji;
    dom.playerChoiceLabel.textContent = CHOICE_META[playerChoice].label;
    dom.computerChoiceIcon.textContent = "✊";
    dom.computerChoiceLabel.textContent = "Thinking...";

    dom.playerCard.classList.add("is-shaking");
    dom.computerCard.classList.add("is-shaking");
    setResultBanner("idle", "Computer is choosing...");

    state.thinkTimerId = window.setTimeout(() => {
      dom.playerCard.classList.remove("is-shaking");
      dom.computerCard.classList.remove("is-shaking");

      const computerChoice = getComputerChoice();
      const outcome = determineWinner(playerChoice, computerChoice);

      renderRoundOutcome(playerChoice, computerChoice, outcome);
      updateScore(outcome);
      playSound(outcome);

      state.isProcessing = false;

      if (!checkMatchOver()) {
        setButtonsDisabled(false);
      }
    }, THINK_DELAY_MS);
  }

  /**
   * Checks whether Best of 5 mode has reached a winner.
   * @returns {boolean} True if the match has ended.
   */
  function checkMatchOver() {
    if (!state.isBestOfFive) return false;

    if (state.playerScore >= BEST_OF_FIVE_TARGET) {
      endMatch("player");
      return true;
    }
    if (state.computerScore >= BEST_OF_FIVE_TARGET) {
      endMatch("computer");
      return true;
    }
    return false;
  }

  /**
   * Displays the final match winner panel and locks choice buttons.
   * @param {"player"|"computer"} winner
   */
  function endMatch(winner) {
    state.isMatchOver = true;
    setButtonsDisabled(true);

    if (winner === "player") {
      dom.finalWinnerHeading.textContent = "🏆 You Won the Match!";
      playSound("matchWin");
    } else {
      dom.finalWinnerHeading.textContent = "🤖 Computer Won the Match!";
    }

    dom.finalWinnerSummary.textContent = `Final Score: You ${state.playerScore} — ${state.computerScore} Computer (${state.draws} draws)`;
    dom.matchOverPanel.classList.remove("hidden");
  }

  /**
   * Resets the current match state and UI back to Round 1.
   * Persistent career stats (Total Wins & Best Streak) are preserved.
   */
  function resetGame() {
    if (state.thinkTimerId !== null) {
      clearTimeout(state.thinkTimerId);
      state.thinkTimerId = null;
    }

    state.playerScore = 0;
    state.computerScore = 0;
    state.draws = 0;
    state.round = 1;
    state.isProcessing = false;
    state.isMatchOver = false;

    dom.playerCard.classList.remove("is-shaking");
    dom.computerCard.classList.remove("is-shaking");
    clearArenaHighlights();

    dom.playerChoiceIcon.textContent = "❔";
    dom.playerChoiceLabel.textContent = "Make a move";
    dom.computerChoiceIcon.textContent = "❔";
    dom.computerChoiceLabel.textContent = "Waiting...";

    dom.matchOverPanel.classList.add("hidden");
    setResultBanner("idle", "Choose Rock, Paper, or Scissors to start!");
    setButtonsDisabled(false);
    renderScoreboard();
  }

  /* ========================================================================
     UI Rendering Helpers
     ======================================================================== */
  function renderScoreboard() {
    dom.playerScore.textContent = String(state.playerScore);
    dom.drawScore.textContent = String(state.draws);
    dom.computerScore.textContent = String(state.computerScore);
    dom.roundNumber.textContent = String(state.round);
    dom.highScore.textContent = String(state.highScore);
    dom.totalWins.textContent = String(state.totalWins);
  }

  function renderRoundOutcome(playerChoice, computerChoice, outcome) {
    const compMeta = CHOICE_META[computerChoice];
    const playerMeta = CHOICE_META[playerChoice];

    dom.computerChoiceIcon.textContent = compMeta.emoji;
    dom.computerChoiceLabel.textContent = compMeta.label;

    if (outcome === "win") {
      dom.playerCard.classList.add("is-winner");
      dom.computerCard.classList.add("is-loser");
      setResultBanner("win", `You Win! ${playerMeta.label} beats ${compMeta.label}.`);
    } else if (outcome === "lose") {
      dom.playerCard.classList.add("is-loser");
      dom.computerCard.classList.add("is-winner");
      setResultBanner("lose", `You Lose! ${compMeta.label} beats ${playerMeta.label}.`);
    } else {
      dom.playerCard.classList.add("is-draw");
      dom.computerCard.classList.add("is-draw");
      setResultBanner("draw", `It's a Draw! Both chose ${playerMeta.label}.`);
    }
  }

  function setResultBanner(type, message) {
    dom.resultBanner.className = `result-banner result-${type} pop-in`;
    dom.resultMessage.textContent = message;

    // Re-trigger pop-in animation cleanly
    void dom.resultBanner.offsetWidth;
    dom.resultBanner.classList.add("pop-in");
  }

  function clearArenaHighlights() {
    dom.playerCard.classList.remove("is-winner", "is-loser", "is-draw");
    dom.computerCard.classList.remove("is-winner", "is-loser", "is-draw");
  }

  function setButtonsDisabled(disabled) {
    dom.choiceButtons.forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  /* ========================================================================
     Theme, Sound & Mode Toggles
     ======================================================================== */
  function applyTheme(theme) {
    dom.html.setAttribute("data-theme", theme);
    const isDark = theme === "dark";
    dom.themeIcon.textContent = isDark ? "☀️" : "🌙";
    dom.themeToggle.setAttribute("aria-pressed", String(isDark));
  }

  function toggleTheme() {
    const current = dom.html.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, next);
    } catch {
      // Ignore storage errors
    }
  }

  function renderMuteState() {
    dom.soundIcon.textContent = state.isMuted ? "🔇" : "🔊";
    dom.soundToggle.setAttribute("aria-pressed", String(state.isMuted));
  }

  function toggleMute() {
    state.isMuted = !state.isMuted;
    renderMuteState();
    try {
      localStorage.setItem(STORAGE_KEYS.MUTED, String(state.isMuted));
    } catch {
      // Ignore storage errors
    }
  }

  function toggleMode() {
    state.isBestOfFive = !state.isBestOfFive;
    dom.modeLabel.textContent = state.isBestOfFive ? "Best of 5" : "Endless";
    dom.modeToggle.setAttribute("aria-pressed", String(state.isBestOfFive));
    dom.roundTarget.textContent = state.isBestOfFive ? "• First to 3 wins" : "• Free play";
    resetGame();
  }

  /* ========================================================================
     Event Listeners & Initialization
     ======================================================================== */
  function handleKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    const key = event.key.toLowerCase();
    if (key === "r") {
      playRound("rock");
    } else if (key === "p") {
      playRound("paper");
    } else if (key === "s") {
      playRound("scissors");
    } else if (key === "m") {
      toggleMute();
    }
  }

  function init() {
    loadPersistedData();
    renderMuteState();
    renderScoreboard();

    dom.choiceButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const choice = btn.getAttribute("data-choice");
        if (choice) playRound(choice);
      });
    });

    dom.resetBtn.addEventListener("click", resetGame);
    dom.playAgainBtn.addEventListener("click", resetGame);
    dom.themeToggle.addEventListener("click", toggleTheme);
    dom.soundToggle.addEventListener("click", toggleMute);
    dom.modeToggle.addEventListener("click", toggleMode);
    document.addEventListener("keydown", handleKeyDown);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
