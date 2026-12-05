"""
morse.py
--------
Core Morse Code <-> English conversion logic for the Morse Code Translator.

This module intentionally has no Flask (or any web-framework) dependency so
it can be tested and reused independently of the web layer.
"""

from typing import Dict

# ---------------------------------------------------------------------------
# Standard International Morse Code mapping
# ---------------------------------------------------------------------------
MORSE_CODE_DICT: Dict[str, str] = {
    # Letters
    'A': '.-',    'B': '-...',  'C': '-.-.',  'D': '-..',   'E': '.',
    'F': '..-.',  'G': '--.',   'H': '....',  'I': '..',    'J': '.---',
    'K': '-.-',   'L': '.-..',  'M': '--',    'N': '-.',    'O': '---',
    'P': '.--.',  'Q': '--.-',  'R': '.-.',   'S': '...',   'T': '-',
    'U': '..-',   'V': '...-',  'W': '.--',   'X': '-..-',  'Y': '-.--',
    'Z': '--..',

    # Numbers
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
    '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',

    # Common punctuation
    '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.',
    '"': '.-..-.', '/': '-..-.',  '(': '-.--.',  ')': '-.--.-',
    '&': '.-...',  ':': '---...', ';': '-.-.-.', '=': '-...-',
    '+': '.-.-.',  '-': '-....-', '_': '..--.-', '@': '.--.-.',
}

# Reverse lookup table, built once at import time: Morse code -> character
REVERSE_MORSE_CODE_DICT: Dict[str, str] = {
    code: char for char, code in MORSE_CODE_DICT.items()
}

# Token used to separate words inside a Morse code string
WORD_SEPARATOR = '/'

# Reasonable upper bound to protect the server from absurdly large payloads
MAX_INPUT_LENGTH = 5000


class ConversionError(ValueError):
    """Raised whenever user-supplied text cannot be converted."""


def _validate_length(text: str) -> None:
    if len(text) > MAX_INPUT_LENGTH:
        raise ConversionError(
            f"Input is too long. Please limit input to {MAX_INPUT_LENGTH} characters."
        )


def english_to_morse(text: str) -> str:
    """
    Convert an English string into International Morse Code.

    Words are separated by ' / ' and characters within a word are
    separated by a single space, e.g. "HI THERE" ->
    ".... .. / - .... . .-. .".

    Raises:
        ConversionError: if the input is empty, or contains a character
            with no Morse Code equivalent.
    """
    if text is None:
        raise ConversionError("Please enter something to convert.")

    _validate_length(text)

    stripped = text.strip()
    if not stripped:
        raise ConversionError("Please enter something to convert.")

    words = stripped.upper().split()
    morse_words = []

    for word in words:
        morse_chars = []
        for char in word:
            if char not in MORSE_CODE_DICT:
                raise ConversionError(
                    f"Unsupported character '{char}' has no Morse Code equivalent."
                )
            morse_chars.append(MORSE_CODE_DICT[char])
        morse_words.append(' '.join(morse_chars))

    return f' {WORD_SEPARATOR} '.join(morse_words)


def morse_to_english(text: str) -> str:
    """
    Convert a Morse Code string into English.

    Individual Morse characters must be separated by whitespace, and
    words must be separated by a '/' token, e.g.
    ".... .. / - .... . .-. ." -> "HI THERE".

    Raises:
        ConversionError: if the input is empty, or contains a token that
            is not valid Morse Code.
    """
    if text is None:
        raise ConversionError("Please enter something to convert.")

    _validate_length(text)

    stripped = text.strip()
    if not stripped:
        raise ConversionError("Please enter something to convert.")

    # Split into "words" on the '/' separator first, then split each word
    # into individual Morse characters on any run of whitespace. This
    # approach tolerates multiple/irregular spaces around slashes.
    word_chunks = stripped.split(WORD_SEPARATOR)
    english_words = []

    for chunk in word_chunks:
        codes = chunk.split()
        if not codes:
            # Happens with repeated '/' or a leading/trailing '/'; skip it.
            continue

        letters = []
        for code in codes:
            if code not in REVERSE_MORSE_CODE_DICT:
                raise ConversionError(
                    f"Invalid Morse code detected: '{code}' is not recognized."
                )
            letters.append(REVERSE_MORSE_CODE_DICT[code])
        english_words.append(''.join(letters))

    if not english_words:
        raise ConversionError("Please enter something to convert.")

    return ' '.join(english_words)
