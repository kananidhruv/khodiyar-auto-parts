// Central store contact details (editable via frontend/.env)
export const store = {
  name: import.meta.env.VITE_STORE_NAME || 'Khodiyar Auto Parts',
  phoneDisplay: import.meta.env.VITE_STORE_PHONE || '+91 99988 61736',
  phoneTel: (import.meta.env.VITE_STORE_PHONE || '+91 99988 61736').replace(/\s+/g, ''),
  whatsapp: (import.meta.env.VITE_WHATSAPP_NUMBER || '919998861736').replace(/[^\d]/g, ''),
  email: import.meta.env.VITE_STORE_EMAIL || 'info@khodiyarautoparts.example',
  address: import.meta.env.VITE_STORE_ADDRESS ||
    'Masum Vidhyalay Building, Pedak Road, Opposite RTO, Shakti Society, Arya Nagar, Rajkot, Gujarat - 360003',
};

export const callUrl = `tel:${store.phoneTel}`;

export const whatsappUrl = (message = 'Hello Khodiyar Auto Parts, I would like to enquire about a two-wheeler spare part.') =>
  `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(message)}`;

// Opens Google Maps directions to the store address
export const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(store.address)}`;
