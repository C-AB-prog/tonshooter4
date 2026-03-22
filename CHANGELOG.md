# Changelog

Все важные изменения в проекте TON SHOOTER будут документированы в этом файле.

## [1.0.0] - 2026-03-22

### Создан объединенный проект
Объединены два проекта:
- `ton-shooter` (основной проект с бизнес-логикой)
- `tonshooter-main` (референс с современным дизайном)

### ✨ Добавлено

#### Backend (API)
- TypeScript + Express сервер
- Prisma ORM для работы с PostgreSQL
- Telegram WebApp авторизация через initData
- Antibot middleware с защитой от автоматизации
- 8 полнофункциональных routes:
  - `user.ts` - Профиль пользователя, управление кошельком
  - `game.ts` - Игровая механика (сессии, стрельба, лидерборд)
  - `upgrades.ts` - Прокачка оружия и полигона
  - `tasks.ts` - Система заданий
  - `exchange.ts` - Обмен валют (Coins → Crystals → TON)
  - `withdrawal.ts` - Вывод TON с кулдауном
  - `referrals.ts` - Реферальная система
  - `admin.ts` - Админ-функции
- Автоматическая регенерация энергии
- Транзакционные операции с балансом
- Логирование всех действий в ActionLog
- Seed скрипт для тестовых данных

#### Frontend (Web)
- React + TypeScript + Vite
- Минималистичный дизайн из референса
- 7 экранов: Home, Shoot, Upgrades, Tasks, Profile, Wallet, Admin
- Компоненты: TopCard, EnergyBar, BottomNav, Overlay
- Zustand state management
- Интеграция с Telegram WebApp API
- TON Connect готовность

#### Инфраструктура
- Монорепозиторий с workspaces
- Docker Compose для PostgreSQL
- Автоматический setup скрипт
- Prisma миграции
- TypeScript конфигурация

#### Документация
- README.md - полная документация проекта
- QUICKSTART.md - быстрый старт за 5 минут
- API_TESTING.md - примеры всех API запросов
- FINAL_REPORT.md - детальный отчет об изменениях
- CHANGELOG.md - этот файл
- .env.example файлы для всех сервисов

### 🎮 Игровая механика

- **Энергия**: 100 макс, регенерация 1/5мин
- **Стрельба**: Тайминг-механика с динамической сложностью
- **Сложность**: Увеличивается после каждого попадания
- **Награды**: `300 + 250×WeaponLevel + 200×RangeLevel`
- **Прокачка**: До 10 уровня с ограничением `|W-R| ≤ 3`
- **Обмен**: 100k Coins = 1 Crystal, 100 Crystals = 1 TON
- **Вывод**: 1-25 TON, кулдаун 24ч, комиссия 5%
- **Рефералы**: 250k Coins за активного реферала

### 🔐 Безопасность

- Telegram WebApp HMAC валидация
- Antibot система с проверкой интервалов
- Защита от двойных трат через транзакции
- Логирование подозрительных действий
- Rate limiting на критичных endpoints

### 🛠️ Технический стек

**Backend:**
- Node.js 18+
- TypeScript 5.5+
- Express 4.19+
- Prisma 5.20+
- PostgreSQL 15+

**Frontend:**
- React 18.3+
- TypeScript 5.5+
- Vite 5.4+
- Zustand 4.5+
- React Router 6.26+

**DevOps:**
- Docker & Docker Compose
- npm workspaces
- Prisma migrations

### 📝 Известные ограничения

- Telegram Bot не включен (только заготовка)
- TON Connect интеграция требует дополнительной настройки
- Admin панель требует ручной настройки ADMIN_TG_IDS
- Требуется HTTPS для работы Telegram Mini App

### 🔄 Миграция с предыдущих версий

Это первая версия объединенного проекта. Если у вас был запущен один из исходных проектов:

**Из ton-shooter:**
- Экспортируйте данные из PostgreSQL
- Используйте Prisma для импорта в новую схему
- Обновите env переменные

**Из tonshooter-main:**
- Данные совместимы, т.к. используется та же Prisma схема
- Обновите API endpoints (добавлен префикс `/api`)
- Обновите auth логику (теперь через initData)

---

## Semantic Versioning

Проект использует [Semantic Versioning](https://semver.org/):
- **MAJOR** (1.x.x) - несовместимые изменения API
- **MINOR** (x.1.x) - новая функциональность, обратно совместимая
- **PATCH** (x.x.1) - исправления багов

## Типы изменений

- `Added` - новая функциональность
- `Changed` - изменения в существующей функциональности
- `Deprecated` - функции, которые скоро будут удалены
- `Removed` - удаленная функциональность
- `Fixed` - исправления багов
- `Security` - исправления уязвимостей
