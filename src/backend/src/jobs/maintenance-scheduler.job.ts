import cron from 'node-cron';
import {
  MaintenanceRuntimeStatus,
  systemConfigService,
} from '../services/system-config.service';
import { getIO } from '../socket';

let lastObservedStatus: MaintenanceRuntimeStatus | null = null;

export const runMaintenanceSchedulerTick = async (now = new Date()) => {
  try {
    const runtime = await systemConfigService.getMaintenanceRuntime(now);

    if (lastObservedStatus !== runtime.status) {
      lastObservedStatus = runtime.status;
      const io = typeof getIO === 'function' ? getIO() : null;
      if (io) {
        io.to('portal:internal').emit('system:maintenance_state', runtime);
        io.to('portal:customer').emit('system:maintenance_state', runtime);
      }
    }

    return runtime;
  } catch (error) {
    console.error('[MaintenanceScheduler] Tick error:', error);
    return null;
  }
};

export const resetMaintenanceSchedulerObserver = () => {
  lastObservedStatus = null;
};

export const startMaintenanceSchedulerJob = () => {
  cron.schedule('*/30 * * * * *', () => {
    void runMaintenanceSchedulerTick();
  });
  console.log('🛠️ Maintenance Scheduler Job scheduled (every 30s).');
};
