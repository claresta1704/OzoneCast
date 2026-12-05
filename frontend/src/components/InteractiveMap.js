'use client';

import { useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const redIcon = typeof window !== 'undefined' ? new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
}) : null;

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

const geojsonData = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": { "name": "area 1", "label": "Area 1", "region": AREA_DESCRIPTIONS[0], "fullName": "Location 0 (-6.0, 106.8) - DKI Jakarta & Bekasi Barat" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.6, -5.8], [107.0, -5.8], [107.0, -6.2], [106.6, -6.2], [106.6, -5.8]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 2", "label": "Area 2", "region": AREA_DESCRIPTIONS[1], "fullName": "Location 1 (-6.4, 106.8) - Depok & Bogor Utara" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.6, -6.2], [107.0, -6.2], [107.0, -6.6], [106.6, -6.6], [106.6, -6.2]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 3", "label": "Area 3", "region": AREA_DESCRIPTIONS[2], "fullName": "Location 2 (-6.0, 107.2) - Bekasi Timur & Karawang Utara" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[107.0, -5.8], [107.4, -5.8], [107.4, -6.2], [107.0, -6.2], [107.0, -5.8]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 4", "label": "Area 4", "region": AREA_DESCRIPTIONS[3], "fullName": "Location 3 (-6.0, 106.4) - Kota & Kab. Tangerang" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.2, -5.8], [106.6, -5.8], [106.6, -6.2], [106.2, -6.2], [106.2, -5.8]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 5", "label": "Area 5", "region": AREA_DESCRIPTIONS[4], "fullName": "Location 4 (-6.4, 107.2) - Cikarang & Karawang Selatan" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[107.0, -6.2], [107.4, -6.2], [107.4, -6.6], [107.0, -6.6], [107.0, -6.2]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 6", "label": "Area 6", "region": AREA_DESCRIPTIONS[5], "fullName": "Location 5 (-6.4, 106.4) - Tangsel & Bogor Barat" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.2, -6.2], [106.6, -6.2], [106.6, -6.6], [106.2, -6.6], [106.2, -6.2]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 7", "label": "Area 7", "region": AREA_DESCRIPTIONS[6], "fullName": "Location 6 (-5.6, 106.4) - Pesisir Tangerang & Kep. Seribu Barat" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.2, -5.4], [106.6, -5.4], [106.6, -5.8], [106.2, -5.8], [106.2, -5.4]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 8", "label": "Area 8", "region": AREA_DESCRIPTIONS[7], "fullName": "Location 7 (-5.6, 106.8) - Teluk Jakarta & Kep. Seribu Selatan" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.6, -5.4], [107.0, -5.4], [107.0, -5.8], [106.6, -5.8], [106.6, -5.4]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 9", "label": "Area 9", "region": AREA_DESCRIPTIONS[8], "fullName": "Location 8 (-6.8, 106.4) - Kab. Bogor Barat & Lebak" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.2, -6.6], [106.6, -6.6], [106.6, -7.0], [106.2, -7.0], [106.2, -6.6]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 10", "label": "Area 10", "region": AREA_DESCRIPTIONS[9], "fullName": "Location 9 (-6.8, 106.8) - Kota Bogor & Kawasan Puncak" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.6, -6.6], [107.0, -6.6], [107.0, -7.0], [106.6, -7.0], [106.6, -6.6]]]
      }
    }
  ]
};

function MapHoverEvents({ onZoomChange, onPointerMove, onMapLeave }) {
  useMapEvents({
    zoomend(e) {
      onZoomChange(e.target.getZoom());
    },
    mousemove(e) {
      onPointerMove({
        x: e.containerPoint.x,
        y: e.containerPoint.y
      });
    },
    mouseout() {
      onMapLeave();
    }
  });
  return null;
}

