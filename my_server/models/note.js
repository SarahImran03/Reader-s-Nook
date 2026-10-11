const mongoose = require('mongoose');

const Notes = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  documentUrl: { type: String, required: true },
  type: { type: String, enum: ['highlight', 'sticky'], required: true },
  text: { type: String }, 
  cfiRange: { type: String },
  color: { type: String, default: '#ffeb3b' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Note', Notes);