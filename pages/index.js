import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function Home() {
  const [stats, setStats] = useState({ total: 0, fixed: 0, pending: 0 });

  useEffect(() => {
    fetch('/api/complaints')
      .then(r => r.json())
      .then(data => {
        const total = data.length;
        const fixed = data.filter(c => c.status === 'Fixed').length;
        setStats({ total, fixed, pending: total - fixed });
      }).catch(() => {});
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      {/* Hero */}
      <div style={{
        padding: '80px 24px',
        textAlign: 'center',
        background: 'radial-gradient(ellipse at top, #1a0a00 0%, #0a0a0a 60%)'
      }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>🕳️</div>
        <h1 style={{
          fontFamily: 'Syne', fontWeight: 800,
          fontSize: 'clamp(36px, 6vw, 72px)',
          lineHeight: 1.1, marginBottom: 20
        }}>
          Report Potholes.<br />
          <span style={{ color: 'var(--accent)' }}>Fix Hyderabad.</span>
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: 18, maxWidth: 500, margin: '0 auto 40px' }}>
          AI-powered pothole detection. Upload a photo, we handle the rest — automatic severity classification and complaint filing.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/report" className="btn btn-primary" style={{ fontSize: 16, padding: '14px 28px' }}>
            📸 Report a Pothole
          </Link>
          <Link href="/map" className="btn btn-outline" style={{ fontSize: 16, padding: '14px 28px' }}>
            🗺️ View Map
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 16, maxWidth: 700, margin: '0 auto', padding: '0 24px 60px'
      }}>
        {[
          { label: 'Total Reported', value: stats.total, icon: '📍', color: '#60a5fa' },
          { label: 'Fixed', value: stats.fixed, icon: '✅', color: 'var(--success)' },
          { label: 'Pending', value: stats.pending, icon: '🔴', color: 'var(--danger)' }
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{s.icon}</div>
            <div style={{ fontSize: 36, fontFamily: 'Syne', fontWeight: 800, color: s.color }}>
              {s.value}
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Features */}
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px 80px' }}>
        <h2 style={{ textAlign: 'center', fontFamily: 'Syne', fontSize: 28, marginBottom: 32 }}>
          How it Works
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {[
            { icon: '📸', title: 'Upload Photo', desc: 'Take a photo of the pothole from your phone or PC' },
            { icon: '🤖', title: 'AI Detection', desc: 'Our AI automatically detects and classifies severity' },
            { icon: '📍', title: 'GPS Tagged', desc: 'Location is automatically captured and tagged' },
            { icon: '📧', title: 'Email Updates', desc: 'Get notified when your complaint is resolved' }
          ].map(f => (
            <div key={f.title} className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>{f.icon}</div>
              <h3 style={{ fontFamily: 'Syne', marginBottom: 8, fontSize: 16 }}>{f.title}</h3>
              <p style={{ color: 'var(--muted)', fontSize: 13 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
