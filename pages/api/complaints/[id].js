import clientPromise from '@/lib/mongodb';
import { requireAuth } from '@/lib/jwt';
import { sendFixedNotification } from '@/lib/email';
import { ObjectId } from 'mongodb';

async function handler(req, res) {
  const { id } = req.query;
  const client = await clientPromise;
  const db = client.db('pothole_db');
  const complaints = db.collection('complaints');

  if (req.method === 'PUT') {
    const complaint = await complaints.findOne({ complaint_id: id });
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    await complaints.updateOne(
      { complaint_id: id },
      { $set: { status: 'Fixed', fixed_at: new Date() } }
    );

    try {
      await sendFixedNotification(complaint.user_email, id);
    } catch (e) {
      console.error('Email failed:', e);
    }

    return res.json({ message: 'Marked as fixed and user notified!' });
  }
}

export default requireAuth(handler, 'admin');
