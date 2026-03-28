import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect } from 'react';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const severityColor = { High: '#ef4444', Medium: '#f59e0b', Low: '#22c55e' };

const createIcon = (severity, status) => L.divIcon({
  html: `<div style="
    background: ${status === 'Fixed' ? '#22c55e' : severityColor[severity] || '#ff6b00'};
    width: 14px; height: 14px; border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 2px 6px rgba(0,0,0,0.4);
  "></div>`,
  className: '',
  iconSize: [14, 14],
  iconAnchor: [7, 7]
});

export default function MapView({ complaints }) {
  const validComplaints = complaints.filter(c => c.location?.lat && c.location?.lng);
  const center = validComplaints.length > 0
    ? [validComplaints[0].location.lat, validComplaints[0].location.lng]
    : [17.385044, 78.486671]; // Hyderabad center

  return (
    <div style={{ position: 'relative' }}>
      {/* Legend */}
      <div style={{
        position: 'absolute', top: 16, right: 16, zIndex: 1000,
        background: '#0a0a0a', border: '1px solid #2a2a2a',
        borderRadius: 8, padding: 12, fontSize: 12
      }}>
        <p style={{ fontFamily: 'Syne', fontWeight: 700, marginBottom: 8, color: '#f0f0f0' }}>Legend</p>
        {[
          { color: '#ef4444', label: 'High Severity' },
          { color: '#f59e0b', label: 'Medium Severity' },
          { color: '#22c55e', label: 'Low / Fixed' }
        ].map(l => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: l.color }} />
            <span style={{ color: '#888' }}>{l.label}</span>
          </div>
        ))}
      </div>

      <MapContainer
        center={center}
        zoom={13}
        style={{ height: 'calc(100vh - 160px)', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {validComplaints.map(c => (
          <div key={c._id}>
            <Marker
              position={[c.location.lat, c.location.lng]}
              icon={createIcon(c.severity, c.status)}
            >
              <Popup>
                <div style={{ minWidth: 180 }}>
                  {c.image_url && (
                    <img src={c.image_url} style={{ width: '100%', borderRadius: 6, marginBottom: 8 }} />
                  )}
                  <p style={{ fontWeight: 700, marginBottom: 4 }}>{c.complaint_id}</p>
                  <p style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
                    📍 {c.address || 'Location'}
                  </p>
                  <p style={{ fontSize: 12 }}>
                    Severity: <b style={{ color: severityColor[c.severity] }}>{c.severity}</b>
                  </p>
                  <p style={{ fontSize: 12 }}>
                    Confidence: <b>{c.confidence?.toFixed ? c.confidence.toFixed(1) : c.confidence}%</b>
                  </p>
                  <p style={{ fontSize: 12 }}>Status: <b>{c.status}</b></p>
                </div>
              </Popup>
            </Marker>

            {/* Heatmap circle for high severity */}
            {c.severity === 'High' && c.status !== 'Fixed' && (
              <Circle
                center={[c.location.lat, c.location.lng]}
                radius={200}
                pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.1, weight: 0 }}
              />
            )}
          </div>
        ))}
      </MapContainer>
    </div>
  );
}
