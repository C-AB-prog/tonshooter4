import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create test tasks
  const tasks = await Promise.all([
    prisma.task.upsert({
      where: { id: 'task-1' },
      update: {},
      create: {
        id: 'task-1',
        title: 'Подписаться на канал TON',
        description: 'Подпишитесь на официальный канал TON и получите награду',
        chatId: '@ton_blockchain',
        url: 'https://t.me/ton_blockchain',
        rewardType: 'COINS',
        rewardValue: 50000,
        cap: 0,
        requireSubscriptionCheck: true,
        isActive: true,
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-2' },
      update: {},
      create: {
        id: 'task-2',
        title: 'Подписаться на Telegram Apps',
        description: 'Подпишитесь на канал Telegram Apps',
        chatId: '@tgappchat',
        url: 'https://t.me/tgappchat',
        rewardType: 'COINS',
        rewardValue: 30000,
        cap: 0,
        requireSubscriptionCheck: false,
        isActive: true,
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-3' },
      update: {},
      create: {
        id: 'task-3',
        title: 'Премиум задание',
        description: 'Получить 10 кристаллов за подписку',
        chatId: '@example',
        url: 'https://t.me/example',
        rewardType: 'CRYSTALS',
        rewardValue: 10,
        cap: 100,
        requireSubscriptionCheck: false,
        isActive: true,
      },
    }),
  ]);

  console.log(`✅ Created ${tasks.length} tasks`);

  // Create test user (optional, for development)
  if (process.env.NODE_ENV === 'development') {
    try {
      const testUser = await prisma.user.upsert({
        where: { tgUserId: BigInt(123456789) },
        update: {},
        create: {
          tgUserId: BigInt(123456789),
          username: 'testuser',
          firstName: 'Test',
          lastName: 'User',
          coins: BigInt(1000000),
          crystals: BigInt(100),
          tonBalance: 1.5,
          weaponLevel: 3,
          rangeLevel: 2,
          energy: 100,
        },
      });
      console.log(`✅ Created test user: ${testUser.username}`);
    } catch (error) {
      console.log('ℹ️  Test user already exists or could not be created');
    }
  }

  console.log('✅ Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
