import os
import joblib
import numpy as np
import pandas as pd
import seaborn as sns
import matplotlib.pyplot as plt

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OZONE_PATH = os.path.join(BASE_DIR, "open-meteo-ozone.csv")
METEO_PATH = os.path.join(BASE_DIR, "open-meteo-meteorologi.csv")

df_ozone = pd.read_csv(OZONE_PATH, skiprows=12)
df_meteo = pd.read_csv(METEO_PATH, skiprows=12)

df_merged = pd.merge(df_ozone, df_meteo, on=["location_id", "time"], how="inner")
df_merged["time"] = pd.to_datetime(df_merged["time"])

df_merged = df_merged.rename(columns={
    "ozone (μg/m³)": "ozone",
    "temperature_2m (°C)": "temperature",
    "rain (mm)": "rain",
    "relative_humidity_2m (%)": "relative_humidity",
    "wind_speed_10m (km/h)": "wind_speed"
})

eval_rows = []
all_test_predictions = []
loc_24h_samples = {}
locations = sorted(df_merged["location_id"].unique())

print("Memuat model .pkl dan mengevaluasi data pengujian 20%...")

for loc_id in locations:
    df_loc = df_merged[df_merged["location_id"] == loc_id].copy()
    df_loc = df_loc.sort_values(by="time").reset_index(drop=True)
    
    df_loc["lag_1"] = df_loc["ozone"].shift(1)
    df_loc["lag_2"] = df_loc["ozone"].shift(2)
    df_loc["lag_3"] = df_loc["ozone"].shift(3)
    
    # Drop Missing Value
    df_loc = df_loc.dropna(subset=["lag_1", "lag_2", "lag_3", "ozone", "temperature", "rain", "relative_humidity", "wind_speed"]).reset_index(drop=True)
    
    # Split Data Pengujian (20% Terakhir)
    unique_times = sorted(df_loc["time"].unique())
    split_index = int(len(unique_times) * 0.80)
    split_time = unique_times[split_index]
    
    test_data = df_loc[df_loc["time"] >= split_time].copy()
    
    features_s1 = ["lag_1", "lag_2", "lag_3"]
    features_s2 = ["lag_1", "lag_2", "lag_3", "temperature", "rain", "relative_humidity", "wind_speed"]

    # Load Model Skenario 1
    path_s1 = os.path.join(BASE_DIR, "skenario1", f"ozone_model_loc_{loc_id + 1}.pkl")
    m1 = joblib.load(path_s1)
    test_data["pred_s1"] = m1.predict(test_data[features_s1])

    # Load Model Skenario 2
    path_s2 = os.path.join(BASE_DIR, "skenario2", f"ozone_model_loc_{loc_id + 1}.pkl")
    m2 = joblib.load(path_s2)
    test_data["pred_s2"] = m2.predict(test_data[features_s2])   
    
    # Hitung Metrik Evaluasi (MAE, RMSE, R2)
    y_true = test_data["ozone"].values
    pred_s1 = test_data["pred_s1"].values
    pred_s2 = test_data["pred_s2"].values
    
    # Metrik S1
    mae_1 = np.mean(np.abs(y_true - pred_s1))
    rmse_1 = np.sqrt(np.mean((y_true - pred_s1)**2))
    r2_1 = 1 - (np.sum((y_true - pred_s1)**2) / np.sum((y_true - np.mean(y_true))**2))
    
    # Metrik S2
    mae_2 = np.mean(np.abs(y_true - pred_s2))
    rmse_2 = np.sqrt(np.mean((y_true - pred_s2)**2))
    r2_2 = 1 - (np.sum((y_true - pred_s2)**2) / np.sum((y_true - np.mean(y_true))**2))
    
    loc_name = f"Location_{loc_id + 1}"
    eval_rows.append({"location_name": loc_name, "scenario": "Skenario 1", "mae": round(mae_1, 4), "rmse": round(rmse_1, 4), "r2": round(r2_1, 4)})
    eval_rows.append({"location_name": loc_name, "scenario": "Skenario 2", "mae": round(mae_2, 4), "rmse": round(rmse_2, 4), "r2": round(r2_2, 4)})
    
    all_test_predictions.append(test_data[["time", "ozone", "pred_s1", "pred_s2"]])
    loc_24h_samples[loc_id] = test_data.tail(24).copy()

# Simpan ke tabel evaluation_results.csv
df_eval = pd.DataFrame(eval_rows)
df_eval.to_csv(os.path.join(BASE_DIR, "evaluation_results.csv"), index=False)
print("Hasil evaluasi berhasil diperbarui di evaluation_results.csv")

plt.style.use('seaborn-v0_8-whitegrid' if 'seaborn-v0_8-whitegrid' in plt.style.available else 'default')

# Grafik 1: Perbandingan Metrik Evaluasi (MAE, RMSE, R2) Skenario 1 vs Skenario 2 (Vertikal)
def extract_num(val):
    return int(str(val).split('_')[-1]) if '_' in str(val) else int(val)

p_mae = df_eval.pivot(index="location_name", columns="scenario", values="mae").sort_index(key=lambda x: x.map(extract_num))
p_rmse = df_eval.pivot(index="location_name", columns="scenario", values="rmse").sort_index(key=lambda x: x.map(extract_num))
p_r2 = df_eval.pivot(index="location_name", columns="scenario", values="r2").sort_index(key=lambda x: x.map(extract_num))

short_labels = [f"Loc {i+1}" for i in range(len(p_mae))]
p_mae.index, p_rmse.index, p_r2.index = short_labels, short_labels, short_labels

fig, axes = plt.subplots(3, 1, figsize=(15, 20))
fig.suptitle("Perbandingan Performa Model Per Lokasi: Skenario 1 vs Skenario 2", fontsize=26, fontweight='bold', y=1.01)

