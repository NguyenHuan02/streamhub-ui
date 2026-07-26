export interface AgentUpgradeRequest {
  id: number;
  userId: number;
  username: string;
  email: string;
  fullName: string;
  channelName: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}
