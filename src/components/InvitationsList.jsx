import { useState } from 'react';
import InvitationSection from './InvitationSection.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';
import { PRECIOS } from '../data/pricing.js';
import PagoPaypal from './PagoPaypal.jsx';

const TODAS = 'todas';

const InvitationsList = ({
  items,
  titulo,
  subtitulo = 'Dale play a una invitación para verla en movimiento.',
  tarifas = ['completa', 'simple'],
  categorias = {},
  alt,
  mensaje,
  vacio,
  concepto,
}) => {
  const [filtro, setFiltro] = useState(TODAS);

  const presentes = [...new Set(items.map((inv) => inv.category))].filter(
    (c) => categorias[c]
  );
  const visibles =
    filtro === TODAS ? items : items.filter((inv) => inv.category === filtro);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-2">
        <h2 className="titular text-4xl md:text-5xl lg:text-[54px]">{titulo}</h2>
        {items.length > 0 && (
          <p className="text-[17px] text-tinta-2">{subtitulo}</p>
        )}
      </div>

      <div className="mb-8 flex flex-col gap-6 sm:mb-10 md:flex-row md:items-center md:justify-between md:gap-10">
        <ul className="flex flex-col gap-1.5">
          {tarifas.map((clave) => {
            const tarifa = PRECIOS[clave];
            return (
              <li
                key={clave}
                className="text-[15px] leading-snug text-tinta-2 sm:text-[16px]"
              >
                <span className="font-bold text-tinta">{tarifa.precio}</span>{' '}
                <span className="text-tinta-2/80">({tarifa.precioUSD})</span>{' '}
                {tarifa.resumen}
              </li>
            );
          })}
        </ul>

        <PagoPaypal tarifas={tarifas.map((t) => PRECIOS[t])} concepto={concepto} />
      </div>

      {presentes.length > 1 && (
        <div
          className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
          role="group"
          aria-label="Filtrar por tema"
        >
          {[TODAS, ...presentes].map((c) => {
            const activo = filtro === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setFiltro(c)}
                aria-pressed={activo}
                className={`flex h-11 shrink-0 items-center rounded-full px-5 text-[15px] font-semibold transition-colors ${
                  activo
                    ? 'bg-tinta text-papel'
                    : 'border-[1.5px] border-tinta/15 text-tinta hover:border-tinta/40'
                }`}
              >
                {c === TODAS ? 'Todas' : categorias[c]}
              </button>
            );
          })}
        </div>
      )}

      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {visibles.map((inv) => (
            <InvitationSection key={inv.id} data={inv} alt={alt} mensaje={mensaje} />
          ))}
        </div>
      ) : (
        vacio && (
          <div className="flex flex-col items-start gap-4 rounded-[26px] bg-papel-calido px-6 py-8 sm:px-10 sm:py-10">
            <p className="titular text-2xl sm:text-3xl">{vacio.titulo}</p>
            <p className="max-w-[560px] text-[17px] leading-relaxed text-tinta-2">
              {vacio.texto}
            </p>
            <WhatsAppButton mensajeLibre={vacio.mensaje} label="Pedir mi diseño" />
          </div>
        )
      )}
    </div>
  );
};

export default InvitationsList;
