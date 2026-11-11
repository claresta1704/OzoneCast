'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { calculateISPU, getISPUCategory } from '@/utils/ispu';
import { Sun, Moon } from 'lucide-react';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });
const InteractiveMap = dynamic(() => import('@/components/InteractiveMap'), {
  ssr: false,
  loading: () => (
    <div className="map-loading-placeholder loading-text">
      Loading Area Map...
    </div>
  ),
});

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function AreaDetailPage() {
  const params = useParams();
  const rawId = params?.id || 'area-1';

  const areaNumber = parseInt(rawId.replace('area-', ''), 10) || 1;
  const locationId = areaNumber - 1;

  const [apiData, setApiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('ozone_dark_mode') === 'true';
    }
    return true;
  });

  useEffect(() => {
    localStorage.setItem('ozone_dark_mode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const fetchData = () => {
      fetch(`${API_URL}/api/ozone/${locationId}`)
        .then((res) => res.json())
        .then((data) => {
          setApiData(data);
          setLoading(false);
        })
        .catch((err) => {
          console.error("Failed fetching area data:", err);
          setLoading(false);
        });
    };

    fetchData();

    const interval = setInterval(() => {
      fetchData();
    }, 3600000);

    return () => clearInterval(interval);
  }, [locationId]);

  const areaTitle = `Area ${areaNumber}`;

  // Current Data
  const currentOzone = apiData?.current?.ozone ?? 0;
  const currentIspu = calculateISPU(currentOzone);
  const currentData = getISPUCategory(currentIspu);
  const currentThumbPos = Math.min(Math.max((currentIspu / 300) * 100, 0), 100);

  // Prediction Data
  const predictOzone = apiData?.predicted_ozone ?? 0;
  const predictIspu = calculateISPU(predictOzone);
  const predictData = getISPUCategory(predictIspu);
  const predictThumbPos = Math.min(Math.max((predictIspu / 300) * 100, 0), 100);

  const lastTime = apiData?.current?.datetime
    ? new Date(apiData.current.datetime).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + " WIB"
    : "-";

  // Grafik 24 jam
  const historyList = apiData?.history_24h || [];
  const xValues = historyList.map((_, index) => index);
  const tickLabels = historyList.map((d) => `${d.hour}:00`);
  const yValues = historyList.map((d) => calculateISPU(d.ozone));
  const barColors = yValues.map((val) => getISPUCategory(val).colorHex);

  const formatDateTimeRange = () => {
    if (!historyList || historyList.length === 0) return '';
    const startObj = new Date(historyList[0].datetime);
    const endObj = new Date(historyList[historyList.length - 1].datetime);
    const options = { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    };

    // 'id-ID' agar otomatis jadi bahasa indonesia (Nov, Des, dll) atau 'en-US' untuk inggris
    const formatter = new Intl.DateTimeFormat('id-ID', options);

    return ` (${formatter.format(startObj)} - ${formatter.format(endObj)})`;
  };

  return (
    <main className={`main-container page-area${darkMode ? ' dark-mode' : ''}`}>
      <header className="header-container">
        <div className="logo-brand">
          <Image
            src="/icon.png"
            alt="OzoneCast Logo"
            width={32}
            height={32}
            className="logo-icon"
            priority
          />
          <h1 className="logo-title">
            <span className="text-ozone">Ozone</span>
            <span className="text-cast">Cast</span>
          </h1>
        </div>
        <p className="header-description">
          We predict ozone concentration in your area to help you plan your outdoor activities safely
        </p>
      </header>

      <div className="content-wrapper area-main-content">
        <div className="area-content-layout">
          {/* LEFT CONTENT */}
          <div className="area-left-content">
            <div className="area-header-action">
              <h2 className="area-title-text">{areaTitle}</h2>
              <Link href="/" className="back-btn-grad">
                Back
              </Link>
            </div>

            {/* Top Cards Layout */}
            <div className="area-top-cards-layout">
              {/* Current & Prediction Cards */}
              <div className="area-cards-group">
                {/* Current Card */}
                <div className="ispu-card-block">
                  <div className="ispu-top-section">
                    <div
                      className="ispu-glow-box"
                      style={{ '--glow-color': loading ? 'rgba(200,200,200,0.3)' : currentData.radialColor }}
                    >
                      <span className="ozone-caption">O₃ : <strong>{loading ? '...' : currentOzone}</strong><small> μg/m³</small></span>
                      <span className="ispu-number">{loading ? '...' : currentIspu}</span>
                      <span className="ispu-unit">ISPU</span>
                    </div>
                  </div>
                  <div className="ispu-bottom-section column-layout">
                    <div className="meter-bar-container full-width">
                      <div
                        className="meter-thumb"
                        style={{ '--thumb-pos': `${loading ? 0 : currentThumbPos}%` }}
                      />
                    </div>
                    <div className="ispu-info">
                      <p className="update-time">Last update: {loading ? '...' : lastTime}</p>
                      <p className="status-level">
                        Level:{' '}
                        {loading ? (
                          <span className="loading-text">Loading...</span>
                        ) : (
                          <span
                            className="status-level-text"
                            style={{ '--level-color': currentData.hexColor }}
                          >
                            {currentData.status}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Prediction Card */}
                <div className="ispu-card-block">
                  <div className="ispu-top-section">
                    <div
                      className="ispu-glow-box"
                      style={{ '--glow-color': loading ? 'rgba(200,200,200,0.3)' : predictData.radialColor }}
                    >
                      <span className="ozone-caption">O₃ : <strong>{loading ? '...' : predictOzone}</strong><small> μg/m³</small></span>
                      <span className="ispu-number">{loading ? '...' : predictIspu}</span>
                      <span className="ispu-unit">ISPU</span>
                    </div>
                  </div>
                  <div className="ispu-bottom-section column-layout">
                    <div className="meter-bar-container full-width">
                      <div
                        className="meter-thumb"
                        style={{ '--thumb-pos': `${loading ? 0 : predictThumbPos}%` }}
                      />
                    </div>
                    <div className="ispu-info">
                      <p className="update-time">Prediction for the next hour</p>
                      <p className="status-level">
                        Level:{' '}
                        {loading ? (
                          <span className="loading-text">Loading...</span>
                        ) : (
                          <span
                            className="status-level-text"
                            style={{ '--level-color': predictData.hexColor }}
                          >
                            {predictData.status}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Preventive Actions Card */}
              <div className="ispu-card-block preventive-card-block">
                <h3 className="preventive-title">
                  Preventive Actions for The Next Hour
                </h3>
                {loading ? (
                  <div className="preventive-item">
                    <div className="icon-warning">!</div>
                    <p className="preventive-text loading-text">
                      Loading preventive actions...
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {predictData.actions.map((act, idx) => (
                      <div key={idx} className="preventive-item" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="icon-warning">!</div>
                        <p className="preventive-text" style={{ margin: 0 }}>{act}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Panel Bawah: Peta & Grafik Tren */}
      <div className="bottom-white-panel">
        <div className="bottom-white-panel-content area-bottom-grid">

          {/* Peta Square dengan Border Biru Dashboard */}
          <div className="area-map-square-wrapper">
            <InteractiveMap areaNumber={areaNumber} />
          </div>

          {/* Grafik tren 24 jam */}
          <div className="chart-container">
            <h3 className="chart-title">
              24-Hour Trend{formatDateTimeRange()}
            </h3>

            <div className="chart-wrapper">
              {!loading && historyList.length > 0 ? (
                <Plot
                  data={[
                    {
                      x: xValues,
                      y: yValues,
                      type: 'bar',
                      marker: { color: barColors },
                      hovertemplate:
                        'Hour: %{customdata}<br>ISPU: <b>%{y}</b><extra></extra>',
                      customdata: tickLabels,
                    },
                  ]}
                  layout={{
                    autosize: true,
                    dragmode: false,
                    hovermode: 'closest',
                    margin: { l: 30, r: 10, t: 10, b: 30 },
                    xaxis: {
                      tickmode: 'array',
                      tickvals: xValues,
                      ticktext: tickLabels,
                      dtick: 1,
                      tickangle: 50,
                      showgrid: true,
                      gridcolor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0,0,0,0.2)',
                      tickfont: { size: 10, color: darkMode ? '#FFFFFF' : '#64748B' },
                      fixedrange: true,
                    },
                    yaxis: {
                      range: [0, 360],
                      dtick: 90,
                      showgrid: true,
                      gridcolor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0,0,0,0.2)',
                      tickfont: { size: 10, color: darkMode ? '#FFFFFF' : '#64748B' },
                      fixedrange: true,
                    },
                    paper_bgcolor: 'rgba(0,0,0,0)',
                    plot_bgcolor: 'rgba(0,0,0,0)',
                  }}
                  config={{
                    responsive: true,
                    displayModeBar: false,
                    scrollZoom: false,
                    doubleClick: false,
                    staticPlot: false,
                  }}
                  className="chart-wrapper"
                />
              ) : (
                <div className="chart-loading-placeholder loading-text">
                  {loading ? 'Loading chart...' : 'No historical data available'}
                </div>
              )}
            </div>

            {/* Legend Warna */}
            <div className="chart-legend">
              <div className="legend-item">
                <div className="legend-color-dot good" /> Good
              </div>
              <div className="legend-item">
                <div className="legend-color-dot moderate" /> Moderate
              </div>
              <div className="legend-item">
                <div className="legend-color-dot unhealthy" /> Unhealthy
              </div>
              <div className="legend-item">
                <div className="legend-color-dot very-unhealthy" /> Very Unhealthy
              </div>
              <div className="legend-item">
                <div className="legend-color-dot hazardous" /> Hazardous
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dark Mode Toggle */}
      <button
        type="button"
        className={`theme-toggle${darkMode ? ' theme-toggle-dark' : ''}`}
        onClick={() => setDarkMode((previousMode) => !previousMode)}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to light mode'}
        title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {darkMode ? (
          <Moon size={25} strokeWidth={1.8} />
        ) : (
          <Sun size={25} strokeWidth={1.8} />
        )}
      </button>
    </main>
  );
}