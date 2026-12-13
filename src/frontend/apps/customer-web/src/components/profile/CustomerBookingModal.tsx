'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SharedBookingCalendarGrid,
  SharedBookingServiceCard,
  SharedBookingTimeSlotsSection,
  SharedBookingVehicleCard,
  SharedCheckIcon,
  useBookingSlots,
} from '@car-service-center/ui';
import api from '@/lib/axios';
import { useAppDispatch } from '@/store';
import { Vehicle, fetchVehicles } from '@/store/slices/vehicleSlice';
import { Appointment, createAppointment, fetchAppointments } from '@/store/slices/appointmentSlice';
import warrantyApi, { WarrantyItem, getWarrantyCompositeKey } from '@/lib/api/warranty.api';
import {
  BookingScheduleConfig,
  DEFAULT_BOOKING_CONFIG,
  fetchPublicBookingConfig,
  findFirstValidSlotForDate,
  findNearestAvailableDateForVehicle,
  findNextOpenBookingDate,
  formatDisplayDateVi,
  formatLocalDateKey,
  hasVehicleAppointmentOnDate as hasVehicleAppointmentInList,
  isDateClosedForBooking,
} from '@/lib/api/booking-config.api';

interface PublicBookingService {
  id: number;
  name: string;
  description?: string | null;
  category?: { id: number; name: string } | null;
}

const getServiceIcon = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes('bảo dưỡng') || lower.includes('định kỳ')) return 'verified';
  if (lower.includes('phanh') || lower.includes('thắng')) return 'directions_car';
  if (lower.includes('dầu') || lower.includes('nhớt')) return 'oil_barrel';
  if (lower.includes('điều hòa') || lower.includes('lạnh') || lower.includes('gas')) return 'ac_unit';
  if (lower.includes('buồng đốt') || lower.includes('kim phun') || lower.includes('vệ sinh')) return 'cleaning_services';
  if (lower.includes('lốp') || lower.includes('bánh')) return 'tire_repair';
  return 'build_circle';
};

const CheckIcon = SharedCheckIcon;

function resolveInitialVehicleDate(
  initialDate: Date,
  initialIsWarranty: boolean,
  initialVehicleId: number | null | undefined,
  activeVehicles: Vehicle[],
  appointments: Appointment[]
): { date: Date; notice: string | null } {
  const baseOpen = findNextOpenBookingDate(new Date(initialDate), DEFAULT_BOOKING_CONFIG);
  const hasInitialCar =
    initialIsWarranty &&
    Boolean(initialVehicleId) &&
    activeVehicles.some((v) => v.id === initialVehicleId);
  if (!hasInitialCar || !initialVehicleId) {
    return { date: baseOpen, notice: null };
  }
  const baseKey = formatLocalDateKey(baseOpen);
  const conflicted = hasVehicleAppointmentInList(appointments, initialVehicleId, baseKey);
  const resolved =
    findNearestAvailableDateForVehicle({
      fromDate: baseOpen,
      vehicleId: initialVehicleId,
      config: DEFAULT_BOOKING_CONFIG,
      appointments,
    }) || baseOpen;
  if (conflicted && formatLocalDateKey(resolved) !== baseKey) {
    const car = activeVehicles.find((v) => v.id === initialVehicleId);
    const carLabel = car?.licensePlate ? `Xe ${car.licensePlate}` : 'Xe đã chọn';
    return {
      date: resolved,
      notice: `${carLabel} đã có lịch hẹn vào ngày ${formatDisplayDateVi(baseOpen)}. Hệ thống đã tự động chuyển sang ngày khả dụng gần nhất: ${formatDisplayDateVi(resolved)}.`,
    };
  }
  return { date: resolved, notice: null };
}

interface CustomerBookingModalProps {
  initialDate: Date;
  initialTime: string;
  initialVehicleId?: number | null;
  initialServiceIds?: number[];
  initialNotes?: string;
  initialIsWarranty?: boolean;
  initialWarrantyItemIds?: string[];
  customerId?: number;
  vehicles: Vehicle[];
  activeVehicles: Vehicle[];
  appointments: Appointment[];
  onClose: () => void;
  onOpenAddVehicle: () => void;
  onToast: (toast: { message: string; type: 'success' | 'error' }) => void;
}

