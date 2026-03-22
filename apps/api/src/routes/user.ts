import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../index.js';
import { calculateCurrentEnergy, getNextEnergyRegenTime } from '../lib/energy.js';

export const userRouter = Router();

// Get user profile
userRouter.get('/profile', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        referrals: {
          select: { id: true },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate current energy
    const currentEnergy = calculateCurrentEnergy(user);
    const nextRegenAt = getNextEnergyRegenTime(user);

    res.json({
      user: {
        id: user.id,
        tgUserId: user.tgUserId.toString(),
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        coins: user.coins.toString(),
        crystals: user.crystals.toString(),
        tonBalance: user.tonBalance.toString(),
        weaponLevel: user.weaponLevel,
        rangeLevel: user.rangeLevel,
        energy: currentEnergy,
        maxEnergy: 100,
        nextEnergyRegenAt: nextRegenAt.toISOString(),
        difficulty: user.difficulty,
        shotsCount: user.shotsCount,
        hitsCount: user.hitsCount,
        referralsCount: user.referrals.length,
        tonWalletAddress: user.tonWalletAddress,
        boostActiveUntil: user.boostActiveUntil?.toISOString(),
        boostCooldownUntil: user.boostCooldownUntil?.toISOString(),
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update TON wallet
userRouter.post('/wallet', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { address } = req.body;

    if (!address || typeof address !== 'string') {
      return res.status(400).json({ error: 'Invalid wallet address' });
    }

    const user = await prisma.user.update({
      where: { id: req.userId },
      data: {
        tonWalletAddress: address,
        tonWalletUpdatedAt: new Date(),
      },
    });

    res.json({
      success: true,
      tonWalletAddress: user.tonWalletAddress,
    });
  } catch (error) {
    console.error('Update wallet error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
