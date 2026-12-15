import { useEffect, useRef, useState } from 'react';
import { linkWhatsApp } from '../data/contacto.js';

const COMUNES_ANTES = [
  { id: 'fecha', label: 'Fecha del evento', tipo: 'date', requerido: true },
  { id: 'hora', label: 'Hora', tipo: 'time' },
  { id: 'lugar', label: 'Lugar', requerido: true, placeholder: 'Terraza del Parque' },
  { id: 'direccion', label: 'Dirección', placeholder: 'Calle, número y comuna' },
  { id: 'confirmar', label: 'Número para confirmar asistencia', tipo: 'tel', placeholder: '+56 9 …' },
];

const fechaLarga = (valor) => {
  if (!valor) return '';
  const [a, m, d] = valor.split('-').map(Number);
  const texto = new Date(a, m - 1, d).toLocaleDateString('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

const armarMensaje = (pedido, campos, valores) => {
  const lineas = [
    `Hola! Quiero la ${pedido.mensaje} "${pedido.titulo}"${pedido.precio ? ` (${pedido.precio})` : ''} 🎉`,
    '',
  ];
  for (const campo of campos) {
    let valor = (valores[campo.id] ?? '').trim();
    if (!valor) continue;
    if (campo.tipo === 'date') valor = fechaLarga(valor);
    if (campo.tipo === 'time') valor = `${valor} hrs`;
    lineas.push(`• ${campo.label.replace(/ \(.*\)$/, '')}: ${valor}`);
  }
  const comentarios = (valores.comentarios ?? '').trim();
  if (comentarios) lineas.push('', comentarios);
  return lineas.join('\n');
};

const OrderDialog = ({ rubros }) => {
  const dialogRef = useRef(null);
  const [pedido, setPedido] = useState(null);
  const [valores, setValores] = useState({});

  useEffect(() => {
    window.__formularioPedido = true;
    const abrir = (e) => {
      setPedido(e.detail);
      setValores({});
      dialogRef.current?.showModal();
    };
    document.addEventListener('pedir-invitacion', abrir);
    return () => {
      window.__formularioPedido = false;
      document.removeEventListener('pedir-invitacion', abrir);
    };
  }, []);

  const campos = pedido
    ? [...(rubros[pedido.rubro]?.campos ?? []), ...COMUNES_ANTES]
    : [];
  const mensaje = pedido ? armarMensaje(pedido, campos, valores) : '';
  const directo = pedido
    ? linkWhatsApp(
        `Hola! Quiero la ${pedido.mensaje} "${pedido.titulo}"${pedido.precio ? ` (${pedido.precio})` : ''} 🎉`
      )
    : '#';

  const cerrar = () => dialogRef.current?.close();

  const enviar = (e) => {
    e.preventDefault();
    window.open(linkWhatsApp(mensaje), '_blank', 'noopener');
    cerrar();
  };

  const cambiar = (id) => (e) =>
    setValores((v) => ({ ...v, [id]: e.target.value }));

  return (
    <dialog
      ref={dialogRef}
      onClick={(e) => e.target === dialogRef.current && cerrar()}
      className="m-auto max-h-[92dvh] w-[min(560px,94vw)] rounded-[26px] bg-papel p-0 text-tinta shadow-[0_30px_80px_rgba(26,21,51,0.35)] backdrop:bg-tinta/55 backdrop:backdrop-blur-sm"
      aria-labelledby="pedido-titulo"
    >
      {pedido && (
        <form onSubmit={enviar} className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 id="pedido-titulo" className="titular text-3xl">
                {pedido.titulo}
              </h2>
              <p className="text-[15px] text-tinta-2">
                Completa los datos y te llegan ordenados por WhatsApp.
                {pedido.precio && (
                  <>
                    {' '}
                    Valor: <strong className="text-tinta">{pedido.precio}</strong>.
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-tinta/15 text-xl hover:border-tinta/40"
            >
              ×
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {campos.map((c) => (
              <label
                key={c.id}
                className={`flex flex-col gap-1.5 text-[14px] font-semibold ${
                  ['lugar', 'direccion', 'regalos', 'papas'].includes(c.id) ? 'sm:col-span-2' : ''
                }`}
              >
                <span>
                  {c.label}
                  {c.requerido && <span className="text-acento-rosa"> *</span>}
                </span>
                <input
                  type={c.tipo ?? 'text'}
                  required={c.requerido}
                  placeholder={c.placeholder}
                  value={valores[c.id] ?? ''}
                  onChange={cambiar(c.id)}
                  className="h-12 rounded-xl border-[1.5px] border-tinta/15 bg-white px-3.5 text-[16px] font-normal outline-none focus:border-tinta/50"
                />
              </label>
            ))}
            <label className="flex flex-col gap-1.5 text-[14px] font-semibold sm:col-span-2">
              Comentarios o ideas (opcional)
              <textarea
                rows={3}
                value={valores.comentarios ?? ''}
                onChange={cambiar('comentarios')}
                placeholder="Colores, frase especial, si quieres ilustración desde una foto…"
                className="rounded-xl border-[1.5px] border-tinta/15 bg-white px-3.5 py-3 text-[16px] font-normal outline-none focus:border-tinta/50"
              />
            </label>
          </div>

          <div className="flex flex-col-reverse items-center gap-3 sm:flex-row sm:justify-between">
            <a
              href={directo}
              target="_blank"
              rel="noopener noreferrer"
              onClick={cerrar}
              className="flex min-h-11 items-center text-[14px] font-medium text-tinta-2 underline underline-offset-4"
            >
              Prefiero escribir directo
            </a>
            <button
              type="submit"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-linear-to-b from-[#12b05a] to-[#0b8a45] px-6 text-[16px] font-semibold text-white shadow-[0_4px_12px_rgba(18,176,90,0.35)] transition-all hover:-translate-y-0.5 sm:w-auto"
            >
              Enviar por WhatsApp
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
};

export default OrderDialog;
