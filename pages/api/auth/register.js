import clientPromise from '@/lib/mongodb';
import { signToken } from '@/lib/jwt';
import bcrypt from 'bcryptjs';
import nodemailer from "nodemailer";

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

    // 🔥 CREATE TRANSPORTER HERE (safer)
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // 🔥 SEND EMAIL
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Welcome to PotholeWatch 🎉",
        html: `
          <h2>Welcome ${name} 👋</h2>
          <p>Your account has been created successfully.</p>
          <p>Now you can report potholes 🚧</p>
        `,
      });

      console.log("✅ Email sent");
    } catch (err) {
      console.log("❌ Email error:", err.message);
    }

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