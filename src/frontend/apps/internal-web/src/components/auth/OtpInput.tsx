'use client';

import { SharedOtpInput } from '@car-service-center/ui';

interface OtpInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  length?: number;
  disabled?: boolean;
}

export default function OtpInput(props: OtpInputProps) {
  return <SharedOtpInput {...props} variant="internal" />;
}
