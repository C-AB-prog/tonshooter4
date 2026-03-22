# TON SHOOTER - Telegram Mini App

Аркадный тайминг-шутер с экономикой и выводом TON. Объединенная версия с лучшими частями обоих проектов.

## 📋 Архитектура проекта

```
ton-shooter-final/
├── package.json          # Корневой package.json с workspaces
├── docker-compose.yml    # PostgreSQL контейнер
├── .gitignore
└── apps/
    ├── api/             # Backend (TypeScript + Express + Prisma)
    │   ├── src/
    │   │   ├── index.ts
    │   │   ├── middleware/ (auth, antibot)
    │   │   ├── routes/ (8 routes)
    │   │   └── lib/ (game logic)
    │   ├── prisma/
    │   │   └── schema.prisma
    │   ├── package.json
    │   └── .env
    ├── web/             # Frontend (React + TypeScript + Vite)
    │   ├── src/
    │   │   ├── screens/ (Home, Shoot, Upgrades, Tasks, Profile, Wallet)
    │   │   ├── components/
    │   │   ├── lib/ (API client, Telegram integration)
    │   │   └── store/ (Zustand state)
    │   ├── package.json
    │   └── .env
    └── bot/             # Telegram Bot (опционально)
```

## 🚀 Быстрый старт

### Шаг 1: Установка зависимостей

```bash
# Установить все зависимости для всех workspace
npm install
```

### Шаг 2: Запуск PostgreSQL

```bash
# Запустить PostgreSQL в Docker
docker-compose up -d

# Проверить что БД работает
docker ps
```

### Шаг 3: Настройка базы данных

```bash
# Применить миграции Prisma
npm run db:migrate

# Сгенерировать Prisma Client
cd apps/api
npx prisma generate
```

### Шаг 4: Настройка переменных окружения

**apps/api/.env** - уже создан с дефолтными значениями для локальной разработки:
```env
DATABASE_URL="postgresql://tonshooter:tonshooter_dev_pass@localhost:5432/tonshooter"
PORT=3001
TELEGRAM_BOT_TOKEN=your_bot_token_here  # ⚠️ ОБЯЗАТЕЛЬНО заменить
TELEGRAM_BOT_USERNAME=your_bot_username # ⚠️ ОБЯЗАТЕЛЬНО заменить
JWT_SECRET=your_secret_here             # ⚠️ Заменить в продакшне
```

**apps/web/.env** - уже создан:
```env
VITE_API_URL=http://localhost:3001
VITE_APP_NAME=TON SHOOTER
```

### Шаг 5: Создание Telegram бота

