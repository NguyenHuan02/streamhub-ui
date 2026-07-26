export interface Comment {
  id: number;
  videoId: number;
  userId?: number;
  username: string;
  userFullName: string;
  content: string;
  parentId?: number | null;
  createdAt: string;
  replies?: Comment[];
  flatReplies?: Comment[];
}
