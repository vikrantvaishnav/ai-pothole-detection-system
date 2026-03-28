import clientPromise from '@/lib/mongodb';
import { signToken } from '@/lib/jwt';
import bcrypt from 'bcryptjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password required' });

  const client = await clientPromise;
  const db = client.db('pothole_db');
  const users = db.collection('users');

  const user = await users.findOne({ email });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ error: 'Invalid credentials' });

  const token = signToken({
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role
  });

  return res.json({ token, user: { name: user.name, email: user.email, role: user.role } });
}
