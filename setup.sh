#!/bin/bash

# TON SHOOTER - Setup Script
# Автоматическая настройка проекта

echo "🚀 TON SHOOTER - Автоматическая настройка"
echo "=========================================="
echo ""

# Проверка Node.js
echo "📋 Проверка Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не найден. Установите Node.js 18+ и повторите."
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "⚠️  Версия Node.js $NODE_VERSION < 18. Рекомендуется Node.js 18+"
else
    echo "✅ Node.js версия: $(node -v)"
fi

# Проверка Docker
echo ""
echo "📋 Проверка Docker..."
if ! command -v docker &> /dev/null; then
    echo "⚠️  Docker не найден. Установите Docker для автоматического запуска PostgreSQL."
    echo "   Или настройте PostgreSQL вручную."
else
    echo "✅ Docker установлен: $(docker -v)"
fi

# Установка зависимостей
echo ""
echo "📦 Установка зависимостей..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ Ошибка установки зависимостей"
    exit 1
fi
echo "✅ Зависимости установлены"

# Запуск PostgreSQL
echo ""
echo "🐘 Запуск PostgreSQL..."
if command -v docker &> /dev/null; then
    docker-compose up -d
    if [ $? -eq 0 ]; then
        echo "✅ PostgreSQL запущен"
        echo "   Ожидание готовности БД..."
        sleep 5
    else
        echo "⚠️  Не удалось запустить PostgreSQL через Docker"
        echo "   Настройте PostgreSQL вручную и обновите DATABASE_URL в apps/api/.env"
    fi
else
    echo "⚠️  Docker не доступен, пропускаем запуск PostgreSQL"
fi

# Создание .env файлов из примеров
echo ""
echo "⚙️  Настройка .env файлов..."

if [ ! -f "apps/api/.env" ]; then
    if [ -f "apps/api/.env.example" ]; then
        cp apps/api/.env.example apps/api/.env
        echo "✅ Создан apps/api/.env из .env.example"
        echo "⚠️  ВАЖНО: Отредактируйте apps/api/.env и добавьте:"
        echo "   - TELEGRAM_BOT_TOKEN (получите от @BotFather)"
        echo "   - TELEGRAM_BOT_USERNAME"
    fi
else
    echo "ℹ️  apps/api/.env уже существует"
fi

if [ ! -f "apps/web/.env" ]; then
    if [ -f "apps/web/.env.example" ]; then
        cp apps/web/.env.example apps/web/.env
        echo "✅ Создан apps/web/.env из .env.example"
    fi
else
    echo "ℹ️  apps/web/.env уже существует"
fi

# Prisma миграции
echo ""
echo "🗄️  Применение миграций Prisma..."
cd apps/api
npx prisma generate
if [ $? -ne 0 ]; then
    echo "❌ Ошибка генерации Prisma Client"
    exit 1
fi
echo "✅ Prisma Client сгенерирован"

npx prisma db push --skip-generate
if [ $? -eq 0 ]; then
    echo "✅ Схема БД применена"
else
    echo "⚠️  Не удалось применить схему БД"
    echo "   Убедитесь что PostgreSQL запущен и DATABASE_URL правильный"
fi

cd ../..

# Заполнение тестовыми данными
echo ""
read -p "📝 Заполнить БД тестовыми данными? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    npm run db:seed
    if [ $? -eq 0 ]; then
        echo "✅ Тестовые данные добавлены"
    fi
fi

# Финальные инструкции
echo ""
echo "✅ Настройка завершена!"
echo ""
echo "📋 Следующие шаги:"
echo ""
echo "1. Создайте Telegram бота:"
echo "   - Откройте @BotFather в Telegram"
echo "   - Отправьте /newbot и следуйте инструкциям"
echo "   - Скопируйте токен бота"
echo ""
echo "2. Добавьте токен в apps/api/.env:"
echo "   TELEGRAM_BOT_TOKEN=ваш_токен"
echo "   TELEGRAM_BOT_USERNAME=ваш_бот_username"
echo ""
echo "3. Запустите проект:"
echo "   npm run dev"
echo ""
echo "4. Настройте WebApp URL в боте:"
echo "   - Для локальной разработки: используйте ngrok"
echo "   - Для продакшна: укажите ваш HTTPS домен"
echo ""
echo "🎮 После запуска:"
echo "   - Backend API: http://localhost:3001"
echo "   - Frontend: http://localhost:5173"
echo "   - Prisma Studio: npm run db:studio"
echo ""
echo "📖 Документация:"
echo "   - README.md - полная инструкция"
echo "   - QUICKSTART.md - быстрый старт"
echo "   - API_TESTING.md - примеры API запросов"
echo ""
echo "Успешной разработки! 🚀"
