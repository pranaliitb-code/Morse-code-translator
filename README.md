# Morse Code Translator

## Description

Morse Code Translator is a full-stack web application that converts text
between English and International Morse Code in both directions. A Python
Flask backend exposes a small JSON REST API that does the actual
conversion; a vanilla HTML/CSS/JavaScript frontend calls that API with
`fetch()` and displays the result — no page reloads, no frontend
frameworks.

## Features

- **Morse → English** and **English → Morse** conversion, backed by the
  standard International Morse Code table (letters A–Z, digits 0–9, and
  common punctuation).
- Clean JSON REST API (`/api/morse-to-english`, `/api/english-to-morse`)
  with meaningful error messages and correct HTTP status codes.
- Graceful handling of empty input, invalid Morse tokens, unsupported
  characters, and backend/network failures — no stack traces are ever
  shown to the user.
- Live character and word counters for both the input and output panels.
- **Copy Result** button with clipboard support and a temporary
  "Copied!" confirmation.
- **Clear** button that resets input, output, errors, and counters.
- **Swap** button that moves the result back into the input box and
  flips the conversion mode, so you can immediately convert back.
- **Play Morse Sound**: hear the Morse code as actual beeps using the
  Web Audio API (dots are short beeps, dashes are long beeps, `/` is a
  longer pause) — no audio files required. Includes Play and Stop
  controls, and audio never plays automatically.
- **Dark / light theme toggle**, built with CSS variables and persisted
  across page reloads via `localStorage`.
- Fully responsive layout (desktop, laptop, tablet, mobile) with no
  overflow.
- Accessible markup: semantic HTML, `<label>` elements tied to inputs,
  keyboard-accessible controls, visible focus states, `aria-label` /
  `aria-pressed` / `aria-live` where appropriate.

## Technologies Used

- Python
- Flask
- HTML
- CSS
- JavaScript (vanilla, `async`/`await`, `fetch`)
- REST API (JSON)
- Web Audio API

## Project Structure

```
morse-code-translator/
│
├── app.py                 # Flask app: routes, request validation, JSON responses
├── requirements.txt        # Python dependencies (Flask only)
├── README.md               # This file
├── .gitignore
│
├── templates/
│   └── index.html          # Single-page frontend markup
│
├── static/
│   ├── css/
│   │   └── style.css       # Theming, layout, components, responsive rules
│   │
│   └── js/
│       └── script.js       # Mode switching, API calls, counters, audio, theme
│
└── utils/
    ├── __init__.py
    └── morse.py             # Morse <-> English conversion logic (framework-free)
```

- **`app.py`** wires up three routes: `GET /` (serves the page) and
  `POST /api/morse-to-english` / `POST /api/english-to-morse` (the
  conversion API). All request validation and error handling for the
  API lives here, delegating the actual conversion to `utils/morse.py`.
- **`utils/morse.py`** holds the Morse Code mapping and the pure
  `english_to_morse()` / `morse_to_english()` functions. It raises a
  `ConversionError` for bad input, which `app.py` turns into a `400`
  JSON response.
- **`templates/index.html`** is the single page the app serves —
  header, mode switcher, input/output panels, and action buttons.
- **`static/css/style.css`** contains all styling, organized into
  numbered sections (variables, layout, header, buttons, responsive,
  etc.) and a `[data-theme="dark"]` variable override for dark mode.
- **`static/js/script.js`** contains all frontend behavior: reading
  input, calling the right API endpoint, rendering results/errors,
  counters, copy/clear/swap, the `MorsePlayer` Web Audio helper, and
  theme persistence.

## Installation

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows:

```bash
venv\Scripts\activate
```

macOS/Linux:

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the app:

```bash
python app.py
```

Then open:

```
http://127.0.0.1:5000
```

## Using the App

1. Pick a mode: **Morse → English** or **English → Morse**.
2. Type into the input box (Morse characters separated by spaces, `/`
   between words — e.g. `.... . .-.. .-.. --- / .-- --- .-. .-.. -..`).
3. Click **Convert**.
4. Use **Copy Result**, **Swap**, **Clear**, or **Play Morse Sound** as
   needed.
