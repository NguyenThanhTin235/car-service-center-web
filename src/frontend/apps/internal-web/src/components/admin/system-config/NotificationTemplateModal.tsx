'use client';

import React, { useMemo, useRef, useState } from 'react';
import Modal from '@/components/shared/Modal';
import {
  ALLOWED_TEMPLATE_VARIABLES,
  NotificationEventConfig,
  NotificationSendTiming,
} from '@/lib/api/system-config.api';

interface NotificationTemplateModalProps {
  event: NotificationEventConfig | null;
  onClose: () => void;
  onSave: (updated: NotificationEventConfig) => void;
}

const SAMPLE_VALUES: Record<string, string> = Object.fromEntries(
  ALLOWED_TEMPLATE_VARIABLES.map((v) => [v.key, v.sample])
);

function interpolatePreview(text: string): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (raw, key: string) => {
    return SAMPLE_VALUES[key] ?? raw;
  });
}

function detectUnknownVars(text: string): string[] {
  const allowed = new Set<string>(ALLOWED_TEMPLATE_VARIABLES.map((v) => v.key));
  const unknown = new Set<string>();
  for (const m of text.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)) {
    if (m[1] && !allowed.has(m[1])) unknown.add(m[1]);
  }
  return Array.from(unknown);
}

export default function NotificationTemplateModal({
  event,
  onClose,
  onSave,
}: NotificationTemplateModalProps) {
  const [draft, setDraft] = useState<NotificationEventConfig | null>(() =>
    event ? structuredClone(event) : null
  );
  const [channelTab, setChannelTab] = useState<'email' | 'inApp'>('email');
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    queueMicrotask(() => setDraft(event ? structuredClone(event) : null));
  }, [event]);

  const unknownVars = useMemo(() => {
    if (!draft) return [];
    const text =
      channelTab === 'email'
        ? `${draft.emailTemplate.subject} ${draft.emailTemplate.body}`
        : `${draft.inAppTemplate.title} ${draft.inAppTemplate.body}`;
    return detectUnknownVars(text);
  }, [draft, channelTab]);

  if (!event || !draft) return null;

  const insertVariable = (varKey: string) => {
    const token = `{{${varKey}}}`;
    const el = bodyRef.current;
    const currentText =
      channelTab === 'email' ? draft.emailTemplate.body : draft.inAppTemplate.body;

    let nextText = `${currentText}${token}`;
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      nextText = currentText.slice(0, start) + token + currentText.slice(end);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      });
    }

    setDraft((prev) => {
      if (!prev) return prev;
      if (channelTab === 'email') {
        return {
          ...prev,
          customOverride: true,
          emailTemplate: { ...prev.emailTemplate, body: nextText },
        };
      }
      return {
        ...prev,
        customOverride: true,
        inAppTemplate: { ...prev.inAppTemplate, body: nextText },
      };
    });
  };

  const handleConfirm = () => {
    const titleVal =
      channelTab === 'email' ? draft.emailTemplate.subject.trim() : draft.inAppTemplate.title.trim();
    const bodyVal =
      channelTab === 'email' ? draft.emailTemplate.body.trim() : draft.inAppTemplate.body.trim();
    if (!titleVal || !bodyVal) return;
    onSave({ ...draft, customOverride: true });
  };

  return (
    <Modal
      isOpen={Boolean(event)}
      onClose={onClose}
      title={`Chỉnh sửa mẫu thông báo: ${draft.label}`}
      size="xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setChannelTab('email')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                channelTab === 'email'
                  ? 'bg-white text-[#0050cd] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mẫu Email Notification
            </button>
            <button
              type="button"
              onClick={() => setChannelTab('inApp')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                channelTab === 'inApp'
                  ? 'bg-white text-[#0050cd] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mẫu In-App Notification
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-600">Thời điểm gửi:</label>
            <select
              value={draft.sendTiming}
              onChange={(e) =>
                setDraft((prev) =>
                  prev ? { ...prev, sendTiming: e.target.value as NotificationSendTiming } : prev
                )
              }
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none focus:border-blue-600"
            >
              <option value="IMMEDIATE">Gửi tức thời</option>
              <option value="DELAY_5M">Trì hoãn 5 phút</option>
              <option value="BEFORE_24H">Nhắc trước 24 giờ</option>
              <option value="BUSINESS_HOURS_ONLY">Chỉ gửi giờ hành chính</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Editor */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {channelTab === 'email' ? 'Tiêu đề Email *' : 'Tiêu đề thông báo In-App *'}
              </label>
              <input
                type="text"
                required
                value={
                  channelTab === 'email'
                    ? draft.emailTemplate.subject
                    : draft.inAppTemplate.title
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => {
                    if (!prev) return prev;
                    return channelTab === 'email'
                      ? {
                          ...prev,
                          customOverride: true,
                          emailTemplate: { ...prev.emailTemplate, subject: val },
                        }
                      : {
                          ...prev,
                          customOverride: true,
                          inAppTemplate: { ...prev.inAppTemplate, title: val },
                        };
                  });
                }}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nội dung thông báo *
              </label>
              <textarea
                ref={bodyRef}
                rows={6}
                required
                value={
                  channelTab === 'email' ? draft.emailTemplate.body : draft.inAppTemplate.body
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => {
                    if (!prev) return prev;
                    return channelTab === 'email'
                      ? {
                          ...prev,
                          customOverride: true,
                          emailTemplate: { ...prev.emailTemplate, body: val },
                        }
                      : {
                          ...prev,
                          customOverride: true,
                          inAppTemplate: { ...prev.inAppTemplate, body: val },
                        };
                  });
                }}
                className="w-full p-3 rounded-xl border border-slate-200 text-xs leading-relaxed focus:border-blue-600 outline-none"
              />
            </div>

            {/* Variable Chips */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-[11px] font-bold text-slate-700">
                Bấm để chèn biến dữ liệu động vào vị trí con trỏ:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ALLOWED_TEMPLATE_VARIABLES.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => insertVariable(v.key)}
                    title={v.label}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-500 hover:text-[#0050cd] text-[11px] font-mono font-semibold text-slate-700 cursor-pointer transition-colors"
                  >
                    {`{{${v.key}}}`}
                  </button>
                ))}
              </div>

              {unknownVars.length > 0 && (
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-semibold">
                  Cảnh báo: Phát hiện biến chưa hỗ trợ:{' '}
                  <span className="font-mono">{unknownVars.map((u) => `{{${u}}}`).join(', ')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Preview */}
          <div className="lg:col-span-5 bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800">
                Xem trước nội dung thực tế
              </span>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0050cd] text-[10px] font-bold">
                {channelTab === 'email' ? 'Email' : 'In-App'}
              </span>
            </div>

            {channelTab === 'email' ? (
              draft.eventKey === 'AUTH_OTP_REGISTER' || draft.eventKey === 'AUTH_OTP_RESET_PASSWORD' ? (
                <div
                  data-testid="notification-template-preview"
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs"
                >
                  <div className="px-4 py-4 bg-[#0050cd] text-white text-center">
                    <p className="text-sm font-extrabold tracking-tight">AutoCare Pro</p>
                    <p className="text-[11px] text-blue-100 mt-0.5">Hệ thống Dịch vụ Ô tô Thông minh</p>
                  </div>
                  <div className="p-4 space-y-3">
                    <p className="text-xs font-extrabold text-slate-900">
                      {interpolatePreview(draft.inAppTemplate.title)}
                    </p>
                    <p className="text-[11px] text-slate-600 whitespace-pre-line leading-relaxed">
                      {interpolatePreview(draft.emailTemplate.body)}
                    </p>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Mã xác thực của bạn là
                      </p>
                      <div className="flex items-center justify-center gap-1">
                        {String(SAMPLE_VALUES.otpCode || '862355')
                          .slice(0, 6)
                          .split('')
                          .map((digit, i) => (
                            <span
                              key={i}
                              className="w-7 h-8 rounded-md bg-white border border-[#0050cd] text-[#0050cd] font-mono font-bold text-sm inline-flex items-center justify-center"
                            >
                              {digit}
                            </span>
                          ))}
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-center text-[10px] text-slate-400">
                    Email này được gửi tự động từ hệ thống AutoCare Pro.
                  </div>
                </div>
              ) : (
                <div
                  data-testid="notification-template-preview"
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs"
                >
                  <div className="px-4 py-3 bg-gradient-to-r from-[#0050cd] to-[#003387] text-white flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold tracking-wide uppercase">CAR SERVICE CENTER</p>
                      <p className="text-[9px] text-blue-100 uppercase">
                        HỆ THỐNG DỊCH VỤ &amp; CHĂM SÓC Ô TÔ CHUYÊN NGHIỆP
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[9px] font-bold uppercase shrink-0">
                      {draft.audience === 'INTERNAL' ? 'NỘI BỘ' : 'THÔNG BÁO'}
                    </span>
                  </div>
                  <div className="p-4 space-y-3">
                    <p className="text-xs font-extrabold text-slate-900">
                      {interpolatePreview(draft.emailTemplate.subject)}
                    </p>
                    <p className="text-[11px] text-slate-600 whitespace-pre-line leading-relaxed">
                      {interpolatePreview(draft.emailTemplate.body)}
                    </p>
                    {(draft.eventKey.startsWith('BOOKING_') ||
                      draft.eventKey === 'QUOTE_PENDING_APPROVAL' ||
                      draft.eventKey === 'PAYMENT_SUCCESS' ||
                      draft.eventKey === 'VEHICLE_READY_HANDOVER') && (
                      <div className="rounded-lg bg-slate-50 border border-blue-200 p-2.5 grid grid-cols-2 gap-2 text-[11px]">
                        {draft.eventKey.startsWith('BOOKING_') ? (
                          <>
                            <div className="border-r border-blue-100 pr-2">
                              <p className="text-[9px] font-bold text-slate-500 uppercase">GIỜ &amp; NGÀY HẸN</p>
                              <p className="font-mono font-extrabold text-[#0050cd]">
                                {SAMPLE_VALUES.appointmentTime}
                              </p>
                              <p className="text-[10px] text-slate-700">{SAMPLE_VALUES.appointmentDate}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-slate-500 uppercase">THÔNG TIN PHƯƠNG TIỆN</p>
                              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded border border-slate-300 bg-white font-mono text-[10px] font-bold text-slate-900">
                                {SAMPLE_VALUES.licensePlate}
                              </span>
                              <p className="text-[10px] text-slate-600 mt-0.5">Toyota Camry 2.5Q</p>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="border-r border-blue-100 pr-2">
                              <p className="text-[9px] font-bold text-slate-500 uppercase">MÃ LỆNH / XE</p>
                              <p className="font-mono font-bold text-slate-900">{SAMPLE_VALUES.workOrderCode}</p>
                              <p className="text-[10px] text-slate-600">{SAMPLE_VALUES.licensePlate}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-slate-500 uppercase">GIÁ TRỊ</p>
                              <p className="font-mono font-extrabold text-[#0050cd]">{SAMPLE_VALUES.totalAmount}</p>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[10px] text-slate-600">
                      Hotline trực 24/7: <strong className="text-[#0050cd]">{SAMPLE_VALUES.workshopHotline}</strong>
                    </div>
                  </div>
                  <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-center text-[10px] text-slate-400">
                    Email thông báo tự động từ hệ thống quản lý xưởng Car Service Center.
                  </div>
                </div>
              )
            ) : (
              <div
                data-testid="notification-template-preview"
                className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0050cd] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    notifications_active
                  </span>
                </div>
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-extrabold text-slate-900">
                    {interpolatePreview(draft.inAppTemplate.title)}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {interpolatePreview(draft.inAppTemplate.body)}
                  </p>
                  <p className="text-[10px] text-slate-400">Vừa xong · AutoCare Pro</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="h-9 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            Lưu mẫu thông báo
          </button>
        </div>
      </div>
    </Modal>
  );
}
