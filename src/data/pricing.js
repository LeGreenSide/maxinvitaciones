export const PRECIOS = {
    completa: {
        etiqueta: 'Completa',
        valor: 10000,
        precio: '$10.000',
        resumen: 'Tres secciones: inicio, foto o ilustración, y los datos de la fiesta.',
    },
    simple: {
        etiqueta: 'Simple',
        valor: 5000,
        precio: '$5.000',
        resumen: 'Una sola vista con toda la información, sin foto ni ilustración.',
    },
    dulceEspera: {
        etiqueta: 'Invitación',
        valor: 3000,
        precio: '$3.000',
        precioUSD: 'USD 3',
        valorUSD: 3,
        resumen: 'Cualquier diseño, personalizado con tus datos. Desde fuera de Chile, USD 3.',
    },
};

export const MONEDA = 'CLP';

export const precioDe = (tipo) => PRECIOS[tipo] ?? null;
