const express = require('express');
const Note = require('../models/note');
const router = express.Router();

// saving a sticky note or highlight
router.post('/', async (req, res) => {
  try {
    const { userId, documentUrl, type, text, cfiRange, color } = req.body;
    const newNote = new Note({
      userId,
      documentUrl,
      type,
      text,
      cfiRange,
      color
    });
    
    await newNote.save();
    res.status(201).json({ message: 'Note saved successfully', note: newNote });
  } 
  catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// fetching all the notes for the user's specific document
router.get('/', async (req, res) => {
  try {
    const { documentUrl, userId } = req.query;
    const notes = await Note.find({ documentUrl, userId });
    res.json(notes);
  } 
  catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;