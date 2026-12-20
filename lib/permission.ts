// Role-Based Access Control (RBAC) Permissions
import { WorkspaceRole } from '@/packages/types';

export const ROLE_HIERARCHY: Record<WorkspaceRole, number> = {
  owner: 4,
  admin: 3,
  editor: 2,
  viewer: 1,
};

export function hasPermission(userRole: WorkspaceRole, requiredRole: WorkspaceRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

export function canManageWorkspace(role: WorkspaceRole): boolean {
  return hasPermission(role, 'admin');
}

export function canEditCampaigns(role: WorkspaceRole): boolean {
  return hasPermission(role, 'editor');
}

export function canSendCampaigns(role: WorkspaceRole): boolean {
  return hasPermission(role, 'admin');
}

export function canManageContacts(role: WorkspaceRole): boolean {
  return hasPermission(role, 'editor');
}
