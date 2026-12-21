# BN Intelhub Pvt. Ltd.

Project is organized into separate `frontend/` and `backend/` folders:

```text
BN-intelhub-pvt-ltd/
├── frontend/   # React + Vite + TypeScript + Tailwind CSS
└── backend/    # Laravel 11 REST API + Sanctum + MySQL/SQLite
```

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:3000` (see [frontend/README.md](frontend/README.md)).

## Backend

```powershell
cd backend
composer install
copy .env.example .env
php artisan key:generate
php artisan storage:link
php artisan migrate --seed
php artisan serve
```

Runs on `http://127.0.0.1:8000` (see [backend/README.md](backend/README.md)).
