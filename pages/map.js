import Navbar from '@/components/Navbar';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// Leaflet must be loaded client-side only
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });

export default function MapPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/complaints')
      .then(r => r.json())
      .then(data => { setComplaints(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <Navbar />
      <div style={{ padding: '24px 24px 0' }}>
        <h1 style={{ fontFamily: 'Syne', fontSize: 28, marginBottom: 4 }}>Pothole Map</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 16 }}>
          {complaints.length} potholes reported across Hyderabad
        </p>
      </div>
      {loading
        ? <p style={{ padding: 24, color: 'var(--muted)' }}>Loading map...</p>
        : <MapView complaints={complaints} />
      }
    </div>
  );
}
