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
    try:
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Send a place and a date."}), 400
        destination = data.get("destination", "Gangtok")
        date = str(data.get("date", ""))

        # Altitude mapping
        altitudes = {
            "Gangtok": 1650,
            "Tsomgo Lake": 3753,
            "Nathula Pass": 4310,
            "Pelling": 2150,
            "Yuksom": 1780,
            "Ravangla": 2100,
            "Namchi": 1675,
            "Lachung": 2600,
            "Lachen": 2750,
            "Rumtek Monastery": 1500,
            "Zuluk": 2865,
            "Yumthang Valley": 3564,
            "Manali": 2050,
            "Spiti Valley": 3800,
            "Dharamshala": 1457
        }
        
        # To avoid encoder errors for non-Sikkim places if model only trained on Sikkim
        # If destination is not in Sikkim, fallback to a Sikkim place for the model
        model_spot = destination
        sikkim_spots = ["Gangtok", "Tsomgo Lake", "Nathula Pass", "Pelling", "Yuksom", "Ravangla", "Namchi", "Lachung", "Lachen", "Rumtek Monastery", "Zuluk"]
        if destination not in sikkim_spots:
            model_spot = "Gangtok" # fallback just to run the model

        altitude = altitudes.get(destination, 2000)

        try:
            result = predict_crowd(date, model_spot, float(altitude))
        except ValueError:
            return jsonify({"error": "Choose a valid travel date."}), 400

        crowd_level = result["crowd_level"]
        crowd_emoji = "🟢" if crowd_level == "Low" else "🟡" if crowd_level == "Medium" else "🔴"
        
        recommendation = f"Based on the predicted {crowd_level.lower()} crowd level, it is a great time to visit {destination}." if crowd_level == "Low" else f"Expect moderate crowds at {destination}." if crowd_level == "Medium" else f"Expect heavy crowds at {destination}. Plan ahead!"
        
        travel_tips = "Carry warm clothes and stay hydrated."

        return jsonify({
            "destination": destination,
            "date": date,
            "crowd_level": crowd_level,
            "crowd_emoji": crowd_emoji,
            "weather": result["weather"],
            "avg_temp": result["avg_temp"],
            "recommendation": recommendation,
            "travel_tips": travel_tips
        })

    except Exception:
        app.logger.exception("Prediction failed")
        return jsonify({"error": "Something went wrong. Please try again."}), 500


if __name__ == "__main__":
    print("Loading the search model. The first time, this downloads about 90 MB.")
    search("Gangtok")  # so that the first question doesn't have to wait for it
    app.run(debug=os.environ.get("FLASK_DEBUG") == "1")
