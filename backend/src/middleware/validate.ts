import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';

type Schema = {
  [key: string]: {
    required?: boolean;
    type?: string;
    minLength?: number;
    maxLength?: number;
  };
};

export function validateBody(schema: Schema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const errors: string[] = [];
    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`);
        continue;
      }
      if (value !== undefined && value !== null) {
        if (rules.type && typeof value !== rules.type) {
          errors.push(`${field} must be of type ${rules.type}`);
        }
        if (rules.minLength && typeof value === 'string' && value.length < rules.minLength) {
          errors.push(`${field} must be at least ${rules.minLength} characters`);
        }
        if (rules.maxLength && typeof value === 'string' && value.length > rules.maxLength) {
          errors.push(`${field} must be at most ${rules.maxLength} characters`);
        }
      }
    }
    if (errors.length > 0) {
      return next(ApiError.badRequest('Validation failed', errors));
    }
    next();
  };
}
