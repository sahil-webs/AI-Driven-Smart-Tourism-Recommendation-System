"""Shows why the crowd predictor doesn't use correct_2022.csv to correct_2025.csv.

    python evals/check_crowd_data.py

A model trained on 2022-2024 barely beats a constant guess on 2025. If the place or
month mattered, shuffling that column would make the model worse. It doesn't.
Needs requirements-dev.txt.
"""

from pathlib import Path

import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder

FOLDER = Path(__file__).parents[1]
FEATURES = ["tourist_spot", "month", "weekday", "is_holiday"]


def load_data():
    data = pd.concat([pd.read_csv(FOLDER / f"correct_{year}.csv") for year in range(2022, 2026)])
    dates = pd.to_datetime(data["date"])
    return pd.DataFrame({
        "year": dates.dt.year,
        "tourist_spot": data["tourist_spot"].str.strip(),
        "month": dates.dt.month,
        "weekday": dates.dt.day_of_week,
        "is_holiday": data["is_holiday"].astype(str).str.upper().eq("TRUE"),
        "crowd_level": data["crowd_level"].str.strip(),
    }).reset_index(drop=True)


def main():
    data = load_data()
    past, test = data[data["year"] < 2025], data[data["year"] == 2025]
    actual = test["crowd_level"]
    print(f"Always the most common level: {(actual == actual.mode()[0]).mean():.3f}")
    for name, model in (("Logistic regression", LogisticRegression(max_iter=1000)),
                        ("Random forest", RandomForestClassifier(200, max_depth=8, random_state=0))):
        encoder = make_column_transformer((OneHotEncoder(handle_unknown="ignore"), FEATURES))
        fitted = make_pipeline(encoder, model).fit(past[FEATURES], past["crowd_level"])
        print(f"{name}: {(fitted.predict(test[FEATURES]) == actual).mean():.3f}")
        for column in FEATURES:
            shuffled = test[FEATURES].assign(**{column: test[column].sample(frac=1, random_state=0).values})
            print(f"  with {column} shuffled: {(fitted.predict(shuffled) == actual).mean():.3f}")


if __name__ == "__main__":
    main()
