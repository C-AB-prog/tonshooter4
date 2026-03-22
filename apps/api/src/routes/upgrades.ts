import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../index.js';
import { UPGRADE_COSTS, MAX_LEVEL, canUpgrade } from '../lib/energy.js';

export const upgradesRouter = Router();

// Get available upgrades
upgradesRouter.get('/available', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const weaponCanUpgrade = canUpgrade(user.weaponLevel, user.rangeLevel);
    const rangeCanUpgrade = canUpgrade(user.rangeLevel, user.weaponLevel);

    const weaponCost = UPGRADE_COSTS[user.weaponLevel] || BigInt(0);
    const rangeCost = UPGRADE_COSTS[user.rangeLevel] || BigInt(0);

    res.json({
      weapon: {
        currentLevel: user.weaponLevel,
        nextLevel: user.weaponLevel + 1,
        cost: weaponCost.toString(),
        canAfford: user.coins >= weaponCost,
        canUpgrade: weaponCanUpgrade,
        maxLevel: MAX_LEVEL,
        reason: !weaponCanUpgrade 
          ? user.weaponLevel >= MAX_LEVEL 
            ? 'Max level reached' 
            : 'Level difference too high'
          : undefined,
      },
      range: {
        currentLevel: user.rangeLevel,
        nextLevel: user.rangeLevel + 1,
        cost: rangeCost.toString(),
        canAfford: user.coins >= rangeCost,
        canUpgrade: rangeCanUpgrade,
        maxLevel: MAX_LEVEL,
        reason: !rangeCanUpgrade 
          ? user.rangeLevel >= MAX_LEVEL 
            ? 'Max level reached' 
            : 'Level difference too high'
          : undefined,
      },
      coins: user.coins.toString(),
    });
  } catch (error) {
    console.error('Get available upgrades error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Purchase upgrade
upgradesRouter.post('/purchase', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { type } = req.body;

    if (type !== 'weapon' && type !== 'range') {
      return res.status(400).json({ error: 'Invalid upgrade type' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const currentLevel = type === 'weapon' ? user.weaponLevel : user.rangeLevel;
    const otherLevel = type === 'weapon' ? user.rangeLevel : user.weaponLevel;

    // Check if can upgrade
    if (!canUpgrade(currentLevel, otherLevel)) {
      return res.status(400).json({ 
        error: 'Cannot upgrade',
        reason: currentLevel >= MAX_LEVEL 
          ? 'Max level reached' 
          : 'Level difference too high',
      });
    }

    const cost = UPGRADE_COSTS[currentLevel];

    if (!cost) {
      return res.status(400).json({ error: 'Invalid level' });
    }

    if (user.coins < cost) {
      return res.status(400).json({ 
        error: 'Not enough coins',
        required: cost.toString(),
        available: user.coins.toString(),
      });
    }

    // Perform upgrade in transaction
    const updatedUser = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: req.userId },
        data: {
          coins: {
            decrement: cost,
          },
          ...(type === 'weapon' 
            ? { weaponLevel: { increment: 1 } }
            : { rangeLevel: { increment: 1 } }
          ),
        },
      });

      // Log upgrade
      await tx.actionLog.create({
        data: {
          userId: req.userId!,
          type: 'upgrade',
          meta: {
            upgradeType: type,
            fromLevel: currentLevel,
            toLevel: currentLevel + 1,
            cost: cost.toString(),
          },
        },
      });

      return updated;
    });

    res.json({
      success: true,
      type,
      newLevel: type === 'weapon' ? updatedUser.weaponLevel : updatedUser.rangeLevel,
      coins: updatedUser.coins.toString(),
    });
  } catch (error) {
    console.error('Purchase upgrade error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
