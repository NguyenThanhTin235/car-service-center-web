'use client';

import {
  SharedAddressAutocompleteInput,
  type SharedAddressAutocompleteInputProps,
} from '@car-service-center/ui';

export default function AddressAutocompleteInput(props: Omit<SharedAddressAutocompleteInputProps, 'variant'>) {
  return (
    <SharedAddressAutocompleteInput
      placeholder="Số nhà, tên đường, phường/xã..."
      {...props}
      variant="internal"
    />
  );
}
