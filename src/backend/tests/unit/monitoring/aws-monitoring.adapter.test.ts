import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AwsMonitoringAdapter } from '../../../src/monitoring/aws/aws-monitoring.adapter';

describe('AwsMonitoringAdapter', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.AWS_EC2_INSTANCE_ID;
    delete process.env.AWS_RDS_INSTANCE_ID;
    delete process.env.AWS_ACCOUNT_ID;
    delete process.env.AWS_EXECUTION_ENV;
    delete process.env.AWS_ENABLE_MONITORING;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('returns UNCONFIGURED (never fake numbers) when AWS resource IDs are not set', async () => {
    const adapter = new AwsMonitoringAdapter();

    const metrics = await adapter.getInfraMetrics('1h');
    expect(metrics.sourceStatus).toBe('UNCONFIGURED');
    expect(metrics.data).toBeNull();

    const budget = await adapter.getMonthlyBudget();
    expect(budget.sourceStatus).toBe('UNCONFIGURED');
    expect(budget.data).toBeNull();

    const logs = await adapter.queryLogs({ groupKey: 'prod-app' });
    expect(logs.sourceStatus).toBe('UNCONFIGURED');
    expect(logs.data.events).toEqual([]);
  });

  it('rejects any Log Group key outside the hardcoded whitelist', async () => {
    const adapter = new AwsMonitoringAdapter();
    await expect(
      adapter.queryLogs({ groupKey: 'arbitrary-group' as any })
    ).rejects.toThrow('Log Group không nằm trong danh sách cho phép');
  });
});
