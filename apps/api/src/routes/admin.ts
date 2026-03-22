import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../index.js';

export const adminRouter = Router();

// Simple admin check (in production use proper role-based access)
const ADMIN_TG_IDS = (process.env.ADMIN_TG_IDS || '').split(',').map(id => BigInt(id.trim())).filter(Boolean);

const isAdmin = (tgUserId?: bigint): boolean => {
  if (!tgUserId) return false;
  return ADMIN_TG_IDS.some(adminId => adminId === tgUserId);
};

// Create task
adminRouter.post('/tasks/create', async (req: AuthRequest, res) => {
  try {
    if (!isAdmin(req.tgUserId)) {
      return res.status(403).json({ error: 'Forbidden: Admin only' });
    }

    const { title, description, chatId, url, rewardType, rewardValue, cap, requireSubscriptionCheck } = req.body;

    if (!title || !description || !chatId || !url || !rewardType || !rewardValue) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        chatId,
        url,
        rewardType,
        rewardValue: parseInt(rewardValue),
        cap: cap ? parseInt(cap) : 0,
        requireSubscriptionCheck: !!requireSubscriptionCheck,
      },
    });

    res.json({
      success: true,
      task: {
        id: task.id,
        title: task.title,
        description: task.description,
        rewardType: task.rewardType,
        rewardValue: task.rewardValue,
      },
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Grant coins/crystals
adminRouter.post('/grant', async (req: AuthRequest, res) => {
  try {
    if (!isAdmin(req.tgUserId)) {
      return res.status(403).json({ error: 'Forbidden: Admin only' });
    }

    const { tgUserId, type, amount } = req.body;

    if (!tgUserId || !type || !amount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const user = await prisma.user.findUnique({
      where: { tgUserId: BigInt(tgUserId) },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const grantAmount = BigInt(amount);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          ...(type === 'coins' && { coins: { increment: grantAmount } }),
          ...(type === 'crystals' && { crystals: { increment: grantAmount } }),
        },
      });

      await tx.actionLog.create({
        data: {
          userId: user.id,
          type: 'admin_grant',
          meta: {
            grantType: type,
            amount: grantAmount.toString(),
            adminId: req.userId,
          },
        },
      });
    });

    res.json({
      success: true,
      type,
      amount: grantAmount.toString(),
    });
  } catch (error) {
    console.error('Grant error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fill energy
adminRouter.post('/energy/fill', async (req: AuthRequest, res) => {
  try {
    if (!isAdmin(req.tgUserId)) {
      return res.status(403).json({ error: 'Forbidden: Admin only' });
    }

    const { tgUserId } = req.body;

    if (!tgUserId) {
      return res.status(400).json({ error: 'Missing tgUserId' });
    }

    const user = await prisma.user.update({
      where: { tgUserId: BigInt(tgUserId) },
      data: {
        energy: 100,
        energyUpdatedAt: new Date(),
      },
    });

    await prisma.actionLog.create({
      data: {
        userId: user.id,
        type: 'admin_energy_fill',
        meta: {
          adminId: req.userId,
        },
      },
    });

    res.json({
      success: true,
      energy: user.energy,
    });
  } catch (error) {
    console.error('Fill energy error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
