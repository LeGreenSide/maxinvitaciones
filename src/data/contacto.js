export const WHATSAPP = '56987401906';

// Link de PayPal (por ejemplo 'https://paypal.me/maxinvitaciones'). Mientras esté vacío,
// el aviso de PayPal abre WhatsApp para pedir el link de pago.
export const PAYPAL = '';

export const linkWhatsApp = (mensaje) =>
    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
