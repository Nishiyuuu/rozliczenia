import { Router } from 'express';
import { registerSchema } from '../auth/schemas.js';
import { z } from 'zod';
import { EmailTakenError, registerUser } from '../auth/register.js';
import type { Pool } from 'pg';
import { sendError } from '../http/errors.js';

export function createAuthRouter(db: Pool): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid input',
        z.flattenError(parsed.error).fieldErrors,
      );
      return;
    }

    try {
      const user = await registerUser(db, parsed.data);
      res.status(201).json({ user });
    } catch (error) {
      if (error instanceof EmailTakenError) {
        sendError(res, 409, 'EMAIL_TAKEN', 'Email is already registered');
        return;
      }

      throw error;
    }
  });

  return router;
}
