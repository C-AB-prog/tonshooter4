import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../index.js';

export interface AuthRequest extends Request {
  userId?: string;
  tgUserId?: bigint;
  tgUser?: {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
  };
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get Telegram WebApp init data from headers
    const initData = req.headers['x-telegram-init-data'] as string;

    if (!initData) {
      return res.status(401).json({ error: 'Unauthorized: No init data' });
    }

    // Parse init data
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) {
      return res.status(401).json({ error: 'Unauthorized: No hash' });
    }
    params.delete('hash');

    // Sort params and create data check string
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    // Create secret key
    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(process.env.TELEGRAM_BOT_TOKEN || '')
      .digest();

    // Calculate hash
    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    // Verify hash
    if (calculatedHash !== hash) {
      return res.status(401).json({ error: 'Unauthorized: Invalid hash' });
    }

    // Parse user data
    const userJson = params.get('user');
    if (!userJson) {
      return res.status(401).json({ error: 'Unauthorized: No user data' });
    }

    const tgUser = JSON.parse(userJson);

    // Check auth_date (not older than 24 hours)
    const authDate = parseInt(params.get('auth_date') || '0');
    const currentTime = Math.floor(Date.now() / 1000);

    if (currentTime - authDate > 86400) {
      return res.status(401).json({ error: 'Unauthorized: Auth data expired' });
    }

    // Find or create user in database
    let user = await prisma.user.findUnique({
      where: { tgUserId: BigInt(tgUser.id) },
    });

    if (!user) {
      // Create new user
      user = await prisma.user.create({
        data: {
          tgUserId: BigInt(tgUser.id),
          username: tgUser.username,
          firstName: tgUser.first_name,
          lastName: tgUser.last_name,
        },
      });
    } else {
      // Update last login
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });
    }

    // Add user info to request
    req.userId = user.id;
    req.tgUserId = user.tgUserId;
    req.tgUser = tgUser;

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid data' });
  }
};
