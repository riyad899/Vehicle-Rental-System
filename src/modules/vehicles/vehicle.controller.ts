import { Response, NextFunction } from 'express';
import { VehicleService } from './vehicle.service';
import { AuthRequest, ApiResponse, Vehicle } from '../../types';

const vehicleService = new VehicleService();

export class VehicleController {
  async createVehicle(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { vehicle_name, type, registration_number, daily_rent_price, availability_status } =
        req.body;

      if (!vehicle_name || !type || !registration_number || !daily_rent_price) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Vehicle name, type, registration number, and daily rent price are required',
        });
      }

      if (daily_rent_price <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Daily rent price must be positive',
        });
      }

      const vehicle = await vehicleService.createVehicle({
        vehicle_name,
        type,
        registration_number,
        daily_rent_price,
        availability_status: availability_status || 'available',
      });

      const response: ApiResponse<Vehicle> = {
        success: true,
        message: 'Vehicle created successfully',
        data: vehicle,
      };

      res.status(201).json(response);
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        return res.status(400).json({
          success: false,
          message: 'Vehicle creation failed',
          errors: error.message,
        });
      }
      next(error);
    }
  }

  async getAllVehicles(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const vehicles = await vehicleService.getAllVehicles();

      const response: ApiResponse<Vehicle[]> = {
        success: true,
        message: vehicles.length > 0 ? 'Vehicles retrieved successfully' : 'No vehicles found',
        data: vehicles,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getVehicleById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const vehicleId = parseInt(req.params.vehicleId || '');

      if (isNaN(vehicleId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid vehicle ID',
          errors: 'Vehicle ID must be a number',
        });
      }

      const vehicle = await vehicleService.getVehicleById(vehicleId);

      if (!vehicle) {
        return res.status(404).json({
          success: false,
          message: 'Vehicle not found',
          errors: 'No vehicle exists with this ID',
        });
      }

      const response: ApiResponse<Vehicle> = {
        success: true,
        message: 'Vehicle retrieved successfully',
        data: vehicle,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async updateVehicle(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const vehicleId = parseInt(req.params.vehicleId || '');

      if (isNaN(vehicleId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid vehicle ID',
          errors: 'Vehicle ID must be a number',
        });
      }

      const updateData = req.body;

      if (updateData.daily_rent_price !== undefined && updateData.daily_rent_price <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: 'Daily rent price must be positive',
        });
      }

      const vehicle = await vehicleService.updateVehicle(vehicleId, updateData);

      const response: ApiResponse<Vehicle> = {
        success: true,
        message: 'Vehicle updated successfully',
        data: vehicle,
      };

      res.status(200).json(response);
    } catch (error: any) {
      if (error.message === 'Vehicle not found') {
        return res.status(404).json({
          success: false,
          message: error.message,
          errors: error.message,
        });
      }
      if (error.message.includes('already exists')) {
        return res.status(400).json({
          success: false,
          message: 'Vehicle update failed',
          errors: error.message,
        });
      }
      next(error);
    }
  }

  async deleteVehicle(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const vehicleId = parseInt(req.params.vehicleId || '');

      if (isNaN(vehicleId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid vehicle ID',
          errors: 'Vehicle ID must be a number',
        });
      }

      await vehicleService.deleteVehicle(vehicleId);

      const response: ApiResponse = {
        success: true,
        message: 'Vehicle deleted successfully',
      };

      res.status(200).json(response);
    } catch (error: any) {
      if (error.message === 'Vehicle not found') {
        return res.status(404).json({
          success: false,
          message: error.message,
          errors: error.message,
        });
      }
      if (error.message.includes('active bookings')) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete vehicle',
          errors: error.message,
        });
      }
      next(error);
    }
  }
}
