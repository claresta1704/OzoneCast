from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta
import os
import pickle
import traceback
from zoneinfo import ZoneInfo
from database import (
  delete_old_data,
  get_last_24_hours,
  init_database,
  is_data_updated_for_current_hour,
  save_ozone_data,
)
from flask import Flask, jsonify
from flask_cors import CORS
import pandas as pd
from services.open_meteo import get_ozone_data
import requests
import io
import time

app = Flask(__name__)
CORS(app)

TIMEZONE = ZoneInfo("Asia/Jakarta")
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Hugging Face
HF_REPO_ID = "Claresta123/ozonecast-models"
HF_TOKEN = os.getenv("HF_TOKEN")

LOCATIONS = [
  {
    "id": 0,
    "name": "AREA 1",
    "latitude": -6.0,
    "longitude": 106.80002,
    "elevation": 10.0,
  },
  {
    "id": 1,
    "name": "AREA 2",
    "latitude": -6.4000015,
    "longitude": 106.80002,
    "elevation": 60.0,
  },
  {
    "id": 2,
    "name": "AREA 3",
    "latitude": -6.0,
    "longitude": 107.20001,
    "elevation": 10.0,
  },
  {
    "id": 3,
    "name": "AREA 4",
    "latitude": -6.0,
    "longitude": 106.399994,
    "elevation": 10.0,
  },
  {
    "id": 4,
    "name": "AREA 5",
    "latitude": -6.4000015,
    "longitude": 107.20001,
    "elevation": 25.0,
  },
  {
    "id": 5,
    "name": "AREA 6",
    "latitude": -6.4000015,
    "longitude": 106.399994,
    "elevation": 30.0,
  },
  {
    "id": 6,
    "name": "AREA 7",
    "latitude": -5.5999985,
    "longitude": 106.399994,
    "elevation": 5.0,
  },
  {
    "id": 7,
    "name": "AREA 8",
    "latitude": -5.5999985,
    "longitude": 106.80002,
    "elevation": 5.0,
  },
  {
    "id": 8,
    "name": "AREA 9",
    "latitude": -6.7999954,
    "longitude": 106.399994,
    "elevation": 400.0,
  },
  {
    "id": 9,
    "name": "AREA 10",
    "latitude": -6.7999954,
    "longitude": 106.80002,
    "elevation": 500.0,
  },
]
loaded_models = {}

def get_model(location_id):
  if location_id in loaded_models:
    return loaded_models[location_id]

  model_filename = f"ozone_model_loc_{location_id + 1}.pkl"

  try:
    model_url = (
      f"https://huggingface.co/{HF_REPO_ID}/resolve/main/"
      f"{model_filename}"
    )

    print(
      f"[MODEL DOWNLOAD] {model_filename} "
      f"for location {location_id}..."
    )

    response = requests.get(
      model_url,
      headers={
        "Authorization": f"Bearer {HF_TOKEN}"
      },
      stream=True,
      timeout=120,
    )

    download_start = time.time()
    response.raise_for_status()
    model_bytes = response.content

    print(
      f"[TIME] model download: {time.time() - download_start:.2f}s"
    )
    print(
      f"[MODEL DOWNLOAD] {model_filename} successfully downloaded for location {location_id} "
      f"({len(model_bytes) / (1024 * 1024):.2f} MB)"
    )

    load_start = time.time()
    model = pickle.load(io.BytesIO(model_bytes))
    print(
      f"[TIME] pickle.load: {time.time() - load_start:.2f}s"
    )
    loaded_models.clear()
    loaded_models[location_id] = model
    del model_bytes
    print(
      f"[MODEL LOADED] Location {location_id} "
      f"({model_filename}) successfully loaded into memory."
    )
    return model

  except Exception as e:
    print(
      f"[ERROR MODEL LOAD] Failed to load model for location "
      f"{location_id} from Hugging Face: {e}"
    )
    traceback.print_exc()

  return None

def predict_next_hour(
    location_id, recent_lags, temp, rain, humidity, wind
):
  model = get_model(location_id)

  if not model:
    print(f"[PREDICT FAILED] Model for location {location_id} is not available.")
    return None

  if not recent_lags or len(recent_lags) < 3:
    print(
      f"[PREDICT FAILED] Insufficient lag data for location {location_id}."
      f" Current count: {len(recent_lags) if recent_lags else 0}"
    )
    return None

  lag_1 = recent_lags[0]
  lag_2 = recent_lags[1]
  lag_3 = recent_lags[2]

  X = pd.DataFrame(
    [[lag_1, lag_2, lag_3, temp, rain, humidity, wind]],
    columns=[
      "lag_1",
      "lag_2",
      "lag_3",
      "temperature",
      "rain",
      "relative_humidity",
      "wind_speed",
    ],
  )

  try:
    prediction = model.predict(X)[0]
    return float(prediction)
  except Exception as e:
    print(f"[PREDICT ERROR] Error model.predict() for location {location_id}: {e}")
    traceback.print_exc()
    return None

