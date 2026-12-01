import React, { useState, useEffect, useMemo } from 'react';
import { useAppDispatch } from '@/store';
import { createAppointment } from '@/store/slices/appointmentSlice';
import api from '@/lib/axios';
import { warrantyApi, WarrantyItem, getWarrantyCompositeKey } from '@/lib/api/warranty.api';
import QuickAddVehicleModal from '@/components/intake/QuickAddVehicleModal';
import {
  BookingScheduleConfig,
  DEFAULT_BOOKING_CONFIG,
  fetchPublicBookingConfig,
  findNextOpenBookingDate,
  isDateClosedForBooking,
} from '@/lib/api/booking-config.api';
import toast from 'react-hot-toast';

interface CreateAppointmentModalProps {
  onClose: () => void;
  onSuccess?: () => void;
  selectedDate?: Date;
  selectedTime?: string;
}

const isBookingSlotDisabledByTime = (date: Date, slot: string, minLeadMinutes = 0): boolean => {
  const [hh, mm] = slot.split(':').map(Number);
  const slotDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh || 0, mm || 0, 0, 0);
  return slotDate.getTime() < Date.now() + minLeadMinutes * 60_000;
};

const CheckIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className="w-3 h-3"
  >
    <path
      d="M3.5 8.5L6.5 11.5L12.5 4.5"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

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

const toDateStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function CreateAppointmentModal({
  onClose,
  onSuccess,
  selectedDate,
  selectedTime,
}: CreateAppointmentModalProps) {
  const dispatch = useAppDispatch();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [customers, setCustomers] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [fetchingData, setFetchingData] = useState(false);

  // Dynamic booking schedule config & customer appointments
  const [bookingConfig, setBookingConfig] = useState<BookingScheduleConfig>(DEFAULT_BOOKING_CONFIG);
  const [slotCounts, setSlotCounts] = useState<Record<string, number>>({});
  const [customerAppointments, setCustomerAppointments] = useState<any[]>([]);

  // Form state
  const [customerId, setCustomerId] = useState<string>('');
  const [customerSearch, setCustomerSearch] = useState<string>('');
  const [vehicleId, setVehicleId] = useState<string>('');
  const [bookingDate, setBookingDate] = useState<Date>(() =>
    findNextOpenBookingDate(selectedDate ? new Date(selectedDate) : new Date(), DEFAULT_BOOKING_CONFIG, true)
  );
  const [bookingTime, setBookingTime] = useState<string>(selectedTime || '08:00');
  const [notes, setNotes] = useState<string>('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);

  // Warranty State (UC-82)
  const [isWarranty, setIsWarranty] = useState<boolean>(false);
  const [warrantyItems, setWarrantyItems] = useState<WarrantyItem[]>([]);
  const [warrantyLoading, setWarrantyLoading] = useState(false);
  const [selectedWarrantyItemIds, setSelectedWarrantyItemIds] = useState<string[]>([]);
  const [symptomsDescription, setSymptomsDescription] = useState<string>('');
  const [evidenceUrl, setEvidenceUrl] = useState<string>('');

  // Quick-add vehicle modal state
  const [quickVehicleOpen, setQuickVehicleOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setFetchingData(true);
      try {
        const [customersRes, servicesRes] = await Promise.all([
          api.get('/api/customers', { params: { limit: 50 } }),
          api.get('/api/services', { params: { limit: 100, isActive: 'true' } }),
        ]);
        setCustomers(customersRes.data.data || []);
        const rawServices = servicesRes.data.data || [];
        setServices(rawServices.filter((s: any) => s.isActive !== false));
      } catch (err) {
        console.error('Error fetching data', err);
      } finally {
        setFetchingData(false);
      }
    };
    fetchData();
  }, []);

  const loadVehicleWarranty = React.useCallback(async (vId: number) => {
    setWarrantyLoading(true);
    try {
      const res = await warrantyApi.getVehicleWarrantyEligibility(vId);
      const eligible = (res.items || []).filter((item) => item.status === 'VALID');
      setWarrantyItems(eligible);
    } catch (err: any) {
      console.warn('Không thể tải thông tin bảo hành xe:', err?.response?.data?.message || err?.message);
      setWarrantyItems([]);
    } finally {
      setWarrantyLoading(false);
    }
  }, []);

  // Fetch eligible warranty items whenever vehicleId changes
  useEffect(() => {
    if (vehicleId) {
      loadVehicleWarranty(Number(vehicleId));
    } else {
      setWarrantyItems([]);
    }
  }, [vehicleId, loadVehicleWarranty]);

  // Debounced server-side customer search so customers beyond the initial batch are reachable
  useEffect(() => {
    const q = customerSearch.trim();
    if (q.length < 2) return;
    // Skip if input already matches a selected customer's exact display label
    if (customers.some((c) => `${c.fullName} - ${c.phone}` === q)) return;

    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/api/customers', {
          params: { search: q, limit: 50 },
        });
        const fetched: any[] = res.data?.data || [];
        if (fetched.length > 0) {
          setCustomers((prev) => {
            const byId = new Map(prev.map((c) => [c.id, c]));
            for (const c of fetched) byId.set(c.id, c);
            return Array.from(byId.values());
          });
        }
      } catch (err) {
        console.error('Customer search error:', err);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [customerSearch]);

  const selectedCustomer = customers.find((c) => c.id.toString() === customerId);
  const activeCustomerVehicles = useMemo(
    () =>
      (selectedCustomer?.vehicles || []).filter(
        (v: any) => v.status !== 'INACTIVE' && v.isActive !== false
      ),
    [selectedCustomer]
  );

  const bookingDateStr = toDateStr(bookingDate);

  // Load dynamic booking config & slot occupancy when bookingDate changes
  useEffect(() => {
    let active = true;
    fetchPublicBookingConfig(bookingDateStr)
      .then((res) => {
        if (!active) return;
        setBookingConfig(res.config);
        setSlotCounts(res.slotCounts);
        if (isDateClosedForBooking(bookingDate, res.config, true).closed) {
          setBookingDate(findNextOpenBookingDate(bookingDate, res.config, true));
        }
        if (res.config.timeSlots.length > 0 && !res.config.timeSlots.includes(bookingTime)) {
          setBookingTime(res.config.timeSlots[0]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [bookingDateStr]);

  // Fetch customer's existing appointments to hide vehicles already booked on bookingDate
  useEffect(() => {
    if (!customerId) {
      setCustomerAppointments([]);
      return;
    }
    let active = true;
    api
      .get('/api/appointments', { params: { customer_id: Number(customerId), limit: 100 } })
      .then((res) => {
        if (!active) return;
        setCustomerAppointments(res.data?.data || []);
      })
      .catch(() => {
        if (active) setCustomerAppointments([]);
      });
    return () => {
      active = false;
    };
  }, [customerId]);

  const hasVehicleAppointmentOnDate = React.useCallback(
    (vId: number | string | null | undefined, dateStr: string) => {
      if (!vId) return false;
      const targetVid = Number(vId);
      return customerAppointments.some((apt: any) => {
        if (!['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'ARRIVED'].includes(apt.status)) return false;
        const aptVid = Number(apt.vehicle_id || apt.vehicle?.id);
        if (aptVid !== targetVid) return false;
        const aptDateStr =
          typeof apt.scheduled_date === 'string'
            ? apt.scheduled_date.substring(0, 10)
            : new Date(apt.scheduled_date).toISOString().substring(0, 10);
        return aptDateStr === dateStr;
      });
    },
    [customerAppointments]
  );

  // Form 1: Ẩn luôn xe đã có lịch hẹn trong ngày đang chọn
  const availableVehicles = useMemo(
    () =>
      activeCustomerVehicles.filter(
        (v: any) => !hasVehicleAppointmentOnDate(v.id, bookingDateStr)
      ),
    [activeCustomerVehicles, hasVehicleAppointmentOnDate, bookingDateStr]
  );
  const hiddenBookedVehicleCount = activeCustomerVehicles.length - availableVehicles.length;

  useEffect(() => {
    if (!customerId) return;
    if (availableVehicles.length === 0) {
      if (vehicleId !== '') setVehicleId('');
    } else if (!availableVehicles.some((v: any) => v.id.toString() === vehicleId)) {
      setVehicleId(String(availableVehicles[0].id));
    }
  }, [customerId, availableVehicles, vehicleId]);

  const selectedVehicle = activeCustomerVehicles.find((v: any) => v.id.toString() === vehicleId);

  const morningSlots = useMemo(
    () =>
      bookingConfig.timeSlots.filter((s) => {
        const [h] = s.split(':').map(Number);
        return (h || 0) < 12;
      }),
    [bookingConfig.timeSlots]
  );
  const afternoonSlots = useMemo(
    () =>
      bookingConfig.timeSlots.filter((s) => {
        const [h] = s.split(':').map(Number);
        return (h || 0) >= 12;
      }),
    [bookingConfig.timeSlots]
  );

  const isSlotUnavailable = React.useCallback(
    (date: Date, slot: string) => {
      if (isBookingSlotDisabledByTime(date, slot, bookingConfig.minLeadMinutes)) return true;
      if (
        bookingConfig.maxBookingsPerSlot > 0 &&
        toDateStr(date) === bookingDateStr &&
        (slotCounts[slot] || 0) >= bookingConfig.maxBookingsPerSlot
      ) {
        return true;
      }
      return false;
    },
    [bookingConfig.minLeadMinutes, bookingConfig.maxBookingsPerSlot, bookingDateStr, slotCounts]
  );

  const handleToggleService = (serviceId: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleToggleWarrantyItem = (id: string) => {
    setSelectedWarrantyItemIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!customerId) {
        setError('Vui lòng chọn khách hàng.');
        return;
      }
      if (activeCustomerVehicles.length === 0) {
        const msg = 'Khách hàng chưa có phương tiện. Vui lòng thêm xe trước khi đặt lịch!';
        setError(msg);
        toast.error(msg);
        setQuickVehicleOpen(true);
        return;
      }
      if (!vehicleId) {
        setError('Vui lòng chọn một phương tiện khả dụng hoặc đổi sang ngày khác để tiếp tục.');
        return;
      }
    }
    if (step === 2) {
      if (isWarranty) {
        if (selectedWarrantyItemIds.length === 0) {
          setError('Vui lòng chọn ít nhất 1 hạng mục dịch vụ/phụ tùng bảo hành.');
          return;
        }
        if (!symptomsDescription.trim()) {
          setError('Vui lòng nhập mô tả chi tiết hiện tượng sự cố.');
          return;
        }
      } else {
        if (selectedServiceIds.length === 0 && !notes.trim()) {
          setError('Vui lòng chọn dịch vụ hoặc mô tả tình trạng xe.');
          return;
        }
      }
    }
    setStep((prev) => (prev === 1 ? 2 : 3));
  };

  const handleBack = () => {
    setError(null);
    setStep((prev) => (prev === 3 ? 2 : 1));
  };

  const handleSubmit = async () => {
    if (!bookingDate || !bookingTime) {
      setError('Vui lòng chọn ngày và khung giờ tiếp nhận.');
      return;
    }
    const closedCheck = isDateClosedForBooking(bookingDate, bookingConfig, true);
    if (closedCheck.closed) {
      setError(closedCheck.reason || 'Xưởng không nhận đặt lịch vào ngày này.');
      return;
    }

    const dateStr = toDateStr(bookingDate);
    if (hasVehicleAppointmentOnDate(vehicleId, dateStr)) {
      setError('Xe này đã có lịch hẹn trong ngày được chọn. Vui lòng chọn ngày khác.');
      return;
    }

    const selectedDateTime = new Date(`${dateStr}T${bookingTime}`);
    if (selectedDateTime < new Date()) {
      setError('Không thể đặt lịch hẹn trong quá khứ.');
      return;
    }
    if (isSlotUnavailable(bookingDate, bookingTime)) {
      setError('Khung giờ đã chọn không còn khả dụng hoặc đã đủ số lượng xe tiếp nhận.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload: any = {
        customer_id: Number(customerId),
        vehicle_id: Number(vehicleId),
        scheduled_date: dateStr,
        scheduled_time: bookingTime,
        service_ids: isWarranty ? undefined : selectedServiceIds,
        notes: isWarranty ? symptomsDescription.trim() : notes,
        is_warranty: isWarranty,
      };

      if (isWarranty) {
        payload.warranty_item_ids = selectedWarrantyItemIds;
        payload.symptoms_description = symptomsDescription.trim();
        if (evidenceUrl.trim()) {
          payload.evidence_urls = [evidenceUrl.trim()];
        }
      }

      await dispatch(createAppointment(payload)).unwrap();
      toast.success(
        isWarranty
          ? 'Đặt lịch hẹn bảo hành thành công! Hồ sơ đã được chuyển tới Cố vấn dịch vụ.'
          : 'Đặt lịch hẹn thành công!'
      );
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err || 'Đã có lỗi xảy ra';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Calendar math for active month
  const year = bookingDate.getFullYear();
  const month = bookingDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0

  return (
    <>
      <div className="fixed inset-0 bg-on-surface/40 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
        <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
            <div>
              <h2 className="text-base font-bold text-slate-900">Đặt lịch hẹn mới</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Quy trình 3 bước đơn giản – Tiết kiệm thời gian, nhận xe đúng hẹn với đội ngũ kỹ thuật viên chuẩn hãng.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full hover:bg-slate-200/70 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl" data-icon="close">close</span>
            </button>
          </div>

          {/* Stepper Header (synchronized with customer-web) */}
          <div className="px-6 py-4 border-b border-slate-100 bg-white shrink-0">
            <div className="flex items-center justify-center gap-3 sm:gap-6">
              {/* Step 1 Pill */}
              <div
                onClick={() => setStep(1)}
                className={`flex items-center gap-2 cursor-pointer ${
                  step === 1
                    ? 'text-blue-600 font-bold'
                    : step > 1
                    ? 'text-blue-600/80 font-medium'
                    : 'text-slate-400 font-medium'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                    step === 1
                      ? 'bg-blue-600 text-white font-bold'
                      : step > 1
                      ? 'bg-blue-100 text-blue-700 font-semibold'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  1
                </div>
                <span className="text-xs">Chọn xe</span>
              </div>

              <div className="w-10 sm:w-12 h-0.5 bg-blue-500/40" />

              {/* Step 2 Pill */}
              <div
                onClick={() => {
                  if (customerId && vehicleId) setStep(2);
                }}
                className={`flex items-center gap-2 cursor-pointer ${
                  step === 2
                    ? 'text-blue-600 font-bold'
                    : step > 2
                    ? 'text-blue-600/80 font-medium'
                    : 'text-slate-400 font-medium'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                    step === 2
                      ? 'bg-blue-600 text-white font-bold'
                      : step > 2
                      ? 'bg-blue-100 text-blue-700 font-semibold'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  2
                </div>
                <span className="text-xs">Dịch vụ &amp; Mô tả</span>
              </div>

              <div className="w-10 sm:w-12 h-0.5 bg-blue-500/40" />

              {/* Step 3 Pill */}
              <div
                onClick={() => {
                  if (
                    customerId &&
                    vehicleId &&
                    (isWarranty
                      ? selectedWarrantyItemIds.length > 0 && symptomsDescription.trim()
                      : selectedServiceIds.length > 0 || notes.trim())
                  ) {
                    setStep(3);
                  }
                }}
                className={`flex items-center gap-2 cursor-pointer ${
                  step === 3 ? 'text-blue-600 font-bold' : 'text-slate-400 font-medium'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                    step === 3 ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  3
                </div>
                <span className="text-xs">Ngày &amp; Giờ</span>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto flex-1 space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-base" data-icon="error">error</span>
                <span>{error}</span>
              </div>
            )}

            {/* STEP 1: CHỌN KHÁCH HÀNG & XE */}
            {step === 1 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                      1
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">Chọn xe cần làm dịch vụ</h3>
                  </div>
                  <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Hồ sơ xe cập nhật
                  </span>
                </div>
                <p className="text-xs text-slate-500 -mt-3">
                  Chọn khách hàng và phương tiện từ hồ sơ đã đăng ký tại xưởng
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-8 flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Khách hàng <span className="text-rose-500">*</span>
                    </label>
                    <input
                      list="customers-list"
                      value={customerSearch}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomerSearch(val);
                        setError(null);
                        const match = customers.find((c) => `${c.fullName} - ${c.phone}` === val);
                        if (match) {
                          setCustomerId(match.id.toString());
                          setVehicleId('');
                          const activeCars = (match.vehicles || []).filter(
                            (v: any) => v.status !== 'INACTIVE' && v.isActive !== false
                          );
                          if (activeCars.length === 0) {
                            toast.error('Vui lòng thêm xe cho khách hàng trước khi đặt lịch!');
                            setQuickVehicleOpen(true);
                          }
                        } else {
                          setCustomerId('');
                          setVehicleId('');
                        }
                      }}
                      disabled={fetchingData}
                      placeholder="-- Nhập tên hoặc SĐT để tìm khách hàng --"
                      className="h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    />
                    <datalist id="customers-list">
                      {customers.map((c) => (
                        <option key={c.id} value={`${c.fullName} - ${c.phone}`} />
                      ))}
                    </datalist>
                  </div>

                  <div className="sm:col-span-4 flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700">Ngày hẹn dự kiến</label>
                    <input
                      type="date"
                      value={bookingDateStr}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        const nextD = new Date(`${e.target.value}T00:00:00`);
                        const todayStart = new Date();
                        todayStart.setHours(0, 0, 0, 0);
                        if (nextD < todayStart) {
                          toast.error('Không thể chọn ngày trong quá khứ.');
                          return;
                        }
                        const closedCheck = isDateClosedForBooking(nextD, bookingConfig, true);
                        if (closedCheck.closed) {
                          toast.error(closedCheck.reason || 'Xưởng không nhận đặt lịch vào ngày này.');
                          return;
                        }
                        setBookingDate(nextD);
                      }}
                      className="h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>

                {customerId && activeCustomerVehicles.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-500">
                      {hiddenBookedVehicleCount > 0
                        ? `Đã tự động ẩn ${hiddenBookedVehicleCount} xe đã có lịch hẹn trong ngày ${bookingDate.getDate()}/${month + 1}/${year}.`
                        : `Danh sách phương tiện khả dụng ngày ${bookingDate.getDate()}/${month + 1}/${year}:`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setQuickVehicleOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]">add</span>
                      <span>Thêm phương tiện mới</span>
                    </button>
                  </div>
                )}

                {/* Vehicle Selection Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {!customerId ? (
                    <div className="col-span-full p-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                      <span className="material-symbols-outlined text-3xl text-slate-400 mb-1">person_search</span>
                      <p className="text-sm font-semibold text-slate-700">Chưa chọn khách hàng</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Vui lòng tìm và chọn khách hàng ở trên để hiển thị danh sách xe.
                      </p>
                    </div>
                  ) : activeCustomerVehicles.length === 0 ? (
                    <div className="col-span-full p-6 text-center bg-amber-50/70 border border-dashed border-amber-300 rounded-2xl">
                      <span className="material-symbols-outlined text-3xl text-amber-600 mb-1">directions_car</span>
                      <p className="text-sm font-bold text-amber-950">Vui lòng thêm xe trước khi đặt lịch</p>
                      <p className="text-xs text-amber-800 mt-1">
                        Khách hàng này chưa có phương tiện nào đang hoạt động trong hồ sơ.
                      </p>
                      <button
                        type="button"
                        onClick={() => setQuickVehicleOpen(true)}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">add</span>
                        + Thêm phương tiện
                      </button>
                    </div>
                  ) : availableVehicles.length === 0 ? (
                    <div className="col-span-full p-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                      <span className="material-symbols-outlined text-3xl text-slate-400 mb-1">event_busy</span>
                      <p className="text-sm font-semibold text-slate-800">
                        Tất cả xe của khách đã có lịch hẹn trong ngày {bookingDate.getDate()}/{month + 1}/{year}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Vui lòng chọn ngày hẹn dự kiến khác ở trên hoặc thêm phương tiện mới cho khách hàng.
                      </p>
                      <button
                        type="button"
                        onClick={() => setQuickVehicleOpen(true)}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">add</span>
                        + Thêm phương tiện mới
                      </button>
                    </div>
                  ) : (
                    availableVehicles.map((v: any) => {
                      const isSelected = vehicleId === v.id.toString();
                      return (
                        <div
                          key={v.id}
                          onClick={() => {
                            setVehicleId(v.id.toString());
                            setError(null);
                          }}
                          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/20 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="px-2.5 py-0.5 bg-slate-100 rounded text-xs font-mono font-bold text-slate-800">
                                {v.licensePlate}
                              </span>
                              <div
                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                  isSelected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'
                                }`}
                              >
                                {isSelected && <CheckIcon />}
                              </div>
                            </div>
                            <h4 className="font-bold text-sm text-slate-900 leading-snug">
                              {v.make} {v.model}
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {v.color ? `Màu: ${v.color}` : 'Phương tiện'} {v.year ? `• Đời: ${v.year}` : ''}
                            </p>
                          </div>
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <span className="text-emerald-700 flex items-center gap-1 font-medium">
                              <span className="material-symbols-outlined text-[14px]">check_circle</span>
                              Hoạt động
                            </span>
                            <span className={isSelected ? 'text-blue-600 font-bold' : 'text-slate-400'}>
                              {isSelected ? 'Đang chọn' : 'Chọn xe'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: DỊCH VỤ YÊU CẦU & MÔ TẢ TÌNH TRẠNG */}
            {step === 2 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                    2
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">Dịch vụ yêu cầu &amp; Mô tả tình trạng</h3>
                </div>
                <p className="text-xs text-slate-500 -mt-3">
                  Lựa chọn đặt lịch bảo dưỡng định kỳ, dịch vụ sửa chữa hoặc tiếp nhận bảo hành xe (0đ)
                </p>

                {/* Option switch: Dịch vụ thông thường vs Bảo hành */}
                <div className="flex p-1 bg-slate-100 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setIsWarranty(false)}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      !isWarranty
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">build_circle</span>
                    Dịch vụ thông thường
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsWarranty(true);
                      if (vehicleId) loadVehicleWarranty(Number(vehicleId));
                    }}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isWarranty
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">verified_user</span>
                    Lịch hẹn Bảo hành (0 đồng)
                  </button>
                </div>

                {!isWarranty ? (
                  <>
                    {fetchingData ? (
                      <p className="text-xs text-slate-500">Đang tải danh sách dịch vụ...</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[280px] overflow-y-auto pr-1">
                        {services.map((srv, idx) => {
                          const isChecked = selectedServiceIds.includes(srv.id);
                          return (
                            <div
                              key={srv.id}
                              onClick={() => handleToggleService(srv.id)}
                              className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                                isChecked
                                  ? 'border-blue-600 bg-blue-50/20 shadow-xs'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div
                                className={`w-5 h-5 mt-0.5 rounded-lg border flex items-center justify-center shrink-0 ${
                                  isChecked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'
                                }`}
                              >
                                {isChecked && <CheckIcon />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  <span className="material-symbols-outlined text-blue-600 text-[16px]">
                                    {getServiceIcon(srv.name || '')}
                                  </span>
                                  <h4 className="font-bold text-xs text-slate-900">{srv.name}</h4>
                                  {idx === 0 && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-600 text-white">
                                      Phổ biến
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 leading-relaxed">
                                  {srv.description || 'Kiểm tra và thực hiện theo tiêu chuẩn kỹ thuật của xưởng.'}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Detailed Symptom Notes Textarea */}
                    <div>
                      <div className="mb-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Mô tả chi tiết tình trạng xe (Tiếng kêu lạ, đèn cảnh báo taplo, yêu cầu riêng...)
                        </label>
                      </div>
                      <textarea
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none leading-relaxed"
                        placeholder="Nhập mô tả tình trạng xe của khách hàng (nếu có)..."
                      />
                      <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">info</span>
                        Nhân viên có thể ghi chú thêm thông tin phản ánh từ khách hàng qua điện thoại.
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    {/* Explanatory Warranty Banner */}
                    <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-800">
                      <span className="material-symbols-outlined text-emerald-600 text-lg shrink-0 mt-0.5">verified_user</span>
                      <div>
                        <span className="font-bold text-emerald-900">Tiếp nhận lịch hẹn Bảo hành xe chính hãng (0 đồng)</span>
                        <p className="text-[11px] text-emerald-700 mt-0.5 leading-relaxed">
                          Áp dụng cho các phụ tùng hoặc dịch vụ còn trong hạn bảo hành hoặc diện đề xuất Thiện chí. Miễn phí kiểm tra và linh kiện thay thế 100%.
                        </p>
                      </div>
                    </div>

                    {/* Warranty Items List */}
                    {warrantyLoading ? (
                      <div className="p-8 text-center text-slate-500">
                        <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                        <p className="text-xs">Đang kiểm tra các hạng mục bảo hành của xe...</p>
                      </div>
                    ) : warrantyItems.length === 0 ? (
                      <div className="p-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl space-y-2">
                        <span className="material-symbols-outlined text-3xl text-slate-400">inventory_2</span>
                        <p className="text-xs font-bold text-slate-700">Xe này chưa có hạng mục nào trong thời hạn bảo hành</p>
                        <p className="text-[11px] text-slate-500">
                          Nếu xe gặp sự cố phát sinh ngoài chính sách, vui lòng chuyển sang "Dịch vụ thông thường" bên trên để tạo lịch kiểm tra.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <label className="text-xs font-bold text-slate-700 block">
                          Chọn các hạng mục cần bảo hành <span className="text-rose-500">*</span>
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[260px] overflow-y-auto pr-1">
                          {warrantyItems.map((item) => {
                            const compositeKey = getWarrantyCompositeKey(item);
                            const isChecked = selectedWarrantyItemIds.includes(compositeKey);
                            const isGreen = item.status === 'VALID';
                            return (
                              <div
                                key={compositeKey}
                                onClick={() => handleToggleWarrantyItem(compositeKey)}
                                className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                                  isChecked
                                    ? 'border-emerald-600 bg-emerald-50/30 shadow-xs'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                              >
                                <div
                                  className={`w-5 h-5 mt-0.5 rounded-lg border flex items-center justify-center shrink-0 ${
                                    isChecked ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300'
                                  }`}
                                >
                                  {isChecked && <CheckIcon />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                                    <span
                                      className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                                        item.type === 'SERVICE' ? 'bg-blue-100 text-blue-700' : 'bg-indigo-100 text-indigo-700'
                                      }`}
                                    >
                                      {item.type === 'SERVICE' ? 'Dịch vụ' : 'Phụ tùng'}
                                    </span>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                      Còn hạn ({item.warrantyMonths} tháng)
                                    </span>
                                  </div>
                                  <h4 className="font-bold text-xs text-slate-900 leading-snug">{item.name}</h4>
                                  <div className="text-[10px] text-slate-500 mt-1 space-y-0.5">
                                    <div>Phiếu gốc: <strong className="text-slate-700">{item.woNumber}</strong></div>
                                    <div className="font-mono tabular-nums">
                                      Hết hạn: {item.expirationDate ? new Date(item.expirationDate).toLocaleDateString('vi-VN') : '—'}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Symptoms Description (Required) */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700">
                          Mô tả chi tiết hiện tượng sự cố từ khách hàng <span className="text-rose-500">*</span>
                        </label>
                        <span className="text-[10px] text-slate-400">Bắt buộc</span>
                      </div>
                      <textarea
                        rows={3}
                        value={symptomsDescription}
                        onChange={(e) => setSymptomsDescription(e.target.value)}
                        className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none leading-relaxed"
                        placeholder="Mô tả cụ thể hiện tượng hư hỏng, tiếng ồn hoặc đèn báo do khách phản ánh..."
                      />
                    </div>

                    {/* Evidence URL (Optional) */}
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">
                        Đường dẫn hình ảnh / video minh chứng (tùy chọn)
                      </label>
                      <input
                        type="text"
                        value={evidenceUrl}
                        onChange={(e) => setEvidenceUrl(e.target.value)}
                        placeholder="https://... (link Google Drive, ảnh hoặc video clip âm thanh)"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: CHỌN NGÀY & KHUNG GIỜ TIẾP NHẬN */}
            {step === 3 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                    3
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">Chọn ngày &amp; khung giờ tiếp nhận</h3>
                </div>
                <p className="text-xs text-slate-500 -mt-3">
                  Hệ thống phân bổ khoang sửa chữa thông minh tránh tình trạng chờ đợi quá 10 phút
                </p>

                {/* Calendar Picker + Time Slots */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left: Mini Calendar */}
                  <div className="lg:col-span-5 p-4 rounded-2xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-blue-600 text-lg">calendar_month</span>
                        <h4 className="font-bold text-xs text-slate-900">
                          Tháng {month + 1} / {year}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1">
                        {(() => {
                          const now = new Date();
                          const isPrevMonthPast =
                            year < now.getFullYear() || (year === now.getFullYear() && month <= now.getMonth());
                          return (
                            <button
                              type="button"
                              disabled={isPrevMonthPast}
                              onClick={() => {
                                const d = new Date(bookingDate);
                                d.setMonth(d.getMonth() - 1);
                                setBookingDate(d);
                              }}
                              className="w-6 h-6 rounded hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-slate-500 cursor-pointer"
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
                          className="w-6 h-6 rounded hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                        >
                          ›
                        </button>
                      </div>
                    </div>

                    {/* Mini Day of Week Header */}
                    <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-500 mb-2">
                      <span>T2</span>
                      <span>T3</span>
                      <span>T4</span>
                      <span>T5</span>
                      <span>T6</span>
                      <span>T7</span>
                      <span className="text-red-500">CN</span>
                    </div>

                    {/* Mini Day Grid */}
                    <div className="grid grid-cols-7 gap-1 text-center text-xs">
                      {Array.from({ length: firstDayOffset }, (_, idx) => (
                        <div key={`empty-${idx}`} className="h-7" />
                      ))}
                      {Array.from({ length: daysInMonth }, (_, i) => {
                        const dayNum = i + 1;
                        const cellDate = new Date(year, month, dayNum);
                        const cellDateStr = toDateStr(cellDate);
                        const todayStart = new Date();
                        todayStart.setHours(0, 0, 0, 0);
                        const isPastDay = cellDate < todayStart;
                        const closedCheck = isDateClosedForBooking(cellDate, bookingConfig, true);
                        const isVehicleBooked = hasVehicleAppointmentOnDate(vehicleId, cellDateStr);
                        const isDisabled = isPastDay || closedCheck.closed || isVehicleBooked;
                        const isSelectedDay = bookingDate.getDate() === dayNum;
                        return (
                          <button
                            key={dayNum}
                            type="button"
                            disabled={isDisabled}
                            title={
                              isVehicleBooked
                                ? 'Xe đã chọn đã có lịch hẹn trong ngày này'
                                : closedCheck.closed
                                  ? closedCheck.reason
                                  : undefined
                            }
                            onClick={() => {
                              const newD = new Date(year, month, dayNum);
                              setBookingDate(newD);
                              if (isSlotUnavailable(newD, bookingTime)) {
                                const nextSlot = bookingConfig.timeSlots.find(
                                  (s) => !isSlotUnavailable(newD, s)
                                );
                                if (nextSlot) setBookingTime(nextSlot);
                              }
                            }}
                            className={`h-7 rounded-lg font-medium font-mono tabular-nums text-xs flex items-center justify-center transition-all ${
                              isVehicleBooked
                                ? 'bg-amber-50 text-amber-500 border border-amber-200 cursor-not-allowed'
                                : isDisabled
                                  ? 'text-slate-300 cursor-not-allowed line-through'
                                  : isSelectedDay
                                    ? 'bg-blue-600 text-white font-bold shadow-sm cursor-pointer'
                                    : 'hover:bg-slate-100 text-slate-700 cursor-pointer'
                            }`}
                          >
                            {dayNum}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                        <span>
                          Ngày đang chọn:{' '}
                          <strong className="text-slate-800 font-mono tabular-nums">
                            {bookingDate.getDate()}/{month + 1}
                          </strong>
                        </span>
                      </span>
                      <span className="whitespace-nowrap">
                        Giờ nhận xe ({bookingConfig.openTime} - {bookingConfig.closeTime})
                      </span>
                    </div>
                  </div>

                  {/* Right: Morning & Afternoon Slots */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Morning Slots */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-amber-500 text-base">wb_sunny</span>
                          Buổi sáng
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {morningSlots.filter((s) => !isSlotUnavailable(bookingDate, s)).length}/{morningSlots.length} khung giờ sẵn sàng
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {morningSlots.map((slot) => {
                          const isSelected = bookingTime === slot;
                          const isSlotFull =
                            bookingConfig.maxBookingsPerSlot > 0 &&
                            (slotCounts[slot] || 0) >= bookingConfig.maxBookingsPerSlot;
                          const isDisabled = isSlotUnavailable(bookingDate, slot);
                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => setBookingTime(slot)}
                              className={`py-2 rounded-xl text-xs font-semibold font-mono tabular-nums transition-all border ${
                                isDisabled
                                  ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed line-through'
                                  : isSelected
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm cursor-pointer'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 cursor-pointer'
                              }`}
                            >
                              {slot} {isSlotFull ? '(Đầy)' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Afternoon Slots */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-blue-500 text-base">wb_twilight</span>
                          Buổi chiều
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {afternoonSlots.filter((s) => !isSlotUnavailable(bookingDate, s)).length}/{afternoonSlots.length} khung giờ sẵn sàng
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {afternoonSlots.map((slot) => {
                          const isSelected = bookingTime === slot;
                          const isSlotFull =
                            bookingConfig.maxBookingsPerSlot > 0 &&
                            (slotCounts[slot] || 0) >= bookingConfig.maxBookingsPerSlot;
                          const isDisabled = isSlotUnavailable(bookingDate, slot);
                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => setBookingTime(slot)}
                              className={`py-2 rounded-xl text-xs font-semibold font-mono tabular-nums transition-all border ${
                                isDisabled
                                  ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed line-through'
                                  : isSelected
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm cursor-pointer'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 cursor-pointer'
                              }`}
                            >
                              {slot} {isSlotFull ? '(Đầy)' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Operational Note */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
                      <span className="material-symbols-outlined text-blue-600 text-base shrink-0 mt-0.5">
                        schedule
                      </span>
                      <p className="text-[11px] leading-relaxed">
                        <strong>Lưu ý điều phối:</strong> Thời gian xử lý thực tế phụ thuộc vào gói dịch vụ đã chọn ({selectedServiceIds.length} hạng mục) và kết quả kiểm tra kỹ thuật khi tiếp nhận xe tại xưởng.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom Appointment Summary Box */}
                <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  isWarranty
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-blue-50/60 border-blue-100'
                }`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0 ${
                      isWarranty ? 'bg-emerald-600' : 'bg-blue-600'
                    }`}>
                      <span className="material-symbols-outlined text-lg">
                        {isWarranty ? 'verified_user' : 'task_alt'}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-slate-900 font-bold">Tóm tắt phiếu đặt hẹn:</strong>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isWarranty
                            ? 'bg-emerald-200 text-emerald-900 border border-emerald-300'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {isWarranty ? 'Bảo hành chính hãng (0đ)' : 'Ưu tiên phục vụ'}
                        </span>
                      </div>
                      <p className="text-slate-700 mt-0.5">
                        {selectedVehicle ? `${selectedVehicle.make} ${selectedVehicle.model} (${selectedVehicle.licensePlate})` : 'Chưa chọn xe'} • {isWarranty ? `${selectedWarrantyItemIds.length} mục bảo hành` : `${selectedServiceIds.length} dịch vụ chọn`} •{' '}
                        <strong className={isWarranty ? 'text-emerald-700' : 'text-blue-700'}>
                          {bookingTime} - Ngày {bookingDate.getDate()}/{month + 1}/{year}
                        </strong>{' '}
                        • Khách hàng: <strong>{selectedCustomer?.fullName || '—'}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-slate-500 shrink-0">
                    <span className="block font-semibold text-emerald-700">
                      {isWarranty ? 'Miễn phí kiểm tra & thay thế linh kiện' : 'Miễn phí rửa xe & hút bụi'}
                    </span>
                    <span>{isWarranty ? 'Áp dụng bảo hành chuẩn hãng' : 'Tặng kèm gói kiểm tra an toàn'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Modal Navigation Buttons */}
          <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={loading}
                className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                Quay lại
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-all cursor-pointer"
              >
                Đóng
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                Tiếp tục
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={handleSubmit}
                className="px-7 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                {loading && (
                  <span className="material-symbols-outlined animate-spin text-sm" data-icon="progress_activity">
                    progress_activity
                  </span>
                )}
                {loading ? 'Đang xử lý...' : 'Xác nhận đặt lịch'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Reusable Validated Add Vehicle Modal */}
      {customerId && (
        <QuickAddVehicleModal
          isOpen={quickVehicleOpen}
          customerId={customerId}
          customerName={selectedCustomer?.fullName}
          onClose={() => setQuickVehicleOpen(false)}
          onSuccess={(created) => {
            setCustomers((prev) =>
              prev.map((c) =>
                c.id.toString() === customerId
                  ? { ...c, vehicles: [...(c.vehicles || []), created] }
                  : c
              )
            );
            setVehicleId(String(created.id));
            setError(null);
          }}
        />
      )}
    </>
  );
}
