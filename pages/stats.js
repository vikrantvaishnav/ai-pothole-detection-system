import Navbar from '@/components/Navbar';
import { useState, useEffect } from 'react';

const REPAIR_COST = { Low: 5000, Medium: 15000, High: 40000 };

export default function Stats() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/complaints')
      .then(r => r.json())
      .then(data => { setComplaints(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const total = complaints.length;
  const fixed = complaints.filter(c => c.status === 'Fixed').length;
  const pending = total - fixed;
  const high = complaints.filter(c => c.severity === 'High').length;
  const medium = complaints.filter(c => c.severity === 'Medium').length;
  const low = complaints.filter(c => c.severity === 'Low').length;

  const totalFunding = complaints
    .filter(c => c.status !== 'Fixed')
    .reduce((sum, c) => sum + (REPAIR_COST[c.severity] || 0), 0);

  const formatCurrency = (n) => `₹${(n / 100000).toFixed(2)}L`;

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
        <h1 style={{ fontFamily: 'Syne', fontSize: 28, marginBottom: 4 }}>Stats & Funding Report</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 32 }}>
          Live data — shareable with GHMC for funding allocation
        </p>

        {loading && <p style={{ color: 'var(--muted)' }}>Loading...</p>}

        {!loading && (
          <>
            {/* Overview */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 24 }}>
              {[
                { label: 'Total Reported', value: total, color: '#60a5fa', icon: '📍' },
                { label: 'Fixed', value: fixed, color: 'var(--success)', icon: '✅' },
                { label: 'Pending', value: pending, color: 'var(--danger)', icon: '🔴' },
                { label: 'High Severity', value: high, color: 'var(--danger)', icon: '🚨' },
                { label: 'Funding Needed', value: formatCurrency(totalFunding), color: 'var(--accent)', icon: '💰' }
              ].map(s => (
                <div key={s.label} className="card" style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</div>
                  <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 26, color: s.color }}>{s.value}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Severity Breakdown */}
            <div className="card" style={{ marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'Syne', fontSize: 18, marginBottom: 20 }}>Severity Breakdown</h2>
              {[
                { label: 'High', count: high, color: 'var(--danger)', cost: high * REPAIR_COST.High },
                { label: 'Medium', count: medium, color: 'var(--warning)', cost: medium * REPAIR_COST.Medium },
                { label: 'Low', count: low, color: 'var(--success)', cost: low * REPAIR_COST.Low }
              ].map(s => (
                <div key={s.label} style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, color: s.color }}>{s.label}</span>
                    <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                      {s.count} potholes — Est. {formatCurrency(s.cost)}
                    </span>
                  </div>
                  <div style={{ background: 'var(--surface2)', borderRadius: 4, height: 8 }}>
                    <div style={{
                      background: s.color, borderRadius: 4, height: '100%',
                      width: `${total ? (s.count / total) * 100 : 0}%`,
                      transition: 'width 0.5s'
                    }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Funding Report */}
            <div className="card" style={{ borderColor: 'var(--accent)' }}>
              <h2 style={{ fontFamily: 'Syne', fontSize: 18, marginBottom: 16 }}>
                💰 Funding Requirement Report
              </h2>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Severity', 'Count', 'Unit Cost', 'Total'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '8px 0', color: 'var(--muted)', fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { level: 'High', count: high, unit: REPAIR_COST.High },
                    { level: 'Medium', count: medium, unit: REPAIR_COST.Medium },
                    { level: 'Low', count: low, unit: REPAIR_COST.Low }
                  ].map(r => (
                    <tr key={r.level} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 0' }}><span className={`badge badge-${r.level.toLowerCase()}`}>{r.level}</span></td>
                      <td>{r.count}</td>
                      <td>₹{r.unit.toLocaleString('en-IN')}</td>
                      <td style={{ fontWeight: 600 }}>₹{(r.count * r.unit).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={3} style={{ padding: '12px 0', fontFamily: 'Syne', fontWeight: 700 }}>
                      Total Funding Required
                    </td>
                    <td style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 18, color: 'var(--accent)' }}>
                      ₹{totalFunding.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>
              <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 12 }}>
                * Estimates based on standard GHMC repair costs. Actual costs may vary.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
