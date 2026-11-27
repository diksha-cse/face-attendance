require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const [email, newPassword] = process.argv.slice(2);
if (!email || !newPassword) {
  console.log('Use: node changePassword.js EMAIL NEW_PASSWORD');
  process.exit(1);
}
if (newPassword.length < 8) {
  console.log('Password kam se kam 8 characters ka rakhiye.');
  process.exit(1);
}

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const user = await User.findOne({ email });
  if (!user) {
    console.log('Is email ka koi user nahi mila:', email);
    process.exit(1);
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await User.updateOne({ _id: user._id }, { password: hash });
  console.log('Password badal diya:', user.email, '(' + user.role + ')');
  process.exit(0);
})().catch(e => { console.log('Error:', e.message); process.exit(1); });