"""Train the crowd model and save it as crowd_model.json.

    python train_sikkim_model.py

Tests on 2025 with a model trained on 2022-2024, then trains on every year and
saves the result. Needs requirements-dev.txt. The backend doesn't need
scikit-learn, because the saved model is only a table of weights.
"""

import json

import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder

from sikkim_predictor import MODEL_PATH

YEARS = range(2022, 2026)
FEATURES = ["tourist_spot", "month", "weekday", "is_holiday"]


def load_data():
    data = pd.concat([pd.read_csv(MODEL_PATH.with_name(f"correct_{year}.csv")) for year in YEARS])
    dates = pd.to_datetime(data["date"])
    return pd.DataFrame({
        "year": dates.dt.year,
        "month_day": dates.dt.strftime("%m-%d"),
        "tourist_spot": data["tourist_spot"].str.strip(),
        "month": dates.dt.month,
        "weekday": dates.dt.day_of_week,
        "is_holiday": data["is_holiday"].astype(str).str.upper().eq("TRUE").astype(int),  # includes weekends
        "crowd_level": data["crowd_level"].str.strip(),
    })


def train(data):
    encoder = make_column_transformer((OneHotEncoder(handle_unknown="ignore"), FEATURES))
    return make_pipeline(encoder, LogisticRegression(max_iter=1000)).fit(data[FEATURES], data["crowd_level"])


def fixed_holidays(data):
    """Dates that are a holiday in every year, such as 26 January."""
    every_year = data.groupby("month_day")["is_holiday"].min()
    return sorted(every_year[every_year == 1].index)


def evaluate(data):
    past, test = data[data["year"] < 2025], data[data["year"] == 2025]
    actual, predicted = test["crowd_level"], train(past).predict(test[FEATURES])
    most_common = [actual.mode()[0]] * len(test)
    for name, result in (("model", predicted), ("always the most common level", most_common)):
        print(f"2025, {name}: accuracy {accuracy_score(actual, result):.3f}, "
              f"macro F1 {f1_score(actual, result, average='macro', zero_division=0):.3f}")


def save(data):
    pipeline = train(data)
    encoder, model = pipeline[0].named_transformers_["onehotencoder"], pipeline[1]
    weights, column = {}, 0
    for feature, values in zip(FEATURES, encoder.categories_):
        weights[feature] = {}
        for value in values:
            weights[feature][str(value)] = [round(w, 4) for w in model.coef_[:, column]]
            column += 1
    MODEL_PATH.write_text(json.dumps({
        "levels": list(model.classes_),
        "intercept": [round(w, 4) for w in model.intercept_],
        "weights": weights,
        "fixed_holidays": fixed_holidays(data),
    }, indent=1) + "\n", encoding="utf-8")
    print(f"Saved {MODEL_PATH.name} ({MODEL_PATH.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    dataset = load_data()
    evaluate(dataset)
    save(dataset)
