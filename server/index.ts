import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Ensure data directory exists
const DATA_DIR = path.join(__dirname, 'data', 'videos');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());

// Configure multer for video uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, DATA_DIR);
  },
  filename: (_req, file, cb) => {
    const sessionId = _req.params.sessionId || Date.now().toString();
    const ext = path.extname(file.originalname) || '.webm';
    cb(null, `${sessionId}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit
});

// Upload video
app.post('/api/videos/:sessionId', upload.single('video'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No video file provided' });
  }

  const filePath = req.file.path;
  const fileName = req.file.filename;

  console.log(`[Server] Video saved: ${filePath}`);

  res.json({
    success: true,
    sessionId: req.params.sessionId,
    fileName,
    filePath,
    size: req.file.size,
  });
});

// Get video
app.get('/api/videos/:sessionId', (req, res) => {
  const sessionId = req.params.sessionId;
  const filePath = path.join(DATA_DIR, `${sessionId}.webm`);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Video not found' });
  }

  res.sendFile(filePath);
});

// Get video info
app.get('/api/videos/:sessionId/info', (req, res) => {
  const sessionId = req.params.sessionId;
  const filePath = path.join(DATA_DIR, `${sessionId}.webm`);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Video not found', exists: false });
  }

  const stats = fs.statSync(filePath);
  res.json({
    exists: true,
    sessionId,
    filePath,
    size: stats.size,
    createdAt: stats.birthtime,
    modifiedAt: stats.mtime,
  });
});

// Reveal video in Finder (macOS)
app.post('/api/videos/:sessionId/reveal', (req, res) => {
  const sessionId = req.params.sessionId;
  const filePath = path.join(DATA_DIR, `${sessionId}.webm`);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Video not found' });
  }

  // macOS: open -R reveals file in Finder
  exec(`open -R "${filePath}"`, (error) => {
    if (error) {
      console.error('[Server] Failed to open Finder:', error);
      return res.status(500).json({ error: 'Failed to open Finder' });
    }

    console.log(`[Server] Revealed in Finder: ${filePath}`);
    res.json({ success: true, filePath });
  });
});

// List all videos
app.get('/api/videos', (_req, res) => {
  const files = fs.readdirSync(DATA_DIR);
  const videos = files
    .filter((f) => f.endsWith('.webm'))
    .map((f) => {
      const filePath = path.join(DATA_DIR, f);
      const stats = fs.statSync(filePath);
      return {
        sessionId: f.replace('.webm', ''),
        fileName: f,
        filePath,
        size: stats.size,
        createdAt: stats.birthtime,
      };
    });

  res.json({ videos });
});

// Delete video
app.delete('/api/videos/:sessionId', (req, res) => {
  const sessionId = req.params.sessionId;
  const filePath = path.join(DATA_DIR, `${sessionId}.webm`);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Video not found' });
  }

  fs.unlinkSync(filePath);
  console.log(`[Server] Video deleted: ${filePath}`);

  res.json({ success: true, sessionId });
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', dataDir: DATA_DIR });
});

app.listen(PORT, () => {
  console.log(`[Server] Tau DT video server running on http://localhost:${PORT}`);
  console.log(`[Server] Videos stored in: ${DATA_DIR}`);
});
