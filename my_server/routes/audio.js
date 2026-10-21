const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, 'audio_' + Date.now() + path.extname(file.originalname))
});

const upload = multer({ storage });

router.post('/', upload.single('audio'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No audio uploaded' });
  
  res.json({ 
    message: 'Audio saved successfully', 
    audioUrl: `http://localhost:5000/uploads/${req.file.filename}` 
  });
});

module.exports = router;