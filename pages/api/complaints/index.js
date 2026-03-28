import clientPromise from '@/lib/mongodb';
import { requireAuth } from '@/lib/jwt';
import { sendComplaintConfirmation } from '@/lib/email';

async function handler(req, res) {
  const client = await clientPromise;
  const db = client.db('pothole_db');
  const complaints = db.collection('complaints');

  // GET — public (for map/dashboard)
  if (req.method === 'GET') {
    const all = await complaints.find({}).sort({ created_at: -1 }).toArray();
    return res.json(all.map(c => ({ ...c, _id: c._id.toString() })));
  }

  // POST — citizen submits complaint
  if (req.method === 'POST') {
    const { image_url, confidence, severity, location, address, description } = req.body;

    const complaintId = `CMP-${Date.now()}`;

    const complaint = {
      complaint_id: complaintId,
      user_id: req.user.id,
      user_email: req.user.email,
      user_name: req.user.name,
      image_url,
      confidence,
      severity,
      location,   // { lat, lng }
      address,
      description,
      status: 'Submitted',
      created_at: new Date(),
      fixed_at: null
    };

    await complaints.insertOne(complaint);

    // Send confirmation email
    try {
      await sendComplaintConfirmation(req.user.email, complaintId, severity);
    } catch (e) {
      console.error('Email failed:', e);
    }

    return res.status(201).json({ message: 'Complaint filed!', complaint_id: complaintId });
  }
}

// GET is public, POST requires citizen auth
export default async function router(req, res) {
  if (req.method === 'GET') return handler(req, res);
  return requireAuth(handler, 'citizen')(req, res);
}
