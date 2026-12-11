// Creates the first Admin account from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD.
// Run with: npm run seed:admin
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const seedAdmin = async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env');
  }
  if (ADMIN_PASSWORD.length < 8 || Buffer.byteLength(ADMIN_PASSWORD) > 72) {
    throw new Error('ADMIN_PASSWORD must be between 8 and 72 characters');
  }

  await connectDB();

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    console.log(`An admin account already exists (${existingAdmin.email}). Nothing to do.`);
    return;
  }

  const emailTaken = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (emailTaken) {
    throw new Error(`${ADMIN_EMAIL} is already registered as a ${emailTaken.role}. Use another ADMIN_EMAIL.`);
  }

  // The User model's pre-save hook hashes the password with bcrypt.
  const admin = await User.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: 'admin',
  });

  console.log(`Admin account created: ${admin.email}`);
};

seedAdmin()
  .catch((error) => {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
