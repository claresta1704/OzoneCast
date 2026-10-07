import requests

AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
WEATHER_URL = "https://api.open-meteo.com/v1/forecast"

def get_ozone_data(latitude, longitude, start_date, end_date):
    """Taking real-time ozone data from Open-Meteo API"""
    aq_params = {
        "latitude": latitude,
        "longitude": longitude,
        "hourly": "ozone",
        "timezone": "Asia/Jakarta",
        "start_date": start_date,
        "end_date": end_date,
    }
    aq_resp = requests.get(AIR_QUALITY_URL, params=aq_params)
    aq_resp.raise_for_status()
    aq_data = aq_resp.json()

    weather_params = {
        "latitude": latitude,
        "longitude": longitude,
        "hourly": (
            "temperature_2m,rain,relative_humidity_2m,wind_speed_10m"
        ),
        "timezone": "Asia/Jakarta",
        "start_date": start_date,
        "end_date": end_date,
    }
    weather_resp = requests.get(WEATHER_URL, params=weather_params)
    weather_resp.raise_for_status()
    weather_data = weather_resp.json()

    return {
        "hourly": {
           "time": aq_data.get("hourly", {}).get("time", []),
           "ozone": aq_data.get("hourly", {}).get("ozone", []),
           "temperature": weather_data.get("hourly", {}).get(
               "temperature_2m", []
            ),
            "rain": weather_data.get("hourly", {}).get("rain", []),
            "relative_humidity": weather_data.get("hourly", {}).get(
                "relative_humidity_2m", []
            ),
            "wind_speed": weather_data.get("hourly", {}).get(
                "wind_speed_10m", []
            ),
        }
    }