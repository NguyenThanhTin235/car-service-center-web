'use client';

import React from 'react';
import {
  SharedAuthAlert,
  SharedAuthField,
  SharedAuthPasswordToggle,
  SharedAuthSubmitButton,
  type SharedAuthFieldProps,
} from '@car-service-center/ui';

export function AuthAlert(props: { variant?: 'error' | 'success' | 'lock'; children: React.ReactNode }) {
  return <SharedAuthAlert {...props} theme="customer" />;
}

export type AuthFieldProps = Omit<SharedAuthFieldProps, 'theme'>;

export function AuthField(props: AuthFieldProps) {
  return <SharedAuthField {...props} theme="customer" />;
}

export function AuthPasswordToggle(props: { visible: boolean; onToggle: () => void; disabled?: boolean }) {
  return <SharedAuthPasswordToggle {...props} theme="customer" />;
}

export function AuthSubmitButton(props: {
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  icon?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return <SharedAuthSubmitButton {...props} theme="customer" />;
}
