const express = require('express');
const Person = require('../models/Person');
const Attendance = require('../models/Attendance');
const auth = require('../middleware/auth');

const router = express.Router();
const THRESHOLD = 0.5;
const LATE_AFTER = '09:30:00'; // is time ke baad aane par "Late" (college ke time se badal lijiye)
const MIN_GAP_MIN = 30; // testing ke liye 1 kar sakti hain, baad mein 30 wapas

function distance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum);
}

router.post('/mark', auth(['Admin', 'Teacher']), async (req, res) => {
  try {
    const { descriptor } = req.body;
    if (!Array.isArray(descriptor) || descriptor.length !== 128) {
      return res.status(400).json({ error: 'descriptor 128 numbers ka array hona chahiye' });
    }

    const people = await Person.find({ 'descriptors.0': { $exists: true } });
    let best = null;
    for (const p of people) {
      for (const d of p.descriptors) {
        const dist = distance(descriptor, d);
        if (!best || dist < best.dist) best = { person: p, dist };
      }
    }
    if (!best || best.dist > THRESHOLD) {
      return res.status(404).json({ error: 'Face match nahi hua' });
    }

    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const time = now.toTimeString().slice(0, 8);
    const name = best.person.name;

    const existing = await Attendance.findOne({ person: best.person._id, date });

    if (!existing) {
      await Attendance.create({
        person: best.person._id, date, time,
        distance: best.dist, markedBy: req.user.id
      });
      return res.status(201).json({ name, date, time, type: 'check-in' });
    }

    if (existing.checkOut) {
      return res.status(409).json({ error: 'Check-out ho chuka hai', name });
    }

    const minutes = (now - existing.createdAt) / 60000;
    if (minutes < MIN_GAP_MIN) {
      return res.status(409).json({ error: 'Check-in ho chuka hai', name });
    }

    existing.checkOut = time;
    await existing.save();
    return res.status(200).json({ name, date, time, type: 'check-out' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/summary', auth(['Admin', 'Teacher']), async (req, res) => {
  try {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const date = req.query.date || today;

    const people = await Person.find({}, 'name pid role');
    const records = await Attendance.find({ date });

    const presentIds = new Set(records.map(r => String(r.person)));
    const late = records.filter(r => r.time > LATE_AFTER).length;
    const absent = people
      .filter(p => !presentIds.has(String(p._id)))
      .map(p => ({ name: p.name, pid: p.pid, role: p.role }));

    res.json({
      date,
      lateAfter: LATE_AFTER,
      total: people.length,
      present: records.length,
      late,
      absent
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/monthly', auth(['Admin', 'Teacher']), async (req, res) => {
  try {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const month = req.query.month || `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return res.status(400).json({ error: 'month YYYY-MM format mein hona chahiye' });
    }

    const [people, records] = await Promise.all([
      Person.find({}, 'name pid role').sort({ name: 1 }),
      Attendance.find({ date: { $regex: '^' + month + '-' } })
    ]);

    // Working days = us mahine ke wo din jinme kam se kam ek attendance lagi
    const workingDays = new Set(records.map(r => r.date)).size;

    const stats = {};
    for (const r of records) {
      const id = String(r.person);
      if (!stats[id]) stats[id] = { present: 0, late: 0 };
      stats[id].present++;
      if (r.time > LATE_AFTER) stats[id].late++;
    }

    const rows = people.map(p => {
      const s = stats[String(p._id)] || { present: 0, late: 0 };
      const percent = workingDays ? Math.round((s.present / workingDays) * 1000) / 10 : 0;
      return { name: p.name, pid: p.pid, role: p.role, present: s.present, late: s.late, percent };
    });

    res.json({ month, workingDays, lateAfter: LATE_AFTER, people: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

router.get('/export', auth(['Admin', 'Teacher']), async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = {};
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }
    const records = await Attendance.find(filter)
      .populate('person', 'name pid role')
      .sort({ date: 1, time: 1 });

    const rows = ['Date,ID,Name,Role,Check-in,Check-out,Status'];
    for (const r of records) {
      if (!r.person) continue;
      const status = r.time > LATE_AFTER ? 'Late' : 'On time';
      rows.push([r.date, r.person.pid, r.person.name, r.person.role, r.time, r.checkOut || '', status]
        .map(csvCell).join(','));
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance.csv"');
    res.send('\uFEFF' + rows.join('\n'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', auth(['Admin', 'Teacher']), async (req, res) => {
  try {
    const filter = req.query.date ? { date: req.query.date } : {};
    const records = await Attendance.find(filter)
      .populate('person', 'name pid role')
      .sort({ createdAt: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;