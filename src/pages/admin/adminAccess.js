/*
 * Admin team permissions (mirrors the backend's utils/adminPermissions.js).
 * user.admin_permissions: null/undefined = super admin, array = staff admin with those areas.
 * The server enforces every rule; this file only decides what to show.
 */
export const PATH_PERMISSION = {
  '/admin/kyc': 'kyc',
  '/admin/users': 'users',
  '/admin/follow-ups': 'requirements',
  '/admin/requirements': 'requirements',
  '/admin/categories': 'categories',
  '/admin/disputes': 'disputes',
  '/admin/support': 'support',
  '/admin/revenue': 'revenue',
  '/admin/promo-codes': 'revenue',
  '/admin/broadcast': 'broadcast',
  '/admin/settings': 'settings',
  '/admin/profile-strength': 'settings',
  '/admin/ai-analyst': 'ai',
  '/admin/team': 'super',
};

export const isSuperAdmin = (user) => user?.role === 'admin' && !Array.isArray(user?.admin_permissions);

export function canAccess(user, permission) {
  if (!permission) return true;
  if (isSuperAdmin(user)) return true;
  if (permission === 'super') return false;
  return Array.isArray(user?.admin_permissions) && user.admin_permissions.includes(permission);
}
