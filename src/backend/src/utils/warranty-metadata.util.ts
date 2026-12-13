import type { Prisma, PrismaClient } from '@prisma/client';

export interface ParsedWarrantyNotesMetadata {
  parentWoRef: string | null;
  warrantyItemKeys: string[];
  symptoms: string | null;
  appointmentId: number | null;
}

export interface WarrantySelectedItemSummary {
  key: string;
  type: 'SERVICE' | 'PART';
  id: number;
  name: string;
  woServiceId?: number;
  serviceId?: number | null;
  serviceName?: string;
  workOrderId?: number;
  woNumber?: string;
}

export interface WarrantyContext {
  isWarranty: boolean;
  parentWorkOrderId: number | null;
  parentWoNumber: string | null;
  warrantyItemKeys: string[];
  selectedItems: WarrantySelectedItemSummary[];
  symptoms: string | null;
}

/**
 * Chuẩn hóa khóa hạng mục bảo hành (SERVICE-12, PART-45 hoặc ID số)
 */
export function normalizeWarrantyItemKey(raw: string | number): string {
  return String(raw).trim().toUpperCase();
}

/**
 * Tách key thành { type, id } nếu đúng định dạng SERVICE-12 / PART-45, hoặc bare number
 */
export function parseWarrantyItemKey(raw: string | number): {
  type: 'SERVICE' | 'PART' | null;
  id: number | null;
  rawKey: string;
} {
  const str = String(raw).trim();
  const composite = str.match(/^(SERVICE|PART)-(\d+)$/i);
  if (composite) {
    return {
      type: composite[1].toUpperCase() as 'SERVICE' | 'PART',
      id: Number(composite[2]),
      rawKey: `${composite[1].toUpperCase()}-${composite[2]}`,
    };
  }
  if (/^\d+$/.test(str)) {
    return { type: null, id: Number(str), rawKey: str };
  }
  return { type: null, id: null, rawKey: str };
}

/**
 * Trích xuất metadata bảo hành từ chuỗi notes của Appointment / IntakeRecord
 */
