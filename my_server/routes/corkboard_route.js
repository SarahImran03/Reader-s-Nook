const express = require('express');
const Corkboard = require('../models/corkboard');
const router = express.Router();

// getting the corkboard layout for a specific document
router.get('/', async (req, res) => {
  try {
    const { documentUrl } = req.query;
    let board = await Corkboard.findOne({ documentUrl });
    if (!board) {
      board = new Corkboard({ documentUrl, nodes: [], edges: [] });
      await board.save();
    }
    res.json(board);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// saving the corkboard layout for a specific document
router.post('/', async (req, res) => {
  try {
    const { documentUrl, nodes, edges } = req.body;
    let board = await Corkboard.findOneAndUpdate(
      { documentUrl },
      { nodes, edges },
      { new: true, upsert: true }
    );
    res.json(board);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;