def fetch_and_save_single_location(location):
  now = datetime.now(TIMEZONE)
  yesterday = (now - timedelta(days=1)).strftime("%Y-%m-%d")
  today = now.strftime("%Y-%m-%d")

  try:
    data = get_ozone_data(
      latitude=location["latitude"],
      longitude=location["longitude"],
      start_date=yesterday,
      end_date=today,
    )
    hourly_data = data.get("hourly", {})

    save_ozone_data(
      location_id=location["id"],
      times=hourly_data.get("time", []),
      ozone_values=hourly_data.get("ozone", []),
      temp_values=hourly_data.get("temperature", []),
      rain_values=hourly_data.get("rain", []),
      humidity_values=hourly_data.get("relative_humidity", []),
      wind_values=hourly_data.get("wind_speed", []),
    )
    return f"Location {location['id']} updated successfully."
  except Exception as e:
    return f"Failed to update location {location['id']}: {e}"

def should_update_ozone_data():
  if is_data_updated_for_current_hour():
    print(
      "[AUTO-UPDATE CHECK] "
      "Current data already updated. Update not required"
    )
    return False

  print(
    "[AUTO-UPDATE CHECK] "
    "Current data not available. Update required."
  )
  return True

def update_ozone_data():
  print("Updating ozone & meteorology data (Parallel Fetching)...")
  with ThreadPoolExecutor(max_workers=5) as executor:
    futures = [
      executor.submit(fetch_and_save_single_location, loc)
      for loc in LOCATIONS
    ]
    for future in as_completed(futures):
      print(future.result())

  delete_old_data()
  print("Data update completed.")

@app.route("/")
def home():
  return "OzoneCast Backend is running!"

@app.route("/api/cron")
def cron_trigger():
  update_ozone_data()
  return jsonify({"status": "success", "message": "Ozone data updated via Vercel Cron"}), 200

@app.route("/api/ozone")
def ozone_all():
  if should_update_ozone_data():
    update_start = time.time()
    try:
      update_ozone_data()
    except Exception as e:
      print(f"[AUTO-UPDATE ERROR] Failed to update data at /api/ozone: {e}")
    print(f"[TIME] Update data all location: {time.time() - update_start:.2f}s")

  rows = get_last_24_hours()
  locations = {}

  for row in rows:
    loc_id = row[0]
    dt_val = row[1]
    oz_val = row[2]

    if loc_id not in locations:
      locations[loc_id] = []
    locations[loc_id].append(
        {"datetime": dt_val.strftime("%Y-%m-%dT%H:%M"), "ozone": oz_val}
    )
  return jsonify({"locations": locations})

@app.route("/api/ozone/<int:location_id>")
def ozone_by_location(location_id):

  if should_update_ozone_data():
    update_start = time.time()

    try:
      update_ozone_data()
    except Exception as e:
      print(
        f"[AUTO-UPDATE ERROR] "
        f"Failed update location {location_id}: {e}"
      )

    print(
      f"[TIME] Update data location {location_id}: "
      f"{time.time() - update_start:.2f}s"
    )

  db_start = time.time()
  rows = get_last_24_hours(location_id)

  print(
    f"[TIME] get_last_24_hours ONLY: "
    f"{time.time() - db_start:.2f}s"
  )
  chart_data = []
  for loc_id, dt_val, oz_val, temp, rain, hum, wind in rows:
    chart_data.append({
      "datetime": dt_val.strftime("%Y-%m-%dT%H:%M"),
      "hour": dt_val.hour,
      "ozone": oz_val,
      "temperature": temp,
      "rain": rain,
      "humidity": hum,
      "wind_speed": wind,
    })

  chart_data.sort(key=lambda x: x["datetime"])

  current_data = (
    max(chart_data, key=lambda x: x["datetime"]) if chart_data else None
  )
  recent_lags = (
    [d["ozone"] for d in chart_data[-3:]][::-1]
    if len(chart_data) >= 3
    else []
  )
  
  if not current_data:
    print(f"[PREDICT FAILED] No current data available for location {location_id}")
    predicted_ozone = None
  else:
    latest_temp = current_data["temperature"]
    latest_rain = current_data["rain"]
    latest_hum = current_data["humidity"]
    latest_wind = current_data["wind_speed"]

  model_start = time.time()
  predicted_ozone = predict_next_hour(
    location_id=location_id,
    recent_lags=recent_lags,
    temp=latest_temp,
    rain=latest_rain,
    humidity=latest_hum,
    wind=latest_wind,
  )
  print(f"[TIME] prediction: {time.time() - model_start:.2f}s")

  if predicted_ozone is None and current_data:
    print(f"[FALLBACK] Using actual data for location {location_id}")
    predicted_ozone = current_data["ozone"]

  return jsonify({
    "location_id": location_id,
    "current": current_data,
    "predicted_ozone": round(predicted_ozone, 2)
    if predicted_ozone is not None
    else 0,
    "history_24h": chart_data,
  })

init_database()

if __name__ == "__main__":
  app.run(debug=False, port=5000)