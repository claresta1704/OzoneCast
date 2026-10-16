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

export default function Home() {
  const [data, setData] = useState(null);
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
      fetch(`${API_URL}/api/ozone/0`)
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

    fetchData();

    const interval = setInterval(() => {
      fetchData();
    }, 3600000);

    return () => clearInterval(interval);
  }, []);

  const currentOzone = data?.current?.ozone ?? 0;
  const predictOzone = data?.predicted_ozone ?? 0;

  const currentIspu = calculateISPU(currentOzone);
  const predictIspu = calculateISPU(predictOzone);

  const currentData = getISPUCategory(currentIspu);
  const predictData = getISPUCategory(predictIspu);

  const currentThumbPos = Math.min(Math.max((currentIspu / 300) * 100, 0), 100);
  const predictThumbPos = Math.min(Math.max((predictIspu / 300) * 100, 0), 100);

  const lastTime = data?.current?.datetime? new Date(data.current.datetime).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + " WIB" : "-";

  const areas = Array.from({ length: 10 }, (_, i) => ({
    id: `area-${i + 1}`,
    name: `AREA ${i + 1}`
  }));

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
                <p className="update-time">Last Update : {loading ? '...' : lastTime}</p>
                <h2 className="location-name">Jakarta Pusat</h2>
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
                <p className="update-time">Prediction for the next hour</p>
                <h2 className="location-name">Jakarta Pusat</h2>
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

        <div className="bottom-section-grid">
          <div className="map-column">
            <p className="section-text">
              We monitor 10 key locations across <strong>Jabodetabek</strong>.<br />
              Explore the interactive map below to view full area coverage.
            </p>
            <div className="map-card-wrapper">
              <InteractiveMap />
            </div>
          </div>

          <div className="buttons-column">
            <p className="section-text choose-area-text">Choose the area below</p>
            <div className="area-buttons-grid">
              {areas.map((area) => (
                <Link key={area.id} href={`/area/${area.id}`} className="area-btn-link">
                  <button className="area-btn">
                    {area.name}
                  </button>
                </Link>
              ))}
            </div>
          </div>
        </div>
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
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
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