export const formatINR = (amount: number | null | undefined): string => {
  const num = Number(amount ?? 0);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

export const formatIndianPhone = (digits: string): string => {
  const clean = digits.replace(/\D/g, '').slice(-10);
  if (clean.length <= 5) return clean;
  return `${clean.slice(0, 5)} ${clean.slice(5)}`;
};

export const toE164Phone = (digits: string): string => {
  const clean = digits.replace(/\D/g, '');
  if (clean.length === 10) return `+91${clean}`;
  return digits.startsWith('+') ? digits : `+${clean}`;
};

export const formatDistance = (km?: number): string => {
  if (km === undefined || km === null) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
};

export const formatDateTime = (iso?: string | null): string => {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};
