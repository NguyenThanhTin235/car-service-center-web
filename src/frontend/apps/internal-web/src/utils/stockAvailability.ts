export function getInventoryItemAvailable(
  item?: {
    onHand?: number;
    reserved?: number;
    available?: number;
  } | null
): number {
  if (!item) return 0;
  if (item.available !== undefined) return Math.max(0, Number(item.available));
  return Math.max(0, Number(item.onHand ?? 0) - Number(item.reserved ?? 0));
}

export function getPartEffectiveAvailable(part: {
  status?: string;
  planned_quantity?: number | string;
  item?: { on_hand?: number; reserved?: number; available?: number } | null;
}): {
  onHand: number;
  reserved: number;
  available: number;
  effectiveAvailable: number;
  isShortage: boolean;
} {
  const onHand = Number(part.item?.on_hand ?? 0);
  const reserved = Number(part.item?.reserved ?? 0);
  const available =
    part.item?.available !== undefined
      ? Math.max(0, Number(part.item.available))
      : Math.max(0, onHand - reserved);
  const planned = Number(part.planned_quantity) || 0;

  if (part.status === 'ISSUED' || part.status === 'USED' || part.status === 'RETURNED') {
    return { onHand, reserved, available, effectiveAvailable: onHand, isShortage: false };
  }

  // Nếu dòng phụ tùng này đã ở trạng thái RESERVED, phần giữ chỗ của chính nó không bị tính là thiếu
  const effectiveAvailable =
    part.status === 'RESERVED'
      ? Math.min(onHand, available + planned)
      : available;

  return {
    onHand,
    reserved,
    available,
    effectiveAvailable,
    isShortage: effectiveAvailable <= 0 || effectiveAvailable < planned,
  };
}
