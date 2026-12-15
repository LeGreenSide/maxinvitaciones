import { PAYPAL, linkWhatsApp } from '../data/contacto.js';

const PagoPaypal = () => {
  const href = PAYPAL
    ? PAYPAL
    : linkWhatsApp('Hola! Estoy fuera de Chile y quiero pagar mi invitación con PayPal 🌎');

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 rounded-[20px] pr-2 transition-transform hover:-translate-y-0.5 sm:gap-4"
    >
      <span className="pago-escena" aria-hidden="true">
        <span className="pago-globo" />
        <span className="pago-avion" />
      </span>

      <p className="text-[15px] font-semibold leading-snug text-tinta sm:text-[16px]">
        ¿Estás fuera de Chile?
        <br />
        <span className="underline decoration-tinta/25 underline-offset-4 group-hover:decoration-tinta">
          Paga con{' '}
          <span className="font-extrabold italic whitespace-nowrap">
            <span className="text-[#003087]">Pay</span>
            <span className="text-[#0070ba]">Pal</span>
          </span>
        </span>
      </p>
    </a>
  );
};

export default PagoPaypal;
