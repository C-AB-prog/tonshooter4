# 🧪 API Testing Examples

## Базовая информация

- **Base URL**: `http://localhost:3001`
- **Auth**: Все запросы требуют заголовок `x-telegram-init-data`

## Примеры запросов (cURL)

### Health Check
```bash
curl http://localhost:3001/health
```

### User Profile
```bash
curl -X GET http://localhost:3001/api/user/profile \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE"
```

### Update Wallet
```bash
curl -X POST http://localhost:3001/api/user/wallet \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json" \
  -d '{"address":"UQBvI0aFLnw2Qj0lPPbGT8WuxXb9mfiCcNjOYNkdMzLPqQ5d"}'
```

### Game State
```bash
curl -X GET http://localhost:3001/api/game/state \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE"
```

### Start Shot Session
```bash
curl -X POST http://localhost:3001/api/game/session/start \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json"
```

### Fire Shot
```bash
curl -X POST http://localhost:3001/api/game/shoot \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "SESSION_ID",
    "position": 0.5,
    "timestamp": 1234567890
  }'
```

### Get Leaderboard
```bash
curl -X GET http://localhost:3001/api/game/leaderboard?limit=10 \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE"
```

### Get Available Upgrades
```bash
curl -X GET http://localhost:3001/api/upgrades/available \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE"
```

### Purchase Upgrade
```bash
curl -X POST http://localhost:3001/api/upgrades/purchase \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json" \
  -d '{"type":"weapon"}'
```

### Get Tasks List
```bash
curl -X GET http://localhost:3001/api/tasks/list \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE"
```

### Open Task
```bash
curl -X POST http://localhost:3001/api/tasks/open \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json" \
  -d '{"taskId":"TASK_ID"}'
```

### Claim Task Reward
```bash
curl -X POST http://localhost:3001/api/tasks/claim \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json" \
  -d '{"taskId":"TASK_ID"}'
```

### Get Exchange Rates
```bash
curl -X GET http://localhost:3001/api/exchange/rates \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE"
```

### Exchange Coins to Crystals
```bash
curl -X POST http://localhost:3001/api/exchange/coins-to-crystals \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json" \
  -d '{"amount":"100000"}'
```

### Exchange Crystals to TON
```bash
curl -X POST http://localhost:3001/api/exchange/crystals-to-ton \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json" \
  -d '{"amount":"100"}'
```

### Request Withdrawal
```bash
curl -X POST http://localhost:3001/api/withdrawal/request \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json" \
  -d '{"amount":1.5}'
```

### Get Withdrawal History
```bash
curl -X GET http://localhost:3001/api/withdrawal/history \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE"
```

### Get Referral Stats
```bash
curl -X GET http://localhost:3001/api/referrals/stats \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE"
```

### Check Referral Rewards
```bash
curl -X POST http://localhost:3001/api/referrals/check-rewards \
  -H "x-telegram-init-data: YOUR_INIT_DATA_HERE" \
  -H "Content-Type: application/json"
```

## Admin Endpoints (требуется admin права)

### Create Task
```bash
curl -X POST http://localhost:3001/api/admin/tasks/create \
  -H "x-telegram-init-data: YOUR_ADMIN_INIT_DATA" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Subscribe to Channel",
    "description": "Get rewards",
    "chatId": "@example",
    "url": "https://t.me/example",
    "rewardType": "COINS",
    "rewardValue": 50000,
    "cap": 0,
    "requireSubscriptionCheck": false
  }'
```

### Grant Coins/Crystals
```bash
curl -X POST http://localhost:3001/api/admin/grant \
  -H "x-telegram-init-data: YOUR_ADMIN_INIT_DATA" \
  -H "Content-Type: application/json" \
  -d '{
    "tgUserId": "123456789",
    "type": "coins",
    "amount": "1000000"
  }'
```

### Fill Energy
```bash
curl -X POST http://localhost:3001/api/admin/energy/fill \
  -H "x-telegram-init-data: YOUR_ADMIN_INIT_DATA" \
  -H "Content-Type: application/json" \
  -d '{"tgUserId":"123456789"}'
```

## Получение Telegram initData для тестирования

### Вариант 1: Из браузера (в Telegram WebApp)
```javascript
// Откройте консоль браузера в Mini App
console.log(window.Telegram.WebApp.initData);
```

### Вариант 2: Dev режим (только для локальной разработки)
```javascript
// В консоли браузера
localStorage.setItem('tonshooter_dev_init', 'dev');
// Перезагрузите страницу
```

### Вариант 3: Postman/Insomnia
1. Создайте переменную окружения `INIT_DATA`
2. Используйте её в заголовках: `x-telegram-init-data: {{INIT_DATA}}`

## Ожидаемые ответы

### Success Response
```json
{
  "success": true,
  "data": {...}
}
```

### Error Response
```json
{
  "error": "error_code",
  "message": "Error description"
}
```

### User Profile Response
```json
{
  "user": {
    "id": "clxxx...",
    "tgUserId": "123456789",
    "username": "testuser",
    "firstName": "Test",
    "coins": "1000000",
    "crystals": "100",
    "tonBalance": "1.5",
    "weaponLevel": 3,
    "rangeLevel": 2,
    "energy": 85,
    "maxEnergy": 100,
    "difficulty": 5,
    "shotsCount": 150,
    "hitsCount": 120
  }
}
```

## HTTP Status Codes

- `200` - Success
- `400` - Bad Request (validation error)
- `401` - Unauthorized (invalid initData)
- `403` - Forbidden (admin only)
- `404` - Not Found
- `429` - Too Many Requests (antibot)
- `500` - Internal Server Error
