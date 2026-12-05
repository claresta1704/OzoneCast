'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { calculateISPU, getISPUCategory } from '@/utils/ispu';
import { Sun, Moon } from 'lucide-react';

const InteractiveMap = dynamic(() => import('@/components/InteractiveMap'), {
  ssr: false,
  loading: () => (
    <div className="map-loading-placeholder loading-text">
      Loading Map...
    </div>
  ),
});

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const AREA_DESCRIPTIONS = [
  'Jakarta Pusat dan Sekitarnya',
  'Depok dan Sekitarnya',
  'Bekasi dan Sekitarnya',
  'Kab. Tangerang dan Sekitarnya',
  'Cikarang dan Sekitarnya',
  'Tangerang Selatan dan Sekitarnya',
  'Kep. Seribu Barat dan Sekitarnya',
  'Kep. Seribu Selatan dan Sekitarnya',
  'Kab. Bogor Barat dan Sekitarnya',
  'Kota Bogor dan Sekitarnya',
];

function getMatchedAreaIndex(lat, lon) {
  const areasBox = [
    { index: 0, latMin: -6.2, latMax: -5.8, lonMin: 106.6, lonMax: 107.0, name: 'AREA 1' },
    { index: 1, latMin: -6.6, latMax: -6.2, lonMin: 106.6, lonMax: 107.0, name: 'AREA 2' },
    { index: 2, latMin: -6.2, latMax: -5.8, lonMin: 107.0, lonMax: 107.4, name: 'AREA 3' },
    { index: 3, latMin: -6.2, latMax: -5.8, lonMin: 106.2, lonMax: 106.6, name: 'AREA 4' },
    { index: 4, latMin: -6.6, latMax: -6.2, lonMin: 107.0, lonMax: 107.4, name: 'AREA 5' },
    { index: 5, latMin: -6.6, latMax: -6.2, lonMin: 106.2, lonMax: 106.6, name: 'AREA 6' },
    { index: 6, latMin: -5.8, latMax: -5.4, lonMin: 106.2, lonMax: 106.6, name: 'AREA 7' },
    { index: 7, latMin: -5.8, latMax: -5.4, lonMin: 106.6, lonMax: 107.0, name: 'AREA 8' },
    { index: 8, latMin: -7.0, latMax: -6.6, lonMin: 106.2, lonMax: 106.6, name: 'AREA 9' },
    { index: 9, latMin: -7.0, latMax: -6.6, lonMin: 106.6, lonMax: 107.0, name: 'AREA 10' },
  ];

  for (const area of areasBox) {
    if (lat >= area.latMin && lat <= area.latMax && lon >= area.lonMin && lon <= area.lonMax) {
      return { apiIndex: area.index, areaName: area.name };
    }
  }
  return { apiIndex: 0, areaName: 'AREA 1' };
}

function formatDateTimeLabel(dateInput) {
  if (!dateInput) return '-';
  const parsedDate = new Date(dateInput);
  if (Number.isNaN(parsedDate.getTime())) return '-';

  const day = parsedDate.toLocaleDateString('en-GB', { day: '2-digit' });
  const month = parsedDate.toLocaleDateString('en-GB', { month: 'short' });
  const year = parsedDate.toLocaleDateString('en-GB', { year: 'numeric' });
  const time = parsedDate
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false })
    .replace(':', '.');

  return `${day} ${month} ${year}, ${time}`;
}

