import pickle
import pandas as pd
from datetime import datetime

# ===============================
# LOAD HISTORICAL DATA
# ===============================
import os

try:
    _df22 = pd.read_csv("correct_2022.csv")
    _df23 = pd.read_csv("correct_2023.csv")
    _df24 = pd.read_csv("correct_2024.csv")
    _df25 = pd.read_csv("correct_2025.csv")
    hist_df = pd.concat([_df22, _df23, _df24, _df25], ignore_index=True)
    hist_df.columns = hist_df.columns.str.strip()
    hist_df['tourist_spot'] = hist_df['tourist_spot'].str.strip()
    hist_df['date'] = pd.to_datetime(hist_df['date'])
    hist_df['month_day'] = hist_df['date'].dt.strftime('%m-%d')
    hist_df['avg_temp_hist'] = (hist_df['max_temp_c'] + hist_df['min_temp_c']) / 2
    historical_avg_map = hist_df.groupby(['tourist_spot', 'month_day'])['avg_temp_hist'].mean().to_dict()
except Exception as e:
    print(f"Warning: Could not load historical CSVs. {e}")
    historical_avg_map = {}

# ===============================
# LOAD PICKLE
# ===============================

with open("sikkim_model.pkl", "rb") as f:
    package = pickle.load(f)

crowd_model = package["crowd_model"]
max_temp_model = package["max_temp_model"]
min_temp_model = package["min_temp_model"]
humidity_model = package["humidity_model"]
wind_model = package["wind_model"]
encoders = package["encoders"]
target_encoder = package["target_encoder"]
climate_features = package["climate_features"]
feature_cols = package["feature_cols"]

# ===============================
# WEATHER LOGIC
# ===============================

def infer_weather(avg_temp, humidity):
    if humidity > 80:
        return "rain"
    elif avg_temp < 15:
        return "cloudy"
    else:
        return "clear"

# ===============================
# FINAL PREDICTION FUNCTION
# ===============================

def predict_crowd_2026(date, tourist_spot, altitude):

    dt = datetime.strptime(date, "%Y-%m-%d")
    month_day_str = dt.strftime("%m-%d")

    day_name = dt.strftime("%A")
    month = dt.month
    is_weekend = 1 if dt.weekday() >= 5 else 0
    is_holiday = is_weekend

    day_enc = encoders['day'].transform([day_name])[0]
    spot_enc = encoders['tourist_spot'].transform([tourist_spot])[0]

    # Base sea-level temperatures for each month in the region
    base_temps = {
        1: 20, 2: 23, 3: 28, 4: 33, 5: 35, 6: 34,
        7: 32, 8: 31, 9: 31, 10: 29, 11: 25, 12: 21
    }
    
    # 1. Calculate realistic average temperature using Environmental Lapse Rate (6.5°C per 1000m)
    sea_level_temp = base_temps.get(month, 25)
    altitude_temp_drop = (altitude / 1000.0) * 6.5
    calc_temp = sea_level_temp - altitude_temp_drop

    # 2. Historical Data Average for this exact date (month-day) across 2022-2025
    hist_temp = historical_avg_map.get((tourist_spot, month_day_str), None)

    # 3. Final Temperature is the average of both methods
    if hist_temp is not None:
        avg_temp = (calc_temp + hist_temp) / 2
    else:
        # Fallback if historical data is missing for this spot/date
        avg_temp = calc_temp

    # Realistic humidity and wind (higher altitude = generally higher wind, monsoon months = high humidity)
    # Monsoon months: June to Sept (6 to 9)
    if 6 <= month <= 9:
        humidity = 85.0
    else:
        # Lower humidity at higher altitudes in non-monsoon
        humidity = max(40.0, 75.0 - (altitude / 1000.0) * 5)
        
    wind = 5.0 + (altitude / 1000.0) * 3.0

    weather = infer_weather(avg_temp, humidity)
    # Handle weather encoder to avoid unseen labels
    known_weathers = list(encoders['weather_condition'].classes_)
    if weather not in known_weathers:
        weather = known_weathers[0]
        
    weather_enc = encoders['weather_condition'].transform([weather])[0]

    crowd_input = pd.DataFrame([[
        day_enc, month, is_weekend, is_holiday,
        spot_enc, altitude,
        avg_temp,
        humidity, wind,
        weather_enc
    ]], columns=feature_cols)

    pred = crowd_model.predict(crowd_input)[0]

    return {
        "crowd_level": target_encoder.inverse_transform([pred])[0],
        "weather": weather,
        "avg_temp": round(avg_temp, 1)
    }
