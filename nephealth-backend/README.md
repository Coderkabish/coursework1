# Nephealth Backend

Backend API for the Nephealth Medical Appointment & Patient Management System.

## Features

- **RESTful API** with Express.js
- **MySQL** database with Sequelize ORM
- **JWT Authentication** with secure session management
- **Role-based Access Control** (Admin, Doctor, Receptionist, Patient)
- **Data Encryption** for sensitive patient information
- **Audit Logging** for compliance and security
- **Email/SMS Notifications** for appointment reminders
- **Input Validation** and security middleware
- **Database Backup** functionality

## Installation

```bash
npm install
```

## Environment Setup

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Required environment variables:
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`
- `JWT_SECRET`
- `ENCRYPTION_KEY` (32 characters)
- `EMAIL_HOST`, `EMAIL_USER`, `EMAIL_PASS`

## Database Setup

```bash
# Create MySQL database
mysql -u root -e "CREATE DATABASE nephealth_dev;"

# Run migrations
npm run db:migrate

# Seed data (optional)
npm run db:seed
```

## Running the Server

```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/logout`

### Users
- `GET /api/users`
- `GET /api/users/:id`
- `PUT /api/users/:id`

### Patients
- `GET /api/patients`
- `POST /api/patients`
- `GET /api/patients/:id`
- `PUT /api/patients/:id`

### Appointments
- `GET /api/appointments`
- `POST /api/appointments`
- `PUT /api/appointments/:id`
- `PATCH /api/appointments/:id/confirm`

### Admin
- `GET /api/admin/dashboard`
- `POST /api/admin/backup`

### Audit
- `GET /api/audit`
- `GET /api/audit/stats/summary`

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- Rate limiting
- CORS protection
- Helmet security headers
- Data encryption for sensitive fields
