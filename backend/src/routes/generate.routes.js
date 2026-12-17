import { Router } from 'express';
import { generateReleaseMetadata, ServiceError } from '../services/gemini.service.js';
import { validateGenerateRequest } from '../utils/validateGenerateRequest.js';

const router = Router();

router.post('/generate', async (req, res) => {
  const validation = validateGenerateRequest(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      error: 'Invalid request parameters',
      details: validation.errors,
    });
  }

  try {
    const result = await generateReleaseMetadata(validation.data);
    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      return res.status(error.statusCode).json({ error: error.publicMessage });
    }

    console.error('[GenerateRoute] Unexpected error:', error?.name || 'Error');
    return res.status(500).json({
      error: 'An unexpected error occurred while generating release metadata.',
    });
  }
});

export default router;
