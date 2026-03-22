import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../index.js';

export const withdrawalRouter = Router();

const MIN_WITHDRAWAL_TON = parseFloat(process.env.MIN_WITHDRAWAL_TON || '1');
const MAX_WITHDRAWAL_TON = parseFloat(process.env.MAX_WITHDRAWAL_TON || '25');
const WITHDRAWAL_COOLDOWN_HOURS = parseInt(process.env.WITHDRAWAL_COOLDOWN_HOURS || '24');
const DEVELOPER_FEE_PERCENT = parseFloat(process.env.DEVELOPER_FEE_PERCENT || '5');

// Request withdrawal
withdrawalRouter.post('/request', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { amount } = req.body;

    if (!amount || typeof amount !== 'number') {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    if (amount < MIN_WITHDRAWAL_TON || amount > MAX_WITHDRAWAL_TON) {
      return res.status(400).json({ 
        error: 'Invalid withdrawal amount',
        min: MIN_WITHDRAWAL_TON,
        max: MAX_WITHDRAWAL_TON,
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.tonWalletAddress) {
      return res.status(400).json({ error: 'No wallet connected' });
    }

    // Check cooldown
    if (user.lastWithdrawalAt) {
      const hoursSinceLastWithdrawal = 
        (Date.now() - user.lastWithdrawalAt.getTime()) / (1000 * 60 * 60);
      
      if (hoursSinceLastWithdrawal < WITHDRAWAL_COOLDOWN_HOURS) {
        const hoursRemaining = Math.ceil(WITHDRAWAL_COOLDOWN_HOURS - hoursSinceLastWithdrawal);
        return res.status(400).json({ 
          error: 'Withdrawal cooldown active',
          hoursRemaining,
        });
      }
    }

    const tonBalance = parseFloat(user.tonBalance.toString());

    if (tonBalance < amount) {
      return res.status(400).json({ 
        error: 'Insufficient TON balance',
        available: tonBalance,
      });
    }

    const devFee = amount * (DEVELOPER_FEE_PERCENT / 100);
    const netAmount = amount - devFee;

    // Create withdrawal request
    const withdrawal = await prisma.$transaction(async (tx) => {
      // Deduct TON balance
      await tx.user.update({
        where: { id: req.userId },
        data: {
          tonBalance: {
            decrement: amount,
          },
          lastWithdrawalAt: new Date(),
        },
      });

      // Create withdrawal record
      const w = await tx.withdrawal.create({
        data: {
          userId: req.userId!,
          amountTon: amount,
          devFeeTon: devFee,
          address: user.tonWalletAddress!,
          status: 'PENDING',
        },
      });

      // Log action
      await tx.actionLog.create({
        data: {
          userId: req.userId!,
          type: 'withdraw',
          meta: {
            withdrawalId: w.id,
            amount: amount.toString(),
            devFee: devFee.toString(),
            address: user.tonWalletAddress,
          },
        },
      });

      return w;
    });

    res.json({
      success: true,
      withdrawal: {
        id: withdrawal.id,
        amount: withdrawal.amountTon.toString(),
        devFee: withdrawal.devFeeTon.toString(),
        netAmount: netAmount.toString(),
        address: withdrawal.address,
        status: withdrawal.status,
        createdAt: withdrawal.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Request withdrawal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get withdrawal history
withdrawalRouter.get('/history', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const withdrawals = await prisma.withdrawal.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({
      withdrawals: withdrawals.map(w => ({
        id: w.id,
        amount: w.amountTon.toString(),
        devFee: w.devFeeTon.toString(),
        address: w.address,
        status: w.status,
        createdAt: w.createdAt.toISOString(),
        processedAt: w.processedAt?.toISOString(),
        txHash: w.txHash,
      })),
    });
  } catch (error) {
    console.error('Get withdrawal history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
