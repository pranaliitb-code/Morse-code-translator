# Morse Code Translator — Project Documentation

## Project Aim

To design and implement a full-stack web application that translates text
between English and International Morse Code in real time, using a Python
Flask backend and a vanilla HTML/CSS/JavaScript frontend communicating
over a JSON REST API.

## Problem Statement

Morse Code is still used in amateur radio, aviation, maritime signaling,
and accessibility tools, but manually encoding or decoding it is slow and
error-prone. There is a need for a simple, reliable tool that performs
accurate two-way conversion between English text and Morse Code, validates
its input, and presents results in a clear, accessible interface.

## Objectives

- Implement accurate, standards-compliant Morse Code ↔ English conversion.
- Expose the conversion logic through a clean REST API.
- Build a responsive, accessible, and visually polished frontend.
- Handle invalid input (bad Morse tokens, unsupported characters, empty
  input, network failures) without ever crashing or exposing internals.
- Add usability features — counters, copy, swap, audio playback, and a
  dark/light theme — without over-complicating the codebase.

## Technologies Used

- **Backend:** Python 3, Flask
- **Frontend:** HTML5, CSS3, vanilla JavaScript (ES6+, `async`/`await`)
- **Communication:** REST API over JSON (`fetch()`)
- **Audio:** Web Audio API (no external audio files)
- **Persistence:** `localStorage` (theme preference only; no database)

## System Requirements

- Python 3.8 or newer
- `pip` for installing dependencies
- A modern web browser (Chrome, Firefox, Edge, Safari) with JavaScript
  enabled
- No database or external services required

## Functional Requirements

- The system shall convert valid Morse Code input into English text.
- The system shall convert English text (letters, digits, supported
  punctuation) into Morse Code.
- The system shall reject empty input with a clear error message.
- The system shall reject invalid Morse tokens or unsupported characters
  with a specific, human-readable error message.
- The system shall let the user copy the result, clear both fields, and
  swap input/output while switching modes.
- The system shall optionally play the Morse code result as audio.
- The system shall persist the user's theme (light/dark) preference.

## Non-Functional Requirements

- **Reliability:** malformed input must never crash the server; all
  errors are caught and returned as JSON with appropriate status codes.
- **Usability:** the interface must be understandable without
  instructions, with visible feedback for every action.
- **Accessibility:** all interactive elements must be keyboard-reachable
  and screen-reader friendly.
- **Performance:** conversions are O(n) in input length and respond
  effectively instantly for typical input sizes.
- **Portability:** the app runs anywhere Python and Flask are available,
  with no OS-specific code.

## Algorithm

**English → Morse**
1. Validate the input is non-empty and within the length limit.
2. Uppercase the text and split it into words on whitespace.
3. For each character in each word, look it up in the Morse mapping
   dictionary; raise an error on any unsupported character.
4. Join a word's Morse characters with single spaces.
5. Join words with `" / "`.

**Morse → English**
1. Validate the input is non-empty and within the length limit.
2. Split the text on `/` to recover word boundaries.
3. Split each word chunk on whitespace to recover individual Morse
   tokens.
4. Look up each token in the reverse mapping dictionary; raise an error
   on any unrecognized token.
5. Join a word's decoded letters directly; join words with a single
   space.

## Step-by-Step Working

1. The user opens the app; Flask serves `index.html`, `style.css`, and
   `script.js`.
2. The user selects a conversion mode and types into the input box.
3. On clicking **Convert**, JavaScript sends a `POST` request with
   `{"text": "..."}` as JSON to the matching API route.
4. Flask validates the JSON body, calls the matching function in
   `utils/morse.py`, and returns `{"success": true, "result": "..."}` or
   `{"success": false, "error": "..."}`.
5. JavaScript reads the JSON response and either fills the output box or
   displays the error message — without reloading the page.
6. The user can then copy, swap, clear, or play the result as audio.

## System Architecture

```
┌─────────────────────┐        fetch() / JSON        ┌──────────────────────┐
│   Browser (Client)   │ ────────────────────────────▶ │   Flask (Server)      │
│  index.html + CSS +  │                                │  app.py routes        │
│      script.js       │ ◀──────────────────────────── │  utils/morse.py logic │
└─────────────────────┘        JSON response           └──────────────────────┘
```

The frontend and backend are decoupled: `utils/morse.py` has no Flask
dependency and could be reused by a CLI tool or tested in isolation.

## API Description

| Method | Route                     | Request Body            | Success Response                          | Error Response                           |
|--------|----------------------------|--------------------------|--------------------------------------------|--------------------------------------------|
| GET    | `/`                        | —                         | Renders `index.html`                        | —                                            |
| POST   | `/api/morse-to-english`    | `{"text": "<morse>"}`     | `200 {"success": true, "result": "<text>"}` | `400/500 {"success": false, "error": "..."}` |
| POST   | `/api/english-to-morse`    | `{"text": "<english>"}`   | `200 {"success": true, "result": "<morse>"}`| `400/500 {"success": false, "error": "..."}` |

## Advantages

