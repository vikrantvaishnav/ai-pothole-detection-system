import Link from 'next/link';
import { useAuth } from '@/pages/_app';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <nav style={{
      background: '#0a0a0a',
      borderBottom: '1px solid #2a2a2a',
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '60px',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 22 }}>🕳️</span>
        <span style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 18, color: '#ff6b00' }}>
          PotholeWatch
        </span>
      </Link>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Link href="/map" className="btn btn-outline" style={{ padding: '7px 14px' }}>🗺️ Map</Link>
        <Link href="/complaints" className="btn btn-outline" style={{ padding: '7px 14px' }}>📋 Complaints</Link>
        <Link href="/stats" className="btn btn-outline" style={{ padding: '7px 14px' }}>📊 Stats</Link>

        {user ? (
          <>
            <Link href="/report" className="btn btn-primary" style={{ padding: '7px 14px' }}>
              + Report Pothole
            </Link>
            {user.role === 'admin' && (
              <Link href="/admin" className="btn btn-outline" style={{ padding: '7px 14px', color: '#f59e0b', borderColor: '#f59e0b' }}>
                🔐 Admin
              </Link>
            )}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setOpen(!open)}
                style={{
                  background: '#1e1e1e',
                  border: '1px solid #2a2a2a',
                  borderRadius: '50%',
                  width: 36, height: 36,
                  cursor: 'pointer',
                  color: '#f0f0f0',
                  fontFamily: 'Syne',
                  fontWeight: 700,
                  fontSize: 14
                }}
              >
                {user.name[0].toUpperCase()}
              </button>
              {open && (
                <div style={{
                  position: 'absolute', right: 0, top: 44,
                  background: '#1e1e1e', border: '1px solid #2a2a2a',
                  borderRadius: 8, padding: 8, minWidth: 160
                }}>
                  <p style={{ padding: '6px 12px', fontSize: 13, color: '#888' }}>{user.email}</p>
                  <hr style={{ borderColor: '#2a2a2a', margin: '4px 0' }} />
                  <button onClick={logout} style={{
                    width: '100%', textAlign: 'left', padding: '8px 12px',
                    background: 'none', border: 'none', color: '#ef4444',
                    cursor: 'pointer', fontSize: 13, borderRadius: 6
                  }}>Logout</button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <Link href="/login" className="btn btn-outline" style={{ padding: '7px 14px' }}>Login</Link>
            <Link href="/register" className="btn btn-primary" style={{ padding: '7px 14px' }}>Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
