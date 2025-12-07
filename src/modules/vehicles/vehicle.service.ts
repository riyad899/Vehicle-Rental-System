import pool from '../../config/db';
import { Vehicle } from '../../types';

export class VehicleService {
  async createVehicle(vehicleData: Omit<Vehicle, 'id'>): Promise<Vehicle> {
    const { vehicle_name, type, registration_number, daily_rent_price, availability_status } =
      vehicleData;

    // Check if registration number already exists
    const existing = await pool.query(
      'SELECT * FROM vehicles WHERE registration_number = $1',
      [registration_number]
    );

    if (existing.rows.length > 0) {
      throw new Error('Vehicle with this registration number already exists');
    }

    const result = await pool.query(
      `INSERT INTO vehicles (vehicle_name, type, registration_number, daily_rent_price, availability_status) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [vehicle_name, type, registration_number, daily_rent_price, availability_status]
    );

    return result.rows[0];
  }

  async getAllVehicles(): Promise<Vehicle[]> {
    const result = await pool.query('SELECT * FROM vehicles ORDER BY id');
    return result.rows;
  }

  async getVehicleById(vehicleId: number): Promise<Vehicle | null> {
    const result = await pool.query('SELECT * FROM vehicles WHERE id = $1', [vehicleId]);
    return result.rows[0] || null;
  }

  async updateVehicle(vehicleId: number, updateData: Partial<Vehicle>): Promise<Vehicle> {
    const vehicle = await this.getVehicleById(vehicleId);
    if (!vehicle) {
      throw new Error('Vehicle not found');
    }

    // Check if registration number is being changed and if it already exists
    if (updateData.registration_number && updateData.registration_number !== vehicle.registration_number) {
      const existing = await pool.query(
        'SELECT * FROM vehicles WHERE registration_number = $1 AND id != $2',
        [updateData.registration_number, vehicleId]
      );

      if (existing.rows.length > 0) {
        throw new Error('Vehicle with this registration number already exists');
      }
    }

    const fields = Object.keys(updateData)
      .filter(key => updateData[key as keyof typeof updateData] !== undefined)
      .map((key, index) => `${key} = $${index + 1}`)
      .join(', ');

    const values = Object.keys(updateData)
      .filter(key => updateData[key as keyof typeof updateData] !== undefined)
      .map(key => updateData[key as keyof typeof updateData]);

    values.push(vehicleId);

    const result = await pool.query(
      `UPDATE vehicles SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = $${values.length} RETURNING *`,
      values
    );

    return result.rows[0];
  }

  async deleteVehicle(vehicleId: number): Promise<void> {
    const vehicle = await this.getVehicleById(vehicleId);
    if (!vehicle) {
      throw new Error('Vehicle not found');
    }

    // Check for active bookings
    const activeBookings = await pool.query(
      `SELECT * FROM bookings WHERE vehicle_id = $1 AND status = 'active'`,
      [vehicleId]
    );

    if (activeBookings.rows.length > 0) {
      throw new Error('Cannot delete vehicle with active bookings');
    }

    await pool.query('DELETE FROM vehicles WHERE id = $1', [vehicleId]);
  }
}