1. Откройте [@BotFather](https://t.me/BotFather)
2. Создайте бота: `/newbot`
3. Получите токен бота
4. Вставьте токен в `apps/api/.env`:
   ```env
   TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz
   TELEGRAM_BOT_USERNAME=your_bot_name_bot
   ```
5. Настройте WebApp URL в боте:
   - Для разработки: используйте ngrok или локальный туннель
   - Для продакшна: ваш HTTPS домен

### Шаг 6: Запуск проекта

**Вариант A: Запуск всего сразу (рекомендуется)**
```bash
# Запустить и API, и Frontend одновременно
npm run dev
```

**Вариант B: Запуск по отдельности (2 терминала)**

Терминал 1 - Backend:
```bash
npm run dev:api
# Backend запустится на http://localhost:3001
```

Терминал 2 - Frontend:
```bash
npm run dev:web
# Frontend запустится на http://localhost:5173
```

### Шаг 7: Настройка WebApp в Telegram боте

```bash
# В @BotFather выполните:
/setmenubutton

# Выберите вашего бота
# Введите текст кнопки: Играть
# Введите URL:
# - Для локальной разработки: https://ваш-ngrok-url.ngrok.io
# - Для продакшна: https://ваш-домен.com
```

## 🎮 Проверка работоспособности

После запуска проверьте:

### ✅ Backend (API)
```bash
curl http://localhost:3001/health
# Ответ: {"status":"ok","timestamp":"...","uptime":...}
```

В консоли должно быть:
```
✅ Database connected
🚀 TON SHOOTER API running on port 3001
🌐 Environment: development
📡 CORS origin: http://localhost:5173
```

### ✅ Frontend (Web)
Откройте в браузере: http://localhost:5173

Должна открыться страница с игрой (если не в Telegram, покажет экран логина)

### ✅ Telegram Mini App
1. Откройте вашего бота в Telegram
2. Отправьте `/start`
3. Нажмите кнопку "Играть" (или кнопку меню)
4. Должен открыться Mini App с интерфейсом игры

## 📡 API Endpoints

### Авторизация
- Все запросы требуют заголовок: `x-telegram-init-data: <telegram_init_data>`

### Пользователь
- `GET /api/user/profile` - Получить профиль
- `POST /api/user/wallet` - Обновить TON кошелек

### Игра
- `GET /api/game/state` - Получить состояние игры
- `POST /api/game/session/start` - Начать сессию стрельбы
- `POST /api/game/shoot` - Выстрел
- `GET /api/game/leaderboard` - Таблица лидеров

### Улучшения
- `GET /api/upgrades/available` - Доступные улучшения
- `POST /api/upgrades/purchase` - Купить улучшение

### Задания
- `GET /api/tasks/list` - Список заданий
- `POST /api/tasks/open` - Открыть задание
- `POST /api/tasks/claim` - Получить награду

### Обмен
- `GET /api/exchange/rates` - Курсы обмена
- `POST /api/exchange/coins-to-crystals` - Обменять Coins → Crystals
- `POST /api/exchange/crystals-to-ton` - Обменять Crystals → TON

### Вывод
- `POST /api/withdrawal/request` - Запросить вывод TON
- `GET /api/withdrawal/history` - История выводов

### Рефералы
- `GET /api/referrals/stats` - Статистика рефералов
- `POST /api/referrals/check-rewards` - Проверить награды

### Админ
- `POST /api/admin/tasks/create` - Создать задание
- `POST /api/admin/grant` - Выдать валюту
- `POST /api/admin/energy/fill` - Заполнить энергию

## 🎯 Игровая механика

### Энергия
- Максимум: 100
- Регенерация: 1 энергия / 5 минут
- Стоимость выстрела: `1 + WeaponLevel + RangeLevel`

### Награды
- Формула: `300 + 250 × WeaponLevel + 200 × RangeLevel`
- Только за попадание

### Сложность
- После каждого попадания:
  - Зона попадания сужается (мин. 5%)
  - Скорость бегунка увеличивается
- После промаха сложность сбрасывается

### Прокачка
- Максимальный уровень: 10
- Ограничение: `|WeaponLevel - RangeLevel| ≤ 3`
- Оплата: только Coins

### Валюты и обмен
- **Coins** → **Crystals**: 100,000 Coins = 1 Crystal
- **Crystals** → **TON**: 100 Crystals = 1 TON
- **Итого**: 1 TON = 10,000,000 Coins

### Вывод TON
- Минимум: 1 TON
- Максимум: 25 TON
- Кулдаун: 24 часа
- Комиссия: конфигурируется (по умолчанию 5%)

### Рефералы
- Награда: 250,000 Coins
- Условия активности:
  - Минимум 50 выстрелов
  - Минимум 20 попаданий
  - Возраст аккаунта 24+ часов

## 🛠️ Разработка

### Полезные команды

```bash
# Установить зависимости
npm install

# Запустить dev серверы
npm run dev

# Запустить только API
npm run dev:api

# Запустить только Frontend
npm run dev:web

# Собрать проекты
npm run build

# Запустить Prisma Studio (GUI для БД)
npm run db:studio

# Создать миграцию
npm run db:migrate

# Заполнить БД тестовыми данными
npm run db:seed
```

### Структура баз данных (Prisma)

```bash
# Посмотреть схему БД
cat apps/api/prisma/schema.prisma

# Открыть Prisma Studio
npm run db:studio
# Откроется http://localhost:5555
```

## 🚀 Деплой на продакшн

### 1. Frontend (Vercel / Netlify)

```bash
cd apps/web
npm run build
# Результат в apps/web/dist/

# Деплой на Vercel
vercel deploy

# Или на Netlify
netlify deploy --prod
```

### 2. Backend (VPS / Cloud)

```bash
# На сервере:
git clone <your-repo>
cd ton-shooter-final

# Установить зависимости
npm install

# Настроить .env для продакшна
nano apps/api/.env

# Запустить миграции
npm run db:migrate

# Собрать проект
npm run build

# Запустить с PM2
pm2 start apps/api/dist/index.js --name ton-shooter-api
pm2 save
pm2 startup
```

### 3. PostgreSQL

Варианты:
- Supabase (бесплатный tier)
- Neon (бесплатный tier)
- Railway
- Свой VPS с PostgreSQL

## 📝 Особенности реализации

### Что сохранено из основного проекта (ton-shooter):
- ✅ Вся бизнес-логика игры
- ✅ Формулы расчета наград, энергии, сложности
- ✅ Antibot система
- ✅ Telegram WebApp авторизация
- ✅ Реферальная система
- ✅ Система заданий
- ✅ Обмен валют и вывод TON

### Что взято из референса (tonshooter-main):
- ✅ Современный минималистичный дизайн
- ✅ TypeScript на backend и frontend
- ✅ Prisma ORM вместо чистого SQL
- ✅ React компоненты
- ✅ Модульная структура
- ✅ Монорепозиторий с workspaces

### Ключевые улучшения:
- ✅ Полностью типизированный код
- ✅ Автоматическая регенерация энергии
- ✅ Транзакционные операции с балансом
- ✅ Защита от двойных трат
- ✅ Логирование всех действий
- ✅ Docker Compose для быстрого старта

## 🐛 Решение проблем

### База данных не подключается
```bash
# Проверить что PostgreSQL запущен
docker ps

# Перезапустить контейнер
docker-compose down
docker-compose up -d

# Проверить логи
docker-compose logs postgres
```

### Ошибка миграции Prisma
```bash
# Сбросить БД (ВНИМАНИЕ: удалит все данные!)
cd apps/api
npx prisma migrate reset

# Применить миграции заново
npx prisma migrate dev
```

### Frontend не подключается к API
- Проверьте что `VITE_API_URL` в `apps/web/.env` правильный
- Проверьте что CORS настроен правильно в `apps/api/.env`
- Проверьте консоль браузера на ошибки

### Telegram Bot не отвечает
- Проверьте что `TELEGRAM_BOT_TOKEN` правильный
- Проверьте что бот не запущен где-то еще (может быть только 1 экземпляр)

## 📄 Лицензия

Proprietary - All rights reserved

## 👥 Поддержка

Для вопросов и поддержки: @your_telegram

---

Made with ⚡ for TON ecosystem
