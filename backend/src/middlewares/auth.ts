import { Response, NextFunction } from 'express';
import { verifyAccessToken } from '@/security/jwt';
import { RequestWithUser, JwtPayload } from '@/types';
import { error } from '@/utils/apiResponse';

export function authenticate(req: RequestWithUser, res: Response, next: NextFunction): void {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token && req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      error(res, 'Authentication required', 401, ['No token provided']);
      return;
    }

    const decoded: JwtPayload = verifyAccessToken(token);
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      roles: decoded.roles,
    };
    next();
  } catch (err) {
    error(res, 'Invalid or expired token', 401, [(err as Error).message]);
  }
}

export function authorize(...roles: string[]) {
  return (req: RequestWithUser, res: Response, next: NextFunction): void => {
    if (!req.user) {
      error(res, 'Authentication required', 401);
      return;
    }

    const hasRole = roles.some((role) => req.user!.roles.includes(role));
    if (!hasRole) {
      error(res, 'Insufficient permissions', 403, ['Required roles: ' + roles.join(', ')]);
      return;
    }

    next();
  };
}

export function requireKycVerified(req: RequestWithUser, res: Response, next: NextFunction): void {
  if (!req.user) {
    error(res, 'Authentication required', 401);
    return;
  }

  const { usersDb } = require('@/database');
  const user = usersDb.findById(req.user.userId);
  if (!user || user.kycStatus !== 'verified') {
    error(res, 'KYC verification required', 403, ['Your KYC is not verified']);
    return;
  }
  next();
}

export function requireDeviceTrust(req: RequestWithUser, res: Response, next: NextFunction): void {
  if (!req.user) {
    error(res, 'Authentication required', 401);
    return;
  }

  const deviceId = req.headers['x-device-id'] as string;
  if (!deviceId) {
    error(res, 'Device identification required', 400, ['x-device-id header is required for this operation']);
    return;
  }

  const { devicesDb } = require('@/database');
  const device = devicesDb.findOne((d: any) => d.id === deviceId && d.userId === req.user!.userId && d.isTrusted === true);
  if (!device) {
    error(res, 'Trusted device required', 403, ['This operation requires a trusted device']);
    return;
  }
  req.deviceId = deviceId;
  next();
}
