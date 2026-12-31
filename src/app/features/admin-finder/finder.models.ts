export type ItemType = 'folder' | 'log' | 'file' | 'image' | 'video' | 'json' | 'config' | 'archive';

export interface FinderItem {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  type: ItemType;
  sizeBytes: number;
  lineCount?: number;
  maxLinesThreshold?: number;
  isThresholdReached?: boolean;
  lastModified: string;
  extension?: string;
  isSystem?: boolean;
  serviceKey?: string;
  logDate?: string;
  chunkIndex?: number;
  cutTimestamp?: string;
  content?: string;
  meta?: Record<string, any>;
}

export type LogLevel = 'ALL' | 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'TRACE';

export interface LogEntry {
  id: string;
  lineNumber: number;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'TRACE';
  thread: string;
  logger: string;
  message: string;
}

export interface LiveServiceHealthItem {
  key: string;
  name: string;
  port: number;
  icon: string;
  color: string;
  swaggerUrl: string;
  description: string;
  liveLogPath: string;
  hasLiveLogFile: boolean;
  liveLogSizeBytes?: number;
  online: boolean;
  status: 'UP' | 'DOWN' | string;
  usedHeapMb: number;
  maxHeapMb: number;
  cpuPercent: number;
  liveThreads: number;
  latencyMs: number;
}

export interface ServicesHealthOverview {
  services: LiveServiceHealthItem[];
  onlineCount: number;
  totalCount: number;
  totalUsedHeapMb: number;
  totalMaxHeapMb: number;
  infra: {
    postgresOnline: boolean;
    redisOnline: boolean;
    rabbitmqOnline: boolean;
    frontendOnline: boolean;
  };
  checkedAt: string;
}

export interface FinderSystemStats {
  totalFiles: number;
  totalFolders: number;
  totalLogs: number;
  totalImages?: number;
  totalBytes: number;
  diskUsagePercent: number;
  usableDiskSpaceBytes?: number;
  totalDiskSpaceBytes?: number;
  usedDiskSpaceBytes?: number;
  maxLinesThreshold?: number;
  baseDir?: string;
}
