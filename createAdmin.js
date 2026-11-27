require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.log('Use: node createAdmin.js EMAIL PASSWORD');
  process.exit(1);
}

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await User.deleteMany({});
  const hash = await bcrypt.hash(password, 10);
  const u = await User.create({ name: 'Admin', email, password: hash, role: 'Admin' });
  console.log('Admin ban gaya:', u.email);
  process.exit(0);
})().catch(e => { console.log('Error:', e.message); process.exit(1); });