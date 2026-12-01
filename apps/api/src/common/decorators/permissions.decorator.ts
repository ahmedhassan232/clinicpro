import { SetMetadata } from '@nestjs/common';
import type { PermissionKey } from '@clinicpro/shared';

export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (...permissions: PermissionKey[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMISSIONS_KEY, permissions);
