import { Response, NextFunction } from 'express';
import { UserService } from './user.service';
import { AuthRequest, ApiResponse, UserResponse } from '../../types';

const userService = new UserService();

export class UserController {
  async getAllUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const users = await userService.getAllUsers();

      const response: ApiResponse<UserResponse[]> = {
        success: true,
        message: 'Users retrieved successfully',
        data: users,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async updateUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = parseInt(req.params.userId || '');

      if (isNaN(userId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user ID',
          errors: 'User ID must be a number',
        });
      }

      const currentUser = req.user;

      // If not admin, can only update own profile
      if (currentUser?.role !== 'admin' && currentUser?.id !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
          errors: 'You can only update your own profile',
        });
      }

      const updateData = req.body;

      // Only admin can change role
      if (updateData.role && currentUser?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
          errors: 'Only admins can change user roles',
        });
      }

      // Validate password length if provided
      if (updateData.password && updateData.password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Password must be at least 6 characters long',
        });
      }

      const user = await userService.updateUser(userId, updateData);

      const response: ApiResponse<UserResponse> = {
        success: true,
        message: 'User updated successfully',
        data: user,
      };

      res.status(200).json(response);
    } catch (error: any) {
      if (error.message === 'User not found') {
        return res.status(404).json({
          success: false,
          message: error.message,
          errors: error.message,
        });
      }
      if (error.message.includes('already exists')) {
        return res.status(400).json({
          success: false,
          message: 'User update failed',
          errors: error.message,
        });
      }
      next(error);
    }
  }

  async deleteUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = parseInt(req.params.userId || '');

      if (isNaN(userId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user ID',
          errors: 'User ID must be a number',
        });
      }

      await userService.deleteUser(userId);

      const response: ApiResponse = {
        success: true,
        message: 'User deleted successfully',
      };

      res.status(200).json(response);
    } catch (error: any) {
      if (error.message === 'User not found') {
        return res.status(404).json({
          success: false,
          message: error.message,
          errors: error.message,
        });
      }
      if (error.message.includes('active bookings')) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete user',
          errors: error.message,
        });
      }
      next(error);
    }
  }
}
