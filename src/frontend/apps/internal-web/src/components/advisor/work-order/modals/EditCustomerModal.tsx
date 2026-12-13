'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { updateCustomerInfo } from '@/lib/api/work-order.api';
import { AdvisorEditModalShell } from '@/components/advisor/common/ModalPortal';

interface EditCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: {
    id: number;
    full_name?: string;
    phone?: string;
    email?: string;
    address?: string;
  } | null;
  onSuccess: () => void;
}

export default function EditCustomerModal({
  isOpen,
  onClose,
  customer,
  onSuccess,
}: EditCustomerModalProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (customer && isOpen) {
      queueMicrotask(() => {
        setFullName(customer.full_name || '');
        setPhone(customer.phone || '');
        setEmail(customer.email || '');
        setAddress(customer.address || '');
      });
    }
  }, [customer, isOpen]);

  if (!isOpen || !customer) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Họ và tên khách hàng không được để trống');
      return;
    }
    if (!phone.trim()) {
      toast.error('Số điện thoại không được để trống');
      return;
    }

    try {
      setSubmitting(true);
      const res = await updateCustomerInfo(customer.id, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
      });

      if (res && !res.success) {
        throw new Error(res.message || 'Lỗi khi cập nhật thông tin khách hàng');
      }

      toast.success('Cập nhật thông tin khách hàng thành công!');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e?.response?.data?.message || e?.message || 'Lỗi khi cập nhật khách hàng');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdvisorEditModalShell
      onClose={onClose}
      titleId="edit-customer-title"
      title="Sửa Thông Tin Khách Hàng"
      subtitle="Cập nhật tên, số điện thoại liên hệ và email"
      icon="person"
      iconBgClass="bg-[#0c2340]"
      submitBtnClass="bg-[#0c2340] hover:bg-[#07172c]"
      submitting={submitting}
      onSubmit={handleSubmit}
    >
          {/* Họ và tên */}
          <div>
            <label className="block font-bold text-zinc-700 mb-1">
              Họ và tên khách hàng <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="VD: Nguyễn Văn A"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 font-bold text-sm text-zinc-900 focus:outline-none focus:border-[#0050cd] focus:bg-white"
              required
            />
          </div>

          {/* SĐT & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-zinc-700 mb-1">
                Số điện thoại <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="VD: 0901234567"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 font-mono font-bold text-zinc-900 focus:outline-none focus:border-[#0050cd] focus:bg-white"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Địa chỉ Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="VD: email@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 font-medium text-zinc-800 focus:outline-none focus:border-[#0050cd] focus:bg-white"
              />
            </div>
          </div>

          {/* Địa chỉ */}
          <div>
            <label className="block font-bold text-zinc-700 mb-1">Địa chỉ liên hệ</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="VD: 123 Nguyễn Huệ, Q.1, TP.HCM"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 font-medium text-zinc-800 focus:outline-none focus:border-[#0050cd] focus:bg-white"
            />
          </div>

    </AdvisorEditModalShell>
  );
}
