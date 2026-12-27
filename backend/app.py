import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_cors import CORS

from chatbot import ChatError, answer
from knowledge import search
from rate_limits import chat_for_everyone, chat_per_visitor, limit_reached, limiter, plans_per_visitor
from sikkim_predictor import predict_crowd
from trip_planner import PlanError, plan_trip

load_dotenv(Path(__file__).parents[1] / ".env")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 200_000
CORS(app)   # VERY IMPORTANT (prevents CORS error)
limiter.init_app(app)
app.register_error_handler(429, limit_reached)

@app.route("/")
def home():
    return "Sikkim ML Server Running ✅"


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/plan-trip", methods=["POST"])
@plans_per_visitor
def plan_trip_route():
    try:
        return jsonify(plan_trip(request.get_json(silent=True)))
    except PlanError as e:
        return jsonify({"error": str(e)}), 400
    except Exception:
        app.logger.exception("Trip planning failed")
        return jsonify({"error": "Could not build a plan. Please try again."}), 500


@app.route("/chat", methods=["POST"])
@chat_per_visitor
@chat_for_everyone
def chat_route():
    body = request.get_json(silent=True)
    try:
        return jsonify(answer(body.get("messages") if isinstance(body, dict) else None))
    except ChatError as e:
        return jsonify({"error": str(e)}), e.status
    except Exception:
        app.logger.exception("Chat failed")
        return jsonify({"error": "Something went wrong. Please try again."}), 500


@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Send a place and a date."}), 400
    try:
        return jsonify(predict_crowd(str(data.get("destination")), str(data.get("date"))))
    except KeyError:
        return jsonify({"error": "Crowd predictions are only available for places in Sikkim."}), 400
    except ValueError:
        return jsonify({"error": "Choose a valid travel date."}), 400


if __name__ == "__main__":
    print("Loading the search model. The first time, this downloads about 90 MB.")
    search("Gangtok")  # so that the first question doesn't have to wait for it
    app.run(debug=os.environ.get("FLASK_DEBUG") == "1")
