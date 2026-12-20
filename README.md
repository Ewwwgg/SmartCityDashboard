# SmartCityDashboard

Навчальна панель IT STEP для обліку камер, вуличних світильників і сенсорів. Український інтерфейс, адаптивний макет, React 18, JSX, Vite, чистий CSS, Node.js, Express і MySQL.

## Локальний запуск

Потрібні Node.js 22.9+ та MySQL 8. Створіть порожню схему `smartcity` і окремого користувача MySQL із доступом лише до цієї схеми. Скопіюйте [backend/.env.example](backend/.env.example) у `backend/.env`. Вкажіть локальний пароль MySQL, пошту адміністратора й новий пароль від 12 символів (максимум 128 байтів). Файл `.env` не комітьте.

```sh
npm ci
npm ci --prefix backend
npm run migrate --prefix backend
npm start --prefix backend
```

В іншому терміналі виконайте `npm run dev` та відкрийте [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite проксіює `/api` на Express (порт 3001), тому окремий CORS-доступ не потрібен. `npm run build` створює `dist/`; локальний перегляд збірки: `npm run preview` із запущеним API.

Міграції створюють `Devices`, `Users`, `Roles` і `Sessions`. Шість демонстраційних пристроїв додаються один раз. Під час першого запуску API створює адміністратора з `ADMIN_EMAIL` і `ADMIN_PASSWORD`, якщо адміністратора ще немає. Після цього завантажувальний пароль можна прибрати з оточення. Не використовуйте демодані для реального міського моніторингу.

## Ролі та безпека

| Роль | Перегляд | Додавання й редагування | Видалення | Керування ролями |
| --- | --- | --- | --- | --- |
| Admin | Так | Так | Так | Так |
| Operator | Так | Так | Ні | Ні |
| Viewer | Так | Ні | Ні | Ні |

Реєстрація завжди призначає Viewer. Сервер читає актуальну роль із MySQL і повертає 401 без сесії та 403 без потрібної ролі. Адміністратор не може змінити власну роль. Паролі хешуються через scrypt із випадковою сіллю. Сесія зберігається у cookie HttpOnly/SameSite=Strict на 8 годин; сервер зберігає лише хеш токена. Вихід відкликає поточну сесію. Для розгортання поза локальним комп’ютером потрібні HTTPS, `COOKIE_SECURE=true`, ізольований MySQL та TLS із перевіреним CA (`MYSQL_SSL_CA_FILE`).

Назва й зона відображаються як текст. Для технічного опису навчальний `dangerouslySetInnerHTML` отримує тільки результат DOMPurify з вузьким списком дозволених тегів і без атрибутів. SQL — параметризовані запити mysql2. Помилки повертаються без SQL, паролів чи даних сесії.

## API

- `GET /api/devices` і `GET /api/devices/:id`
- `POST /api/devices`, `PUT /api/devices/:id`, `DELETE /api/devices/:id`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/users`, `PATCH /api/users/:id/role` (Admin)

## Етапи, докази й перевірки

| Тег | Результат | Справжні скриншоти |
| --- | --- | --- |
| `smartcity-react` | Локальний React CRUD, пошук, статуси й лічильники. App, Header, ControlPanel, DeviceList, DeviceCard, StatusBadge; useState, props, JSX Fragment, spread, map/key та незмінні оновлення. | [React](Screenshots/HW_React.png) |
| `smartcity-mysql` | Express, міграції, REST CRUD. Тестовий запис зберігся після перезапуску API і MySQL 8.4.13. | [API](Screenshots/HW_MySQL.png), [CRUD](Screenshots/HW_CRUD.png) |
| `smartcity-roles` | Вхід, реєстрація, матриця доступу, керування ролями та мобільний вигляд. | [Ролі](Screenshots/HW_Roles.png), [Права](Screenshots/HW_Permissions.png), [Мобільний вигляд](Screenshots/HW_Mobile.png) |

`npm test --prefix backend` перевіряє валідацію, параметризацію, REST і відповіді помилок. `npm run test:mysql --prefix backend` запускає тест із реальною БД; вкажіть окрему тестову схему з суфіксом `_test`, наприклад `smartcity_test`. Тест не використовує робочу БД.

Браузерна перевірка Chromium охопила CRUD, пошук, статуси, лічильники, ширину 390 px, очищення HTML без втрати допустимого форматування, вхід та вихід, реєстрацію Viewer і обмеження всіх ролей. Скриншоти знято в локальному середовищі; публічний сайт не розгортався.
