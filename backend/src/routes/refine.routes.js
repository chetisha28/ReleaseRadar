import { Router } from 'express';
import { refineReleaseSection, ServiceError } from '../services/nvidia.service.js';
import { validateRefineRequest } from '../utils/validateRefineRequest.js';

const router = Router();

router.post('/refine', async (req, res) => {
  const validation = validateRefineRequest(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      error: 'Invalid refinement request parameters',
      details: validation.errors,
    });
  }

  try {
    const result = await refineReleaseSection(validation.data);
    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      return res.status(error.statusCode).json({ error: error.publicMessage });
    }

    console.error('[RefineRoute] Unexpected error:', error?.name || 'Error');
    return res.status(500).json({
      error: 'An unexpected error occurred while refining the section.',
    });
  }
});

export default router;
