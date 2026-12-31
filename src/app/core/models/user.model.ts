export type UserRole = 'ADMIN' | 'USER' | 'AGENT';

export interface User {
  id: number;
  userUid?: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  identityCard?: string;
  address?: string;
  role: UserRole; // We map 'MODERATOR' from backend to 'AGENT' in frontend
  subRole?: 'AGENT_ADMIN' | 'BOOKING_STAFF' | 'PROPERTY_MANAGER' | 'CONTENT_STAFF' | 'FINANCE_STAFF' | 'REPORT_STAFF' | string;
  parentAgentId?: number;
  propertyId?: number;
  propertyName?: string;
  permissions?: string;
  isActive: boolean;
  validFlag?: number; // 1 = ACTIVE, 2 = SOFT_DELETED, 3 = LOCKED
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLogin?: string;
  isOnline?: boolean;
  birthDate?: string;
  vipTier?: string;
  vipPoints?: number;
  authProvider?: 'LOCAL' | 'GOOGLE' | string;
  googleId?: string;
  avatarUrl?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  type: string;
  user: User;
  expiresIn: number;
}
