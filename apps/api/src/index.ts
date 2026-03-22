import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from './middleware/auth.js';
import { antibotMiddleware } from './middleware/antibot.js';
import { gameRouter } from './routes/game.js';
import { userRouter } from './routes/user.js';
import { upgradesRouter } from './routes/upgrades.js';
import { tasksRouter } from './routes/tasks.js';
import { exchangeRouter } from './routes/exchange.js';
import { withdrawalRouter } from './routes/withdrawal.js';
import { referralsRouter } from './routes/referrals.js';
import { adminRouter } from './routes/admin.js';

dotenv.config();

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use('/api/user', authMiddleware, userRouter);
app.use('/api/game', authMiddleware, antibotMiddleware, gameRouter);
app.use('/api/upgrades', authMiddleware, upgradesRouter);
app.use('/api/tasks', authMiddleware, tasksRouter);
app.use('/api/exchange', authMiddleware, exchangeRouter);
app.use('/api/withdrawal', authMiddleware, withdrawalRouter);
app.use('/api/referrals', authMiddleware, referralsRouter);
app.use('/api/admin', authMiddleware, adminRouter);

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Start server
async function start() {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected');

    app.listen(PORT, () => {
      console.log(`🚀 TON SHOOTER API running on port ${PORT}`);
      console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`📡 CORS origin: ${process.env.CORS_ORIGIN || '*'}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing server...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, closing server...');
  await prisma.$disconnect();
  process.exit(0);
});

start();
