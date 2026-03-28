import Navbar from '@/components/Navbar';
import { useState, useEffect } from 'react';

export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/complaints')
      .then(r => r.json())
      .then(data => { setComplaints(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = filter === 'All' ? complaints : complaints.filter(c => c.status === filter);

  const severityBadge = (s) => `badge badge-${s?.toLowerCase()}`;
  const statusBadge = (s) => `badge badge-${s?.toLowerCase()}`;

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
        <h1 style={{ fontFamily: 'Syne', fontSize: 28, marginBottom: 8 }}>All Complaints</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 24 }}>Publicly visible pothole reports</p>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {['All', 'Submitted', 'Fixed'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '7px 16px' }}>
              {f} {f === 'All' ? `(${complaints.length})` : `(${complaints.filter(c => c.status === f).length})`}
            </button>
          ))}
        </div>

        {loading && <p style={{ color: 'var(--muted)' }}>Loading...</p>}

        {!loading && filtered.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <p style={{ fontSize: 32 }}>🎉</p>
            <p style={{ color: 'var(--muted)', marginTop: 8 }}>No complaints found</p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(c => (
            <div key={c._id} className="card" style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              {c.image_url && (
                <img src={c.image_url} alt="pothole"
                  style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />
              )}
              {!c.image_url && (
                <div style={{
                  width: 80, height: 80, background: 'var(--surface2)',
                  borderRadius: 8, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 28, flexShrink: 0
                }}>🕳️</div>
              )}

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 14 }}>{c.complaint_id}</span>
                  <span className={severityBadge(c.severity)}>{c.severity}</span>
                  <span className={statusBadge(c.status)}>{c.status}</span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 4 }}>
                  📍 {c.address || `${c.location?.lat?.toFixed(4)}, ${c.location?.lng?.toFixed(4)}` || 'Location not specified'}
                </p>
                {c.description && <p style={{ fontSize: 13, color: 'var(--text)' }}>{c.description}</p>}
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    🤖 Confidence: {c.confidence?.toFixed ? c.confidence.toFixed(1) : c.confidence}%
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    📅 {new Date(c.created_at).toLocaleDateString('en-IN')}
                  </span>
                  {c.status === 'Fixed' && c.fixed_at && (
                    <span style={{ fontSize: 12, color: 'var(--success)' }}>
                      ✅ Fixed: {new Date(c.fixed_at).toLocaleDateString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
