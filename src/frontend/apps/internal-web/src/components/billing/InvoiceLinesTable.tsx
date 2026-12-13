'use client';

import React, { useMemo } from 'react';
import { InvoiceLine } from '@/lib/api/invoice.api';

interface Props {
  lines: InvoiceLine[];
  pageSize?: number;
}

const isIncludedInPackageLine = (line: {
  lineType: string;
  unitPrice: number;
  description: string;
}) =>
  line.lineType !== 'PACKAGE' &&
  Number(line.unitPrice) === 0 &&
  line.description.includes('Đã bao gồm');

export default function InvoiceLinesTable({ lines }: Props) {
  const formatMoney = (val: number) => (Number(val) || 0).toLocaleString('vi-VN') + ' đ';

  const groupedServices = useMemo(() => {
    const groups: Array<{ serviceName: string; lines: InvoiceLine[]; subtotal: number }> = [];
    const indexByName = new Map<string, number>();

    for (const line of lines) {
      const groupName = line.serviceName?.trim() || 'Hạng mục chung';
      const existingIdx = indexByName.get(groupName);
      if (existingIdx === undefined) {
        indexByName.set(groupName, groups.length);
        groups.push({
          serviceName: groupName,
          lines: [line],
          subtotal: Number(line.amount) || 0,
        });
      } else {
        groups[existingIdx].lines.push(line);
        groups[existingIdx].subtotal += Number(line.amount) || 0;
      }
    }

    return groups;
  }, [lines]);

  const renderTypeBadge = (type: string) => {
    switch (type) {
      case 'LABOUR':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80 whitespace-nowrap">
            Nhân công
          </span>
        );
      case 'PART':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
            Phụ tùng
          </span>
        );
      case 'MATERIAL':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200/80 whitespace-nowrap">
            Vật tư
          </span>
        );
      case 'PACKAGE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200/80 whitespace-nowrap">
            Trọn gói
          </span>
        );
      case 'FEE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200/80 whitespace-nowrap">
            Phụ phí
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
            {type}
          </span>
        );
    }
  };

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden">
      {/* Desktop & Tablet Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200/80">
            <tr>
              <th className="py-3 px-3 w-16 text-center whitespace-nowrap">STT</th>
              <th className="py-3 px-4 min-w-[240px]">Nội dung hạng mục</th>
              <th className="py-3 px-3 w-32 text-center whitespace-nowrap">Phân loại</th>
              <th className="py-3 px-3 w-24 text-center whitespace-nowrap">Số lượng</th>
              <th className="py-3 px-4 w-36 text-right whitespace-nowrap">Đơn giá</th>
              <th className="py-3 px-4 w-40 text-right whitespace-nowrap">Thành tiền</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {groupedServices.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  Chưa có dòng chi phí nào.
                </td>
              </tr>
            ) : (
              groupedServices.map((group, groupIdx) => (
                <React.Fragment key={`${group.serviceName}-${groupIdx}`}>
                  {/* Service Group Header */}
                  <tr className="bg-[#edf4fe]/80 border-y border-blue-200/80">
                    <td colSpan={6} className="py-3 px-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[#0050cd] font-bold text-xs sm:text-sm min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#0050cd] flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[16px]">build</span>
                          </span>
                          <span className="break-words">
                            Dịch vụ {groupIdx + 1}: {group.serviceName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                          <span className="text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full tabular-nums">
                            {group.lines.length} hạng mục
                          </span>
                          <span className="text-sm font-bold font-mono tabular-nums text-[#0050cd]">
                            {formatMoney(group.subtotal)}
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>

                  {/* Breakdown Lines */}
                  {group.lines.map((line, lineIdx) => {
                    const included = isIncludedInPackageLine(line);
                    return (
                      <tr
                        key={line.id || `${groupIdx}-${lineIdx}`}
                        className={`hover:bg-slate-50/70 transition-colors ${
                          included ? 'bg-slate-50/40' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 text-center text-slate-500 font-mono tabular-nums whitespace-nowrap">
                          {groupIdx + 1}.{lineIdx + 1}
                        </td>
                        <td className="py-2.5 px-4">
                          <div
                            className={`leading-snug flex flex-wrap items-center gap-1.5 ${
                              included ? 'font-medium text-slate-700' : 'font-bold text-slate-900'
                            }`}
                          >
                            <span>{line.description}</span>
                            {included && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200/80 text-[10px] font-semibold whitespace-nowrap">
                                Trong gói
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          {renderTypeBadge(line.lineType)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-slate-800 whitespace-nowrap">
                          {line.quantity}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-600 font-mono tabular-nums whitespace-nowrap">
                          {formatMoney(line.unitPrice)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-extrabold text-slate-900 whitespace-nowrap">
                          {formatMoney(line.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List (< md) */}
      <div className="md:hidden divide-y divide-slate-200 text-xs">
        {groupedServices.length === 0 ? (
          <div className="py-8 text-center text-slate-500">Chưa có dòng chi phí nào.</div>
        ) : (
          groupedServices.map((group, groupIdx) => (
            <div key={`${group.serviceName}-${groupIdx}`}>
              <div className="bg-[#edf4fe]/80 px-3.5 py-2.5 border-b border-blue-200/80 flex items-center justify-between gap-2">
                <span className="font-bold text-[#0050cd] truncate">
                  Dịch vụ {groupIdx + 1}: {group.serviceName}
                </span>
                <span className="font-mono font-bold text-[#0050cd] shrink-0 tabular-nums">
                  {formatMoney(group.subtotal)}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {group.lines.map((line, lineIdx) => {
                  const included = isIncludedInPackageLine(line);
                  return (
                    <div key={line.id || `${groupIdx}-${lineIdx}`} className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono tabular-nums text-[11px] text-slate-500 mr-1.5">
                            {groupIdx + 1}.{lineIdx + 1}
                          </span>
                          <span className={`${included ? 'font-medium text-slate-700' : 'font-bold text-slate-900'} leading-snug`}>
                            {line.description}
                          </span>
                          {included && (
                            <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200/80 text-[10px] font-semibold">
                              Trong gói
                            </span>
                          )}
                        </div>
                        <div className="shrink-0">{renderTypeBadge(line.lineType)}</div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-100 font-mono tabular-nums">
                        <span>
                          SL: <strong className="text-slate-800">{line.quantity}</strong> × {formatMoney(line.unitPrice)}
                        </span>
                        <span className="font-extrabold text-slate-900 text-xs">{formatMoney(line.amount)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
