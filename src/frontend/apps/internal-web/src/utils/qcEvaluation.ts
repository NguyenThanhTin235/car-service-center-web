export type QcEvaluationItemState = {
  itemName: string;
  result: 'PASS' | 'FAIL' | null;
  notes: string;
  reworkDescription: string;
};

export type QcEvaluationFormMap = Record<number, Record<number, QcEvaluationItemState>>;

export type QcServiceFormInput = {
  id: number;
  template: {
    items: Array<{ id: number; name: string }>;
  };
  latestQc?: {
    overallResult: 'PASS' | 'FAIL';
    items: Array<{
      templateItemId: number | null;
      itemName: string;
      result: 'PASS' | 'FAIL';
      notes?: string | null;
      reworkDescription?: string | null;
    }>;
  } | null;
};

function cleanQcText(value?: string | null): string {
  return value ? value.split(/\s*\(Sửa lại:/i)[0].trim() : '';
}

export function buildInitialQcEvaluationForms(services: QcServiceFormInput[]): QcEvaluationFormMap {
  const forms: QcEvaluationFormMap = {};

  services.forEach((service) => {
    forms[service.id] = {};
    service.template.items.forEach((item) => {
      const existingItem = service.latestQc?.items.find(
        (qcItem) => qcItem.templateItemId != null && qcItem.templateItemId === item.id,
      ) ?? service.latestQc?.items.find(
        (qcItem) => qcItem.itemName.trim().toLowerCase() === item.name.trim().toLowerCase(),
      );
      forms[service.id][item.id] = {
        itemName: item.name,
        result: existingItem?.result ?? (service.latestQc?.overallResult === 'PASS' ? 'PASS' : null),
        notes: cleanQcText(existingItem?.notes),
        reworkDescription: cleanQcText(existingItem?.reworkDescription),
      };
    });
  });

  return forms;
}
