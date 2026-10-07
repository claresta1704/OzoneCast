import os
import pickle
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

SCENARIO_NAME = "Skenario 2"
SCENARIO_FOLDER = "skenario2"
LOCATION_INDEX = 2

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OZONE_DATA_PATH = os.path.join(BASE_DIR, "open-meteo-ozone.csv")
METEO_DATA_PATH = os.path.join(BASE_DIR, "open-meteo-meteorologi.csv")
EVAL_RESULTS_PATH = os.path.join(BASE_DIR, "evaluation_results.csv")
MODEL_DIR = os.path.join(BASE_DIR, SCENARIO_FOLDER)
os.makedirs(MODEL_DIR, exist_ok=True)

# Load data
print("Loading dataset Ozon dan Meteorologi...")
df_ozone = pd.read_csv(OZONE_DATA_PATH, skiprows=12)
df_meteo = pd.read_csv(METEO_DATA_PATH, skiprows=12)

# Merge data berdasarkan location_id dan time
data = pd.merge(df_ozone, df_meteo, on=["location_id", "time"], how="inner")
print(f"Dataset merged successfully: {len(data)} total rows")

# Filter lokasi
locations = sorted(data["location_id"].unique())
selected_location = locations[LOCATION_INDEX]
print(f"Using location {LOCATION_INDEX + 1}")
data = data[data["location_id"] == selected_location].copy()

MODEL_PATH = os.path.join(MODEL_DIR, f"ozone_model_loc_{selected_location+1}.pkl")

data["time"] = pd.to_datetime(data["time"])
data = data.rename(
    columns={
        "ozone (μg/m³)": "ozone",
        "temperature_2m (°C)": "temperature",
        "rain (mm)": "rain",
        "relative_humidity_2m (%)": "relative_humidity",
        "wind_speed_10m (km/h)": "wind_speed"
    }
)

# Pembuatan lag1 lag2 lag3
data = data.sort_values(by="time").reset_index(drop=True)
data["lag_1"] = data["ozone"].shift(1)
data["lag_2"] = data["ozone"].shift(2)
data["lag_3"] = data["ozone"].shift(3)

# Hapus missing value
feature_cols = [
    "lag_1", "lag_2", "lag_3",
    "temperature", "rain", "relative_humidity", "wind_speed"
]
data = data.dropna(subset=feature_cols + ["ozone"]).reset_index(drop=True)

# Pembagian data training dan testing (80:20)
split_index = int(len(data) * 0.80)
split_time = data["time"].iloc[split_index]

train_data = data[data["time"] < split_time].copy()
test_data = data[data["time"] >= split_time].copy()

print(f"Training data: {len(train_data)} rows")
print(f"Testing data : {len(test_data)} rows")

features = feature_cols
target = "ozone"

X_train = train_data[features]
y_train = train_data[target]

X_test = test_data[features]
y_test = test_data[target].values

# Training
print("\nTraining Random Forest Regression...")
model = RandomForestRegressor(
    n_estimators=100,
    random_state=42,
    n_jobs=-1
)
model.fit(X_train, y_train)

# Testing
print("Predicting testing data...")
y_pred = model.predict(X_test)

# Evaluasi (MAE, RMSE, R2)
mae = mean_absolute_error(y_test, y_pred)
rmse = np.sqrt(mean_squared_error(y_test, y_pred))
r2 = r2_score(y_test, y_pred)

# Menyimpan model
with open(MODEL_PATH, "wb") as file:
    pickle.dump(model, file)
print(f"\nModel saved to: {MODEL_PATH}")

# Menyimpan / update hasil evaluasi ke evaluation_results.csv
new_eval_data = {
    "scenario": SCENARIO_NAME,
    "location_id": selected_location,
    "location_name": f"Location_{selected_location+1}",
    "mae": round(mae, 4),
    "rmse": round(rmse, 4),
    "r2": round(r2, 4)
}

# Ambil data lama jika ada, jika tidak ada buat DataFrame baru
if os.path.exists(EVAL_RESULTS_PATH):
    df_eval = pd.read_csv(EVAL_RESULTS_PATH)
    df_eval = pd.concat([df_eval, pd.DataFrame([new_eval_data])], ignore_index=True)
else:
    df_eval = pd.DataFrame([new_eval_data])

# Timpa data lama jika lokasi dan skenarionya sama (ambil yang paling baru)
df_eval = df_eval.drop_duplicates(subset=["scenario", "location_id"], keep="last")
df_eval = df_eval.sort_values(by=["scenario", "location_id"]).reset_index(drop=True)

df_eval.to_csv(EVAL_RESULTS_PATH, index=False)
print(f"Evaluation results successfully saved in: {EVAL_RESULTS_PATH}")