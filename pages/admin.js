import Navbar from '@/components/Navbar';
import { useAuth } from '@/pages/_app';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Admin() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'admin') { router.push('/'); return; }
    fetchComplaints();
  }, [user]);

  const fetchComplaints = () => {
    fetch('/api/complaints')
      .then(r => r.json())
      .then(data => { setComplaints(data); setLoading(false); })
      .catch(() => setLoading(false));
  };

  const markFixed = async (complaintId) => {
    const res = await fetch(`/api/complaints/${complaintId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    setActionMsg(data.message);
    fetchComplaints();
    setTimeout(() => setActionMsg(''), 3000);
  };

  const filtered = filter === 'All' ? complaints : complaints.filter(c => c.status === filter);
  const total = complaints.length;
  const fixed = complaints.filter(c => c.status === 'Fixed').length;
  const pending = total - fixed;
  const high = complaints.filter(c => c.severity === 'High' && c.status !== 'Fixed').length;

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '40px 24px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <div>
            <h1 style={{ fontFamily: 'Syne', fontSize: 28, marginBottom: 4 }}>
              🔐 Admin Dashboard
            </h1>
            <p style={{ color: 'var(--muted)' }}>Manage all pothole complaints</p>
          </div>
          {actionMsg && (
            <div style={{ background: '#14532d', borderRadius: 8, padding: '10px 16px' }}>
              <p style={{ color: 'var(--success)', fontSize: 13 }}>✅ {actionMsg}</p>
            </div>
          )}
        </div>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 }}>
          {[
            { label: 'Total', value: total, color: '#60a5fa', icon: '📍' },
            { label: 'Pending', value: pending, color: 'var(--danger)', icon: '🔴' },
            { label: 'Fixed', value: fixed, color: 'var(--success)', icon: '✅' },
            { label: 'High Priority', value: high, color: 'var(--danger)', icon: '🚨' }
          ].map(s => (
            <div key={s.label} className="card" style={{ textAlign: 'center', padding: 16 }}>
              <div style={{ fontSize: 20, marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 28, color: s.color }}>{s.value}</div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {['All', 'Submitted', 'Fixed'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '7px 16px' }}>
              {f}
            </button>
          ))}
        </div>

        {loading && <p style={{ color: 'var(--muted)' }}>Loading...</p>}

        {/* Complaints Table */}
        {!loading && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface2)' }}>
                  {['ID', 'User', 'Location', 'Severity', 'Confidence', 'Status', 'Date', 'Action'].map(h => (
                    <th key={h} style={{
                      padding: '12px 16px', textAlign: 'left',
                      color: 'var(--muted)', fontWeight: 500, fontFamily: 'DM Sans'
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr key={c._id} style={{
                    borderBottom: '1px solid var(--border)',
                    background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)'
                  }}>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontFamily: 'Syne', fontWeight: 600, fontSize: 12 }}>{c.complaint_id}</span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <p style={{ fontWeight: 500 }}>{c.user_name}</p>
                      <p style={{ color: 'var(--muted)', fontSize: 11 }}>{c.user_email}</p>
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--muted)', maxWidth: 150 }}>
                      {c.address || `${c.location?.lat?.toFixed(3)}, ${c.location?.lng?.toFixed(3)}` || '—'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className={`badge badge-${c.severity?.toLowerCase()}`}>{c.severity}</span>
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--accent)', fontWeight: 600 }}>
                      {c.confidence?.toFixed ? c.confidence.toFixed(1) : c.confidence}%
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className={`badge badge-${c.status?.toLowerCase()}`}>{c.status}</span>
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>
                      {new Date(c.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {c.status !== 'Fixed' ? (
                        <button
                          className="btn btn-success"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          onClick={() => markFixed(c.complaint_id)}
                        >
                          ✅ Mark Fixed
                        </button>
                      ) : (
                        <span style={{ color: 'var(--success)', fontSize: 12 }}>Done</span>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
                      No complaints found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
