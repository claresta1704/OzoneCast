from datetime import datetime, timedelta
import os
from zoneinfo import ZoneInfo
from dotenv import load_dotenv
import psycopg2
from psycopg2.extras import execute_values
load_dotenv()

TIMEZONE = ZoneInfo("Asia/Jakarta")

def get_connection():
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        raise ValueError("DATABASE_URL not found in .env!")
    return psycopg2.connect(db_url)

def init_database():
    connection = get_connection()
    cursor = connection.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS ozone_data (
            id SERIAL PRIMARY KEY,
            location_id INTEGER NOT NULL,
            datetime TIMESTAMP NOT NULL,
            ozone REAL,
            temperature REAL,
            rain REAL,
            humidity REAL,
            wind_speed REAL,
            UNIQUE(location_id, datetime)
        )
    """)
    connection.commit()
    cursor.close()
    connection.close()

def save_ozone_data(
    location_id,
    times,
    ozone_values,
    temp_values,
    rain_values,
    humidity_values,
    wind_values,
):
    connection = get_connection()
    cursor = connection.cursor()
    now = datetime.now(TIMEZONE)

    latest_hour = now.replace(minute=0, second=0, microsecond=0)
    earliest_hour = latest_hour - timedelta(hours=24)

    records_to_insert = []
    for t, oz, temp, rain, hum, wind in zip(
        times,
        ozone_values,
        temp_values,
        rain_values,
        humidity_values,
        wind_values,
    ):
        if None in (oz, temp, rain, hum, wind):
            continue

        data_time = datetime.fromisoformat(t).replace(tzinfo=TIMEZONE)
        if earliest_hour <= data_time <= latest_hour:
            records_to_insert.append((
                location_id,
                data_time.replace(tzinfo=None),
                float(oz),
                float(temp),
                float(rain),
                float(hum),
                float(wind),
            ))

    if records_to_insert:
        query = """
            INSERT INTO ozone_data (location_id, datetime, ozone, temperature, rain, humidity, wind_speed)
            VALUES %s
            ON CONFLICT (location_id, datetime)
            DO UPDATE SET 
                ozone = EXCLUDED.ozone,
                temperature = EXCLUDED.temperature,
                rain = EXCLUDED.rain,
                humidity = EXCLUDED.humidity,
                wind_speed = EXCLUDED.wind_speed
        """
        execute_values(cursor, query, records_to_insert)

    connection.commit()
    cursor.close()
    connection.close()

def delete_old_data():
    connection = get_connection()
    cursor = connection.cursor()
    now = datetime.now(TIMEZONE)
    latest_hour = now.replace(minute=0, second=0, microsecond=0)
    earliest_hour = latest_hour - timedelta(hours=24)

    cursor.execute(
        """
        DELETE FROM ozone_data
        WHERE datetime < %s
    """,
        (earliest_hour.replace(tzinfo=None),),
    )
    connection.commit()
    cursor.close()
    connection.close()

def get_last_24_hours(location_id=None):
    connection = get_connection()
    cursor = connection.cursor()
    now = datetime.now(TIMEZONE)
    latest_hour = now.replace(minute=0, second=0, microsecond=0)
    earliest_hour = latest_hour - timedelta(hours=24)

    if location_id is not None:
        cursor.execute(
            """
            SELECT location_id, datetime, ozone, temperature, rain, humidity, wind_speed
            FROM ozone_data
            WHERE location_id = %s AND datetime >= %s
            ORDER BY datetime ASC
        """,
            (
                location_id,
                earliest_hour.replace(tzinfo=None),
            ),
        )
    else:
        cursor.execute(
            """
            SELECT location_id, datetime, ozone, temperature, rain, humidity, wind_speed
            FROM ozone_data
            WHERE datetime >= %s
            ORDER BY location_id, datetime ASC
        """,
            (earliest_hour.replace(tzinfo=None),),
        )

    rows = cursor.fetchall()
    cursor.close()
    connection.close()
    return rows

def is_data_updated_for_current_hour():
    connection = get_connection()
    cursor = connection.cursor()
    now = datetime.now(TIMEZONE)
    current_hour = now.replace(
        minute=0,
        second=0,
        microsecond=0,
    )

    cursor.execute(
        """
        SELECT COUNT(DISTINCT location_id)
        FROM ozone_data
        WHERE datetime = %s
        """,
        (current_hour.replace(tzinfo=None),),
    )

    count = cursor.fetchone()[0]
    cursor.close()
    connection.close()

    return count >= 10

if __name__ == "__main__":
    try:
        init_database()
        print("PostgreSQL connected successfully!")
        print("ozone_data table with weather columns is ready!")
    except Exception as e:
        print("Database error:", e)