// Server-side pricing helpers. Never trust amounts sent from the client.

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const calcShipping = (subtotal) => {
  const flat = Number(process.env.SHIPPING_FLAT_RATE || 60);
  const freeAbove = Number(process.env.FREE_SHIPPING_ABOVE || 999);
  if (subtotal <= 0) return 0;
  return subtotal >= freeAbove ? 0 : flat;
};

export const calcTax = (subtotal) => {
  const rate = Number(process.env.GST_RATE || 0.18);
  return round2(subtotal * rate);
};

export const calcTotals = (itemsSubtotal) => {
  const subtotal = round2(itemsSubtotal);
  const shipping = round2(calcShipping(subtotal));
  const tax = round2(calcTax(subtotal));
  const total = round2(subtotal + shipping + tax);
  return { subtotal, shipping, tax, total };
};
