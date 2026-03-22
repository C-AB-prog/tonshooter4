import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../index.js';
import { 
  calculateCurrentEnergy, 
  calculateEnergyCost, 
  calculateReward 
} from '../lib/energy.js';

export const gameRouter = Router();

// Get game state
gameRouter.get('/state', async (req: AuthRequest, res) => {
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

    const currentEnergy = calculateCurrentEnergy(user);
    const energyCost = calculateEnergyCost(user.weaponLevel, user.rangeLevel);

    res.json({
      energy: currentEnergy,
      maxEnergy: 100,
      energyCost,
      difficulty: user.difficulty,
      weaponLevel: user.weaponLevel,
      rangeLevel: user.rangeLevel,
    });
  } catch (error) {
    console.error('Get game state error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start shot session
gameRouter.post('/session/start', async (req: AuthRequest, res) => {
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

    // Check energy
    const currentEnergy = calculateCurrentEnergy(user);
    const energyCost = calculateEnergyCost(user.weaponLevel, user.rangeLevel);

    if (currentEnergy < energyCost) {
      return res.status(400).json({ 
        error: 'Not enough energy',
        energy: currentEnergy,
        required: energyCost,
      });
    }

    // Calculate difficulty parameters
    const difficulty = user.difficulty;
    const baseZoneWidth = 0.2; // 20% of bar
    const minZoneWidth = 0.05; // 5% minimum
    const zoneWidth = Math.max(minZoneWidth, baseZoneWidth - difficulty * 0.015);
    
    const baseSpeed = 0.5; // cycles per second
    const speed = baseSpeed + difficulty * 0.05;

    const zoneCenter = 0.5; // center of bar
    const zoneMoves = difficulty >= 3; // moving zone after 3 hits

    // Create shot session
    const session = await prisma.shotSession.create({
      data: {
        userId: req.userId,
        difficulty,
        mode: 'PINGPONG',
        zoneCenter,
        zoneWidth,
        speed,
        zoneMoves,
        zonePhase: Math.random() * 2,
        baseStartedAt: new Date(),
      },
    });

    res.json({
      sessionId: session.id,
      config: {
        mode: session.mode,
        zoneCenter: session.zoneCenter,
        zoneWidth: session.zoneWidth,
        speed: session.speed,
        zoneMoves: session.zoneMoves,
        zonePhase: session.zonePhase,
      },
      difficulty,
      energyCost,
    });
  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fire shot
gameRouter.post('/shoot', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { sessionId, position, timestamp } = req.body;

    if (!sessionId || typeof position !== 'number') {
      return res.status(400).json({ error: 'Invalid request' });
    }

    // Get session
    const session = await prisma.shotSession.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });

    if (!session || session.userId !== req.userId) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (session.used) {
      return res.status(400).json({ error: 'Session already used' });
    }

    // Mark session as used
    await prisma.shotSession.update({
      where: { id: sessionId },
      data: { used: true },
    });

    const user = session.user;

    // Check energy
    const currentEnergy = calculateCurrentEnergy(user);
    const energyCost = calculateEnergyCost(user.weaponLevel, user.rangeLevel);

    if (currentEnergy < energyCost) {
      return res.status(400).json({ 
        error: 'Not enough energy',
        energy: currentEnergy,
        required: energyCost,
      });
    }

    // Check if hit or miss
    const zoneMin = session.zoneCenter - session.zoneWidth / 2;
    const zoneMax = session.zoneCenter + session.zoneWidth / 2;
    const isHit = position >= zoneMin && position <= zoneMax;

    // Calculate new difficulty
    const newDifficulty = isHit ? user.difficulty + 1 : 0;

    // Calculate reward
    const reward = isHit ? calculateReward(user.weaponLevel, user.rangeLevel) : BigInt(0);

    // Update user in transaction
    const updatedUser = await prisma.$transaction(async (tx) => {
      // Deduct energy
      const newEnergy = currentEnergy - energyCost;

      // Update user
      const updated = await tx.user.update({
        where: { id: req.userId },
        data: {
          energy: newEnergy,
          energyUpdatedAt: new Date(),
          difficulty: newDifficulty,
          coins: {
            increment: reward,
          },
          shotsCount: {
            increment: 1,
          },
          hitsCount: {
            increment: isHit ? 1 : 0,
          },
        },
      });

      // Log action
      await tx.actionLog.create({
        data: {
          userId: req.userId!,
          type: 'shot_fire',
          meta: {
            sessionId,
            position,
            isHit,
            reward: reward.toString(),
            difficulty: newDifficulty,
          },
        },
      });

      return updated;
    });

    res.json({
      success: true,
      hit: isHit,
      reward: reward.toString(),
      newDifficulty,
      coins: updatedUser.coins.toString(),
      energy: updatedUser.energy,
      shotsCount: updatedUser.shotsCount,
      hitsCount: updatedUser.hitsCount,
    });
  } catch (error) {
    console.error('Shoot error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get leaderboard
gameRouter.get('/leaderboard', async (req: AuthRequest, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);

    const topPlayers = await prisma.user.findMany({
      take: limit,
      orderBy: {
        coins: 'desc',
      },
      select: {
        id: true,
        username: true,
        firstName: true,
        coins: true,
        weaponLevel: true,
        rangeLevel: true,
        hitsCount: true,
        shotsCount: true,
      },
    });

    res.json({
      leaderboard: topPlayers.map((player, index) => ({
        rank: index + 1,
        username: player.username || player.firstName || 'Anonymous',
        coins: player.coins.toString(),
        weaponLevel: player.weaponLevel,
        rangeLevel: player.rangeLevel,
        accuracy: player.shotsCount > 0 
          ? ((player.hitsCount / player.shotsCount) * 100).toFixed(1) 
          : '0.0',
      })),
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
