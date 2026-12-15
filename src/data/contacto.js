export const WHATSAPP = '56987401906';

// Cuenta PayPal que recibe los pagos desde fuera de Chile.
export const PAYPAL_EMAIL = 'maxinvitaciones@gmail.com';

// Link de pago de PayPal (botón clásico "Comprar ahora"). Sin monto, la clienta escribe cuánto paga.
export const linkPaypal = ({ montoUSD, concepto = 'Invitación digital Max Invitaciones' } = {}) => {
    const params = new URLSearchParams({
        cmd: '_xclick',
        business: PAYPAL_EMAIL,
        item_name: concepto,
        currency_code: 'USD',
        no_shipping: '1',
    });
    if (montoUSD) params.set('amount', String(montoUSD));
    return `https://www.paypal.com/cgi-bin/webscr?${params}`;
};

export const linkWhatsApp = (mensaje) =>
    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
