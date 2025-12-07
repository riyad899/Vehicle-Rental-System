import pool from '../../config/db';
import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import config from '../../config';
import { User, UserResponse } from '../../types';

export class AuthService {
  async signup(
    name: string,
    email: string,
    password: string,
    phone: string,
    role: 'admin' | 'customer' = 'customer'
  ): Promise<UserResponse> {
    // Check if user already exists
    const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);

    if (existingUser.rows.length > 0) {
      throw new Error('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const result = await pool.query(
      `INSERT INTO users (name, email, password, phone, role) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING id, name, email, phone, role`,
      [name, email.toLowerCase(), hashedPassword, phone, role]
    );

    return result.rows[0];
  }

  async signin(email: string, password: string): Promise<{ token: string; user: UserResponse }> {
    // Find user
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);

    if (result.rows.length === 0) {
      throw new Error('Invalid email or password');
    }

    const user: User = result.rows[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      config.jwt_secret,
      { expiresIn: config.jwt_expires_in } as jwt.SignOptions
    );

    const userResponse: UserResponse = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    };

    return { token, user: userResponse };
  }
}
