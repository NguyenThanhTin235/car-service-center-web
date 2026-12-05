export type StockMovementForReport = {
  movementType: string;
  quantity: number | string;
  unitCost: number | string;
};

export type StockMovementTotals = {
  issuedQuantity: number;
  returnedQuantity: number;
  netIssuedQuantity: number;
  issuedCost: number;
  returnedCost: number;
  netIssuedCost: number;
};

export function calculateStockMovementTotals(movements: StockMovementForReport[]): StockMovementTotals {
  const totals = movements.reduce(
    (result, movement) => {
      const quantity = Math.abs(Number(movement.quantity) || 0);
      const cost = quantity * (Number(movement.unitCost) || 0);
      if (movement.movementType === 'ISSUE') {
        result.issuedQuantity += quantity;
        result.issuedCost += cost;
      } else if (movement.movementType === 'RETURN') {
        result.returnedQuantity += quantity;
        result.returnedCost += cost;
      }
      return result;
    },
    { issuedQuantity: 0, returnedQuantity: 0, issuedCost: 0, returnedCost: 0 }
  );

  return {
    ...totals,
    netIssuedQuantity: totals.issuedQuantity - totals.returnedQuantity,
    netIssuedCost: totals.issuedCost - totals.returnedCost,
  };
}

export type LabourAllocationInput = {
  employeeId: number | null;
  estimatedHours: number | string | null;
};

export function allocateActualHours(
  actualHours: number | string | null,
  labourRows: LabourAllocationInput[]
): Array<{ employeeId: number; actualHours: number; allocationMethod: 'estimated_weight' | 'equal_split' }> {
  const totalHours = Number(actualHours);
  if (!Number.isFinite(totalHours) || totalHours < 0) return [];

  const byEmployee = new Map<number, number>();
  for (const row of labourRows) {
    if (row.employeeId === null) continue;
    const weight = Number(row.estimatedHours);
    byEmployee.set(row.employeeId, (byEmployee.get(row.employeeId) || 0) + (Number.isFinite(weight) && weight > 0 ? weight : 0));
  }
  if (byEmployee.size === 0) return [];

  const totalWeight = Array.from(byEmployee.values()).reduce((sum, value) => sum + value, 0);
  const allocationMethod = totalWeight > 0 ? 'estimated_weight' : 'equal_split';
  const count = byEmployee.size;
  return Array.from(byEmployee, ([employeeId, weight]) => ({
    employeeId,
    actualHours: totalWeight > 0 ? (totalHours * weight) / totalWeight : totalHours / count,
    allocationMethod,
  }));
}

export function calculateRate(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) return null;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

export type WarrantyJobAttributionInput = { id: number; originalJobId: number | null };
export type OriginalJobLaboursInput = {
  id: number;
  labours: Array<{ employeeId: number | null; employeeName: string | null }>;
};

export function summarizeCycleTime(rows: Array<{ createdAt: Date; releasedAt: Date | null; closedAt: Date | null }>) {
  const validSamples = rows.flatMap((row) => {
    const endAt = row.releasedAt ?? row.closedAt;
    if (!endAt) return [];
    const hours = (endAt.getTime() - row.createdAt.getTime()) / 3_600_000;
    return hours >= 0 ? [hours] : [];
  });
  return {
    cycleTimeHours: validSamples.length
      ? Number((validSamples.reduce((sum, hours) => sum + hours, 0) / validSamples.length).toFixed(2))
      : null,
    measuredCount: validSamples.length,
    totalCompletedCount: rows.length,
  };
}

export function attributeWarrantyJobs(
  warrantyJobs: WarrantyJobAttributionInput[],
  originalJobs: OriginalJobLaboursInput[]
): { technicians: Array<{ technicianId: number; technicianName: string; warrantyJobCount: number }>; unattributedCount: number } {
  const originals = new Map(originalJobs.map((job) => [job.id, job]));
  const technicianCounts = new Map<number, { technicianId: number; technicianName: string; warrantyJobIds: Set<number> }>();
  let unattributedCount = 0;

  for (const job of warrantyJobs) {
    const original = job.originalJobId === null ? undefined : originals.get(job.originalJobId);
    const assigned = new Map<number, string>();
    for (const labour of original?.labours ?? []) {
      if (labour.employeeId !== null) assigned.set(labour.employeeId, labour.employeeName ?? `KTV #${labour.employeeId}`);
    }
    if (assigned.size === 0) {
      unattributedCount += 1;
      continue;
    }
    for (const [technicianId, technicianName] of assigned) {
      const row = technicianCounts.get(technicianId) ?? { technicianId, technicianName, warrantyJobIds: new Set<number>() };
      row.warrantyJobIds.add(job.id);
      technicianCounts.set(technicianId, row);
    }
  }

  return {
    technicians: Array.from(technicianCounts.values()).map(({ technicianId, technicianName, warrantyJobIds }) => ({
      technicianId,
      technicianName,
      warrantyJobCount: warrantyJobIds.size,
    })),
    unattributedCount,
  };
}
