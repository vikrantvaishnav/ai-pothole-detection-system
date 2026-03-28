/* global use, db */

const database = 'PotholeFix';

use(database);

// Collections
db.createCollection('users');
db.createCollection('admin_users');
db.createCollection('potholes');
db.createCollection('pothole_updates');
db.createCollection('complaints');
db.createCollection('admin_logs');

// Indexes
db.users.createIndex({ id: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });

db.admin_users.createIndex({ id: 1 }, { unique: true });
db.admin_users.createIndex({ email: 1 }, { unique: true });

db.potholes.createIndex({ id: 1 }, { unique: true });
db.potholes.createIndex({ ticket_id: 1 }, { unique: true, sparse: true });
db.potholes.createIndex({ complaint_id: 1 }, { unique: true, sparse: true });
db.potholes.createIndex({ status: 1, created_at: -1 });
db.potholes.createIndex({ severity: 1, created_at: -1 });

db.pothole_updates.createIndex({ pothole_id: 1, created_at: -1 });

db.complaints.createIndex({ complaint_id: 1 }, { unique: true, sparse: true });
db.complaints.createIndex({ pothole_id: 1, created_at: -1 });

db.admin_logs.createIndex({ admin_id: 1, created_at: -1 });

// Starter admin
db.admin_users.insertOne({
  id: 'admin-1',
  email: 'admin@example.com',
  full_name: 'Main Admin',
  is_active: true,
  password_hash: 'PASTE_SCRYPT_HASH_HERE',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  last_login_at: null
});
