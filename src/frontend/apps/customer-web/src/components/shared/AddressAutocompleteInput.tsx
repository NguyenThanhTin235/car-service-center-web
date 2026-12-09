'use client';

import {
  SharedAddressAutocompleteInput,
  type SharedAddressAutocompleteInputProps,
} from '@car-service-center/ui';

export default function AddressAutocompleteInput(props: Omit<SharedAddressAutocompleteInputProps, 'variant'>) {
  return <SharedAddressAutocompleteInput {...props} variant="customer" />;
}
