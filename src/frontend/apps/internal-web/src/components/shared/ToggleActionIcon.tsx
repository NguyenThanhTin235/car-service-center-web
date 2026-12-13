import React from 'react';

interface ToggleActionIconProps {
  /** Trạng thái hiện tại của bản ghi: true = đang bật (hiển thị icon tắt), false = đang tắt (hiển thị icon bật) */
  isActive: boolean;
}

export default function ToggleActionIcon({ isActive }: ToggleActionIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 shrink-0"
      fill="currentColor"
      aria-hidden="true"
    >
      {isActive ? (
        <path d="M17 7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h10c2.76 0 5-2.24 5-5s-2.24-5-5-5zm0 8c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z" />
      ) : (
        <path d="M17 7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h10c2.76 0 5-2.24 5-5s-2.24-5-5-5zM7 15c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z" />
      )}
    </svg>
  );
}