//untuk halaman pemantauan area, jika areaNumber dikirim
export default function InteractiveMap({ userLocation, areaNumber }) {
  const [hoveredArea, setHoveredArea] = useState(null);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [currentZoom, setCurrentZoom] = useState(9);

  if (areaNumber) {
    const feature = geojsonData.features[areaNumber - 1] || geojsonData.features[0];
    const selectedFeatureData = {
      type: "FeatureCollection",
      features: [feature]
    };

    const coords = feature.geometry.coordinates[0];
    const lons = coords.map(c => c[0]);
    const lats = coords.map(c => c[1]);

    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);

    const centerLat = (minLat + maxLat) / 2;
    const centerLon = (minLon + maxLon) / 2;

    // Batas maxBounds dibuat persis pas di garis kotak area agar tidak bisa digeser keluar
    const maxBounds = [
      [minLat, minLon],
      [maxLat, maxLon]
    ];

    const styleSingleFeature = () => ({
      color: '#3B82F6',
      weight: 3,
      fillColor: '#5C67BA',
      fillOpacity: 0.2, // Dibuat lebih transparan agar tile peta di bawahnya tetap terlihat pas di dalam kotak
    });

    const onEachSingleFeature = (feat, layer) => {
      if (feat.properties && feat.properties.name) {
        layer.bindTooltip(feat.properties.name.toUpperCase(), {
          permanent: true,
          direction: 'center',
          className: 'area-map-label'
        });
      }
    };

    return (
      <MapContainer 
        center={[centerLat, centerLon]} 
        zoom={11}
        minZoom={11}
        maxZoom={13}
        maxBounds={maxBounds}
        maxBoundsViscosity={1.0}
        dragging={true}
        scrollWheelZoom={true}
        zoomControl={true}
        style={{ width: '100%', height: '100%', borderRadius: 'inherit' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap'
        />

        <GeoJSON 
          data={selectedFeatureData} 
          style={styleSingleFeature}
          onEachFeature={onEachSingleFeature}
          interactive={false}
        />
      </MapContainer>
    );
  }

  const center = [-6.2, 106.8];
  const styleFeature = (feature) => {
    const isHovered = hoveredArea?.name === feature?.properties?.name;
    return {
      color: '#3B3B98',
      weight: isHovered ? 2.5 : 1.5,
      fillColor: '#5C67BA',
      fillOpacity: isHovered ? 0.55 : 0.35,
    };
  };

  const onEachFeature = (feature, layer) => {
    if (feature.properties && feature.properties.name) {
      layer.bindTooltip(feature.properties.name, {
        permanent: true,
        direction: 'center',
        className: 'area-map-label'
      });
    }

    layer.on({
      mouseover(e) {
        if (feature.properties) {
          setHoveredArea({
            name: feature.properties.name,
            title: `${feature.properties.label}: ${feature.properties.region}`
          });
        }
        if (e.containerPoint) {
          setCursorPos({ x: e.containerPoint.x, y: e.containerPoint.y });
        }
      },
      mousemove(e) {
        if (e.containerPoint) {
          setCursorPos({ x: e.containerPoint.x, y: e.containerPoint.y });
        }
      },
      mouseout() {
        setHoveredArea(null);
      }
    });
  };

  const zoomScale = Math.max(0.5, Math.min(1.1, Math.pow(0.85, currentZoom - 9)));

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <MapContainer 
        center={center} 
        zoom={9} 
        scrollWheelZoom={true}
        style={{ width: '100%', height: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        <MapHoverEvents
          onZoomChange={setCurrentZoom}
          onPointerMove={setCursorPos}
          onMapLeave={() => setHoveredArea(null)}
        />

        <GeoJSON 
          data={geojsonData} 
          style={styleFeature}
          onEachFeature={onEachFeature}
        />

        {userLocation && redIcon && (
          <Marker position={[userLocation.lat, userLocation.lon]} icon={redIcon}>
            <Popup>
              <strong>Your Location</strong><br />
              {userLocation.cityName}
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {hoveredArea && (
        <div
          style={{
            position: 'absolute',
            left: `${cursorPos.x}px`,
            top: `${cursorPos.y}px`,
            zIndex: 1000,
            pointerEvents: 'none',
            background: 'rgba(255, 255, 255, 0.95)',
            color: '#0F172A',
            border: '1.5px solid #5C67BA',
            borderRadius: '10px',
            padding: '6px 10px',
            fontSize: '12px',
            fontWeight: 700,
            lineHeight: 1.25,
            whiteSpace: 'nowrap',
            boxShadow: '0 6px 16px rgba(0, 0, 0, 0.18)',
            transform: `translate(12px, -110%) scale(${zoomScale})`,
            transformOrigin: 'top left',
            transition: 'transform 0.08s ease-out',
          }}
        >
          {hoveredArea.title}
        </div>
      )}
    </div>
  );
}