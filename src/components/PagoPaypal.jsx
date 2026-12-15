import { linkPaypal } from '../data/contacto.js';

const Marca = () => (
  <span className="font-extrabold italic whitespace-nowrap">
    <span className="text-[#003087]">Pay</span>
    <span className="text-[#0070ba]">Pal</span>
  </span>
);

const enlace =
  'underline decoration-tinta/25 underline-offset-4 hover:decoration-tinta';

const PagoPaypal = ({ tarifas = [], concepto }) => {
  const varias = tarifas.length > 1;

  return (
    <aside className="flex items-center gap-3 sm:gap-4">
      <span className="pago-escena" aria-hidden="true">
        <span className="pago-globo" />
        <span className="pago-avion" />
      </span>

      <p className="text-[15px] font-semibold leading-snug text-tinta sm:text-[16px]">
        ¿Estás fuera de Chile? Paga con <Marca />
        <br />
        {tarifas.map((t, i) => (
          <span key={t.etiqueta}>
            {i > 0 && ' · '}
            <a
              href={linkPaypal({
                montoUSD: t.valorUSD,
                concepto: varias ? `${concepto} (${t.etiqueta})` : concepto,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className={enlace}
            >
              {varias ? `${t.etiqueta} ${t.precioUSD}` : `Pagar ${t.precioUSD}`}
            </a>
          </span>
        ))}
      </p>
    </aside>
  );
};

export default PagoPaypal;
