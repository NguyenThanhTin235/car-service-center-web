import api from '../axios';

export type AwsSourceStatus = 'OK' | 'DEGRADED' | 'UNCONFIGURED';

export interface MonitoringEnvelope<T> {
  success: boolean;
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

export interface MonitoringOverviewData {
  overallStatus: 'HEALTHY' | 'WARNING' | 'CRITICAL';
  lastUpdatedAt: string;
  cacheTtlSeconds: number;
  health: {
    status: 'ok' | 'degraded' | 'unhealthy';
    version: string;
    uptimeSeconds: number;
    checks: { database: string; redis: string };
  } | null;
  runtime: {
    uptimeSeconds: number;
    heapUsedMb: number;
    heapLimitMb: number;
    heapUsedPercent: number;
    eventLoopP95Ms: number;
    totalAppErrors: number;
  };
  api: {
    totalRequests: number;
    rps: number;
    errorRatePercent: number;
    p50Ms: number;
    p95Ms: number;
    p99Ms: number;
    s5xx: number;
    timeouts: number;
    slowRequestsCount: number;
  };
  infrastructure: {
    sourceStatus: AwsSourceStatus;
    reason: string | null;
    sharedHostNotice: string;
    ec2CpuPercent: number | null;
    ec2RamPercent: number | null;
    ec2DiskPercent: number | null;
    rdsCpuPercent: number | null;
    rdsConnections: number | null;
  };
  alarms: {
    sourceStatus: AwsSourceStatus;
    totalAlarms: number;
    activeAlarmCount: number;
    activeAlarms: Array<{ alarmName: string; stateValue: string; stateReason: string }>;
  };
  budget: {
    sourceStatus: AwsSourceStatus;
    limitUsd: number;
    actualUsd: number | null;
    forecastedUsd: number | null;
    usedPercent: number | null;
    alertState: string;
  };
  integrations: {
    databaseConnected: boolean;
    avgQueryMs: number;
    redisStatus: string;
    socketClients: number;
    aiProvider: string;
    aiStatus: string;
    storageProvider: string;
  } | null;
  business: {
    overallStatus: 'OK' | 'WARNING' | 'CRITICAL';
    criticalCount: number;
    warningCount: number;
  } | null;
  security: {
    loginFailed24h: number;
    accessDenied24h: number;
    uptimePercent24h: number;
  } | null;
}

export interface MetricSeriesData {
  current: number | null;
  min: number | null;
  max: number | null;
  avg: number | null;
  lastUpdatedAt: string | null;
  threshold: number | null;
  unit: string;
  datapoints: Array<{ timestamp: string; value: number }>;
}

export interface InfraMetricsData {
  sourceStatus: AwsSourceStatus;
  reason: string | null;
  sharedHostNotice: string;
  lastUpdatedAt: string;
  cacheTtlSeconds: number;
  data: {
    range: string;
    ec2: {
      instanceId: string;
      cpuUtilization: MetricSeriesData;
      statusCheckFailed: MetricSeriesData;
      memoryUsedPercent: MetricSeriesData;
      swapUsedPercent: MetricSeriesData;
      diskUsedPercent: MetricSeriesData;
      networkInBytes: MetricSeriesData;
      networkOutBytes: MetricSeriesData;
    } | null;
    rds: {
      dbInstanceId: string;
      cpuUtilization: MetricSeriesData;
      freeStorageBytes: MetricSeriesData;
      freeableMemoryBytes: MetricSeriesData;
      databaseConnections: MetricSeriesData;
      readIops: MetricSeriesData;
      writeIops: MetricSeriesData;
    } | null;
  } | null;
}

export interface ParsedLogEvent {
  eventId: string;
  timestamp: string;
  logStreamName: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'UNKNOWN';
  service: string;
  requestId?: string;
  message: string;
  rawLine: string;
}

export interface InfraLogsData {
  sourceStatus: AwsSourceStatus;
  reason: string | null;
  lastUpdatedAt: string;
  data: {
    logGroupName: string;
    streams: string[];
    events: ParsedLogEvent[];
    nextToken: string | null;
  };
}

export interface InfraCostData {
  sourceStatus: AwsSourceStatus;
  reason: string | null;
  lastUpdatedAt: string;
  data: {
    budgetName: string;
    limitUsd: number;
    unit: string;
    actualUsd: number | null;
    forecastedUsd: number | null;
    usedPercent: number | null;
    alertState: string;
    lastUpdatedAt: string | null;
  } | null;
}

export const monitoringApi = {
  getOverview: async (signal?: AbortSignal): Promise<MonitoringOverviewData> => {
    const res = await api.get<MonitoringEnvelope<MonitoringOverviewData>>('/api/monitoring/overview', { signal });
    return res.data.data;
  },

  getInfraMetrics: async (range: '1h' | '6h' | '24h' | '7d' = '1h', signal?: AbortSignal): Promise<InfraMetricsData> => {
    const res = await api.get<MonitoringEnvelope<InfraMetricsData>>('/api/monitoring/infra/metrics', {
      params: { range },
      signal,
    });
    return res.data.data;
  },

  queryInfraLogs: async (
    params: {
      group: 'staging-app' | 'prod-app' | 'nginx';
      stream?: string;
      keyword?: string;
      level?: 'INFO' | 'WARN' | 'ERROR' | '';
      fromDate?: string;
      toDate?: string;
      nextToken?: string;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<InfraLogsData> => {
    const clean: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') clean[k] = v;
    }
    const res = await api.get<MonitoringEnvelope<InfraLogsData>>('/api/monitoring/infra/logs', {
      params: clean,
      signal,
    });
    return res.data.data;
  },

  getInfraCost: async (signal?: AbortSignal): Promise<InfraCostData> => {
    const res = await api.get<MonitoringEnvelope<InfraCostData>>('/api/monitoring/infra/cost', { signal });
    return res.data.data;
  },

  getApplicationHealth: async (window: 15 | 60 = 15, signal?: AbortSignal) => {
    const res = await api.get('/api/monitoring/application', { params: { window }, signal });
    return res.data.data;
  },

  getApiPerformance: async (
    window: 15 | 60 = 60,
    sortBy: 'p95' | 'errorRate' | 'count' = 'p95',
    signal?: AbortSignal
  ) => {
    const res = await api.get('/api/monitoring/api-performance', {
      params: { window, sortBy },
      signal,
    });
    return res.data.data;
  },

  getIntegrations: async (signal?: AbortSignal) => {
    const res = await api.get('/api/monitoring/integrations', { signal });
    return res.data.data;
  },

  getBusinessHealth: async (signal?: AbortSignal) => {
    const res = await api.get('/api/monitoring/business-health', { signal });
    return res.data.data;
  },

  getSecurityAvailability: async (signal?: AbortSignal) => {
    const res = await api.get('/api/monitoring/security-availability', { signal });
    return res.data.data;
  },

  getAlerts: async (status: 'ALL' | 'ALARM' | 'OK' = 'ALL', signal?: AbortSignal) => {
    const res = await api.get('/api/monitoring/alerts', { params: { status }, signal });
    return res.data.data;
  },
};
