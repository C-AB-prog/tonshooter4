import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../index.js';

export const exchangeRouter = Router();

const COINS_TO_CRYSTAL = BigInt(100000); // 100,000 Coins = 1 Crystal
const CRYSTALS_TO_TON = BigInt(100); // 100 Crystals = 1 TON

// Get exchange rates
exchangeRouter.get('/rates', async (req: AuthRequest, res) => {
  try {
    res.json({
      coinsToC rystal: COINS_TO_CRYSTAL.toString(),
      crystalsToTon: CRYSTALS_TO_TON.toString(),
      effective: {
        coinsToTon: (COINS_TO_CRYSTAL * CRYSTALS_TO_TON).toString(), // 10,000,000 Coins = 1 TON
      },
    });
  } catch (error) {
    console.error('Get rates error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Exchange Coins to Crystals
exchangeRouter.post('/coins-to-crystals', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { amount } = req.body;

    if (!amount || typeof amount !== 'string') {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const coinsAmount = BigInt(amount);

    if (coinsAmount < COINS_TO_CRYSTAL) {
      return res.status(400).json({ 
        error: 'Minimum exchange amount not met',
        minimum: COINS_TO_CRYSTAL.toString(),
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.coins < coinsAmount) {
      return res.status(400).json({ 
        error: 'Not enough coins',
        available: user.coins.toString(),
      });
    }

    const crystalsAmount = coinsAmount / COINS_TO_CRYSTAL;

    // Exchange in transaction
    const updatedUser = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: req.userId },
        data: {
          coins: {
            decrement: coinsAmount,
          },
          crystals: {
            increment: crystalsAmount,
          },
        },
      });

      // Log exchange
      await tx.actionLog.create({
        data: {
          userId: req.userId!,
          type: 'exchange',
          meta: {
            from: 'coins',
            to: 'crystals',
            coinsAmount: coinsAmount.toString(),
            crystalsAmount: crystalsAmount.toString(),
          },
        },
      });

      return updated;
    });

    res.json({
      success: true,
      coinsSpent: coinsAmount.toString(),
      crystalsReceived: crystalsAmount.toString(),
      newCoins: updatedUser.coins.toString(),
      newCrystals: updatedUser.crystals.toString(),
    });
  } catch (error) {
    console.error('Exchange coins to crystals error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Exchange Crystals to TON
exchangeRouter.post('/crystals-to-ton', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { amount } = req.body;

    if (!amount || typeof amount !== 'string') {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const crystalsAmount = BigInt(amount);

    if (crystalsAmount < CRYSTALS_TO_TON) {
      return res.status(400).json({ 
        error: 'Minimum exchange amount not met',
        minimum: CRYSTALS_TO_TON.toString(),
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.crystals < crystalsAmount) {
      return res.status(400).json({ 
        error: 'Not enough crystals',
        available: user.crystals.toString(),
      });
    }

    // Calculate TON amount (crystalsAmount / 100)
    const tonAmount = Number(crystalsAmount) / Number(CRYSTALS_TO_TON);

    // Exchange in transaction
    const updatedUser = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: req.userId },
        data: {
          crystals: {
            decrement: crystalsAmount,
          },
          tonBalance: {
            increment: tonAmount,
          },
        },
      });

      // Log exchange
      await tx.actionLog.create({
        data: {
          userId: req.userId!,
          type: 'exchange',
          meta: {
            from: 'crystals',
            to: 'ton',
            crystalsAmount: crystalsAmount.toString(),
            tonAmount: tonAmount.toString(),
          },
        },
      });

      return updated;
    });

    res.json({
      success: true,
      crystalsSpent: crystalsAmount.toString(),
      tonReceived: tonAmount.toString(),
      newCrystals: updatedUser.crystals.toString(),
      newTonBalance: updatedUser.tonBalance.toString(),
    });
  } catch (error) {
    console.error('Exchange crystals to TON error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
