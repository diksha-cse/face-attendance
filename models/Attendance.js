const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  person: { type: mongoose.Schema.Types.ObjectId, ref: 'Person', required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  checkOut: String,
  distance: Number,
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

attendanceSchema.index({ person: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);