- No external frameworks or build tools — easy to read, run, and grade.
- Clear separation between conversion logic and web routing.
- Robust error handling with specific, actionable messages.
- Accessible and responsive out of the box.

## Limitations

- No persistence layer — conversion history is not saved between visits.
- Supports only the standard Latin alphabet, digits, and a fixed set of
  punctuation (no accented characters or other scripts).
- Morse audio timing is fixed and not user-configurable.

## Future Scope

- Add user accounts and a database to save translation history.
- Support additional character sets and Prosigns (e.g. `SOS`, `AR`).
- Add a "practice mode" that quizzes users on Morse code recognition.
- Add adjustable playback speed (WPM) for the audio feature.

## Conclusion

The Morse Code Translator demonstrates a complete, working full-stack
application: a Flask REST API backed by a standards-compliant, well-tested
conversion module, and an accessible, responsive vanilla JavaScript
frontend that consumes it. The project fulfills its functional and
non-functional requirements while remaining simple enough to explain,
extend, and grade.

---

## Viva Questions and Answers

**1. What is Flask, and why was it chosen for this project?**
Flask is a lightweight Python web framework used to define routes, handle
HTTP requests, and return responses. It was chosen because it is minimal,
easy to set up, and well suited to a small REST API without the overhead
of a larger framework like Django.

**2. What is a REST API?**
A REST API is an architectural style for web services where resources are
accessed via standard HTTP methods (GET, POST, etc.), and data is
typically exchanged as JSON. Each request is stateless — the server does
not need to remember previous requests.

**3. Why does this project use JSON for communication?**
JSON is lightweight, human-readable, and natively supported by both
Python (`json`/Flask's `jsonify`) and JavaScript (`JSON.stringify` /
`response.json()`), making it a natural fit for exchanging structured
data between the frontend and backend.

**4. What HTTP methods are used in this project, and why?**
`GET` is used for `/` to retrieve the page (a read-only operation).
`POST` is used for both conversion endpoints because the client is
submitting data (the text to convert) for the server to process.

**5. What do the HTTP status codes 200, 400, and 500 mean here?**
`200` means the conversion succeeded. `400` means the client sent invalid
input (empty text, bad Morse, unsupported character). `500` means an
unexpected server-side error occurred; it is used only as a last-resort
safety net.

**6. How does the backend validate input?**
`app.py` checks that the request body is valid JSON containing a string
`"text"` field. The conversion functions in `utils/morse.py` then check
that the text is non-empty, within the length limit, and made only of
recognized characters or Morse tokens, raising a `ConversionError`
otherwise.

**7. How are errors surfaced to the user without exposing server
internals?**
All exceptions are caught in `app.py`. Expected errors (`ConversionError`)
return their specific message with a `400` status. Any other, unexpected
exception is caught by a generic handler that returns a vague `500`
message — the real Python traceback is never sent to the client.

**8. How does the frontend call the backend without reloading the page?**
It uses the JavaScript `fetch()` API inside `async` functions, `await`ing
the response and updating the DOM directly, rather than submitting an
HTML `<form>`.

**9. What is the purpose of `async`/`await` in `script.js`?**
They let asynchronous operations (like network requests) be written and
read like synchronous code, avoiding nested callbacks while still not
blocking the browser's main thread while waiting for a response.

**10. How does the app separate concerns between files?**
`utils/morse.py` contains only conversion logic (no Flask). `app.py`
contains only routing/validation logic. `index.html` contains structure,
`style.css` contains presentation, and `script.js` contains behavior —
a standard separation of concerns.

**11. How is a "word" represented in Morse code in this project, and
why?**
Individual Morse characters are separated by a single space, and words
are separated by a `/` token (e.g. `.... .. / - .... . .-. .`). This
mirrors common real-world Morse code notation and avoids ambiguity
between a letter gap and a word gap.

**12. What happens if the user submits an unsupported character, like
`%`?**
`english_to_morse()` raises a `ConversionError` naming the specific
unsupported character. `app.py` catches this and returns a `400` response
with that message, which the frontend displays in the error banner.

**13. How does the dark mode feature work?**
CSS custom properties (variables) define all colors. A `data-theme="dark"`
attribute on the `<html>` element overrides those variables. JavaScript
toggles the attribute and saves the choice in `localStorage`, restoring it
on the next page load.

**14. How is the Morse audio played without any audio files?**
The `MorsePlayer` class uses the Web Audio API to generate sine-wave tones
programmatically — `AudioContext`, `OscillatorNode`, and `GainNode` — timed
according to whether each symbol is a dot, dash, character gap, or word
gap. No pre-recorded audio is needed.

**15. Why is `eval()` avoided, and how is the app kept secure against
malicious input?**
`eval()` executes arbitrary code and is a major security risk if it ever
touches user input. This project never evaluates user text as code; it
only looks values up in fixed dictionaries. The frontend also uses safe
DOM APIs (`textContent`, `.value`) rather than inserting raw HTML, and the
backend enforces an input length limit.

**16. What would you change to make this project production-ready?**
Add authentication and rate limiting, use a production WSGI server (e.g.
Gunicorn) instead of Flask's development server, add automated tests, add
HTTPS, and consider a database if translation history needs to persist.
