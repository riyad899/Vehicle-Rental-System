import { Response, NextFunction } from 'express';
import { BookingService } from './booking.service';
import { AuthRequest, ApiResponse } from '../../types';

const bookingService = new BookingService();

export class BookingController {
  async createBooking(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { customer_id, vehicle_id, rent_start_date, rent_end_date } = req.body;

      if (!customer_id || !vehicle_id || !rent_start_date || !rent_end_date) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Customer ID, vehicle ID, start date, and end date are required',
        });
      }

      // Customers can only book for themselves
      if (req.user?.role === 'customer' && req.user.id !== customer_id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
          errors: 'You can only create bookings for yourself',
        });
      }

      const booking = await bookingService.createBooking(
        customer_id,
        vehicle_id,
        rent_start_date,
        rent_end_date
      );

      const response: ApiResponse = {
        success: true,
        message: 'Booking created successfully',
        data: booking,
      };

      res.status(201).json(response);
    } catch (error: any) {
      if (
        error.message.includes('not found') ||
        error.message.includes('not available') ||
        error.message.includes('after start date')
      ) {
        return res.status(400).json({
          success: false,
          message: 'Booking creation failed',
          errors: error.message,
        });
      }
      next(error);
    }
  }

  async getAllBookings(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      const userRole = req.user?.role;

      const bookings = await bookingService.getAllBookings(userId, userRole);

      const message =
        userRole === 'admin'
          ? 'Bookings retrieved successfully'
          : 'Your bookings retrieved successfully';

      const response: ApiResponse = {
        success: true,
        message,
        data: bookings,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async updateBooking(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const bookingId = parseInt(req.params.bookingId || '');

      if (isNaN(bookingId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid booking ID',
          errors: 'Booking ID must be a number',
        });
      }

      const { status } = req.body;

      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Status is required',
        });
      }

      const userId = req.user?.id as number;
      const userRole = req.user?.role as string;

      const booking = await bookingService.updateBooking(bookingId, status, userId, userRole);

      let message = 'Booking updated successfully';
      if (status === 'cancelled') {
        message = 'Booking cancelled successfully';
      } else if (status === 'returned') {
        message = 'Booking marked as returned. Vehicle is now available';
      }

      const response: ApiResponse = {
        success: true,
        message,
        data: booking,
      };

      res.status(200).json(response);
    } catch (error: any) {
      if (error.message === 'Booking not found') {
        return res.status(404).json({
          success: false,
          message: error.message,
          errors: error.message,
        });
      }
      if (
        error.message.includes('only cancel') ||
        error.message.includes('after start date') ||
        error.message.includes('Customers can only')
      ) {
        return res.status(403).json({
          success: false,
          message: 'Booking update failed',
          errors: error.message,
        });
      }
      next(error);
    }
  }
}
