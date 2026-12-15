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
        resumen: 'Cualquier diseño, personalizado con tus datos.',
    },
};

// Fuera de Chile se cobra 1 dólar por cada $1.000 CLP.
for (const tarifa of Object.values(PRECIOS)) {
    tarifa.valorUSD = tarifa.valor / 1000;
    tarifa.precioUSD = `USD ${tarifa.valorUSD}`;
}

export const MONEDA = 'CLP';

export const precioDe = (tipo) => PRECIOS[tipo] ?? null;
