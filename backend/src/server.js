import './config/env.js';
import cors from 'cors';
import express from 'express';
import generateRoutes from './routes/generate.routes.js';
import healthRoutes from './routes/health.routes.js';
import refineRoutes from './routes/refine.routes.js';

const app = express();
const PORT = process.env.PORT || 5000;
const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const allowedOrigins = rawClientUrl
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// Allow requests from the configured frontend origin(s), ignoring trailing slashes
app.use(
  cors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
  })
);

// Parse incoming JSON payloads
app.use(express.json());

// API routes
app.use('/api', healthRoutes);
app.use('/api', generateRoutes);
app.use('/api', refineRoutes);

// Handle malformed JSON bodies without exposing stack traces
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON in request body.' });
  }
  return next(err);
});

app.use((err, req, res, _next) => {
  console.error('[Server] Unhandled error:', err?.name || 'Error');
  return res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  const nvidiaKeyStatus = process.env.NVIDIA_API_KEY?.trim()
    ? 'configured'
    : 'missing';

  console.log(`ReleaseKit backend running on http://localhost:${PORT}`);
  console.log(`NVIDIA_API_KEY status: ${nvidiaKeyStatus}`);
});
