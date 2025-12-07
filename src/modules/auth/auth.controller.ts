import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { ApiResponse, UserResponse } from '../../types';

const authService = new AuthService();

export class AuthController {
  async signup(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, password, phone, role } = req.body;

      if (!name || !email || !password || !phone) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Name, email, password, and phone are required',
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Password must be at least 6 characters long',
        });
      }

      const user = await authService.signup(name, email, password, phone, role);

      const response: ApiResponse<UserResponse> = {
        success: true,
        message: 'User registered successfully',
        data: user,
      };

      res.status(201).json(response);
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        return res.status(400).json({
          success: false,
          message: 'Registration failed',
          errors: error.message,
        });
      }
      next(error);
    }
  }

  async signin(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Email and password are required',
        });
      }

      const result = await authService.signin(email, password);

      const response: ApiResponse = {
        success: true,
        message: 'Login successful',
        data: result,
      };

      res.status(200).json(response);
    } catch (error: any) {
      if (error.message.includes('Invalid')) {
        return res.status(401).json({
          success: false,
          message: 'Authentication failed',
          errors: error.message,
        });
      }
      next(error);
    }
  }
}
