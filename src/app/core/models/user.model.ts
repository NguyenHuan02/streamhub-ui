export type UserRole = 'ADMIN' | 'USER' | 'AGENT';

export interface User {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  role: UserRole; // We map 'MODERATOR' from backend to 'AGENT' in frontend
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLogin?: string;
  isOnline?: boolean;
  birthDate?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  type: string;
  user: User;
  expiresIn: number;
}
