import Navbar from '@/components/Navbar';
import { useAuth } from '@/pages/_app';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';

const FLASK_URL = process.env.NEXT_PUBLIC_FLASK_URL || 'http://localhost:5000';
const CLOUDINARY_CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD;
const CLOUDINARY_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;

export default function Report() {
  const { user, token } = useAuth();
  const router = useRouter();
  const fileRef = useRef();

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [step, setStep] = useState(1); // 1: upload, 2: AI result, 3: submit
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    // Get GPS location
    navigator.geolocation?.getCurrentPosition(
      pos => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocation(null)
    );
  }, [user]);

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setAiResult(null);
    setStep(1);
    setError('');
  };

  const runAI = async () => {
    if (!image) return setError('Please upload an image first');
    setLoading(true); setError('');

    try {
      const formData = new FormData();
      formData.append('image', image);

      const res = await fetch(`${FLASK_URL}/detect`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();

      if (data.status === 'no_pothole') {
        setError(`✅ ${data.message} — No pothole detected in this image.`);
        setLoading(false);
        return;
      }

      // Take the highest confidence detection
      const best = data.detections.reduce((a, b) => a.confidence > b.confidence ? a : b);
      setAiResult(best);
      setStep(2);
    } catch (e) {
      setError('Could not connect to AI server. Make sure Flask is running.');
    }
    setLoading(false);
  };

  const submitComplaint = async () => {
    setLoading(true); setError('');

    try {
      // 1. Upload to Cloudinary
      let imageUrl = '';
      if (CLOUDINARY_CLOUD && CLOUDINARY_PRESET) {
        const formData = new FormData();
        formData.append('file', image);
        formData.append('upload_preset', CLOUDINARY_PRESET);
        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`,
          { method: 'POST', body: formData }
        );
        const cloudData = await cloudRes.json();
        imageUrl = cloudData.secure_url;
      }

      // 2. Save complaint
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          image_url: imageUrl,
          confidence: aiResult.confidence * 100,
          severity: aiResult.severity,
          location,
          address,
          description
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(`Complaint ${data.complaint_id} filed! Check your email for confirmation.`);
      setStep(3);
    } catch (e) {
      setError(e.message || 'Failed to submit complaint');
    }
    setLoading(false);
  };

  const severityColor = { Low: 'var(--low)', Medium: 'var(--warning)', High: 'var(--danger)' };

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 24px' }}>
        <h1 style={{ fontFamily: 'Syne', fontSize: 28, marginBottom: 8 }}>Report a Pothole</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 32 }}>
          Upload a photo and our AI will handle detection and classification
        </p>

        {/* Step indicator */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 32 }}>
          {['Upload', 'AI Result', 'Submit'].map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: step > i ? 'var(--accent)' : step === i + 1 ? 'var(--accent)' : 'var(--surface2)',
                border: `2px solid ${step >= i + 1 ? 'var(--accent)' : 'var(--border)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 700, color: step >= i + 1 ? 'white' : 'var(--muted)'
              }}>{i + 1}</div>
              <span style={{ fontSize: 13, color: step === i + 1 ? 'var(--text)' : 'var(--muted)' }}>{s}</span>
              {i < 2 && <div style={{ width: 30, height: 1, background: 'var(--border)' }} />}
            </div>
          ))}
        </div>

        <div className="card">
          {/* Image Upload */}
          <div
            onClick={() => fileRef.current.click()}
            style={{
              border: `2px dashed ${preview ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 12, padding: 20, textAlign: 'center',
              cursor: 'pointer', marginBottom: 20,
              background: preview ? 'transparent' : 'var(--surface2)',
              transition: 'all 0.2s'
            }}
          >
            {preview ? (
              <img src={preview} alt="Preview" style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8 }} />
            ) : (
              <div>
                <div style={{ fontSize: 40, marginBottom: 8 }}>📸</div>
                <p style={{ fontFamily: 'Syne', fontWeight: 600, marginBottom: 4 }}>Click to upload image</p>
                <p style={{ color: 'var(--muted)', fontSize: 13 }}>JPG, PNG — from file manager or phone gallery</p>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} style={{ display: 'none' }} />

          {/* GPS Status */}
          <div style={{ marginBottom: 16, fontSize: 13 }}>
            {location
              ? <span style={{ color: 'var(--success)' }}>📍 GPS: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>
              : <span style={{ color: 'var(--muted)' }}>📍 Location not available — please enter manually</span>
            }
          </div>

          {/* Address */}
          <div className="form-group">
            <label>Address / Landmark</label>
            <input placeholder="e.g. MG Road near bus stop, Hyderabad"
              value={address} onChange={e => setAddress(e.target.value)} />
          </div>

          {/* Run AI button */}
          {step === 1 && (
            <button className="btn btn-primary" onClick={runAI} disabled={loading || !image}
              style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? '🤖 Detecting...' : '🤖 Run AI Detection'}
            </button>
          )}

          {/* AI Result */}
          {aiResult && step >= 2 && (
            <div style={{
              background: 'var(--surface2)', borderRadius: 10,
              padding: 16, marginTop: 16, marginBottom: 16
            }}>
              <p style={{ fontFamily: 'Syne', fontWeight: 600, marginBottom: 12 }}>🤖 AI Detection Result</p>
              <div style={{ display: 'flex', gap: 24 }}>
                <div>
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>Confidence</p>
                  <p style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 22, color: 'var(--accent)' }}>
                    {(aiResult.confidence * 100).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>Severity</p>
                  <p style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 22, color: severityColor[aiResult.severity] }}>
                    {aiResult.severity}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Description */}
          {step >= 2 && (
            <>
              <div className="form-group" style={{ marginTop: 8 }}>
                <label>Additional Description (optional)</label>
                <textarea rows={3} placeholder="Any additional details about the pothole..."
                  value={description} onChange={e => setDescription(e.target.value)} />
              </div>

              <button className="btn btn-primary" onClick={submitComplaint} disabled={loading}
                style={{ width: '100%', justifyContent: 'center' }}>
                {loading ? 'Submitting...' : '📤 Submit Complaint'}
              </button>
            </>
          )}

          {error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}
          {success && (
            <div style={{ marginTop: 12, background: '#14532d', borderRadius: 8, padding: 14 }}>
              <p style={{ color: 'var(--success)', fontSize: 14 }}>✅ {success}</p>
              <button className="btn btn-outline" onClick={() => router.push('/complaints')}
                style={{ marginTop: 10, fontSize: 13 }}>
                View My Complaints →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