export default function CustomerBookingModal({
  initialDate,
  initialTime,
  initialVehicleId,
  initialServiceIds,
  initialNotes,
  initialIsWarranty = false,
  initialWarrantyItemIds,
  customerId,
  vehicles,
  activeVehicles,
  appointments,
  onClose,
  onOpenAddVehicle,
  onToast,
}: CustomerBookingModalProps) {
  const dispatch = useAppDispatch();
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3>(1);
  const [bookingConfig, setBookingConfig] = useState<BookingScheduleConfig>(DEFAULT_BOOKING_CONFIG);
  const [slotCounts, setSlotCounts] = useState<Record<string, number>>({});
  const [bookingVehicleId, setBookingVehicleId] = useState<number | null>(
    initialVehicleId ?? activeVehicles[0]?.id ?? null
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(
    initialServiceIds && initialServiceIds.length > 0 ? initialServiceIds : []
  );
  const [bookingNotes, setBookingNotes] = useState(initialNotes || '');
  const [initialDateResolution] = useState(() =>
    resolveInitialVehicleDate(
      initialDate,
      initialIsWarranty,
      initialVehicleId,
      activeVehicles,
      appointments
    )
  );
  const [bookingDate, setBookingDate] = useState<Date>(initialDateResolution.date);
  const [bookingTime, setBookingTime] = useState<string>(initialTime);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [isWarranty, setIsWarranty] = useState<boolean>(initialIsWarranty);
  const [autoAdjustedNotice, setAutoAdjustedNotice] = useState<string | null>(
    initialDateResolution.notice
  );
  const [noAvailableDateForVehicle, setNoAvailableDateForVehicle] = useState(false);
  const [warrantyItems, setWarrantyItems] = useState<WarrantyItem[]>([]);
  const [warrantyLoading, setWarrantyLoading] = useState<boolean>(false);
  const [selectedWarrantyItemIds, setSelectedWarrantyItemIds] = useState<string[]>(
    initialWarrantyItemIds || []
  );
  const [symptomsDescription, setSymptomsDescription] = useState<string>('');
  const [warrantyDescError, setWarrantyDescError] = useState<string>('');
  const [services, setServices] = useState<PublicBookingService[]>([]);
  const [servicesLoading, setServicesLoading] = useState<boolean>(true);
  const [servicesError, setServicesError] = useState<string | null>(null);

  const fetchPublicServices = useCallback(async (signal?: AbortSignal) => {
    setServicesLoading(true);
    setServicesError(null);
    try {
      const res = await api.get('/api/public/services', { signal });
      if (signal?.aborted) return;
      const list = Array.isArray(res.data?.data) ? (res.data.data as PublicBookingService[]) : [];
      setServices(list);
    } catch (err: unknown) {
      const e = err as { name?: string; code?: string };
      if (signal?.aborted || e?.name === 'CanceledError' || e?.code === 'ERR_CANCELED') {
        return;
      }
      setServicesError('Không thể tải danh sách dịch vụ từ hệ thống. Vui lòng thử lại.');
      setServices([]);
    } finally {
      if (!signal?.aborted) {
        setServicesLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      void fetchPublicServices(controller.signal);
    });
    return () => controller.abort();
  }, [fetchPublicServices]);

  const bookingConfigRef = React.useRef(bookingConfig);
  const bookingDateRef = React.useRef(bookingDate);
  const bookingTimeRef = React.useRef(bookingTime);
  const bookingVehicleIdRef = React.useRef(bookingVehicleId);
  const isWarrantyRef = React.useRef(isWarranty);
  const appointmentsRef = React.useRef(appointments);
  const activeVehiclesRef = React.useRef(activeVehicles);
  const checkedFullDatesRef = React.useRef<Set<string>>(new Set());
  useEffect(() => {
    bookingConfigRef.current = bookingConfig;
    bookingDateRef.current = bookingDate;
    bookingTimeRef.current = bookingTime;
    bookingVehicleIdRef.current = bookingVehicleId;
    isWarrantyRef.current = isWarranty;
    appointmentsRef.current = appointments;
    activeVehiclesRef.current = activeVehicles;
  }, [bookingConfig, bookingDate, bookingTime, bookingVehicleId, isWarranty, appointments, activeVehicles]);

  useEffect(() => {
    checkedFullDatesRef.current.clear();
  }, [bookingVehicleId, isWarranty]);

  useEffect(() => {
    if (!isWarranty || !bookingVehicleId) {
      queueMicrotask(() => setWarrantyItems([]));
      return;
    }
    const controller = new AbortController();
    queueMicrotask(() => setWarrantyLoading(true));
    warrantyApi
      .getVehicleWarrantyEligibility(bookingVehicleId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        const eligible = (res.items || []).filter((i) => i.status === 'VALID');
        setWarrantyItems(eligible);
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        setWarrantyItems([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setWarrantyLoading(false);
      });
    return () => controller.abort();
  }, [isWarranty, bookingVehicleId]);

  useEffect(() => {
    if (initialVehicleId) {
      queueMicrotask(() => setBookingVehicleId(initialVehicleId));
    }
  }, [initialVehicleId]);

  useEffect(() => {
    if (initialServiceIds && initialServiceIds.length > 0) {
      queueMicrotask(() => setSelectedServiceIds(initialServiceIds));
    }
  }, [initialServiceIds]);

  useEffect(() => {
    if (typeof initialNotes === 'string' && initialNotes.trim().length > 0) {
      queueMicrotask(() => setBookingNotes(initialNotes));
    }
  }, [initialNotes]);

  useEffect(() => {
    if (initialDate) {
      queueMicrotask(() => {
        const baseOpen = findNextOpenBookingDate(new Date(initialDate), bookingConfigRef.current);
        if (
          isWarrantyRef.current &&
          initialVehicleId &&
          activeVehiclesRef.current.some((v) => v.id === initialVehicleId)
        ) {
          const resolved = findNearestAvailableDateForVehicle({
            fromDate: baseOpen,
            vehicleId: initialVehicleId,
            config: bookingConfigRef.current,
            appointments: appointmentsRef.current,
          });
          if (resolved) {
            setBookingDate(resolved);
            return;
          }
        }
        setBookingDate(baseOpen);
      });
    }
  }, [initialDate, initialVehicleId]);

  useEffect(() => {
    if (initialTime) {
      queueMicrotask(() => setBookingTime(initialTime));
    }
  }, [initialTime]);

  const formattedBookingDate = formatLocalDateKey(bookingDate);

  useEffect(() => {
    let active = true;
    fetchPublicBookingConfig(formattedBookingDate)
      .then((res) => {
        if (!active) return;
        setBookingConfig(res.config);
        setSlotCounts(res.slotCounts);
        const current = bookingDateRef.current;
        const currentStr = formatLocalDateKey(current);
        const closedCheck = isDateClosedForBooking(current, res.config);
        const firstValidOnCurrent = findFirstValidSlotForDate(
          current,
          res.config,
          res.slotCounts,
          currentStr
        );
        const noRemainingSlot = res.config.timeSlots.length > 0 && !firstValidOnCurrent;
        if (noRemainingSlot) {
          checkedFullDatesRef.current.add(currentStr);
        }

        const activeProtectedVid =
          isWarrantyRef.current &&
          bookingVehicleIdRef.current &&
          activeVehiclesRef.current.some((v) => v.id === bookingVehicleIdRef.current)
            ? bookingVehicleIdRef.current
            : null;

        if (closedCheck.closed || (noRemainingSlot && checkedFullDatesRef.current.size < 30)) {
          const searchStart = noRemainingSlot
            ? new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1)
            : current;
          let candidate = activeProtectedVid
            ? findNearestAvailableDateForVehicle({
                fromDate: searchStart,
                vehicleId: activeProtectedVid,
                config: res.config,
                appointments: appointmentsRef.current,
              })
            : findNextOpenBookingDate(searchStart, res.config);
          while (candidate && checkedFullDatesRef.current.has(formatLocalDateKey(candidate))) {
            const nextStart = new Date(
              candidate.getFullYear(),
              candidate.getMonth(),
              candidate.getDate() + 1
            );
            candidate = activeProtectedVid
              ? findNearestAvailableDateForVehicle({
                  fromDate: nextStart,
                  vehicleId: activeProtectedVid,
                  config: res.config,
                  appointments: appointmentsRef.current,
                })
              : findNextOpenBookingDate(nextStart, res.config);
            if (!candidate || formatLocalDateKey(candidate) === formatLocalDateKey(nextStart)) {
              break;
            }
          }
          if (candidate && formatLocalDateKey(candidate) !== currentStr) {
            setBookingDate(candidate);
            const nextSlot = findFirstValidSlotForDate(candidate, res.config);
            if (nextSlot) setBookingTime(nextSlot);
            return;
          }
        }

        if (
          res.config.timeSlots.length > 0 &&
          firstValidOnCurrent &&
          (!res.config.timeSlots.includes(bookingTimeRef.current) ||
            (res.config.maxBookingsPerSlot > 0 &&
              (res.slotCounts[bookingTimeRef.current] || 0) >= res.config.maxBookingsPerSlot))
        ) {
          setBookingTime(firstValidOnCurrent);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [formattedBookingDate]);

  const bookingCalendarMeta = useMemo(() => {
    const year = bookingDate.getFullYear();
    const month = bookingDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return { year, month, daysInMonth, firstDayOffset, todayStart };
  }, [bookingDate]);

  const hasVehicleAppointmentOnDate = React.useCallback(
    (vehicleId: number | string | null | undefined, dateStr: string) =>
      hasVehicleAppointmentInList(appointments, vehicleId, dateStr),
    [appointments]
  );

  const isProtectedVehicleBooking = useMemo(
    () =>
      Boolean(
        isWarranty &&
          bookingVehicleId &&
          activeVehicles.some((v) => v.id === bookingVehicleId)
      ),
    [bookingVehicleId, activeVehicles, isWarranty]
  );

  useEffect(() => {
    if (!isProtectedVehicleBooking || !bookingVehicleId) {
      queueMicrotask(() => setNoAvailableDateForVehicle(false));
      return;
    }
    if (!hasVehicleAppointmentOnDate(bookingVehicleId, formattedBookingDate)) {
      queueMicrotask(() => setNoAvailableDateForVehicle(false));
      return;
    }

    const nearestDate = findNearestAvailableDateForVehicle({
      fromDate: bookingDate,
      vehicleId: bookingVehicleId,
      config: bookingConfig,
      appointments,
    });
    const car = activeVehicles.find((v) => v.id === bookingVehicleId);
    const carLabel = car?.licensePlate ? `Xe ${car.licensePlate}` : 'Xe đã chọn';

    queueMicrotask(() => {
      if (nearestDate && formatLocalDateKey(nearestDate) !== formattedBookingDate) {
        setNoAvailableDateForVehicle(false);
        setAutoAdjustedNotice(
          `${carLabel} đã có lịch hẹn vào ngày ${formatDisplayDateVi(bookingDate)}. Hệ thống đã tự động chuyển sang ngày khả dụng gần nhất: ${formatDisplayDateVi(nearestDate)}.`
        );
        setBookingDate(nearestDate);
        const nextSlot = findFirstValidSlotForDate(nearestDate, bookingConfig);
        if (nextSlot) setBookingTime(nextSlot);
      } else {
        setNoAvailableDateForVehicle(true);
      }
    });
  }, [
    isProtectedVehicleBooking,
    bookingVehicleId,
    formattedBookingDate,
    bookingDate,
    bookingConfig,
    appointments,
    activeVehicles,
    hasVehicleAppointmentOnDate,
  ]);

  // Form 1: Khi đang đặt bảo hành thì giữ xe đang chọn; đặt lịch thường thì ẩn các xe đã có lịch trong ngày
  const selectableVehicles = useMemo(
    () =>
      activeVehicles.filter((v) => {
        if (isWarranty && v.id === bookingVehicleId) {
          return true;
        }
        return !hasVehicleAppointmentOnDate(v.id, formattedBookingDate);
      }),
    [activeVehicles, hasVehicleAppointmentOnDate, formattedBookingDate, isWarranty, bookingVehicleId]
  );
  const hiddenBookedCount = activeVehicles.length - selectableVehicles.length;

  useEffect(() => {
    if (bookingStep !== 1 || isWarranty) return;
    if (selectableVehicles.length === 0) {
      if (bookingVehicleId !== null) queueMicrotask(() => setBookingVehicleId(null));
    } else if (!selectableVehicles.some((v) => v.id === bookingVehicleId)) {
      queueMicrotask(() => setBookingVehicleId(selectableVehicles[0].id));
    }
  }, [bookingStep, isWarranty, selectableVehicles, bookingVehicleId]);

  const { morningSlots, afternoonSlots, isSlotUnavailable } = useBookingSlots(
    bookingConfig.timeSlots,
    bookingConfig.minLeadMinutes,
    bookingConfig.maxBookingsPerSlot,
    formattedBookingDate,
    slotCounts
  );

  const handleToggleService = (id: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleConfirm3StepBooking = async () => {
    if (activeVehicles.length === 0) {
      onToast({ message: 'Vui lòng thêm phương tiện trước khi đặt lịch hẹn!', type: 'error' });
      onOpenAddVehicle();
      return;
    }
    if (!bookingVehicleId) {
      onToast({ message: 'Vui lòng chọn phương tiện khả dụng để đặt lịch.', type: 'error' });
      return;
    }
    if (!isWarranty && selectedServiceIds.length === 0 && !bookingNotes.trim()) {
      onToast({ message: 'Vui lòng chọn ít nhất 1 dịch vụ hoặc mô tả tình trạng xe.', type: 'error' });
      return;
    }
    if (!bookingDate || !bookingTime) {
      onToast({ message: 'Vui lòng chọn ngày và giờ hẹn.', type: 'error' });
      return;
    }
    const closedCheck = isDateClosedForBooking(bookingDate, bookingConfig);
    if (closedCheck.closed) {
      onToast({ message: closedCheck.reason || 'Xưởng không nhận đặt lịch vào ngày đã chọn.', type: 'error' });
      return;
    }

    const formattedDate = `${bookingDate.getFullYear()}-${String(bookingDate.getMonth() + 1).padStart(2, '0')}-${String(bookingDate.getDate()).padStart(2, '0')}`;
    const selectedDateTime = new Date(`${formattedDate}T${bookingTime}:00`);
    if (selectedDateTime < new Date()) {
      onToast({ message: 'Không thể đặt lịch hẹn trong quá khứ. Vui lòng chọn ngày giờ hợp lệ.', type: 'error' });
      return;
    }
    if (isSlotUnavailable(bookingDate, bookingTime)) {
      onToast({ message: 'Khung giờ đã chọn không còn khả dụng hoặc đã đầy chỗ.', type: 'error' });
      return;
    }

    setBookingSubmitting(true);
    try {
      const chosenVehicleId = bookingVehicleId;

      if (hasVehicleAppointmentOnDate(chosenVehicleId, formattedDate)) {
        onToast({
          message: 'Xe này đã có lịch hẹn trong ngày được chọn. Vui lòng chọn ngày khác.',
          type: 'error',
        });
        setBookingSubmitting(false);
        return;
      }

      if (isWarranty) {
        if (selectedWarrantyItemIds.length === 0) {
          onToast({ message: 'Vui lòng chọn ít nhất một hạng mục còn bảo hành.', type: 'error' });
          setBookingSubmitting(false);
          return;
        }
        if (!symptomsDescription.trim()) {
          onToast({ message: 'Vui lòng mô tả hiện tượng sự cố cần bảo hành.', type: 'error' });
          setBookingSubmitting(false);
          return;
        }
      }

      await dispatch(
        createAppointment({
          customer_id: customerId,
          vehicle_id: chosenVehicleId,
          scheduled_date: formattedDate,
          scheduled_time: bookingTime,
          notes: bookingNotes,
          service_ids: isWarranty ? [] : selectedServiceIds,
          ...(isWarranty
            ? {
                is_warranty: true,
                warranty_item_ids: selectedWarrantyItemIds,
                symptoms_description: symptomsDescription.trim(),
              }
            : {}),
        })
      ).unwrap();

      onToast({ message: 'Đặt lịch dịch vụ thành công! Hệ thống đã ghi nhận lịch hẹn.', type: 'success' });
      dispatch(fetchAppointments(customerId ? { customer_id: customerId } : {}));
      dispatch(fetchVehicles());
      onClose();
    } catch (err: unknown) {
      onToast({ message: typeof err === 'string' ? err : 'Không thể đặt lịch. Vui lòng thử lại.', type: 'error' });
    } finally {
      setBookingSubmitting(false);
    }
  };

  const selectedVehicleObj = vehicles.find((v) => v.id === bookingVehicleId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-sm cw-modal-overlay">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 max-h-[92vh] overflow-y-auto cw-modal-panel">
        {/* Header with Title & Stepper */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Đặt lịch dịch vụ & sửa chữa</h2>
            <p className="text-xs text-slate-500 mt-1">
              Quy trình 3 bước đơn giản – Tiết kiệm thời gian, nhận xe đúng hẹn với đội ngũ kỹ thuật viên chuẩn hãng.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ đặt lịch"
            className="min-w-[44px] min-h-[44px] rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center self-start sm:self-center transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">close</span>
          </button>
        </div>

        {/* Stepper Progress Bar */}
        <div className="flex items-center justify-center gap-3 py-1">
          <button
            type="button"
            onClick={() => setBookingStep(1)}
            aria-current={bookingStep === 1 ? 'step' : undefined}
            className={`min-h-[44px] px-2 flex items-center gap-2 cursor-pointer rounded-lg ${bookingStep === 1 ? 'text-blue-600 font-bold' : 'text-slate-500 font-medium hover:text-slate-700'}`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${bookingStep === 1 ? 'bg-blue-600 text-white font-bold' : 'bg-blue-100 text-blue-700 font-semibold'}`}
            >
              1
            </div>
            <span className="text-xs">Chọn xe</span>
          </button>

          <div className="w-12 h-0.5 bg-blue-500/40" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              if (activeVehicles.length === 0) {
                onToast({ message: 'Vui lòng thêm phương tiện trước khi đặt lịch hẹn!', type: 'error' });
                onOpenAddVehicle();
                return;
              }
              if (!bookingVehicleId) {
                onToast({ message: 'Vui lòng chọn phương tiện khả dụng để tiếp tục.', type: 'error' });
                return;
              }
              setBookingStep(2);
            }}
            aria-current={bookingStep === 2 ? 'step' : undefined}
            className={`min-h-[44px] px-2 flex items-center gap-2 cursor-pointer rounded-lg ${bookingStep === 2 ? 'text-blue-600 font-bold' : 'text-slate-500 font-medium hover:text-slate-700'}`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                bookingStep === 2
                  ? 'bg-blue-600 text-white font-bold'
                  : bookingStep > 2
                    ? 'bg-blue-100 text-blue-700 font-semibold'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              2
            </div>
            <span className="text-xs">Dịch vụ & Mô tả</span>
          </button>

          <div className="w-12 h-0.5 bg-blue-500/40" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              if (activeVehicles.length === 0) {
                onToast({ message: 'Vui lòng thêm phương tiện trước khi đặt lịch hẹn!', type: 'error' });
                onOpenAddVehicle();
                return;
              }
              if (!bookingVehicleId) {
                onToast({ message: 'Vui lòng chọn phương tiện khả dụng để tiếp tục.', type: 'error' });
                return;
              }
              if (
                isWarranty
                  ? selectedWarrantyItemIds.length === 0 || !symptomsDescription.trim()
                  : selectedServiceIds.length === 0 && !bookingNotes.trim()
              ) {
                onToast({
                  message: 'Vui lòng hoàn tất chọn dịch vụ hoặc mô tả ở bước 2 trước.',
                  type: 'error',
                });
                setBookingStep(2);
                return;
              }
              setBookingStep(3);
            }}
            aria-current={bookingStep === 3 ? 'step' : undefined}
            className={`min-h-[44px] px-2 flex items-center gap-2 cursor-pointer rounded-lg ${bookingStep === 3 ? 'text-blue-600 font-bold' : 'text-slate-500 font-medium hover:text-slate-700'}`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${bookingStep === 3 ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 text-slate-600'}`}
            >
              3
            </div>
            <span className="text-xs">Ngày & Giờ</span>
          </button>
        </div>

        {/* STEP 1: CHỌN XE CẦN LÀM DỊCH VỤ */}
        {bookingStep === 1 && (
          <div className="space-y-5 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                  1
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Chọn xe cần làm dịch vụ</h3>
              </div>
              <button
                type="button"
                onClick={onOpenAddVehicle}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]">add</span>
                <span>Thêm phương tiện mới</span>
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-700">
                  Ngày hẹn dự kiến:{' '}
                  <span className="font-mono text-blue-700">
                    {bookingDate.getDate()}/{bookingDate.getMonth() + 1}/{bookingDate.getFullYear()}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {hiddenBookedCount > 0
                    ? `Đã ẩn ${hiddenBookedCount} phương tiện đã có lịch hẹn trong ngày này.`
                    : 'Chỉ hiển thị các phương tiện chưa có lịch hẹn trong ngày đã chọn.'}
                </p>
              </div>
              <input
                type="date"
                value={formattedBookingDate}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const nextD = new Date(`${e.target.value}T00:00:00`);
                  const todayStart = new Date();
                  todayStart.setHours(0, 0, 0, 0);
                  if (nextD < todayStart) {
                    onToast({ message: 'Không thể chọn ngày trong quá khứ.', type: 'error' });
                    return;
                  }
                  const closedCheck = isDateClosedForBooking(nextD, bookingConfig);
                  if (closedCheck.closed) {
                    onToast({
                      message: closedCheck.reason || 'Xưởng không nhận lịch hẹn vào ngày đã chọn.',
                      type: 'error',
                    });
                    return;
                  }
                  const nextDStr = formatLocalDateKey(nextD);
                  if (
                    isProtectedVehicleBooking &&
                    bookingVehicleId &&
                    hasVehicleAppointmentOnDate(bookingVehicleId, nextDStr)
                  ) {
                    const nearestDate = findNearestAvailableDateForVehicle({
                      fromDate: nextD,
                      vehicleId: bookingVehicleId,
                      config: bookingConfig,
                      appointments,
                    });
                    const car = activeVehicles.find((v) => v.id === bookingVehicleId);
                    const carLabel = car?.licensePlate ? `Xe ${car.licensePlate}` : 'Xe đã chọn';
                    if (nearestDate) {
                      setNoAvailableDateForVehicle(false);
                      setAutoAdjustedNotice(
                        `${carLabel} đã có lịch hẹn vào ngày ${formatDisplayDateVi(nextD)}. Hệ thống đã tự động chuyển sang ngày khả dụng gần nhất: ${formatDisplayDateVi(nearestDate)}.`
                      );
                      setBookingDate(nearestDate);
                      const nextSlot = findFirstValidSlotForDate(nearestDate, bookingConfig);
                      if (nextSlot) setBookingTime(nextSlot);
                    } else {
                      onToast({
                        message: `${carLabel} đã kín lịch hẹn trong phạm vi cho phép đặt trước. Vui lòng chọn phương tiện khác hoặc quản lý lịch hẹn hiện có.`,
                        type: 'error',
                      });
                    }
                    return;
                  }
                  setAutoAdjustedNotice(null);
                  setBookingDate(nextD);
                }}
                className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:border-blue-600 outline-none"
              />
            </div>

            {autoAdjustedNotice && (
              <div
                role="status"
                className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] text-blue-600 shrink-0 mt-0.5" aria-hidden="true">
                  event_available
                </span>
                <span>{autoAdjustedNotice}</span>
              </div>
            )}

            {noAvailableDateForVehicle && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] text-amber-600 shrink-0 mt-0.5" aria-hidden="true">
                  warning
                </span>
                <span>
                  Phương tiện đang chọn đã có lịch hẹn vào ngày này và hiện chưa còn ngày trống khả dụng trong phạm vi đặt lịch trước. Vui lòng kiểm tra lại lịch hẹn hoặc chọn phương tiện khác.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {activeVehicles.length === 0 ? (
                <div className="col-span-full p-6 text-center bg-amber-50/70 border border-dashed border-amber-300 rounded-2xl">
                  <span className="material-symbols-outlined text-3xl text-amber-600 mb-1">directions_car</span>
                  <p className="text-sm font-bold text-amber-950">Vui lòng thêm xe trước khi đặt lịch hẹn</p>
                  <p className="text-xs text-amber-800 mt-1">
                    Hồ sơ của bạn hiện chưa có phương tiện nào đang hoạt động. Thêm xe mới ngay để tiếp tục đặt lịch.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAddVehicle}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    + Thêm phương tiện
                  </button>
                </div>
              ) : selectableVehicles.length === 0 ? (
                <div className="col-span-full p-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                  <span className="material-symbols-outlined text-3xl text-slate-400 mb-1">event_busy</span>
                  <p className="text-sm font-semibold text-slate-800">
                    Tất cả phương tiện đã có lịch hẹn trong ngày {bookingDate.getDate()}/{bookingDate.getMonth() + 1}/{bookingDate.getFullYear()}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Vui lòng đổi sang ngày hẹn khác ở khung chọn ngày phía trên hoặc thêm phương tiện mới.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAddVehicle}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    + Thêm phương tiện mới
                  </button>
                </div>
              ) : (
                selectableVehicles.map((v) => {
                  const isSelected = bookingVehicleId === v.id;
                  return (
                    <SharedBookingVehicleCard
                      key={v.id}
                      vehicle={v}
                      isSelected={isSelected}
                      onSelect={() => {
                        setBookingVehicleId(v.id);
                      }}
                    />
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* STEP 2: DỊCH VỤ YÊU CẦU & MÔ TẢ TÌNH TRẠNG */}
        {bookingStep === 2 && (
          <div className="space-y-5 animate-fadeIn">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                2
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Dịch vụ yêu cầu & Mô tả tình trạng</h3>
            </div>
            <p className="text-xs text-slate-500 -mt-3">
              Lựa chọn các hạng mục cần thực hiện hoặc ghi rõ triệu chứng bất thường
            </p>

            <div className="p-3.5 rounded-2xl border border-hairline bg-surface-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-accent text-xl">verified_user</span>
                <div>
                  <div className="text-xs font-bold text-slate-900">Đặt lịch bảo hành (0đ)</div>
                  <div className="text-[11px] text-slate-500">Chọn hạng mục đã thực hiện còn hạn bảo hành trên xe</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isWarranty}
                onClick={() => setIsWarranty((v) => !v)}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  isWarranty
                    ? 'bg-accent text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isWarranty ? 'Đang chọn: Bảo hành' : 'Chuyển sang Bảo hành'}
              </button>
            </div>

            {isWarranty ? (
              <div className="space-y-4">
                {warrantyLoading ? (
                  <div className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
                ) : warrantyItems.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                    Xe này hiện không có hạng mục dịch vụ hoặc phụ tùng nào còn trong hạn bảo hành. Vui lòng tắt chế độ bảo hành để đặt dịch vụ thông thường.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {warrantyItems.map((item) => {
                      const key = getWarrantyCompositeKey(item);
                      const checked = selectedWarrantyItemIds.includes(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            setSelectedWarrantyItemIds((prev) =>
                              prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
                            )
                          }
                          className={`text-left p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                            checked
                              ? 'border-blue-600 bg-blue-50/20 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 mt-0.5 rounded-lg border flex items-center justify-center shrink-0 ${
                              checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'
                            }`}
                          >
                            {checked && <CheckIcon />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-xs text-slate-900">{item.name}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                              {item.woNumber} • Còn hạn ({item.warrantyMonths} tháng)
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mô tả hiện tượng sự cố cần bảo hành *
                  </label>
                  <textarea
                    rows={3}
                    value={symptomsDescription}
                    onChange={(e) => {
                      setSymptomsDescription(e.target.value);
                      if (warrantyDescError) setWarrantyDescError('');
                    }}
                    className={`w-full p-3.5 rounded-2xl text-xs focus:outline-none resize-none leading-relaxed transition-colors ${
                      warrantyDescError
                        ? 'bg-rose-50/30 border-2 border-rose-400 text-rose-900 focus:border-rose-500 ring-2 ring-rose-400/20'
                        : 'bg-slate-50 border border-slate-200 text-slate-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                    placeholder="Ví dụ: Tiếng kêu cọt kẹt khi phanh gấp, đèn báo lỗi động cơ..."
                  />
                  {warrantyDescError && (
                    <p className="mt-1.5 text-[11px] font-medium text-rose-600 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">error</span>
                      <span>{warrantyDescError}</span>
                    </p>
                  )}
                </div>
              </div>
            ) : servicesLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" aria-label="Đang tải danh sách dịch vụ">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
                ))}
              </div>
            ) : servicesError ? (
              <div role="alert" className="p-4 rounded-2xl border border-rose-200 bg-rose-50 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-700">
                <span>{servicesError}</span>
                <button
                  type="button"
                  onClick={() => void fetchPublicServices()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : services.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-xs text-slate-500">
                Hiện chưa có dịch vụ nào đang hoạt động trong danh mục hệ thống. Quý khách vẫn có thể nhập mô tả tình trạng xe bên dưới để đặt lịch.
              </div>
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[280px] overflow-y-auto pr-1">
              {services.map((srv, idx) => (
                <SharedBookingServiceCard
                  key={srv.id}
                  service={{
                    id: srv.id,
                    title: srv.name,
                    badge: idx === 0 ? 'Phổ biến' : srv.category?.name ?? undefined,
                    desc: srv.description || 'Kiểm tra và thực hiện theo tiêu chuẩn kỹ thuật của xưởng.',
                    icon: getServiceIcon(srv.name || ''),
                  }}
                  isChecked={selectedServiceIds.includes(srv.id)}
                  onToggle={() => handleToggleService(srv.id)}
                />
              ))}
            </div>
            )}

            <div>
              <div className="mb-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Mô tả chi tiết tình trạng xe (Tiếng kêu lạ, đèn cảnh báo taplo, yêu cầu riêng...)
                </label>
              </div>
              <textarea
                rows={3}
                value={bookingNotes}
                onChange={(e) => setBookingNotes(e.target.value)}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none leading-relaxed"
                placeholder="Nhập mô tả tình trạng xe của bạn (nếu có)..."
              />
              <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">info</span>
                Quý khách có thể đính kèm ảnh hoặc video âm thanh bất thường khi mang xe đến xưởng.
              </p>
            </div>
          </div>
        )}

        {/* STEP 3: CHỌN NGÀY & KHUNG GIỜ TIẾP NHẬN */}
        {bookingStep === 3 && (
          <div className="space-y-5 animate-fadeIn">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                3
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Chọn ngày & khung giờ tiếp nhận</h3>
            </div>
            <p className="text-xs text-slate-500 -mt-3">
              Hệ thống phân bổ khoang sửa chữa thông minh tránh tình trạng chờ đợi quá 10 phút
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Mini Calendar */}
              <div className="lg:col-span-5 p-4 rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600 text-lg">calendar_month</span>
                    <h4 className="font-bold text-xs text-slate-900">
                      Tháng {bookingDate.getMonth() + 1} / {bookingDate.getFullYear()}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1">
                    {(() => {
                      const now = new Date();
                      const isPrevMonthDisabled =
                        bookingDate.getFullYear() < now.getFullYear() ||
                        (bookingDate.getFullYear() === now.getFullYear() &&
                          bookingDate.getMonth() <= now.getMonth());
                      return (
                        <button
                          type="button"
                          disabled={isPrevMonthDisabled}
                          onClick={() => {
                            const d = new Date(bookingDate);
                            d.setMonth(d.getMonth() - 1);
                            const today = new Date();
                            if (d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() < today.getDate()) {
                              d.setDate(today.getDate());
                            }
                            setBookingDate(d);
                          }}
                          className={`w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center text-xs ${
                            isPrevMonthDisabled ? 'opacity-30 cursor-not-allowed' : 'hover:bg-slate-50'
                          }`}
                        >
                          ‹
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(bookingDate);
                        d.setMonth(d.getMonth() + 1);
                        setBookingDate(d);
                      }}
                      className="w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center text-xs hover:bg-slate-50"
                    >
                      ›
                    </button>
                  </div>
                </div>

                <SharedBookingCalendarGrid
                  year={bookingCalendarMeta.year}
                  month={bookingCalendarMeta.month}
                  firstDayOffset={bookingCalendarMeta.firstDayOffset}
                  daysInMonth={bookingCalendarMeta.daysInMonth}
                  selectedDate={bookingDate}
                  openTime={bookingConfig.openTime}
                  closeTime={bookingConfig.closeTime}
                  getDayState={(cellDate, cellDateStr) => {
                    const isPastDay = cellDate < bookingCalendarMeta.todayStart;
                    const closedCheck = isDateClosedForBooking(cellDate, bookingConfig);
                    const isDuplicateDay =
                      !isPastDay && !closedCheck.closed && hasVehicleAppointmentOnDate(bookingVehicleId, cellDateStr);
                    return {
                      isPastOrClosed: isPastDay || closedCheck.closed,
                      isDuplicateDay,
                      title: closedCheck.closed
                        ? closedCheck.reason
                        : isDuplicateDay
                          ? 'Xe này đã có lịch hẹn trong ngày này'
                          : undefined,
                    };
                  }}
                  onSelectDate={(newD) => {
                    const newDStr = formatLocalDateKey(newD);
                    if (
                      isWarranty &&
                      bookingVehicleId &&
                      hasVehicleAppointmentOnDate(bookingVehicleId, newDStr)
                    ) {
                      const nearestDate = findNearestAvailableDateForVehicle({
                        fromDate: newD,
                        vehicleId: bookingVehicleId,
                        config: bookingConfig,
                        appointments,
                      });
                      const car = activeVehicles.find((v) => v.id === bookingVehicleId);
                      const carLabel = car?.licensePlate ? `Xe ${car.licensePlate}` : 'Xe đã chọn';
                      if (nearestDate) {
                        setNoAvailableDateForVehicle(false);
                        setAutoAdjustedNotice(
                          `${carLabel} đã có lịch hẹn vào ngày ${formatDisplayDateVi(newD)}. Hệ thống đã tự động chuyển sang ngày khả dụng gần nhất: ${formatDisplayDateVi(nearestDate)}.`
                        );
                        setBookingDate(nearestDate);
                        const nextSlot = findFirstValidSlotForDate(nearestDate, bookingConfig);
                        if (nextSlot) setBookingTime(nextSlot);
                        return;
                      }
                    }
                    setAutoAdjustedNotice(null);
                    setBookingDate(newD);
                    if (isSlotUnavailable(newD, bookingTime)) {
                      const nextSlot = bookingConfig.timeSlots.find((s) => !isSlotUnavailable(newD, s));
                      if (nextSlot) setBookingTime(nextSlot);
                    }
                  }}
                  warningBanner={
                    autoAdjustedNotice ? (
                      <div className="mt-2 p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px] font-medium flex items-start gap-1.5">
                        <span className="material-symbols-outlined text-sm text-blue-600 shrink-0 mt-0.5">event_available</span>
                        <span>{autoAdjustedNotice}</span>
                      </div>
                    ) : hasVehicleAppointmentOnDate(bookingVehicleId, formattedBookingDate) ? (
                      <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-sm text-amber-600">warning</span>
                        <span>Xe này đã có lịch hẹn vào ngày đang chọn. Vui lòng chọn ngày khác.</span>
                      </div>
                    ) : undefined
                  }
                />
              </div>

              {/* Right: Morning & Afternoon Slots */}
              <div className="lg:col-span-7 space-y-4">
                <SharedBookingTimeSlotsSection
                  morningSlots={morningSlots}
                  afternoonSlots={afternoonSlots}
                  selectedSlot={bookingTime}
                  maxBookingsPerSlot={bookingConfig.maxBookingsPerSlot}
                  slotCounts={slotCounts}
                  isSlotUnavailable={(slot) => isSlotUnavailable(bookingDate, slot)}
                  onSelectSlot={setBookingTime}
                />

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
                  <span className="material-symbols-outlined text-blue-600 text-base shrink-0 mt-0.5">
                    schedule
                  </span>
                  <p className="text-[11px] leading-relaxed">
                    <strong>Thời gian hoàn tất dự kiến:</strong> 1.5 – 2.5 giờ làm việc. Khách hàng có thể nghỉ ngơi tại phòng chờ VIP tiêu chuẩn có Wi-Fi tốc độ cao, nước uống và màn hình theo dõi tiến độ thời gian thực.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-lg">task_alt</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-slate-900 font-bold">Tóm tắt phiếu đặt hẹn:</strong>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Ưu tiên phục vụ
                    </span>
                  </div>
                  <p className="text-slate-700 mt-0.5">
                    {selectedVehicleObj
                      ? `${selectedVehicleObj.make} ${selectedVehicleObj.model} (${selectedVehicleObj.licensePlate})`
                      : 'Chưa chọn xe'}{' '}
                    •{' '}
                    {isWarranty
                      ? `${selectedWarrantyItemIds.length} hạng mục bảo hành`
                      : `${selectedServiceIds.length} dịch vụ chọn`}{' '}
                    •{' '}
                    <strong className="text-blue-700 font-mono tabular-nums">
                      {bookingTime} - Ngày {bookingDate.getDate()}/{bookingDate.getMonth() + 1}/{bookingDate.getFullYear()}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="text-right text-[11px] text-slate-500 shrink-0">
                <span className="block font-semibold text-emerald-700">Miễn phí rửa xe & hút bụi</span>
                <span>Tặng kèm gói kiểm tra an toàn</span>
              </div>
            </div>
          </div>
        )}

        {/* Modal Navigation Buttons */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          {bookingStep > 1 ? (
            <button
              type="button"
              onClick={() => setBookingStep((bookingStep - 1) as 1 | 2 | 3)}
              className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Quay lại
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-all"
            >
              Đóng
            </button>
          )}

          {bookingStep < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (bookingStep === 1 && !bookingVehicleId) {
                  onToast({ message: 'Vui lòng chọn phương tiện để tiếp tục.', type: 'error' });
                  return;
                }
                if (bookingStep === 2) {
                  if (isWarranty) {
                    if (selectedWarrantyItemIds.length === 0) {
                      onToast({ message: 'Vui lòng chọn ít nhất 1 hạng mục bảo hành.', type: 'error' });
                      return;
                    }
                    if (!symptomsDescription.trim()) {
                      const msg = 'Vui lòng mô tả hiện tượng sự cố cần bảo hành.';
                      setWarrantyDescError(msg);
                      onToast({ message: msg, type: 'error' });
                      return;
                    }
                  } else if (selectedServiceIds.length === 0 && !bookingNotes.trim()) {
                    onToast({
                      message: 'Vui lòng chọn ít nhất 1 dịch vụ hoặc nhập mô tả tình trạng xe để tiếp tục.',
                      type: 'error',
                    });
                    return;
                  }
                }
                setBookingStep((bookingStep + 1) as 1 | 2 | 3);
              }}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5"
            >
              Tiếp tục
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={bookingSubmitting}
              onClick={handleConfirm3StepBooking}
              className="px-7 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2"
            >
              {bookingSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span className="material-symbols-outlined text-[18px]">calendar_month</span>
              )}
              Lưu lịch hẹn
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
