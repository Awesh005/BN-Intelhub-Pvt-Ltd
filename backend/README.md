# BN Intelhub — Laravel 11 REST API Backend

Laravel 11 backend for the BN Intelhub React frontend (`f:\BN COMPANY\BN-intelhub-pvt-ltd`). Replaces the Google Forms submissions with proper MySQL/SQLite storage, validation, spam honeypot checks, rate limiting, file upload (service logo), and a Sanctum-protected Admin API with CSV export.

## Setup (Windows / XAMPP)

1. **Install Composer** (if not installed): download from https://getcomposer.org/download/ and select `C:\xampp\php\php.exe`.
2. **Create MySQL database** in phpMyAdmin: `bn_intelhub` (or switch `.env` to SQLite).
3. **Install dependencies & initialize:**

```powershell
cd backend
composer install
copy .env.example .env
php artisan key:generate
php artisan storage:link
php artisan migrate --seed
php artisan serve
```

API will run at `http://127.0.0.1:8000`.

## API Endpoints

### Public
| Method | Endpoint | Frontend Form |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/enquiries/hero` | `Hero.tsx` |
| `POST` | `/api/enquiries/contact` | `Contact.tsx` |
| `POST` | `/api/enquiries/bootcamp` | `BootcampEnquiryModal.tsx` |
| `POST` | `/api/enquiries/internship` | `InternshipEnquiryModal.tsx` |
| `POST` | `/api/enquiries/service` | `ServiceEnquiryModal.tsx` (supports `logo` multipart upload) |
| `POST` | `/api/enquiries/chatbot-lead` | `Chatbot.tsx` |

### Admin (Bearer Token via Laravel Sanctum)
Default seeded credentials (override in `.env` before seeding):
- Email: `admin@bnintelhub.com`
- Password: `ChangeMe@123`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/admin/login` | Get Sanctum Bearer token |
| `GET` | `/api/admin/me` | Current admin info |
| `POST` | `/api/admin/logout` | Revoke current token |
| `GET` | `/api/admin/enquiries/stats` | Total & `new` counts across all 6 forms |
| `GET` | `/api/admin/enquiries/{type}` | Paginated list (`?status=&search=&per_page=`) |
| `GET` | `/api/admin/enquiries/{type}/{id}` | View single enquiry |
| `PATCH` | `/api/admin/enquiries/{type}/{id}` | Update `status` or `admin_notes` |
| `DELETE` | `/api/admin/enquiries/{type}/{id}` | Delete enquiry (and uploaded logo if any) |
| `GET` | `/api/admin/enquiries/{type}/export` | Download CSV export |

Valid `{type}` values: `hero`, `contacts`, `bootcamps`, `internships`, `services`, `chatbot-leads`.
