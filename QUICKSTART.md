# 🚀 Быстрый старт TON SHOOTER

## За 5 минут до запуска

### 1. Установка (1 минута)
```bash
npm install
```

### 2. PostgreSQL (1 минута)
```bash
docker-compose up -d
npm run db:migrate
```

### 3. Настройка Telegram бота (2 минуты)
1. Создайте бота в [@BotFather](https://t.me/BotFather)
2. Вставьте токен в `apps/api/.env`:
   ```env
   TELEGRAM_BOT_TOKEN=ваш_токен_бота
   TELEGRAM_BOT_USERNAME=ваш_бот_name_bot
   ```

### 4. Запуск (1 минута)
```bash
npm run dev
```

✅ **Готово!**
- Backend: http://localhost:3001
- Frontend: http://localhost:5173

## Для работы в Telegram

Настройте WebApp URL через @BotFather или используйте ngrok:

```bash
# Установить ngrok
npm install -g ngrok

# Запустить туннель
ngrok http 5173

# Скопировать HTTPS URL и вставить в @BotFather → /setmenubutton
```

## Проверка

```bash
# Проверить API
curl http://localhost:3001/health

# Проверить Frontend
open http://localhost:5173

# Проверить базу
npm run db:studio
```

## Troubleshooting

**PostgreSQL не стартует:**
```bash
docker-compose down -v
docker-compose up -d
```

**Ошибка миграции:**
```bash
cd apps/api
npx prisma migrate reset
npx prisma generate
```

**Frontend не видит API:**
- Проверьте `apps/web/.env` → `VITE_API_URL=http://localhost:3001`
