require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const [email, password, name = 'Teacher'] = process.argv.slice(2);
if (!email || !password) {
  console.log('Use: node createTeacher.js EMAIL PASSWORD [NAME]');
  process.exit(1);
}

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const exists = await User.findOne({ email });
  if (exists) {
    console.log('Ye email pehle se maujood hai:', email);
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  const u = await User.create({ name, email, password: hash, role: 'Teacher' });
  console.log('Teacher ban gaya:', u.email);
  process.exit(0);
})().catch(e => { console.log('Error:', e.message); process.exit(1); });