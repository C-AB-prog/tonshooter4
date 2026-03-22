import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../index.js';

export const tasksRouter = Router();

// Get all tasks
tasksRouter.get('/list', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const tasks = await prisma.task.findMany({
      where: { isActive: true },
      include: {
        claims: {
          where: { userId: req.userId },
        },
        opens: {
          where: { userId: req.userId },
        },
      },
    });

    res.json({
      tasks: tasks.map(task => ({
        id: task.id,
        title: task.title,
        description: task.description,
        url: task.url,
        rewardType: task.rewardType,
        rewardValue: task.rewardValue,
        isClaimed: task.claims.length > 0,
        isOpened: task.opens.length > 0,
        cap: task.cap,
        completedCount: task.completedCount,
        isAvailable: task.cap === 0 || task.completedCount < task.cap,
      })),
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Open task
tasksRouter.post('/open', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { taskId } = req.body;

    if (!taskId) {
      return res.status(400).json({ error: 'Task ID required' });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task || !task.isActive) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Create or update task open
    await prisma.taskOpen.upsert({
      where: {
        userId_taskId: {
          userId: req.userId,
          taskId,
        },
      },
      create: {
        userId: req.userId,
        taskId,
        openToken: Math.random().toString(36).substring(7),
        openTokenExpiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
      },
      update: {
        openedAt: new Date(),
      },
    });

    res.json({
      success: true,
      url: task.url,
    });
  } catch (error) {
    console.error('Open task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Claim task reward
tasksRouter.post('/claim', async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { taskId } = req.body;

    if (!taskId) {
      return res.status(400).json({ error: 'Task ID required' });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        claims: {
          where: { userId: req.userId },
        },
      },
    });

    if (!task || !task.isActive) {
      return res.status(404).json({ error: 'Task not found' });
    }

    if (task.claims.length > 0) {
      return res.status(400).json({ error: 'Task already claimed' });
    }

    if (task.cap > 0 && task.completedCount >= task.cap) {
      return res.status(400).json({ error: 'Task cap reached' });
    }

    // Claim task in transaction
    await prisma.$transaction(async (tx) => {
      // Create claim
      await tx.taskClaim.create({
        data: {
          userId: req.userId!,
          taskId,
        },
      });

      // Update task completed count
      await tx.task.update({
        where: { id: taskId },
        data: {
          completedCount: {
            increment: 1,
          },
        },
      });

      // Award reward
      if (task.rewardType === 'COINS') {
        await tx.user.update({
          where: { id: req.userId },
          data: {
            coins: {
              increment: BigInt(task.rewardValue),
            },
          },
        });
      } else if (task.rewardType === 'CRYSTALS') {
        await tx.user.update({
          where: { id: req.userId },
          data: {
            crystals: {
              increment: BigInt(task.rewardValue),
            },
          },
        });
      }

      // Log action
      await tx.actionLog.create({
        data: {
          userId: req.userId!,
          type: 'task_claim',
          meta: {
            taskId,
            rewardType: task.rewardType,
            rewardValue: task.rewardValue,
          },
        },
      });
    });

    res.json({
      success: true,
      rewardType: task.rewardType,
      rewardValue: task.rewardValue,
    });
  } catch (error) {
    console.error('Claim task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
