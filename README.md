# Invoice Service

Сервис для создания счетов, генерации PDF и отправки их на email.

## Быстрый старт

### 1. Установка зависимостей

```bash
npm install
```

### 2. Настройка окружения

Скопируйте `.env.example` в `.env` и настройте переменные:

```bash
cp .env.example .env
```

**Пример `.env` для локальной разработки:**

```env
DATABASE_URL=postgresql://user:pass@localhost:5432/invoice_db
REDIS_URL=redis://localhost:6379
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_EMAIL=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SENDER_NAME=Your Company Name
SENDER_ADDRESS=123 Business St, City, Country
PDF_STORAGE_PATH=C:\Users\YourUsername\Desktop\Invoices_PDF
PORT=3000
LOG_LEVEL=info
```

**Для Gmail SMTP:**
1. Включите двухфакторную аутентификацию в Google Account
2. Создайте App Password: https://myaccount.google.com/apppasswords
3. Используйте 16-значный пароль БЕЗ пробелов в `SMTP_PASSWORD`

### 3. Запуск инфраструктуры

Запустите PostgreSQL и Redis через Docker:

```bash
docker-compose up -d postgres redis
```

### 4. Настройка базы данных

Выполните миграции Prisma:

```bash
npm run prisma:generate
npx prisma migrate deploy
```

### 5. Добавление клиентов в базу данных

**Через PostgreSQL CLI:**

```bash
docker-compose exec postgres psql -U user -d invoice_db
```

**Добавьте компанию:**

```sql
INSERT INTO companies (name, address) 
VALUES ('Name_Company', 'City, Country');
```

**Добавьте клиента:**

```sql
INSERT INTO clients (email, first_name, last_name, company_id) 
VALUES ('client@example.com', 'Name', 'Surname', 1);
```

**Выход из PostgreSQL:**

```sql
\q
```

**Или одной командой из PowerShell:**

```powershell
docker-compose exec -T postgres psql -U user -d invoice_db -c "INSERT INTO companies (name, address) VALUES ('Test Company', 'Test Address') ON CONFLICT DO NOTHING; INSERT INTO clients (email, first_name, last_name, company_id) VALUES ('client@example.com', 'Иван', 'Иванов', (SELECT id FROM companies LIMIT 1)) ON CONFLICT (email) DO NOTHING;"
```

### 6. Запуск сервисов

**Терминал 1 - API сервер:**

```bash
npm run dev
```

**Терминал 2 - Worker (обработка очереди):**

```bash
npm run worker
```

Сервер доступен на `http://localhost:3000`

## Использование API

### Swagger документация

Откройте в браузере: **http://localhost:3000/api-docs**

Здесь можно увидеть все endpoints и протестировать API через веб-интерфейс.

### Создание и отправка счёта через curl

**Windows PowerShell:**

```powershell
curl.exe -X POST http://localhost:3000/api/invoices -H "Content-Type: application/json" -d "{\"email\":\"client@example.com\",\"items\":[{\"description\":\"Web Development Services\",\"amount\":1500},{\"description\":\"UI/UX Design\",\"amount\":800}]}"
```

**Linux/macOS:**

```bash
curl -X POST http://localhost:3000/api/invoices \
  -H "Content-Type: application/json" \
  -d '{
    "email": "client@example.com",
    "items": [
      {
        "description": "Web Development Services",
        "amount": 1500
      },
      {
        "description": "UI/UX Design",
        "amount": 800
      }
    ]
  }'
```

**Ответ:**

```json
{
  "id": "1",
  "status": "queued"
}
```

### Проверка статуса счёта

```bash
curl http://localhost:3000/api/invoices/1
```

**Ответ:**

```json
{
  "id": "1",
  "invoiceNumber": "INV-1234567890",
  "totalAmount": "2300.00",
  "issuedDate": "2026-07-04T00:00:00.000Z",
  "status": "completed"
}
```

### Проверка здоровья сервиса

```bash
curl http://localhost:3000/health
```

## Тестирование с локальным SMTP (без реальной отправки)

Для тестирования без отправки на реальную почту используйте Mailpit:

1. **Добавьте Mailpit в docker-compose.yml** 

2. **Запустите Mailpit:**

```bash
docker-compose up -d mailpit
```

3. **Обновите `.env`:**

```env
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_EMAIL=noreply@test.local
SMTP_PASSWORD=
```

4. **Откройте веб-интерфейс Mailpit:** http://localhost:8025

Все письма будут отображаться в Mailpit вместо реальной отправки.

## API Endpoints

### POST /api/invoices

Создаёт счёт, генерирует PDF и отправляет на email.

**Request:**

```json
{
  "email": "client@example.com",
  "items": [
    {
      "description": "Service description",
      "amount": 1500.00
    }
  ]
}
```

**Response (202):**

```json
{
  "id": "1",
  "status": "queued"
}
```

### GET /api/invoices/:id

Получить статус счёта.

**Response (200):**

```json
{
  "id": "1",
  "invoiceNumber": "INV-1234567890",
  "totalAmount": "1500.00",
  "issuedDate": "2026-07-04T00:00:00.000Z",
  "status": "completed"
}
```

### GET /health

Проверка работоспособности сервиса.

**Response (200):**

```json
{
  "status": "ok"
}
```

## База данных

### Структура

- **companies** - компании клиентов
- **clients** - клиенты с email, именем и компанией
- **invoices** - счета
- **invoice_requests** - запросы на создание счетов

### Миграции

- SQL: `migrations/001_init.sql`
- Prisma: `prisma/migrations/`

## Сохранение PDF файлов

Все сгенерированные PDF автоматически сохраняются на диск.

**Формат имени файла:** `YYYY-MM-DD_Фамилия_Имя_INV-номер.pdf`

**Пример:** `2026-07-04_Иванов_Иван_INV-1783037581588.pdf`

**Путь сохранения:** Указывается в `.env` переменной `PDF_STORAGE_PATH`

```env
PDF_STORAGE_PATH=C:\Users\YourUsername\Desktop\Invoices_PDF
```

Папка создаётся автоматически, если не существует. По умолчанию (если не указано) - папка `invoices` в корне проекта.

## Технологии

- **Backend:** Node.js, TypeScript, Express
- **База данных:** PostgreSQL, Prisma ORM
- **Очередь задач:** Redis, BullMQ
- **Генерация PDF:** html-pdf-node, EJS
- **Email:** Nodemailer
- **Валидация:** Zod
- **Документация API:** Swagger/OpenAPI

## Troubleshooting

### Worker не отправляет письма

1. Проверьте, что worker запущен: `npm run worker`
2. Проверьте SMTP настройки в `.env`
3. Для Gmail: убедитесь, что используете App Password без пробелов
4. Проверьте логи worker'а

### Ошибка "Client not found"

Добавьте клиента в базу данных (см. раздел "Добавление клиентов")

### Ошибка Prisma "type does not exist"

Выполните миграции:

```bash
npm run prisma:generate
npx prisma migrate deploy
```

## Разработка

### Генерация Prisma Client

```bash
npm run prisma:generate
```

### Создание миграции

```bash
npm run prisma:migrate
```

### Сборка проекта

```bash
npm run build
```

### Запуск production

```bash
npm start
```
"# emailsender" 
