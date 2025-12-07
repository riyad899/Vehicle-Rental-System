
# Vehicle Rental System API

A complete RESTful API for a vehicle rental system with authentication, authorization, and role-based access control.

## Live Link
[https://assigment2-eosin.vercel.app/](https://assigment2-eosin.vercel.app/)

## Features

- ✅ User authentication with JWT
- ✅ Role-based authorization (Admin/Customer)
- ✅ Vehicle management (CRUD operations)
- ✅ User management
- ✅ Booking system with automatic price calculation
- ✅ Auto-return expired bookings
- ✅ PostgreSQL database with Neon
- ✅ TypeScript with Express.js

## Tech Stack

- **Backend**: Node.js, Express.js, TypeScript
- **Database**: PostgreSQL (Neon)
- **Authentication**: JWT, bcrypt
- **Validation**: express-validator

## Database Schema

### Users Table
- id, name, email, password, phone, role (admin/customer)

### Vehicles Table
- id, vehicle_name, type (car/bike/van/SUV), registration_number, daily_rent_price, availability_status (available/booked)

### Bookings Table
- id, customer_id, vehicle_id, rent_start_date, rent_end_date, total_price, status (active/cancelled/returned)

## Installation & Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables in `.env`:
```env
PORT=3000
NODE_ENV=development
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
```

3. Run the server:
```bash
npm start
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/signup` - Register new user
- `POST /api/v1/auth/signin` - Login and get JWT token

### Vehicles
- `POST /api/v1/vehicles` - Create vehicle (Admin only)
- `GET /api/v1/vehicles` - Get all vehicles (Public)
- `GET /api/v1/vehicles/:vehicleId` - Get vehicle by ID (Public)
- `PUT /api/v1/vehicles/:vehicleId` - Update vehicle (Admin only)
- `DELETE /api/v1/vehicles/:vehicleId` - Delete vehicle (Admin only)

### Users
- `GET /api/v1/users` - Get all users (Admin only)
- `PUT /api/v1/users/:userId` - Update user (Admin or Own)
- `DELETE /api/v1/users/:userId` - Delete user (Admin only)

### Bookings
- `POST /api/v1/bookings` - Create booking (Customer or Admin)
- `GET /api/v1/bookings` - Get bookings (Role-based)
- `PUT /api/v1/bookings/:bookingId` - Update booking status (Role-based)

## Authentication

Protected endpoints require JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Example Usage

### 1. Register a new user:
```bash
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "phone": "01712345678",
    "role": "customer"
  }'
```

### 2. Login:
```bash
curl -X POST http://localhost:3000/api/v1/auth/signin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### 3. Get all vehicles:
```bash
curl http://localhost:3000/api/v1/vehicles
```

## Project Structure

```
src/
├── config/
│   ├── index.ts          # Configuration
│   └── db.ts             # Database connection
├── database/
│   ├── schema.sql        # Database schema
│   └── init.ts           # Schema initialization
├── middleware/
│   ├── auth.ts           # Authentication & authorization
│   ├── errorHandler.ts   # Error handling
│   └── validator.ts      # Input validation
├── modules/
│   ├── auth/             # Authentication module
│   ├── vehicles/         # Vehicles module
│   ├── users/            # Users module
│   └── bookings/         # Bookings module
├── types/
│   └── index.ts          # TypeScript types
└── server.ts             # Application entry point
```

## Business Logic

- **Booking Price Calculation**: `total_price = daily_rent_price × number_of_days`
- **Vehicle Availability**: Automatically updated when bookings are created/cancelled/returned
- **Auto-Return**: System automatically marks bookings as "returned" when the rental period ends
- **Deletion Constraints**: Users/Vehicles cannot be deleted if they have active bookings

## Response Format

All API responses follow this structure:

```json
{
  "success": true|false,
  "message": "Response message",
  "data": {},
  "errors": "Error description (only on failure)"
}
```

## HTTP Status Codes

- `200 OK` - Successful GET, PUT, DELETE
- `201 Created` - Successful POST
- `400 Bad Request` - Validation errors
- `401 Unauthorized` - Missing/invalid token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server errors
