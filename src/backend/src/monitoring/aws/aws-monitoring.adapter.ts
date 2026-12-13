import {
  CloudWatchClient,
  GetMetricDataCommand,
  DescribeAlarmsCommand,
  DescribeAlarmHistoryCommand,
  MetricDataQuery,
} from '@aws-sdk/client-cloudwatch';
import {
  CloudWatchLogsClient,
  DescribeLogStreamsCommand,
  FilterLogEventsCommand,
} from '@aws-sdk/client-cloudwatch-logs';
import { BudgetsClient, DescribeBudgetCommand } from '@aws-sdk/client-budgets';
import { parseCloudWatchLogLine, ParsedLogEvent, ParsedLogLevel } from './log-parser.util';

export type AwsSourceStatus = 'OK' | 'DEGRADED' | 'UNCONFIGURED';

export type WhitelistedLogGroupKey = 'staging-app' | 'prod-app' | 'nginx';

export const LOG_GROUP_WHITELIST: Record<WhitelistedLogGroupKey, string> = {
  'staging-app': '/car-service/staging/app',
  'prod-app': '/car-service/prod/app',
  nginx: '/car-service/nginx',
};

const AWS_TIMEOUT_MS = 4000;

function getAwsRegion(): string {
  return process.env.AWS_REGION || process.env.CDK_DEFAULT_REGION || 'ap-southeast-1';
}

function withAwsTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(Object.assign(new Error(`${label} timed out after ${AWS_TIMEOUT_MS}ms`), { name: 'TimeoutError' }));
    }, AWS_TIMEOUT_MS);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function summarizeSeries(timestamps: Date[] | undefined, values: number[] | undefined) {
  const pts: Array<{ timestamp: string; value: number }> = [];
  if (timestamps && values) {
    const len = Math.min(timestamps.length, values.length);
    for (let i = 0; i < len; i++) {
      pts.push({
        timestamp: timestamps[i].toISOString(),
        value: Math.round(values[i] * 100) / 100,
      });
    }
    pts.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  if (pts.length === 0) {
    return {
      current: null as number | null,
      min: null as number | null,
      max: null as number | null,
      avg: null as number | null,
      lastUpdatedAt: null as string | null,
      datapoints: pts,
    };
  }

  const nums = pts.map((p) => p.value);
  const sum = nums.reduce((s, v) => s + v, 0);
  return {
    current: pts[pts.length - 1].value,
    min: Math.round(Math.min(...nums) * 100) / 100,
    max: Math.round(Math.max(...nums) * 100) / 100,
    avg: Math.round((sum / nums.length) * 100) / 100,
    lastUpdatedAt: pts[pts.length - 1].timestamp,
    datapoints: pts,
  };
}

export class AwsMonitoringAdapter {
  private cwClient: CloudWatchClient | null = null;
  private logsClient: CloudWatchLogsClient | null = null;
  private budgetsClient: BudgetsClient | null = null;

  private getCloudWatchClient(): CloudWatchClient {
    if (!this.cwClient) {
      this.cwClient = new CloudWatchClient({
        region: getAwsRegion(),
        maxAttempts: 2,
      });
    }
    return this.cwClient;
  }

  private getLogsClient(): CloudWatchLogsClient {
    if (!this.logsClient) {
      this.logsClient = new CloudWatchLogsClient({
        region: getAwsRegion(),
        maxAttempts: 2,
      });
    }
    return this.logsClient;
  }

  private getBudgetsClient(): BudgetsClient {
    if (!this.budgetsClient) {
      // AWS Budgets API endpoint is global (us-east-1)
      this.budgetsClient = new BudgetsClient({
        region: 'us-east-1',
        maxAttempts: 2,
      });
    }
    return this.budgetsClient;
  }

  private isAwsInfraConfigured(): boolean {
    return Boolean(
      process.env.AWS_EC2_INSTANCE_ID ||
        process.env.AWS_RDS_INSTANCE_ID ||
        process.env.AWS_EXECUTION_ENV ||
        process.env.AWS_ENABLE_MONITORING === 'true'
    );
  }

  async getInfraMetrics(range: '1h' | '6h' | '24h' | '7d' = '1h') {
    const ec2Id = process.env.AWS_EC2_INSTANCE_ID;
    const rdsId = process.env.AWS_RDS_INSTANCE_ID;

    if (!ec2Id && !rdsId) {
      return {
        sourceStatus: 'UNCONFIGURED' as AwsSourceStatus,
        reason: 'Chưa cấu hình AWS_EC2_INSTANCE_ID / AWS_RDS_INSTANCE_ID (Môi trường Local)',
        sharedHostNotice: 'Staging & Production chạy chung 1 EC2 và 1 RDS',
        data: null,
      };
    }

    const now = new Date();
    const hoursMap = { '1h': 1, '6h': 6, '24h': 24, '7d': 168 };
    const periodMap = { '1h': 60, '6h': 300, '24h': 900, '7d': 3600 };
    const startTime = new Date(now.getTime() - hoursMap[range] * 3600 * 1000);
    const period = periodMap[range];

    const queries: MetricDataQuery[] = [];
    if (ec2Id) {
      const ec2Dims = [{ Name: 'InstanceId', Value: ec2Id }];
      queries.push(
        { Id: 'ec2_cpu', MetricStat: { Metric: { Namespace: 'AWS/EC2', MetricName: 'CPUUtilization', Dimensions: ec2Dims }, Period: period, Stat: 'Average' } },
        { Id: 'ec2_status', MetricStat: { Metric: { Namespace: 'AWS/EC2', MetricName: 'StatusCheckFailed', Dimensions: ec2Dims }, Period: period, Stat: 'Maximum' } },
        { Id: 'ec2_net_in', MetricStat: { Metric: { Namespace: 'AWS/EC2', MetricName: 'NetworkIn', Dimensions: ec2Dims }, Period: period, Stat: 'Sum' } },
        { Id: 'ec2_net_out', MetricStat: { Metric: { Namespace: 'AWS/EC2', MetricName: 'NetworkOut', Dimensions: ec2Dims }, Period: period, Stat: 'Sum' } },
        { Id: 'ec2_mem', MetricStat: { Metric: { Namespace: 'CarService/EC2', MetricName: 'mem_used_percent', Dimensions: ec2Dims }, Period: period, Stat: 'Average' } },
        { Id: 'ec2_swap', MetricStat: { Metric: { Namespace: 'CarService/EC2', MetricName: 'swap_used_percent', Dimensions: ec2Dims }, Period: period, Stat: 'Average' } },
        {
          Id: 'ec2_disk',
          MetricStat: {
            Metric: {
              Namespace: 'CarService/EC2',
              MetricName: 'disk_used_percent',
              Dimensions: ec2Dims,
            },
            Period: period,
            Stat: 'Average',
          },
        }
      );
    }

    if (rdsId) {
      const rdsDims = [{ Name: 'DBInstanceIdentifier', Value: rdsId }];
      queries.push(
        { Id: 'rds_cpu', MetricStat: { Metric: { Namespace: 'AWS/RDS', MetricName: 'CPUUtilization', Dimensions: rdsDims }, Period: period, Stat: 'Average' } },
        { Id: 'rds_storage', MetricStat: { Metric: { Namespace: 'AWS/RDS', MetricName: 'FreeStorageSpace', Dimensions: rdsDims }, Period: period, Stat: 'Average' } },
        { Id: 'rds_mem', MetricStat: { Metric: { Namespace: 'AWS/RDS', MetricName: 'FreeableMemory', Dimensions: rdsDims }, Period: period, Stat: 'Average' } },
        { Id: 'rds_conn', MetricStat: { Metric: { Namespace: 'AWS/RDS', MetricName: 'DatabaseConnections', Dimensions: rdsDims }, Period: period, Stat: 'Average' } },
        { Id: 'rds_read_iops', MetricStat: { Metric: { Namespace: 'AWS/RDS', MetricName: 'ReadIOPS', Dimensions: rdsDims }, Period: period, Stat: 'Average' } },
        { Id: 'rds_write_iops', MetricStat: { Metric: { Namespace: 'AWS/RDS', MetricName: 'WriteIOPS', Dimensions: rdsDims }, Period: period, Stat: 'Average' } }
      );
    }

    try {
      const resp = await withAwsTimeout(
        this.getCloudWatchClient().send(
          new GetMetricDataCommand({
            StartTime: startTime,
            EndTime: now,
            MetricDataQueries: queries,
          })
        ),
        'CloudWatch GetMetricData'
      );

      const byId = new Map((resp.MetricDataResults || []).map((r) => [r.Id || '', r]));
      const pick = (id: string) => {
        const m = byId.get(id);
        return summarizeSeries(m?.Timestamps, m?.Values);
      };

      return {
        sourceStatus: 'OK' as AwsSourceStatus,
        reason: null,
        sharedHostNotice: 'Staging & Production chạy chung 1 EC2 và 1 RDS',
        data: {
          range,
          ec2: ec2Id
            ? {
                instanceId: ec2Id,
                cpuUtilization: { ...pick('ec2_cpu'), threshold: 80, unit: '%' },
                statusCheckFailed: { ...pick('ec2_status'), threshold: 1, unit: 'count' },
                memoryUsedPercent: { ...pick('ec2_mem'), threshold: 85, unit: '%' },
                swapUsedPercent: { ...pick('ec2_swap'), threshold: null, unit: '%' },
                diskUsedPercent: { ...pick('ec2_disk'), threshold: 85, unit: '%' },
                networkInBytes: { ...pick('ec2_net_in'), threshold: null, unit: 'bytes' },
                networkOutBytes: { ...pick('ec2_net_out'), threshold: null, unit: 'bytes' },
              }
            : null,
          rds: rdsId
            ? {
                dbInstanceId: rdsId,
                cpuUtilization: { ...pick('rds_cpu'), threshold: 80, unit: '%' },
                freeStorageBytes: { ...pick('rds_storage'), threshold: 2 * 1024 * 1024 * 1024, unit: 'bytes' },
                freeableMemoryBytes: { ...pick('rds_mem'), threshold: 128 * 1024 * 1024, unit: 'bytes' },
                databaseConnections: { ...pick('rds_conn'), threshold: null, unit: 'connections' },
                readIops: { ...pick('rds_read_iops'), threshold: null, unit: 'iops' },
                writeIops: { ...pick('rds_write_iops'), threshold: null, unit: 'iops' },
              }
            : null,
        },
      };
    } catch (err: unknown) {
      const e = err as { message?: string; name?: string };
      return {
        sourceStatus: 'DEGRADED' as AwsSourceStatus,
        reason: e?.message || 'Không thể truy vấn CloudWatch Metrics',
        errorCode: e?.name || 'CLOUDWATCH_METRICS_ERROR',
        sharedHostNotice: 'Staging & Production chạy chung 1 EC2 và 1 RDS',
        data: null,
      };
    }
  }

  async queryLogs(params: {
    groupKey: WhitelistedLogGroupKey;
    streamName?: string;
    keyword?: string;
    level?: ParsedLogLevel;
    fromDate?: Date;
    toDate?: Date;
    nextToken?: string;
    limit?: number;
  }) {
    const logGroupName = LOG_GROUP_WHITELIST[params.groupKey];
    if (!logGroupName) {
      throw Object.assign(new Error('Log Group không nằm trong danh sách cho phép.'), {
        statusCode: 400,
        code: 'LOG_GROUP_NOT_ALLOWED',
      });
    }

    if (!this.isAwsInfraConfigured()) {
      return {
        sourceStatus: 'UNCONFIGURED' as AwsSourceStatus,
        reason: 'Chưa kết nối AWS CloudWatch Logs (Môi trường Local)',
        data: {
          logGroupName,
          streams: [] as string[],
          events: [] as ParsedLogEvent[],
          nextToken: null as string | null,
        },
      };
    }

    const now = new Date();
    const endTime = params.toDate ?? now;
    const startTime = params.fromDate ?? new Date(endTime.getTime() - 60 * 60 * 1000);
    const limit = Math.min(100, Math.max(1, params.limit ?? 50));

    try {
      const client = this.getLogsClient();
      const [streamsRes, eventsRes] = await Promise.all([
        withAwsTimeout(
          client.send(
            new DescribeLogStreamsCommand({
              logGroupName,
              orderBy: 'LastEventTime',
              descending: true,
              limit: 15,
            })
          ),
          'CloudWatch DescribeLogStreams'
        ),
        withAwsTimeout(
          client.send(
            new FilterLogEventsCommand({
              logGroupName,
              logStreamNames: params.streamName ? [params.streamName] : undefined,
              startTime: startTime.getTime(),
              endTime: endTime.getTime(),
              filterPattern: params.keyword ? `"${params.keyword.replace(/"/g, '')}"` : undefined,
              nextToken: params.nextToken || undefined,
              limit,
            })
          ),
          'CloudWatch FilterLogEvents'
        ),
      ]);

      let events = (eventsRes.events || []).map((ev, idx) =>
        parseCloudWatchLogLine({
          eventId: ev.eventId || `${ev.timestamp || 0}-${idx}`,
          timestampMs: ev.timestamp || Date.now(),
          logStreamName: ev.logStreamName || 'unknown',
          rawMessage: ev.message || '',
        })
      );

      if (params.level) {
        events = events.filter((e) => e.level === params.level);
      }

      return {
        sourceStatus: 'OK' as AwsSourceStatus,
        reason: null,
        data: {
          logGroupName,
          streams: (streamsRes.logStreams || [])
            .map((s) => s.logStreamName)
            .filter((s): s is string => Boolean(s)),
          events,
          nextToken: eventsRes.nextToken || null,
        },
      };
    } catch (err: unknown) {
      const e = err as { message?: string; name?: string };
      return {
        sourceStatus: 'DEGRADED' as AwsSourceStatus,
        reason: e?.message || 'Không thể truy vấn CloudWatch Logs',
        errorCode: e?.name || 'CLOUDWATCH_LOGS_ERROR',
        data: {
          logGroupName,
          streams: [] as string[],
          events: [] as ParsedLogEvent[],
          nextToken: null as string | null,
        },
      };
    }
  }

  async getAlarmsAndHistory() {
    if (!this.isAwsInfraConfigured()) {
      return {
        sourceStatus: 'UNCONFIGURED' as AwsSourceStatus,
        reason: 'Chưa kết nối AWS CloudWatch Alarms (Môi trường Local)',
        data: {
          alarms: [],
          history: [],
        },
      };
    }

    try {
      const client = this.getCloudWatchClient();
      const end = new Date();
      const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

      const [alarmsRes, historyRes] = await Promise.all([
        withAwsTimeout(
          client.send(
            new DescribeAlarmsCommand({
              MaxRecords: 50,
            })
          ),
          'CloudWatch DescribeAlarms'
        ),
        withAwsTimeout(
          client.send(
            new DescribeAlarmHistoryCommand({
              HistoryItemType: 'StateUpdate',
              StartDate: start,
              EndDate: end,
              MaxRecords: 30,
            })
          ),
          'CloudWatch DescribeAlarmHistory'
        ),
      ]);

      const alarms = (alarmsRes.MetricAlarms || []).map((a) => ({
        alarmName: a.AlarmName || '',
        description: a.AlarmDescription || '',
        stateValue: a.StateValue || 'INSUFFICIENT_DATA',
        stateReason: a.StateReason || '',
        stateUpdatedTimestamp: a.StateUpdatedTimestamp?.toISOString() || null,
        metricName: a.MetricName || '',
        namespace: a.Namespace || '',
        threshold: a.Threshold ?? null,
        comparisonOperator: a.ComparisonOperator || '',
        snsTopicConnected: (a.AlarmActions || []).some((act) => act.includes('car-service-alerts')),
      }));

      const history = (historyRes.AlarmHistoryItems || []).map((h) => ({
        alarmName: h.AlarmName || '',
        timestamp: h.Timestamp?.toISOString() || null,
        summary: h.HistorySummary || '',
      }));

      return {
        sourceStatus: 'OK' as AwsSourceStatus,
        reason: null,
        data: { alarms, history },
      };
    } catch (err: unknown) {
      const e = err as { message?: string; name?: string };
      return {
        sourceStatus: 'DEGRADED' as AwsSourceStatus,
        reason: e?.message || 'Không thể tải CloudWatch Alarms',
        errorCode: e?.name || 'CLOUDWATCH_ALARMS_ERROR',
        data: { alarms: [], history: [] },
      };
    }
  }

  async getMonthlyBudget() {
    const accountId = process.env.AWS_ACCOUNT_ID;
    const budgetName = process.env.AWS_BUDGET_NAME || 'MonthlyCostBudget';

    if (!accountId) {
      return {
        sourceStatus: 'UNCONFIGURED' as AwsSourceStatus,
        reason: 'Chưa cấu hình AWS_ACCOUNT_ID để truy vấn AWS Budgets',
        data: null,
      };
    }

    try {
      const resp = await withAwsTimeout(
        this.getBudgetsClient().send(
          new DescribeBudgetCommand({
            AccountId: accountId,
            BudgetName: budgetName,
          })
        ),
        'AWS Budgets DescribeBudget'
      );

      const budget = resp.Budget;
      const limitUsd = Number(budget?.BudgetLimit?.Amount ?? 45);
      const actualUsd =
        budget?.CalculatedSpend?.ActualSpend?.Amount !== undefined
          ? Number(budget.CalculatedSpend.ActualSpend.Amount)
          : null;
      const forecastedUsd =
        budget?.CalculatedSpend?.ForecastedSpend?.Amount !== undefined
          ? Number(budget.CalculatedSpend.ForecastedSpend.Amount)
          : null;

      const usedPercent =
        actualUsd !== null && limitUsd > 0
          ? Math.round((actualUsd / limitUsd) * 1000) / 10
          : null;

      const alertState =
        usedPercent !== null && usedPercent > 80
          ? 'WARNING_ACTUAL_OVER_80'
          : forecastedUsd !== null && limitUsd > 0 && forecastedUsd > limitUsd
            ? 'WARNING_FORECAST_OVER_100'
            : 'OK';

      return {
        sourceStatus: 'OK' as AwsSourceStatus,
        reason: null,
        data: {
          budgetName,
          limitUsd,
          unit: budget?.BudgetLimit?.Unit || 'USD',
          actualUsd,
          forecastedUsd,
          usedPercent,
          alertState,
          lastUpdatedAt: budget?.LastUpdatedTime?.toISOString() || null,
        },
      };
    } catch (err: unknown) {
      const e = err as { message?: string; name?: string };
      return {
        sourceStatus: 'DEGRADED' as AwsSourceStatus,
        reason: e?.message || 'Không thể truy vấn AWS Budgets',
        errorCode: e?.name || 'AWS_BUDGETS_ERROR',
        data: null,
      };
    }
  }
}

export const awsMonitoringAdapter = new AwsMonitoringAdapter();
