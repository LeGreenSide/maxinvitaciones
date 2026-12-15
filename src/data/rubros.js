import invitations from './invitations.json';

export const RUBROS = [
    {
        slug: 'cumpleanos',
        nombre: 'Cumpleaños',
        nombreLargo: 'Invitaciones de cumpleaños',
        tarjeta: 'Para el cumple de los más chicos: personajes, fútbol y superhéroes.',
        etiqueta: 'Invitaciones de cumpleaños animadas',
        titular: { antes: 'Tu cumple merece una invitación que se', palabra: 'mueva', despues: '.' },
        bajada:
            'Eliges la que más te gusta y personalizamos el nombre, ilustraciones, la fecha y los detalles del cumple. Te llega lista para reenviar por WhatsApp.',
        personaliza: ['Nombre y edad', 'Fecha y lugar', 'Ilustración desde una foto'],
        tituloCatalogo: 'Elige tu invitación de cumpleaños',
        tarifas: ['completa', 'simple'],
        alt: 'Invitación de cumpleaños',
        mensaje: 'invitación de cumpleaños',
        campos: [
            { id: 'festejado', label: 'Nombre del cumpleañero/a', requerido: true, placeholder: 'Benja' },
            { id: 'edad', label: 'Edad que cumple', tipo: 'number', placeholder: '7' },
        ],
        destacadas: ['plim-plim', 'real-madrid', 'kpop-martina'],
        seo: {
            title: 'Invitaciones digitales para cumpleaños | Max Invitaciones',
            description:
                'Invitaciones de cumpleaños animadas, personalizadas con los datos de la fiesta. Podemos ilustrar al cumpleañero desde su foto. Te llega por WhatsApp.',
        },
        color: '#f2a03c',
        tema: { papel: '#fff4e2', papelCalido: '#fbe2bb', acento: '#f2a03c' },
    },
    {
        slug: 'revelacion-de-genero',
        nombre: 'Revelación de género',
        nombreCorto: 'Revelación',
        nombreLargo: 'Invitaciones de revelación de género',
        tarjeta: '¿Niña o niño? Invita a descubrirlo con una sorpresa animada.',
        etiqueta: 'Invitaciones de revelación de género',
        titular: { antes: '¿Niña o niño? Que la', palabra: 'sorpresa', despues: ' empiece desde la invitación.' },
        bajada:
            'Para tu gender reveal ponemos los nombres de los papás, la fecha y el lugar de la revelación. Te llega lista para reenviar por WhatsApp a toda la familia.',
        personaliza: ['Nombres de los papás', 'Fecha, hora y lugar', 'Número para confirmar'],
        tituloCatalogo: 'Elige tu invitación de revelación',
        tarifas: ['dulceEspera'],
        alt: 'Invitación de revelación de género (gender reveal)',
        mensaje: 'invitación de revelación',
        campos: [
            { id: 'papas', label: 'Nombres de los papás', requerido: true, placeholder: 'Vale y Nico' },
        ],
        destacadas: ['revelacion-osito-aviador', 'revelacion-pajarito-sabe'],
        seo: {
            title: 'Invitaciones digitales para revelación de género (gender reveal) | Max Invitaciones',
            description:
                'Invitaciones animadas para tu revelación de género o gender reveal: ¿niña o niño? Las personalizamos con sus nombres, fecha y lugar. $3.000, te llega por WhatsApp.',
        },
        color: '#f0567b',
        tema: { papel: '#f8eff8', papelCalido: '#ecdbf0', acento: '#f4abc9' },
    },
    {
        slug: 'baby-shower',
        nombre: 'Baby shower',
        nombreLargo: 'Invitaciones de baby shower',
        tarjeta: 'Celebra la dulce espera con una invitación tierna y animada.',
        etiqueta: 'Invitaciones de baby shower',
        titular: { antes: 'Celebra la dulce espera con una invitación que se', palabra: 'mueva', despues: '.' },
        bajada:
            'Ponemos el nombre de la mamá (y del bebé si ya lo eligieron), la fecha, el lugar y el link a la lista de regalos. Te llega lista para reenviar por WhatsApp.',
        personaliza: ['Nombre de la mamá y del bebé', 'Fecha, hora y lugar', 'Link a la lista de regalos'],
        tituloCatalogo: 'Elige tu invitación de baby shower',
        tarifas: ['dulceEspera'],
        alt: 'Invitación de baby shower',
        mensaje: 'invitación de baby shower',
        campos: [
            { id: 'mama', label: 'Nombre de la mamá', requerido: true, placeholder: 'Camila' },
            { id: 'bebe', label: 'Nombre del bebé (si ya lo eligieron)', placeholder: 'Violeta' },
            { id: 'regalos', label: 'Link a la lista de regalos (opcional)', tipo: 'url', placeholder: 'https://…' },
        ],
        destacadas: ['baby-shower-conejita-jardin', 'baby-shower-osito-luna'],
        seo: {
            title: 'Invitaciones digitales para baby shower | Max Invitaciones',
            description:
                'Invitaciones animadas para baby shower, personalizadas con nombres, fecha, lugar y lista de regalos. $3.000, te llega por WhatsApp.',
        },
        color: '#2fb79b',
        tema: { papel: '#edf6f2', papelCalido: '#d6ebe1', acento: '#9fd8c1' },
    },
];

export const CATEGORIAS = {
    infantil: 'Infantil',
    futbol: 'Fútbol',
    superheroes: 'Superhéroes',
    tierno: 'Tiernas',
    ilustrado: 'Ilustradas',
};

export const rubroDe = (slug) => RUBROS.find((r) => r.slug === slug) ?? null;

export const invitacionesDe = (slug) =>
    invitations
        .filter((inv) => inv.rubro === slug)
        .map((inv) => ({ ...inv, href: `/${slug}#inv-${inv.id}` }));

export const buscarInvitacion = (id) => {
    const inv = invitations.find((i) => i.id === id);
    if (!inv) throw new Error(`No existe la invitación "${id}" en invitations.json`);
    if (!rubroDe(inv.rubro)) throw new Error(`La invitación "${id}" tiene un rubro desconocido: "${inv.rubro}"`);
    return { ...inv, href: `/${inv.rubro}#inv-${inv.id}` };
};

for (const inv of invitations) buscarInvitacion(inv.id);
