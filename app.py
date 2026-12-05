"""
app.py
------
Flask backend for the Morse Code Translator web application.

Serves the single-page frontend and exposes a small JSON REST API for
converting text between English and International Morse Code.
"""

from typing import Callable

from flask import Flask, render_template, request, jsonify, Response

from utils.morse import english_to_morse, morse_to_english, ConversionError

app = Flask(__name__)


@app.route('/')
def index() -> str:
    """Serve the single-page frontend."""
    return render_template('index.html')


@app.route('/api/morse-to-english', methods=['POST'])
def api_morse_to_english() -> Response:
    """Convert Morse Code (JSON body: {"text": "..."}) to English."""
    return _handle_conversion(morse_to_english)


@app.route('/api/english-to-morse', methods=['POST'])
def api_english_to_morse() -> Response:
    """Convert English text (JSON body: {"text": "..."}) to Morse Code."""
    return _handle_conversion(english_to_morse)


def _handle_conversion(convert_fn: Callable[[str], str]) -> Response:
    """
    Shared request-handling logic for both conversion endpoints.

    Validates the incoming JSON payload, runs the given conversion
    function, and returns a uniform JSON response with an appropriate
    HTTP status code. Never lets an unexpected exception reach the client
    as a stack trace.
    """
    data = request.get_json(silent=True)

    if not isinstance(data, dict) or 'text' not in data:
        response = jsonify({
            'success': False,
            'error': 'Request must be JSON containing a "text" field.',
        })
        return response, 400

    text = data.get('text', '')
    if not isinstance(text, str):
        response = jsonify({
            'success': False,
            'error': 'The "text" field must be a string.',
        })
        return response, 400

    try:
        result = convert_fn(text)
        return jsonify({'success': True, 'result': result}), 200
    except ConversionError as exc:
        return jsonify({'success': False, 'error': str(exc)}), 400
    except Exception:
        # Catch-all safety net: never leak internal details to the client.
        return jsonify({
            'success': False,
            'error': 'An unexpected server error occurred. Please try again.',
        }), 500


if __name__ == '__main__':
    app.run(debug=True)
