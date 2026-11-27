const mongoose = require('mongoose');

const personSchema = new mongoose.Schema({
  pid: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['Student', 'Teacher'], default: 'Student' },
  descriptors: { type: [[Number]], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('Person', personSchema);