export function parseWarrantyMetadataFromNotes(
  notes?: string | null
): ParsedWarrantyNotesMetadata {
  if (!notes) {
    return {
      parentWoRef: null,
      warrantyItemKeys: [],
      symptoms: null,
      appointmentId: null,
    };
  }

  let parentWoRef: string | null = null;
  const matchWo = notes.match(/Phiếu dịch vụ gốc:\s*#?([A-Za-z0-9\-_]+)/i);
  if (matchWo && matchWo[1]) {
    parentWoRef = matchWo[1].trim();
  }

  const warrantyItemKeys: string[] = [];
  const seenKeys = new Set<string>();
  const itemMatches = notes.matchAll(/Hạng mục bảo hành yêu cầu:\s*([^\r\n]+)/gi);
  for (const m of itemMatches) {
    const tokens = m[1]
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    for (const token of tokens) {
      const normalized = normalizeWarrantyItemKey(token);
      if (!seenKeys.has(normalized)) {
        seenKeys.add(normalized);
        warrantyItemKeys.push(normalized);
      }
    }
  }

  let symptoms: string | null = null;
  const matchActual = notes.match(/Hiện tượng sự cố thực tế:\s*([^\r\n]+)/i);
  const matchBase = notes.match(/Hiện tượng sự cố:\s*([^\r\n]+)/i);
  if (matchActual && matchActual[1]?.trim()) {
    symptoms = matchActual[1].trim();
  } else if (matchBase && matchBase[1]?.trim()) {
    symptoms = matchBase[1].trim();
  }

  let appointmentId: number | null = null;
  const matchApt = notes.match(/\[TIẾP NHẬN BẢO HÀNH TỪ LỊCH HẸN #(\d+)\]/i);
  if (matchApt && matchApt[1]) {
    const parsedApt = Number(matchApt[1]);
    if (Number.isInteger(parsedApt) && parsedApt > 0) {
      appointmentId = parsedApt;
    }
  }

  return {
    parentWoRef,
    warrantyItemKeys,
    symptoms,
    appointmentId,
  };
}

interface WarrantyWoServiceRecord {
  id: number;
  name: string;
  service_id?: number | null;
  work_order_id?: number;
  work_order?: { id: number; wo_number: string };
}

interface WarrantyJobPartRecord {
  id: number;
  item_id: number;
  item?: {
    sku?: string | null;
    part_category?: { name: string } | null;
  } | null;
  job?: {
    wo_service_id?: number;
    wo_service?: {
      id: number;
      name: string;
      service_id?: number | null;
      work_order_id?: number;
      work_order?: { id: number; wo_number: string };
    };
  };
}

type WarrantyPrismaLikeClient = PrismaClient | Prisma.TransactionClient;

function buildSelectedItemsForKeys(
  keys: string[],
  woServiceById: Map<number, WarrantyWoServiceRecord>,
  jobPartById: Map<number, WarrantyJobPartRecord>
): WarrantySelectedItemSummary[] {
  const result: WarrantySelectedItemSummary[] = [];
  const addedKeys = new Set<string>();

  for (const rawKey of keys) {
    const parsed = parseWarrantyItemKey(rawKey);
    if (!parsed.id) continue;

    if (parsed.type === 'SERVICE' || parsed.type === null) {
      const svc = woServiceById.get(parsed.id);
      if (svc) {
        const key = `SERVICE-${svc.id}`;
        if (!addedKeys.has(key)) {
          addedKeys.add(key);
          result.push({
            key,
            type: 'SERVICE',
            id: svc.id,
            name: svc.name,
            woServiceId: svc.id,
            serviceId: svc.service_id ?? null,
            serviceName: svc.name,
            workOrderId: svc.work_order_id ?? svc.work_order?.id,
            woNumber: svc.work_order?.wo_number,
          });
        }
        if (parsed.type === 'SERVICE') continue;
      }
    }

    if (parsed.type === 'PART' || parsed.type === null) {
      const part = jobPartById.get(parsed.id);
      if (part) {
        const key = `PART-${part.id}`;
        if (!addedKeys.has(key)) {
          addedKeys.add(key);
          const partName =
            part.item?.part_category?.name || part.item?.sku || `Phụ tùng #${part.item_id}`;
          result.push({
            key,
            type: 'PART',
            id: part.id,
            name: partName,
            woServiceId: part.job?.wo_service_id ?? part.job?.wo_service?.id,
            serviceId: part.job?.wo_service?.service_id ?? null,
            serviceName: part.job?.wo_service?.name,
            workOrderId:
              part.job?.wo_service?.work_order_id ?? part.job?.wo_service?.work_order?.id,
            woNumber: part.job?.wo_service?.work_order?.wo_number,
          });
        }
      }
    }
  }

  return result;
}

/**
 * Làm giàu danh sách Appointment hoặc IntakeRecord với trường `warranty_context`
 * (truy vấn batch tối đa 3 query để tránh N+1, an toàn với mock Prisma ở unit test).
 */
export async function attachWarrantyContextToRecords<T extends Record<string, unknown>>(
  client: WarrantyPrismaLikeClient,
  records: T[],
  isWarrantyPredicate: (rec: T) => boolean
): Promise<Array<T & { warranty_context?: WarrantyContext }>> {
  if (!records || records.length === 0) return records;

  const parsedMap = new Map<T, ParsedWarrantyNotesMetadata>();
  const serviceIds = new Set<number>();
  const partIds = new Set<number>();
  const woNumbers = new Set<string>();
  const woIds = new Set<number>();

  let hasWarranty = false;
  for (const rec of records) {
    if (!isWarrantyPredicate(rec)) continue;
    hasWarranty = true;
    const meta = parseWarrantyMetadataFromNotes(typeof rec.notes === 'string' ? rec.notes : null);
    parsedMap.set(rec, meta);

    if (meta.parentWoRef) {
      if (/^\d+$/.test(meta.parentWoRef)) {
        woIds.add(Number(meta.parentWoRef));
      } else {
        woNumbers.add(meta.parentWoRef);
      }
    }

    for (const k of meta.warrantyItemKeys) {
      const parsed = parseWarrantyItemKey(k);
      if (!parsed.id) continue;
      if (parsed.type === 'SERVICE') serviceIds.add(parsed.id);
      else if (parsed.type === 'PART') partIds.add(parsed.id);
      else {
        serviceIds.add(parsed.id);
        partIds.add(parsed.id);
      }
    }
  }

  if (!hasWarranty) return records;

  const woServiceById = new Map<number, WarrantyWoServiceRecord>();
  const jobPartById = new Map<number, WarrantyJobPartRecord>();
  const workOrderById = new Map<number, { id: number; wo_number: string }>();
  const workOrderByNumber = new Map<string, { id: number; wo_number: string }>();

  try {
    if (serviceIds.size > 0 && client?.woService?.findMany) {
      const svcs = await client.woService.findMany({
        where: { id: { in: Array.from(serviceIds) } },
        select: {
          id: true,
          name: true,
          service_id: true,
          work_order_id: true,
          work_order: { select: { id: true, wo_number: true } },
        },
      });
      for (const s of svcs || []) {
        woServiceById.set(s.id, s);
        if (s.work_order) {
          workOrderById.set(s.work_order.id, s.work_order);
          workOrderByNumber.set(s.work_order.wo_number, s.work_order);
        }
      }
    }

    if (partIds.size > 0 && client?.jobPart?.findMany) {
      const parts = await client.jobPart.findMany({
        where: { id: { in: Array.from(partIds) } },
        select: {
          id: true,
          item_id: true,
          item: {
            select: {
              sku: true,
              part_category: { select: { name: true } },
            },
          },
          job: {
            select: {
              wo_service_id: true,
              wo_service: {
                select: {
                  id: true,
                  name: true,
                  service_id: true,
                  work_order_id: true,
                  work_order: { select: { id: true, wo_number: true } },
                },
              },
            },
          },
        },
      });
      for (const p of parts || []) {
        jobPartById.set(p.id, p);
        const wo = p.job?.wo_service?.work_order;
        if (wo) {
          workOrderById.set(wo.id, wo);
          workOrderByNumber.set(wo.wo_number, wo);
        }
      }
    }

    const missingWoIds = Array.from(woIds).filter((id) => !workOrderById.has(id));
    const missingWoNumbers = Array.from(woNumbers).filter((num) => !workOrderByNumber.has(num));
    if ((missingWoIds.length > 0 || missingWoNumbers.length > 0) && client?.workOrder?.findMany) {
      const orClauses: Array<{ id?: { in: number[] }; wo_number?: { in: string[] } }> = [];
      if (missingWoIds.length > 0) orClauses.push({ id: { in: missingWoIds } });
      if (missingWoNumbers.length > 0) orClauses.push({ wo_number: { in: missingWoNumbers } });
      const wos = await client.workOrder.findMany({
        where: { OR: orClauses },
        select: { id: true, wo_number: true },
      });
      for (const wo of wos || []) {
        workOrderById.set(wo.id, wo);
        workOrderByNumber.set(wo.wo_number, wo);
      }
    }
  } catch (err) {
    console.warn('[warranty-metadata] Failed to resolve batch warranty context:', err);
  }

  return records.map((rec) => {
    const meta = parsedMap.get(rec);
    if (!meta) return rec;

    const selectedItems = buildSelectedItemsForKeys(
      meta.warrantyItemKeys,
      woServiceById,
      jobPartById
    );

    let resolvedWo: { id: number; wo_number: string } | undefined;
    if (meta.parentWoRef) {
      resolvedWo = /^\d+$/.test(meta.parentWoRef)
        ? workOrderById.get(Number(meta.parentWoRef))
        : workOrderByNumber.get(meta.parentWoRef);
    }

    if (!resolvedWo) {
      const itemWithWo = selectedItems.find((item) => item.workOrderId && item.woNumber);
      if (itemWithWo?.workOrderId && itemWithWo?.woNumber) {
        resolvedWo = { id: itemWithWo.workOrderId, wo_number: itemWithWo.woNumber };
      }
    }

    const fallbackParentWoId =
      resolvedWo?.id ??
      (meta.parentWoRef && /^\d+$/.test(meta.parentWoRef) ? Number(meta.parentWoRef) : null);
    const fallbackParentWoNumber =
      resolvedWo?.wo_number ??
      (meta.parentWoRef && !/^\d+$/.test(meta.parentWoRef) ? meta.parentWoRef : null);

    return {
      ...rec,
      symptoms_description: rec.symptoms_description ?? meta.symptoms,
      warranty_context: {
        isWarranty: true,
        parentWorkOrderId: fallbackParentWoId,
        parentWoNumber: fallbackParentWoNumber,
        warrantyItemKeys: meta.warrantyItemKeys,
        selectedItems,
        symptoms: meta.symptoms,
      },
    };
  });
}
