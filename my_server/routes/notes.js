const express = require('express');
const jwt = require('jsonwebtoken');
const Note = require('../models/note');
const router = express.Router();

// Middleware to verify the JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Get token from "Bearer <token>"

  if (!token) return res.status(401).json({ message: 'Access Denied: No Token Provided' });

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ message: 'Invalid Token' });
    req.user = decoded; // Attach decoded user info (including the id) to the request
    next();
  });
};

// saving a sticky note or highlight (Protected Route)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { documentUrl, type, text, cfiRange, color } = req.body;
    
    // Use the verified user ID from the token, ignoring whatever the frontend sent in the body
    const newNote = new Note({
      userId: req.user.id, 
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

// fetching all the notes for the user's specific document (Protected Route)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { documentUrl } = req.query;
    // Only fetch notes belonging to the authenticated user
    const notes = await Note.find({ documentUrl, userId: req.user.id });
    res.json(notes);
  } 
  catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;