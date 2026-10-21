const mongoose = require('mongoose');

const Corkboard = new mongoose.Schema({
  documentUrl: { type: String, required: true },
  nodes: { type: Array, default: [] },
  edges: { type: Array, default: [] }
});

module.exports = mongoose.model('Corkboard', Corkboard);