# MAE
p_mae.plot(kind='bar', ax=axes[0], color=['#5C67BA', '#00F2FE'], width=0.7)
axes[0].set_title("MAE (Mean Absolute Error) - (μg/m³)", fontsize=22, fontweight='bold', pad=14)
axes[0].set_xlabel("")
axes[0].set_ylabel("MAE", fontsize=20, fontweight='bold', labelpad=10)
axes[0].tick_params(axis='x', labelsize=25, rotation=0)
axes[0].tick_params(axis='y', labelsize=19)
axes[0].legend(fontsize=20)

# RMSE
p_rmse.plot(kind='bar', ax=axes[1], color=['#5C67BA', '#00F2FE'], width=0.7)
axes[1].set_title("RMSE (Root Mean Squared Error) - (μg/m³)", fontsize=22, fontweight='bold', pad=14)
axes[1].set_xlabel("")
axes[1].set_ylabel("RMSE", fontsize=20, fontweight='bold', labelpad=10)
axes[1].tick_params(axis='x', labelsize=25, rotation=0)
axes[1].tick_params(axis='y', labelsize=19)
axes[1].legend(fontsize=20)

# R2
p_r2.plot(kind='bar', ax=axes[2], color=['#5C67BA', '#00F2FE'], width=0.7)
axes[2].set_title("R² (Koefisien Determinasi)", fontsize=22, fontweight='bold', pad=14)
axes[2].set_xlabel("Lokasi", fontsize=21, fontweight='bold', labelpad=12)
axes[2].set_ylabel("Skor R²", fontsize=20, fontweight='bold', labelpad=10)
axes[2].set_ylim(min(df_eval['r2'].min()*0.95, 0.8), 1.02)
axes[2].tick_params(axis='x', labelsize=25, rotation=0)
axes[2].tick_params(axis='y', labelsize=19)
axes[2].legend(fontsize=20)

plt.tight_layout()
plt.savefig(os.path.join(BASE_DIR, "perbandingan_metrik_evaluasi.png"), dpi=300, bbox_inches='tight')
plt.close()

# Grafik 2: Matriks Korelasi Variabel Meteorologi vs Ozon
df_corr_input = df_merged.rename(columns={
    "ozone": "Ozon (O₃)",
    "temperature": "Suhu Udara",
    "relative_humidity": "Kelembapan",
    "wind_speed": "Kecepatan Angin",
    "rain": "Curah Hujan"
})

corr_cols = ["Ozon (O₃)", "Suhu Udara", "Kelembapan", "Kecepatan Angin", "Curah Hujan"]
corr_matrix = df_corr_input[corr_cols].dropna().corr()

plt.figure(figsize=(10, 8.5))
ax_corr = sns.heatmap(
    corr_matrix,
    annot=True,
    cmap="mako",
    fmt=".2f",
    linewidths=0.6,
    vmin=-1,
    vmax=1,
    annot_kws={"size": 25, "weight": "bold"},
    cbar_kws={"shrink": 0.85}
)
ax_corr.tick_params(axis='x', labelsize=20, rotation=25)
ax_corr.tick_params(axis='y', labelsize=20, rotation=0)
cbar = ax_corr.collections[0].colorbar
cbar.ax.tick_params(labelsize=18)
plt.title("Matriks Korelasi Meteorologi vs Ozon (Rata-Rata Jabodetabek)", fontsize=20, fontweight='bold', pad=16)
plt.tight_layout()
plt.savefig(os.path.join(BASE_DIR, "matriks_korelasi_rata_rata.png"), dpi=300, bbox_inches='tight')
plt.close()

# Grafik 3: Perbandingan Kedekatan Nilai Aktual vs Prediksi (Sample 24 Jam Terakhir Data Uji)
sample_loc_id = locations[0]
df_24h_sample = loc_24h_samples[sample_loc_id].copy()
x_time_labels = df_24h_sample["time"].dt.strftime("%H:%M")

min_time = df_24h_sample["time"].min()
max_time = df_24h_sample["time"].max()

fig, ax = plt.subplots(figsize=(15.5, 7.5))
ax.plot(x_time_labels, df_24h_sample["ozone"], marker='o', markersize=7.5, color='#111111', linewidth=3.2, label='Data Aktual (O3)', linestyle='-')
ax.plot(x_time_labels, df_24h_sample["pred_s1"], marker='s', markersize=7.5, color='#1D4ED8', linewidth=2.8, label='Prediksi Skenario 1 (Tanpa Meteo)', linestyle='--')
ax.plot(x_time_labels, df_24h_sample["pred_s2"], marker='^', markersize=8, color='#DC2626', linewidth=2.8, label='Prediksi Skenario 2 (Dengan Meteo)', linestyle='-.')

ax.set_title(f"Perbandingan Kedekatan Nilai Aktual vs Prediksi (Sample 24 Jam Terakhir Data Uji - Location {sample_loc_id + 1})", fontsize=20, fontweight='bold', pad=18)
ax.set_xlabel(f"Waktu (Jam) : {min_time} - {max_time}", fontweight='bold', fontsize=20, labelpad=10)
ax.set_ylabel("Konsentrasi Ozon (μg/m³)", fontweight='bold', fontsize=20, labelpad=10)
ax.tick_params(axis='x', labelsize=18, rotation=45)
ax.tick_params(axis='y', labelsize=18)
ax.legend(loc="upper right", frameon=True, fontsize=18)
ax.grid(True, linestyle=":", alpha=0.6)

plt.tight_layout()
plt.savefig(os.path.join(BASE_DIR, "perbandingan_prediksi_24jam_aktual.png"), dpi=300, bbox_inches='tight')
plt.close()
