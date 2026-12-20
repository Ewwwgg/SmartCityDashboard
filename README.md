# Smart City Dashboard

Навчальна панель міської інфраструктури IT STEP. Перший етап: React, JSX, Vite, CSS.

## Запуск

Потрібен Node.js 20 або новіший. У корені проєкту:

```sh
npm ci
npm run dev
```

Відкрийте адресу, яку виведе Vite (стандартно `http://localhost:5173`). Збірка: `npm run build`.

## Що реалізовано

- Шість демонстраційних записів: камери, освітлення та датчики. Для кожного пристрою зберігаються `id`, `name`, `zone`, `type`, `status`, `description`.
- Додавання, перегляд, редагування, підтвердження видалення. Пошук за назвою чи зоною та фільтр за статусом. Підсумкові лічильники оновлюються одразу.
- `App` містить стан `useState`; `Header`, `ControlPanel`, `DeviceList`, `DeviceCard`, `StatusBadge` отримують дані через props. У коді є деструктуризація зі значеннями за замовчуванням, spread, `map/key`, фрагменти, умовний рендеринг, динамічні CSS-класи й незмінні оновлення через `map/filter` та створення копій.
- Опис перед `dangerouslySetInnerHTML` очищається через DOMPurify з дозволеним списком тегів. HTML-атрибути не дозволені.
- У цьому етапі зміни існують у пам’яті React і скидаються після перезавантаження сторінки. Серверної бази даних або реальних міських датчиків тут немає.

Скриншот: [HW_React.png](Screenshots/HW_React.png).

## Етап 2: Express + MySQL

Потрібні Node.js 22.9+ та MySQL 8. Створіть порожню схему `smartcity` і окремого користувача із доступом тільки до цієї схеми. Скопіюйте `backend/.env.example` у `backend/.env` і вкажіть власний пароль. Не додавайте цей файл до Git.

```sh
npm ci
npm ci --prefix backend
npm run migrate --prefix backend
npm start --prefix backend
```

В іншому терміналі виконайте `npm run dev` та відкрийте http://127.0.0.1:5173. Vite проксіює `/api` до Express на 3001; API етапу MySQL призначений лише для локального запуску, без авторизації.

`GET /api/devices`, `GET /api/devices/:id`, `POST /api/devices`, `PUT /api/devices/:id`, `DELETE /api/devices/:id`. Запити використовують підготовлені параметри mysql2. Міграція створює `Devices` і додає 6 записів одноразово.

`npm test --prefix backend` запускає швидкі тести. Для реального тесту `npm run test:mysql --prefix backend` задайте окрему тестову схему із суфіксом `_test`, наприклад `smartcity_test`. Перевірено MySQL Community Server 8.4.13, створення/читання/оновлення/видалення та відновлення рядка після перезапуску **API і MySQL**. Скриншоти: [відповідь API](Screenshots/HW_MySQL.png), [CRUD](Screenshots/HW_CRUD.png).
