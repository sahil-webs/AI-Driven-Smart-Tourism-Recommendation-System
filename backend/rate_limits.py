"""Rate limits, so that one visitor can't use up the LLM quota or the server."""

import os

from flask import jsonify, request
from flask_limiter import Limiter


def visitor():
    # The host's proxy puts the visitor's address first. It can be faked, so chat also has a limit for everyone.
    forwarded = request.headers.get("X-Forwarded-For", "")
    return forwarded.split(",")[0].strip() or request.remote_addr


limiter = Limiter(visitor, storage_uri="memory://")

chat_per_visitor = limiter.limit("8 per minute; 60 per day",
                                 error_message="That's a lot of questions! Please wait a bit and try again.")
chat_for_everyone = limiter.limit(lambda: f"{os.environ.get('CHAT_DAILY_LIMIT', '300')} per day", key_func=lambda: "all",
                                  error_message="Migo has reached today's question limit. Please come back tomorrow.")
plans_per_visitor = limiter.limit("10 per minute", error_message="Please wait a minute before making another plan.")


def limit_reached(error):
    return jsonify({"error": error.description}), 429
