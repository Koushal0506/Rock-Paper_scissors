# Rock Paper Scissors — IWT Web Game

A modern, accessible, and responsive **Rock Paper Scissors** web application built with pure **HTML5**, **CSS3**, and **Vanilla JavaScript** (no external frameworks or libraries). Created as an Internet and Web Technology (IWT) project.

## Features

- **Player vs Computer**: Play against a randomized computer opponent with a "thinking" shake animation before each reveal.
- **Live Scoreboard & Round Counter**: Tracks Player wins, Computer wins, Draws, and the current round number in real time.
- **Best of 5 & Endless Modes**: Defaults to **Best of 5** (first to 3 round wins) with a final winner banner and **Play Again** button, plus a toggle for **Endless** free play.
- **Persistent Stats (`localStorage`)**: Saves your **Best Streak** (high score), **Total Wins**, theme preference, and mute state across browser sessions.
- **Synthesized Sound Effects**: Uses the browser's built-in **Web Audio API** for click, win, lose, draw, and match-victory sounds—with a mute/unmute toggle (`M` key or button).
- **Dark / Light Theme**: Smooth CSS variable-based theme switching with system preference detection.
- **Accessible & Keyboard-Friendly**: Semantic HTML5 (`header`, `main`, `section`, `footer`), `aria-live` announcements, focus indicators, and keyboard shortcuts (`R` for Rock, `P` for Paper, `S` for Scissors, `M` for Mute).
- **Responsive Design**: Adapts cleanly across mobile, tablet, and desktop viewports using CSS Grid and Flexbox.

## Project Structure

```text
IWT_Game/
├── index.html   # Semantic HTML5 markup
├── style.css    # Responsive styles, CSS variables, themes, and animations
├── script.js    # Modular vanilla JS game logic, Web Audio, and localStorage
└── README.md    # Project documentation
```

## How to Run

1. **Direct Open**: Double-click `index.html` to open it in any modern web browser.
2. **Local Server (Recommended)**:
   ```bash
   python -m http.server 8080
   ```
   Then open `http://localhost:8080` in your browser.

## Technologies Used

- **HTML5**: Semantic elements, ARIA attributes, SVG data-URI favicon
- **CSS3**: Custom Properties (CSS variables), Flexbox, CSS Grid, `@keyframes` animations, Media Queries, `Poppins` Google Font
- **JavaScript (ES6+)**: IIFE module pattern, DOM manipulation, `localStorage` API, Web Audio API
