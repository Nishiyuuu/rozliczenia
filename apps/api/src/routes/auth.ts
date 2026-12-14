import { Router } from 'express';
import { registerSchema } from '../auth/schemas.js';
import { z } from 'zod';
import { EmailTakenError, registerUser } from '../auth/register.js';
import type { Pool } from 'pg';

export function createAuthRouter(db: Pool): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: z.flattenError(parsed.error).fieldErrors,
        },
      });
      return;
    }

    try {
      const user = await registerUser(db, parsed.data);
      res.status(201).json({ user });
    } catch (error) {
      if (error instanceof EmailTakenError) {
        res.status(409).json({
          error: {
            code: 'EMAIL_TAKEN',
            message: 'Email is already registered',
          },
        });
        return;
      }

      throw error;
    }
  });

  return router;
}
