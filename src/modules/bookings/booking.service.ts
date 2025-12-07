import pool from '../../config/db';
import { Booking } from '../../types';

export class BookingService {
  async createBooking(
    customer_id: number,
    vehicle_id: number,
    rent_start_date: string,
    rent_end_date: string
  ): Promise<any> {
    // Check if vehicle exists and is available
    const vehicleResult = await pool.query('SELECT * FROM vehicles WHERE id = $1', [vehicle_id]);

    if (vehicleResult.rows.length === 0) {
      throw new Error('Vehicle not found');
    }

    const vehicle = vehicleResult.rows[0];

    if (vehicle.availability_status === 'booked') {
      throw new Error('Vehicle is not available for booking');
    }

    // Validate dates
    const startDate = new Date(rent_start_date);
    const endDate = new Date(rent_end_date);

    if (endDate <= startDate) {
      throw new Error('End date must be after start date');
    }

    // Calculate total price
    const days = Math.ceil(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const total_price = days * vehicle.daily_rent_price;

    // Start transaction
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Create booking
      const bookingResult = await client.query(
        `INSERT INTO bookings (customer_id, vehicle_id, rent_start_date, rent_end_date, total_price, status) 
         VALUES ($1, $2, $3, $4, $5, 'active') 
         RETURNING *`,
        [customer_id, vehicle_id, rent_start_date, rent_end_date, total_price]
      );

      // Update vehicle availability
      await client.query(
        `UPDATE vehicles SET availability_status = 'booked', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [vehicle_id]
      );

      await client.query('COMMIT');

      const booking = bookingResult.rows[0];

      return {
        ...booking,
        vehicle: {
          vehicle_name: vehicle.vehicle_name,
          daily_rent_price: vehicle.daily_rent_price,
        },
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getAllBookings(userId?: number, userRole?: string): Promise<any[]> {
    let query = `
      SELECT 
        b.*,
        u.name as customer_name, u.email as customer_email,
        v.vehicle_name, v.registration_number, v.type
      FROM bookings b
      JOIN users u ON b.customer_id = u.id
      JOIN vehicles v ON b.vehicle_id = v.id
    `;

    const params: any[] = [];

    if (userRole === 'customer' && userId) {
      query += ' WHERE b.customer_id = $1';
      params.push(userId);
    }

    query += ' ORDER BY b.id DESC';

    const result = await pool.query(query, params);

    return result.rows.map(row => {
      if (userRole === 'admin') {
        return {
          id: row.id,
          customer_id: row.customer_id,
          vehicle_id: row.vehicle_id,
          rent_start_date: row.rent_start_date,
          rent_end_date: row.rent_end_date,
          total_price: row.total_price,
          status: row.status,
          customer: {
            name: row.customer_name,
            email: row.customer_email,
          },
          vehicle: {
            vehicle_name: row.vehicle_name,
            registration_number: row.registration_number,
          },
        };
      } else {
        return {
          id: row.id,
          vehicle_id: row.vehicle_id,
          rent_start_date: row.rent_start_date,
          rent_end_date: row.rent_end_date,
          total_price: row.total_price,
          status: row.status,
          vehicle: {
            vehicle_name: row.vehicle_name,
            registration_number: row.registration_number,
            type: row.type,
          },
        };
      }
    });
  }

  async updateBooking(
    bookingId: number,
    status: string,
    userId: number,
    userRole: string
  ): Promise<any> {
    const bookingResult = await pool.query('SELECT * FROM bookings WHERE id = $1', [bookingId]);

    if (bookingResult.rows.length === 0) {
      throw new Error('Booking not found');
    }

    const booking = bookingResult.rows[0];

    // Customer can only cancel their own bookings
    if (userRole === 'customer') {
      if (booking.customer_id !== userId) {
        throw new Error('You can only cancel your own bookings');
      }

      if (status !== 'cancelled') {
        throw new Error('Customers can only cancel bookings');
      }

      // Check if booking can be cancelled (before start date)
      const today = new Date();
      const startDate = new Date(booking.rent_start_date);

      if (today >= startDate) {
        throw new Error('Cannot cancel booking after start date');
      }
    }

    // Admin can mark as returned
    if (userRole === 'admin' && status === 'returned') {
      const client = await pool.connect();

      try {
        await client.query('BEGIN');

        // Update booking status
        const updatedBooking = await client.query(
          `UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`,
          [status, bookingId]
        );

        // Update vehicle availability
        await client.query(
          `UPDATE vehicles SET availability_status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [booking.vehicle_id]
        );

        await client.query('COMMIT');

        const vehicleResult = await pool.query('SELECT availability_status FROM vehicles WHERE id = $1', [booking.vehicle_id]);

        return {
          ...updatedBooking.rows[0],
          vehicle: {
            availability_status: vehicleResult.rows[0].availability_status,
          },
        };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    // Customer cancellation
    if (status === 'cancelled') {
      const client = await pool.connect();

      try {
        await client.query('BEGIN');

        // Update booking status
        const updatedBooking = await client.query(
          `UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`,
          [status, bookingId]
        );

        // Update vehicle availability
        await client.query(
          `UPDATE vehicles SET availability_status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [booking.vehicle_id]
        );

        await client.query('COMMIT');

        return updatedBooking.rows[0];
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    throw new Error('Invalid status update');
  }

  async autoReturnExpiredBookings(): Promise<void> {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Find expired active bookings
      const expiredBookings = await client.query(
        `SELECT * FROM bookings WHERE status = 'active' AND rent_end_date < CURRENT_DATE`
      );

      for (const booking of expiredBookings.rows) {
        // Update booking status
        await client.query(
          `UPDATE bookings SET status = 'returned', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [booking.id]
        );

        // Update vehicle availability
        await client.query(
          `UPDATE vehicles SET availability_status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [booking.vehicle_id]
        );
      }

      await client.query('COMMIT');

      if (expiredBookings.rows.length > 0) {
        console.log(`✅ Auto-returned ${expiredBookings.rows.length} expired bookings`);
      }
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error auto-returning expired bookings:', error);
    } finally {
      client.release();
    }
  }
}
