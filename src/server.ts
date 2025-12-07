import express, { Application, Request, Response } from 'express';
import config from './config';
import pool from './config/db';
import { initializeDatabase } from './database/init';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// Import routes
import authRoutes from './modules/auth/auth.routes';
import vehicleRoutes from './modules/vehicles/vehicle.routes';
import userRoutes from './modules/users/user.routes';
import bookingRoutes from './modules/bookings/booking.routes';

// Import booking service for auto-return
import { BookingService } from './modules/bookings/booking.service';

const app: Application = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Test database connection
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Database connection error:', err);
  } else {
    console.log('✅ Database connected successfully at:', res.rows[0].now);
  }
});

// Initialize database schema
initializeDatabase().catch(console.error);

// Auto-return expired bookings (run every hour)
const bookingService = new BookingService();
setInterval(() => {
  bookingService.autoReturnExpiredBookings().catch(console.error);
}, 60 * 60 * 1000); // Run every hour

// Run once on startup
bookingService.autoReturnExpiredBookings().catch(console.error);

// Routes
app.get('/', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Vehicle Rental System API is running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      vehicles: '/api/v1/vehicles',
      users: '/api/v1/users',
      bookings: '/api/v1/bookings',
    },
  });
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/vehicles', vehicleRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/bookings', bookingRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const PORT = config.port || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📍 Environment: ${config.node_env}`);
});
