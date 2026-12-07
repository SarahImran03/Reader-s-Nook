const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const Document = require('../models/document');
const router = express.Router();

const authenticate = (req, res, next) => {
  const token = req.header('Authorization')?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token.' });
  }
}

//auto creating the uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// the logic for storing the uploaded files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const userDocs = await Document.find({ userId }).sort({ createdAt: -1 });
    res.json(userDocs);
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({error: 'Failed to fetch library'});
  }
});

router.post('/', authenticate, upload.single('document'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  
  try {
    const userId = req.user.id || req.user._id;
    const fileUrl = `http://localhost:5000/uploads/${req.file.filename}`;
    const newDocument = new Document({
      userId,
      originalName: req.file.originalname,
      fileUrl,
      fileType: req.file.mimetype
    });

    const savedDocument = await newDocument.save();
    
    res.json({
      message: 'Added to the shelf successfully!',
      document: savedDocument,
      fileUrl,
      originalName: req.file.originalname
    });
  } catch (error) {
    console.error('Error saving document:', error);
    res.status(500).json({ error: 'Failed to save document metadata' });
  }
});

module.exports = router;