export default function Home() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locationName, setLocationName] = useState('Jakarta Pusat');
  const [userCoords, setUserCoords] = useState(null);
  const [matchedArea, setMatchedArea] = useState(null);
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
    const fetchData = (locIndex = 0) => {
      fetch(`${API_URL}/api/ozone/${locIndex}`)
        .then((res) => res.json())
        .then((resData) => {
          setData(resData);
          setLoading(false);
        })
        .catch((err) => {
          console.error("Failed fetching ozone data:", err);
          setLoading(false);
        });
    };

    if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          setUserCoords({ lat, lon });
          const matched = getMatchedAreaIndex(lat, lon);
          setMatchedArea(matched.areaName);

          try {
            const response = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=id`
            );
            const result = await response.json();
            const detectedLocation = result.locality;
            setLocationName(detectedLocation);
          } catch (e) {
            console.error("Gagal mendeteksi wilayah:", e);
            setLocationName('Jakarta Pusat');
          }

          fetchData(matched.apiIndex);
        },
        (error) => {
          console.log("Akses lokasi ditolak.");
          setLocationName('Jakarta Pusat');
          fetchData(0);
        },
        { timeout: 10000 }
      );
    } else {
      fetchData(0);
    }

    const interval = setInterval(() => {
      fetchData(0);
    }, 3600000);

    return () => clearInterval(interval);
  }, []);

  const handleScrollToOzoneInfo = (e) => {
    e.preventDefault();
    const target = document.getElementById('about-surface-ozone');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const currentOzone = data?.current?.ozone ?? 0;
  const predictOzone = data?.predicted_ozone ?? 0;

  const currentIspu = calculateISPU(currentOzone);
  const predictIspu = calculateISPU(predictOzone);

  const currentData = getISPUCategory(currentIspu);
  const predictData = getISPUCategory(predictIspu);

  const currentThumbPos = Math.min(Math.max((currentIspu / 300) * 100, 0), 100);
  const predictThumbPos = Math.min(Math.max((predictIspu / 300) * 100, 0), 100);

  const lastUpdateLabel = formatDateTimeLabel(data?.current?.datetime);

  const nextHourDate = (() => {
    if (data?.predicted_datetime) {
      return new Date(data.predicted_datetime);
    }
    if (!data?.current?.datetime) return null;
    const baseDate = new Date(data.current.datetime);
    if (Number.isNaN(baseDate.getTime())) return null;
    return new Date(baseDate.getTime() + 3600000);
  })();

  const nextHourLabel = formatDateTimeLabel(nextHourDate);

  const areas = Array.from({ length: 10 }, (_, i) => ({
    id: `area-${i + 1}`,
    name: `AREA ${i + 1}`,
    description: AREA_DESCRIPTIONS[i]
  }));

  const ispuLevels = [
    { label: 'Good', className: 'good' },
    { label: 'Moderate', className: 'moderate' },
    { label: 'Unhealthy', className: 'unhealthy' },
    { label: 'Very Unhealthy', className: 'very-unhealthy' },
    { label: 'Hazardous', className: 'hazardous' },
  ];

  return (
    <main className={`main-container${darkMode ? ' dark-mode' : ''}`}>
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

      <div className="content-wrapper">
        {userCoords ? (
          <div style={{ width: '100%', textAlign: 'left', marginBottom: '-4px' }}>
            <p style={{ fontSize: 'clamp(13px, 1.3vw, 17px)', fontWeight: '700', color: darkMode ? '#ffffff' : '#000000', margin: 0 }}>
              You are currently in <span>{matchedArea}</span>
            </p>
          </div>
        ) : (
          <div style={{ width: '100%', textAlign: 'left', marginBottom: '-4px' }}>
            <p style={{ fontSize: 'clamp(12px, 1.2vw, 16px)', fontWeight: '500', color: darkMode ? '#cbd5e1' : '#475569', margin: 0, fontStyle: 'italic' }}>
              We recommend enabling location access to view real-time air quality conditions in your area.
            </p>
          </div>
        )}

        <div className="ispu-level-legend">
          {ispuLevels.map((item) => (
            <div key={item.label} className="ispu-level-item">
              <span className={`ispu-level-dot ${item.className}`} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <div className="ispu-cards-container">
          {/* Current Card */}
          <div className="ispu-card-block">
            <div className="ispu-top-section">
              <div 
                className="ispu-glow-box"
                style={{'--glow-color': loading ? 'rgba(200,200,200,0.3)' : currentData.radialColor}}
              >
                <span className="ozone-caption">O₃ : <strong>{loading ? '...' : currentOzone}</strong><small> μg/m³</small></span>
                <span className="ispu-number">{loading ? '...' : currentIspu}</span>
                <span className="ispu-unit">ISPU</span>
              </div>
              <div className="ispu-info">
                <p className="update-time">Last Update : {loading ? '...' : lastUpdateLabel}</p>
                <h2 className="location-name">{locationName}</h2>
                <p className="status-level">
                  Level:{' '}
                  {loading ? (
                    <span className="loading-text">Loading...</span>
                  ) : (
                    <span 
                      className="status-level-text"
                      style={{'--level-color': currentData.hexColor}}
                    >
                      {currentData.status}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="ispu-bottom-section">
              <div className="meter-bar-container">
                <div 
                  className="meter-thumb" 
                  style={{'--thumb-pos': `${loading ? 0 : currentThumbPos}%`}} 
                />
              </div>
              <div className="preventive-box">
                <div className="icon-warning">!</div>
                <p className={`preventive-text ${loading ? 'loading-text' : ''}`}>
                  {loading ? 'Loading preventive action...' : currentData.preventive}
                </p>
              </div>
            </div>
          </div>

          {/* Prediction Card */}
          <div className="ispu-card-block">
            <div className="ispu-top-section">
              <div 
                className="ispu-glow-box"
                style={{'--glow-color': loading ? 'rgba(200,200,200,0.3)' : predictData.radialColor}}
              >
                <span className="ozone-caption">O₃ : <strong>{loading ? '...' : predictOzone}</strong><small> μg/m³</small></span>
                <span className="ispu-number">{loading ? '...' : predictIspu}</span>
                <span className="ispu-unit">ISPU</span>
              </div>
              <div className="ispu-info">
                <p className="update-time">
                  {loading || nextHourLabel === '-'
                    ? 'Prediction for the next hour'
                    : `Prediction for the next hour (${nextHourLabel})`}
                </p>
                <h2 className="location-name">{locationName}</h2>
                <p className="status-level">
                  Level:{' '}
                  {loading ? (
                    <span className="loading-text">Loading...</span>
                  ) : (
                    <span 
                      className="status-level-text"
                      style={{'--level-color': predictData.hexColor}}
                    >
                      {predictData.status}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="ispu-bottom-section">
              <div className="meter-bar-container">
                <div 
                  className="meter-thumb" 
                  style={{'--thumb-pos': `${loading ? 0 : predictThumbPos}%`}} 
                />
              </div>
              <div className="preventive-box">
                <div className="icon-warning">!</div>
                <p className={`preventive-text ${loading ? 'loading-text' : ''}`}>
                  {loading ? 'Loading preventive action...' : predictData.preventive}
                </p>
              </div>
            </div>
          </div>
        </div>

        <a
          href="#about-surface-ozone"
          onClick={handleScrollToOzoneInfo}
          className="know-more-link"
        >
          <strong> WANT TO KNOW MORE ABOUT SURFACE OZONE?</strong>
        </a>

        <div className="bottom-section-grid">
          <div className="map-column">
            {userCoords && (
              <p className="section-text" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                <svg width="18" height="22" viewBox="0 0 24 24" fill="#EF4444" stroke="#000000" strokeWidth="1.2" style={{ flexShrink: 0 }}>
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                </svg>
                <span>is current your location. Explore the map below to view full area coverage</span>
              </p>
            )}
            <div className="map-card-wrapper">
              <InteractiveMap userLocation={userCoords} />
            </div>
          </div>

          <div className="buttons-column">
            <p className="section-text choose-area-text">We monitor 10 key locations across <strong>Jabodetabek</strong>.<br />
                Choose the area below</p>
            <div className="area-buttons-grid">
              {areas.map((area) => (
                <Link key={area.id} href={`/area/${area.id}`} className="area-btn-link">
                  <button className="area-btn">
                    <span>{area.name}</span>
                    <span style={{ display: 'block', fontSize: '0.78em', fontWeight: '600', color: '#1E293B', marginTop: '2px' }}>
                      {area.description}
                    </span>
                  </button>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <section id="about-surface-ozone" className="ozone-info-section">
          <p className="ozone-info-text">
            We predict surface ozone (O₃) pollutants across 10 areas in Jabodetabek.<br/>Surface ozone is a harmful, invisible air pollutant that can trap air in the alveoli and cause shortness of breath. It forms through complex chemical reactions involving nitrogen oxides and volatile organic compounds in the presence of heat and sunlight, and its levels tend to rise during hot daytime weather.<br/>This application predicts surface ozone for the next hour from now and provides preventive recommendations to increase your awareness and protect you from the hazards of surface ozone pollution.
          </p>
          <p className="ozone-info-regulation">
            ISPU calculation formulas, indicator colors, and preventive action determinations are adapted from Minister of Environment and Forestry Regulation No. 14 of 2020. Find it{' '}
            <a
              href="https://peraturan.bpk.go.id/Details/163466/permen-lhk-no-14-tahun-2020"
              target="_blank"
              rel="noopener noreferrer"
              className="regulation-link"
            >
              here
            </a>
            .
          </p>
        </section>
      </div>

      <Image
        src={darkMode ? "/gedung1-dark.svg" : "/gedung1.svg"}
        alt="Building Background"
        width={1440}
        height={300}
        className="building-bg"
        priority
      />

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