require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
const Person = require('./models/Person');
const Attendance = require('./models/Attendance');
const auth = require('./middleware/auth');

app.use(express.json());
app.use(express.static('public'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/attendance', require('./routes/attendance'));

function dupMessage(err) {
  return err.code === 11000 ? 'Ye ID pehle se kisi aur ke paas hai' : err.message;
}

app.post('/api/people/:id/descriptors', auth(['Admin']), async (req, res) => {
  try {
    const { descriptor } = req.body;
    if (!Array.isArray(descriptor) || descriptor.length !== 128) {
      return res.status(400).json({ error: '128 numbers ka array chahiye' });
    }
    const person = await Person.findByIdAndUpdate(
      req.params.id, { $push: { descriptors: descriptor } }, { new: true }
    );
    if (!person) return res.status(404).json({ error: 'Person nahi mila' });
    res.json({ name: person.name, samples: person.descriptors.length });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Face samples saaf karna (dobara register karne ke liye)
app.delete('/api/people/:id/descriptors', auth(['Admin']), async (req, res) => {
  try {
    const person = await Person.findByIdAndUpdate(
      req.params.id, { descriptors: [] }, { new: true }
    );
    if (!person) return res.status(404).json({ error: 'Person nahi mila' });
    res.json({ name: person.name, samples: 0 });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/people', auth(), async (req, res) => {
  try {
    const people = await Person.find().sort({ name: 1 });
    res.json(people);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/people', auth(['Admin']), async (req, res) => {
  try {
    const { pid, name, role } = req.body;
    const person = await Person.create({ pid, name, role });
    res.status(201).json(person);
  } catch (err) {
    res.status(400).json({ error: dupMessage(err) });
  }
});

// Naam, ID ya role edit karna (face samples ko nahi chhuta)
app.put('/api/people/:id', auth(['Admin']), async (req, res) => {
  try {
    const update = {};
    for (const key of ['pid', 'name', 'role']) {
      if (typeof req.body[key] === 'string') update[key] = req.body[key].trim();
    }
    if (update.pid === '' || update.name === '') {
      return res.status(400).json({ error: 'ID aur naam khali nahi ho sakte' });
    }
    const person = await Person.findByIdAndUpdate(req.params.id, update, {
      new: true, runValidators: true
    });
    if (!person) return res.status(404).json({ error: 'Person nahi mila' });
    res.json({ name: person.name, pid: person.pid, role: person.role });
  } catch (err) {
    res.status(400).json({ error: dupMessage(err) });
  }
});

// Person aur uski saari attendance delete karna
app.delete('/api/people/:id', auth(['Admin']), async (req, res) => {
  try {
    const person = await Person.findByIdAndDelete(req.params.id);
    if (!person) return res.status(404).json({ error: 'Person nahi mila' });
    const removed = await Attendance.deleteMany({ person: person._id });
    res.json({ name: person.name, attendanceDeleted: removed.deletedCount });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('Database connected'))
  .catch((err) => console.log('Database error:', err.message));

app.get('/', (req, res) => {
  res.send('FaceAttend server chal raha hai');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port ' + PORT));