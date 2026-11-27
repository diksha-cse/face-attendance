const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Pehla user bina login ke, uske baad sirf Admin
async function registerGuard(req, res, next) {
  try {
    const count = await User.countDocuments();
    if (count === 0) return next();
    return auth(['Admin'])(req, res, next);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

router.post('/register', registerGuard, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email aur password zaroori hain' });
    }
    const count = await User.countDocuments();
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hash,
      role: count === 0 ? 'Admin' : 'Teacher'
    });
    res.status(201).json({ id: user._id, name: user.name, role: user.role });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user) return res.status(401).json({ error: 'Email ya password galat hai' });
    const ok = await bcrypt.compare(password || '', user.password);
    if (!ok) return res.status(401).json({ error: 'Email ya password galat hai' });
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, name: user.name, role: user.role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;