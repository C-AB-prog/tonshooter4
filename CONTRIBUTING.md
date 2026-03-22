# Contributing to TON SHOOTER

Спасибо за интерес к развитию проекта! Этот документ описывает процесс разработки.

## 🚀 Начало работы

### 1. Настройка окружения

```bash
# Клонировать репозиторий
git clone <your-repo>
cd ton-shooter-final

# Установить зависимости
npm install

# Настроить окружение
./setup.sh
```

### 2. Структура проекта

```
ton-shooter-final/
├── apps/
│   ├── api/      # Backend (TypeScript + Express + Prisma)
│   └── web/      # Frontend (React + TypeScript)
├── package.json  # Корневой файл с workspaces
└── docker-compose.yml
```

### 3. Запуск для разработки

```bash
# Запустить все сервисы
npm run dev

# Или по отдельности:
npm run dev:api   # Backend на :3001
npm run dev:web   # Frontend на :5173
```

## 📋 Процесс разработки

### Ветки

- `main` - стабильная версия
- `develop` - разработка
- `feature/*` - новые фичи
- `fix/*` - исправления багов
- `hotfix/*` - срочные исправления

### Workflow

1. Создайте ветку от `develop`:
```bash
git checkout develop
git pull
git checkout -b feature/your-feature-name
```

2. Внесите изменения и коммитьте:
```bash
git add .
git commit -m "feat: add new feature"
```

3. Пушьте и создайте Pull Request:
```bash
git push origin feature/your-feature-name
```

## ✍️ Стиль коммитов

Используем [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Типы:**
- `feat` - новая функция
- `fix` - исправление бага
- `docs` - документация
- `style` - форматирование
- `refactor` - рефакторинг
- `test` - тесты
- `chore` - обновление зависимостей, конфигурации

**Примеры:**
```bash
feat(api): add referral rewards endpoint
fix(web): correct energy bar percentage calculation
docs: update API testing examples
refactor(api): simplify game logic
```

## 🏗️ Разработка Backend

### Добавление нового endpoint

1. Создайте файл в `apps/api/src/routes/`:
```typescript
import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';

export const myRouter = Router();

myRouter.get('/endpoint', async (req: AuthRequest, res) => {
  // ваш код
});
```

2. Добавьте в `apps/api/src/index.ts`:
```typescript
import { myRouter } from './routes/my.js';
app.use('/api/my', authMiddleware, myRouter);
```

### Работа с Prisma

```bash
# Изменить схему
nano apps/api/prisma/schema.prisma

# Создать миграцию
cd apps/api
npx prisma migrate dev --name your_migration_name

# Сгенерировать клиент
npx prisma generate

# Открыть Prisma Studio
npx prisma studio
```

### Работа с базой данных

```typescript
import { prisma } from '../index.js';

// Найти пользователя
const user = await prisma.user.findUnique({
  where: { id: userId },
});

// Создать запись
const session = await prisma.shotSession.create({
  data: { userId, difficulty, ... },
});

// Транзакция
await prisma.$transaction(async (tx) => {
  await tx.user.update({ ... });
  await tx.actionLog.create({ ... });
});
```

## 🎨 Разработка Frontend

### Добавление нового экрана

1. Создайте компонент в `apps/web/src/screens/`:
```tsx
export default function MyScreen() {
  return (
    <div className="safe col">
      <div className="h1">My Screen</div>
      {/* ваш контент */}
    </div>
  );
}
```

2. Добавьте роут в `App.tsx`:
```tsx
import MyScreen from "./screens/MyScreen";

<Route path="/my" element={<MyScreen />} />
```

3. Добавьте в навигацию `components/BottomNav.tsx`

### Работа с API

```typescript
import { useApi } from '../lib/apiHelper';

function MyComponent() {
  const api = useApi();
  
  const fetchData = async () => {
    const data = await api.call('/api/my/endpoint');
  };
}
```

### Стилизация

Используйте существующие CSS классы из `styles/`:
- `.card` - карточка
- `.btn`, `.btnPrimary` - кнопки
- `.h1`, `.h2`, `.h3` - заголовки
- `.safe` - безопасная зона
- `.col`, `.row` - flex контейнеры

## 🧪 Тестирование

### Backend

```bash
# Запустить тесты (когда будут добавлены)
npm run test:api
```

### Frontend

```bash
# Запустить тесты (когда будут добавлены)
npm run test:web
```

### Ручное тестирование API

См. `API_TESTING.md` для примеров запросов.

## 📝 Документация

При добавлении новой функциональности обновляйте:

- `README.md` - если изменился процесс установки/запуска
- `API_TESTING.md` - если добавлены новые endpoints
- `CHANGELOG.md` - всегда при значимых изменениях
- JSDoc комментарии в коде

## 🔍 Code Review

Перед созданием PR убедитесь:

- ✅ Код следует стилю проекта
- ✅ Нет console.log в продакшн коде
- ✅ Типы TypeScript указаны везде
- ✅ Нет закомментированного кода
- ✅ Обновлена документация
- ✅ Протестирована функциональность

## 🐛 Баг репорты

При создании issue укажите:

1. Описание бага
2. Шаги воспроизведения
3. Ожидаемое поведение
4. Фактическое поведение
5. Скриншоты (если применимо)
6. Окружение (OS, Node версия, браузер)

## 💡 Предложения

Для новых функций создайте issue с тегом `enhancement` и опишите:

1. Проблему, которую решает
2. Предлагаемое решение
3. Альтернативы
4. Дополнительный контекст

## 📞 Контакты

- Telegram: @your_telegram
- Issues: GitHub Issues

Спасибо за вклад в развитие проекта! 🚀
