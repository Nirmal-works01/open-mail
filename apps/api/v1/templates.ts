import type { VercelReq, VercelRes } from '../../lib/auth';
import { TemplateRegistry } from '@mail-engine/core';
import { authenticate } from '../../lib/auth';

/**
 * GET /api/v1/templates
 * Lists available email templates.
 * Requires Bearer API key authentication.
 */

const templates = new TemplateRegistry();

export default function handler(req: VercelReq, res: VercelRes): void {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  authenticate(req, res, () => {
    res.status(200).json({
      success: true,
      templates: templates.listTemplates(),
      count: templates.listTemplates().length,
    });
  });
}
