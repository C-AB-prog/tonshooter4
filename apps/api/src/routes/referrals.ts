import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../index.js';

export const referralsRouter = Router();

const REFERRAL_REWARD = BigInt(250000); // 250,000 Coins
const MIN_SHOTS_FOR_QUALIFIED = 50;
const MIN_HITS_FOR_QUALIFIED = 20;
const MIN_ACCOUNT_AGE_HOURS = 24;

// Get referral stats
referralsRouter.get('/stats', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        referrals: {
          select: {
            id: true,
            username: true,
            firstName: true,
            createdAt: true,
            shotsCount: true,
            hitsCount: true,
            referralQualifiedAt: true,
            referralRewardedAt: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const referralLink = `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=ref_${user.tgUserId}`;

    const referrals = user.referrals.map(ref => {
      const accountAgeHours = (Date.now() - ref.createdAt.getTime()) / (1000 * 60 * 60);
      const isQualified = 
        ref.shotsCount >= MIN_SHOTS_FOR_QUALIFIED &&
        ref.hitsCount >= MIN_HITS_FOR_QUALIFIED &&
        accountAgeHours >= MIN_ACCOUNT_AGE_HOURS;

      return {
        username: ref.username || ref.firstName || 'Anonymous',
        createdAt: ref.createdAt.toISOString(),
        shotsCount: ref.shotsCount,
        hitsCount: ref.hitsCount,
        isQualified,
        isRewarded: !!ref.referralRewardedAt,
      };
    });

    res.json({
      referralLink,
      totalReferrals: referrals.length,
      qualifiedReferrals: referrals.filter(r => r.isQualified).length,
      rewardedReferrals: referrals.filter(r => r.isRewarded).length,
      referrals,
      rewardAmount: REFERRAL_REWARD.toString(),
      qualificationRequirements: {
        minShots: MIN_SHOTS_FOR_QUALIFIED,
        minHits: MIN_HITS_FOR_QUALIFIED,
        minAccountAgeHours: MIN_ACCOUNT_AGE_HOURS,
      },
    });
  } catch (error) {
    console.error('Get referral stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Claim referral reward (auto-check)
referralsRouter.post('/check-rewards', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        referrals: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const qualifiedReferrals = user.referrals.filter(ref => {
      const accountAgeHours = (Date.now() - ref.createdAt.getTime()) / (1000 * 60 * 60);
      return (
        !ref.referralRewardedAt &&
        ref.shotsCount >= MIN_SHOTS_FOR_QUALIFIED &&
        ref.hitsCount >= MIN_HITS_FOR_QUALIFIED &&
        accountAgeHours >= MIN_ACCOUNT_AGE_HOURS
      );
    });

    if (qualifiedReferrals.length === 0) {
      return res.json({
        newRewards: 0,
        totalReward: '0',
      });
    }

    const totalReward = REFERRAL_REWARD * BigInt(qualifiedReferrals.length);

    // Award rewards in transaction
    await prisma.$transaction(async (tx) => {
      // Mark referrals as rewarded
      for (const ref of qualifiedReferrals) {
        await tx.user.update({
          where: { id: ref.id },
          data: {
            referralRewardedAt: new Date(),
          },
        });
      }

      // Award coins to referrer
      await tx.user.update({
        where: { id: req.userId },
        data: {
          coins: {
            increment: totalReward,
          },
        },
      });

      // Log action
      await tx.actionLog.create({
        data: {
          userId: req.userId!,
          type: 'referral_reward',
          meta: {
            count: qualifiedReferrals.length,
            totalReward: totalReward.toString(),
            referralIds: qualifiedReferrals.map(r => r.id),
          },
        },
      });
    });

    res.json({
      success: true,
      newRewards: qualifiedReferrals.length,
      totalReward: totalReward.toString(),
    });
  } catch (error) {
    console.error('Check referral rewards error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
