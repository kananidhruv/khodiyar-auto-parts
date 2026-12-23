export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// Mirror of server pricing for display only. Server always recalculates.
export const calcTotalsClient = (subtotal) => {
  const flat = 60;
  const freeAbove = 999;
  const gstRate = 0.18;
  const s = round2(subtotal);
  const shipping = s >= freeAbove || s <= 0 ? 0 : flat;
  const tax = round2(s * gstRate);
  return { subtotal: s, shipping, tax, total: round2(s + shipping + tax), freeAbove };
};

export const formatDate = (d) => {
  if (!d) return '-';
  return new Date(d).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

export const statusBadgeClass = (status) => {
  if (['Paid', 'Delivered', 'Confirmed', 'Packed'].includes(status)) return 'badge-paid';
  if (['Failed', 'Cancelled', 'Refunded'].includes(status)) return 'badge-failed';
  return 'badge-pending';
};
