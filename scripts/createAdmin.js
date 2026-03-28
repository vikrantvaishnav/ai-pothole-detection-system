// Run this ONCE to create your admin user
// node scripts/createAdmin.js

const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

const MONGODB_URI = "mongodb+srv://Aman:Daredevil%402424@cluster0.uxtobx2.mongodb.net/potholeDB?retryWrites=true&w=majority&tls=true";

async function createAdmin() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();

  const db = client.db('pothole_db');
  const users = db.collection('users');

  // Change these values!
  const adminEmail = 'admin@potholewatch.in';
  const adminPassword = 'admin123';
  const adminName = 'Admin';

  const existing = await users.findOne({ email: adminEmail });
  if (existing) {
    console.log('Admin already exists!');
    await client.close();
    return;
  }

  const hashed = await bcrypt.hash(adminPassword, 10);
  await users.insertOne({
    name: adminName,
    email: adminEmail,
    password: hashed,
    role: 'admin',
    created_at: new Date()
  });

  console.log(`✅ Admin created!`);
  console.log(`   Email: ${adminEmail}`);
  console.log(`   Password: ${adminPassword}`);
  console.log(`   Login at: /login`);
  await client.close();
}

createAdmin().catch(console.error);
