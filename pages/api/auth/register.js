import clientPromise from '@/lib/mongodb';
import { signToken } from '@/lib/jwt';
import bcrypt from 'bcryptjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: 'All fields required' });

  try {
    const client = await clientPromise;
    const db = client.db('pothole_db');
    const users = db.collection('users');

    const existing = await users.findOne({ email });
    if (existing)
      return res.status(409).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);

    const result = await users.insertOne({
      name,
      email,
      password: hashed,
      role: 'citizen',
      created_at: new Date()
    });



    // 🔥 SEND EMAIL


    const token = signToken({
      id: result.insertedId.toString(),
      email,
      name,
      role: 'citizen'
    });

    return res.status(201).json({
      token,
      user: { name, email, role: 'citizen' }
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}