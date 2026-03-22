import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.js';
import { prisma } from '../index.js';

const MIN_INTERVAL_MS = parseInt(process.env.MIN_ACTION_INTERVAL_MS || '100');
const userLastAction = new Map<string, number>();

export const antibotMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const now = Date.now();
    const lastAction = userLastAction.get(req.userId);

    // Check minimum interval between actions
    if (lastAction && now - lastAction < MIN_INTERVAL_MS) {
      // Log suspicious activity
      await prisma.actionLog.create({
        data: {
          userId: req.userId,
          type: 'suspicious_rapid_action',
          meta: {
            interval: now - lastAction,
            minRequired: MIN_INTERVAL_MS,
          },
        },
      });

      // Increase suspicion score
      await prisma.user.update({
        where: { id: req.userId },
        data: {
          suspicionScore: {
            increment: 1,
          },
        },
      });

      return res.status(429).json({
        error: 'Too many requests',
        message: 'Подозрение на автоматические действия. Пожалуйста, играйте честно.',
      });
    }

    // Update last action timestamp
    userLastAction.set(req.userId, now);

    // Clean up old timestamps (prevent memory leak)
    if (userLastAction.size > 10000) {
      const threshold = now - 60000; // 1 minute
      for (const [userId, timestamp] of userLastAction.entries()) {
        if (timestamp < threshold) {
          userLastAction.delete(userId);
        }
      }
    }

    next();
  } catch (error) {
    console.error('Antibot middleware error:', error);
    next(error);
  }
};
