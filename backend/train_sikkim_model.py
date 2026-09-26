import pandas as pd
import pickle
from sklearn.preprocessing import LabelEncoder
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor

# ===============================
# 1. LOAD DATA
# ===============================

df_2022 = pd.read_csv("correct_2022.csv")
df_2023 = pd.read_csv("correct_2023.csv")
df_2024 = pd.read_csv("correct_2024.csv")
df_2025 = pd.read_csv("correct_2025.csv")

df_2022["year"] = 2022
df_2023["year"] = 2023
df_2024["year"] = 2024
df_2025["year"] = 2025

df = pd.concat([df_2022, df_2023, df_2024, df_2025], ignore_index=True)
df.columns = df.columns.str.strip()

df['is_weekend'] = df['is_weekend'].map({True: 1, False: 0})
df['is_holiday'] = df['is_holiday'].map({True: 1, False: 0})

df['day'] = df['day'].str.strip()
df['tourist_spot'] = df['tourist_spot'].str.strip()
df['weather_condition'] = df['weather_condition'].str.lower()

# ===============================
# 2. ENCODING
# ===============================

categorical_cols = ['day', 'tourist_spot', 'weather_condition']
encoders = {}

for col in categorical_cols:
    le = LabelEncoder()
    df[col] = le.fit_transform(df[col])
    encoders[col] = le

target_encoder = LabelEncoder()
df['crowd_level_encoded'] = target_encoder.fit_transform(df['crowd_level'])

# ===============================
# 3. CLIMATE MODELS
# ===============================

climate_features = [
    'day', 'month', 'is_weekend',
    'tourist_spot', 'altitude_m'
]

X_climate = df[climate_features]

max_temp_model = RandomForestRegressor(n_estimators=300, random_state=42)
min_temp_model = RandomForestRegressor(n_estimators=300, random_state=42)
humidity_model = RandomForestRegressor(n_estimators=300, random_state=42)
wind_model = RandomForestRegressor(n_estimators=300, random_state=42)

max_temp_model.fit(X_climate, df['max_temp_c'])
min_temp_model.fit(X_climate, df['min_temp_c'])
humidity_model.fit(X_climate, df['humidity_percent'])
wind_model.fit(X_climate, df['wind_speed_kmh'])

# ===============================
# 4. CREATE AVG TEMP
# ===============================

df['avg_temp'] = (df['max_temp_c'] + df['min_temp_c']) / 2

# ===============================
# 5. CROWD MODEL
# ===============================

feature_cols = [
    'day', 'month', 'is_weekend', 'is_holiday',
    'tourist_spot', 'altitude_m',
    'avg_temp',
    'humidity_percent', 'wind_speed_kmh',
    'weather_condition'
]

X = df[feature_cols]
y = df['crowd_level_encoded']

crowd_model = RandomForestClassifier(
    n_estimators=600,
    max_depth=16,
    random_state=42
)

crowd_model.fit(X, y)

# ===============================
# 6. SAVE EVERYTHING
# ===============================

model_package = {
    "crowd_model": crowd_model,
    "max_temp_model": max_temp_model,
    "min_temp_model": min_temp_model,
    "humidity_model": humidity_model,
    "wind_model": wind_model,
    "encoders": encoders,
    "target_encoder": target_encoder,
    "climate_features": climate_features,
    "feature_cols": feature_cols
}

with open("sikkim_model.pkl", "wb") as f:
    pickle.dump(model_package, f)

print("✅ Sikkim model saved as sikkim_model.pkl")
