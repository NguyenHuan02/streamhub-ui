export interface FollowUser {
  id: number;
  username: string;
  fullName: string;
  createdAt: string;
  isFollowing?: boolean;
}

export interface FollowStats {
  username?: string;
  followersCount?: number;
  followerCount?: number;
  followingCount?: number;
  isFollowing?: boolean;
}
