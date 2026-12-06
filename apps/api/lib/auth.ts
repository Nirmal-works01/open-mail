/**
 * API key authentication middleware.
 * Validates Bearer token from Authorization header.
 * Never reveals whether the key exists.
 */

export type VercelReq = {
  headers: Record<string, string | undefined>;
  method: string;
  body: unknown;
  [key: string]: unknown;
};

export type VercelRes = {
  status: (code: number) => VercelRes;
  json: (obj: unknown) => VercelRes;
  setHeader: (name: string, value: string) => VercelRes;
  [key: string]: unknown;
};

/**
 * API key authentication middleware.
 * Validates Bearer token from Authorization header.
 * Never reveals whether the key exists.
 */
export function authenticate(
  req: VercelReq,
  res: VercelRes,
  next: () => void
): void {
  const expectedKey = process.env.MAIL_ENGINE_API_KEY;

  if (!expectedKey) {
    res.status(500).json({ error: 'Server misconfigured' });
    return;
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header' });
    return;
  }

  const token = authHeader.slice(7);

  // Constant-time comparison to prevent timing attacks
  const expectedBuffer = Buffer.from(expectedKey, 'utf8');
  const tokenBuffer = Buffer.from(token, 'utf8');

  if (expectedBuffer.length !== tokenBuffer.length) {
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }

  let match = true;
  for (let i = 0; i < expectedBuffer.length; i++) {
    if (expectedBuffer[i] !== tokenBuffer[i]) {
      match = false;
    }
  }

  if (!match) {
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }

  next();
}
