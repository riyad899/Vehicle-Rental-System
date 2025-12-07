import pool from '../../config/db';
import bcrypt from 'bcrypt';
import { User, UserResponse } from '../../types';

export class UserService {
  async getAllUsers(): Promise<UserResponse[]> {
    const result = await pool.query(
      'SELECT id, name, email, phone, role FROM users ORDER BY id'
    );
    return result.rows;
  }

  async getUserById(userId: number): Promise<UserResponse | null> {
    const result = await pool.query(
      'SELECT id, name, email, phone, role FROM users WHERE id = $1',
      [userId]
    );
    return result.rows[0] || null;
  }

  async updateUser(userId: number, updateData: Partial<User>): Promise<UserResponse> {
    const user = await this.getUserById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check if email is being changed and if it already exists
    if (updateData.email) {
      const existing = await pool.query(
        'SELECT * FROM users WHERE email = $1 AND id != $2',
        [updateData.email.toLowerCase(), userId]
      );

      if (existing.rows.length > 0) {
        throw new Error('User with this email already exists');
      }
    }

    // Hash password if being updated
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    const allowedFields = ['name', 'email', 'phone', 'role', 'password'];
    const fields = Object.keys(updateData)
      .filter(
        key =>
          allowedFields.includes(key) && updateData[key as keyof typeof updateData] !== undefined
      )
      .map((key, index) => `${key} = $${index + 1}`)
      .join(', ');

    const values = Object.keys(updateData)
      .filter(
        key =>
          allowedFields.includes(key) && updateData[key as keyof typeof updateData] !== undefined
      )
      .map(key => {
        if (key === 'email') {
          return (updateData.email as string).toLowerCase();
        }
        return updateData[key as keyof typeof updateData];
      });

    values.push(userId);

    const result = await pool.query(
      `UPDATE users SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = $${values.length} 
       RETURNING id, name, email, phone, role`,
      values
    );

    return result.rows[0];
  }

  async deleteUser(userId: number): Promise<void> {
    const user = await this.getUserById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check for active bookings
    const activeBookings = await pool.query(
      `SELECT * FROM bookings WHERE customer_id = $1 AND status = 'active'`,
      [userId]
    );

    if (activeBookings.rows.length > 0) {
      throw new Error('Cannot delete user with active bookings');
    }

    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
  }
}
