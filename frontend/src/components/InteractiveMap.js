'use client';

import { MapContainer, TileLayer, GeoJSON, Marker, Popup } from 'react-leaflet';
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

const geojsonData = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": { "name": "area 1", "fullName": "Location 0 (-6.0, 106.8) - DKI Jakarta & Bekasi Barat" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.6, -5.8], [107.0, -5.8], [107.0, -6.2], [106.6, -6.2], [106.6, -5.8]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 2", "fullName": "Location 1 (-6.4, 106.8) - Depok & Bogor Utara" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.6, -6.2], [107.0, -6.2], [107.0, -6.6], [106.6, -6.6], [106.6, -6.2]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 3", "fullName": "Location 2 (-6.0, 107.2) - Bekasi Timur & Karawang Utara" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[107.0, -5.8], [107.4, -5.8], [107.4, -6.2], [107.0, -6.2], [107.0, -5.8]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 4", "fullName": "Location 3 (-6.0, 106.4) - Kota & Kab. Tangerang" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.2, -5.8], [106.6, -5.8], [106.6, -6.2], [106.2, -6.2], [106.2, -5.8]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 5", "fullName": "Location 4 (-6.4, 107.2) - Cikarang & Karawang Selatan" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[107.0, -6.2], [107.4, -6.2], [107.4, -6.6], [107.0, -6.6], [107.0, -6.2]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 6", "fullName": "Location 5 (-6.4, 106.4) - Tangsel & Bogor Barat" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.2, -6.2], [106.6, -6.2], [106.6, -6.6], [106.2, -6.6], [106.2, -6.2]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 7", "fullName": "Location 6 (-5.6, 106.4) - Pesisir Tangerang & Kep. Seribu Barat" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.2, -5.4], [106.6, -5.4], [106.6, -5.8], [106.2, -5.8], [106.2, -5.4]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 8", "fullName": "Location 7 (-5.6, 106.8) - Teluk Jakarta & Kep. Seribu Selatan" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.6, -5.4], [107.0, -5.4], [107.0, -5.8], [106.6, -5.8], [106.6, -5.4]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 9", "fullName": "Location 8 (-6.8, 106.4) - Kab. Bogor Barat & Lebak" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.2, -6.6], [106.6, -6.6], [106.6, -7.0], [106.2, -7.0], [106.2, -6.6]]]
      }
    },
    {
      "type": "Feature",
      "properties": { "name": "area 10", "fullName": "Location 9 (-6.8, 106.8) - Kota Bogor & Kawasan Puncak" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[106.6, -6.6], [107.0, -6.6], [107.0, -7.0], [106.6, -7.0], [106.6, -6.6]]]
      }
    }
  ]
};

export default function InteractiveMap({ userLocation }) {
  const center = [-6.2, 106.8];
  const styleFeature = () => ({
    color: '#3B3B98',
    weight: 1.5,
    fillColor: '#5C67BA',
    fillOpacity: 0.35,
  });

  const onEachFeature = (feature, layer) => {
    if (feature.properties && feature.properties.name) {
      layer.bindTooltip(feature.properties.name, {
        permanent: true,
        direction: 'center',
        className: 'area-map-label'
      });
    }
  };

  return (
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

      <GeoJSON 
        data={geojsonData} 
        style={styleFeature}
        onEachFeature={onEachFeature}
        interactive={false}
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
  );
}