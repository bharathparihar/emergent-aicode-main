// MongoDB Seed Script for Local Testing
// Run this with: mongosh seed_db.js

const dbName = "seo_generator";
const conn = new Mongo("mongodb://localhost:27017");
const db = conn.getDB(dbName);

print("Seeding database: " + dbName);

// Clear existing test user/session
db.users.deleteMany({ email: "test@example.com" });
db.user_sessions.deleteMany({ user_id: "test-user-id" });

// Insert test user
db.users.insertOne({
  "user_id": "test-user-id",
  "email": "test@example.com",
  "name": "Local Test User",
  "picture": "",
  "created_at": new Date().toISOString()
});

// Insert active session (expires in 7 days)
db.user_sessions.insertOne({
  "user_id": "test-user-id",
  "session_token": "test-session-token",
  "expires_at": new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  "created_at": new Date().toISOString()
});

print("Successfully seeded test user and session!");
print("To log in using this session, run this in your browser DevTools Console on http://localhost:3000:");
print("document.cookie = 'session_token=test-session-token; path=/; max-age=604800; samesite=none; secure'; window.location.href = '/dashboard';");
