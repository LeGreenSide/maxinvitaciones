// Worker de maxinvitaciones.cl: sirve el sitio estático (dist/) y las rutas /api/* de pago con PayPal.
// El precio SIEMPRE se calcula aquí, a partir del id del diseño: el navegador no puede cambiarlo.
//
// Configuración (Cloudflare > Workers > maxinvitaciones > Settings > Variables and Secrets):
//   PAYPAL_CLIENT_ID      texto   Client ID de la app REST de PayPal
//   PAYPAL_CLIENT_SECRET  secreto Secret de la misma app (nunca en el código)
//   PAYPAL_ENV            texto   "sandbox" para pruebas, "live" para cobrar de verdad
import invitations from '../src/data/invitations.json';
import { PRECIOS } from '../src/data/pricing.js';

const BASE = {
    sandbox: 'https://api-m.sandbox.paypal.com',
    live: 'https://api-m.paypal.com',
};

const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });

const configurado = (env) => Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET);
const baseDe = (env) => (env.PAYPAL_ENV === 'live' ? BASE.live : BASE.sandbox);

export const precioDeDiseno = (id) => {
    const inv = invitations.find((i) => i.id === id);
    const tarifa = inv && PRECIOS[inv.tipo];
    if (!tarifa) return null;
    return { inv, tarifa, valor: tarifa.valorUSD.toFixed(2) };
};

const token = async (env) => {
    const r = await fetch(`${baseDe(env)}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
            authorization: `Basic ${btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`)}`,
            'content-type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
    });
    if (!r.ok) throw new Error(`PayPal token ${r.status}`);
    return (await r.json()).access_token;
};

const paypal = async (env, metodo, ruta, cuerpo) => {
    const r = await fetch(`${baseDe(env)}${ruta}`, {
        method: metodo,
        headers: {
            authorization: `Bearer ${await token(env)}`,
            'content-type': 'application/json',
            prefer: 'return=representation',
        },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    const datos = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, datos };
};

// Resume un cobro de PayPal en lo que el sitio necesita mostrar.
export const resumenCobro = (cobro) => {
    const inv = invitations.find((i) => i.id === cobro.custom_id);
    return {
        id: cobro.id,
        pagado: cobro.status === 'COMPLETED',
        estado: cobro.status,
        monto: cobro.amount?.value,
        moneda: cobro.amount?.currency_code,
        diseno: inv ? inv.title : cobro.custom_id ?? null,
        fecha: cobro.create_time ?? null,
    };
};

const crearOrden = async (request, env) => {
    const { diseno } = await request.json().catch(() => ({}));
    const precio = precioDeDiseno(diseno);
    if (!precio) return json({ error: 'Diseño desconocido' }, 400);

    const { ok, datos } = await paypal(env, 'POST', '/v2/checkout/orders', {
        intent: 'CAPTURE',
        purchase_units: [
            {
                reference_id: precio.inv.id,
                custom_id: precio.inv.id,
                description: `Invitación "${precio.inv.title}" - Max Invitaciones`.slice(0, 127),
                amount: { currency_code: 'USD', value: precio.valor },
            },
        ],
        application_context: { shipping_preference: 'NO_SHIPPING', brand_name: 'Max Invitaciones' },
    });
    if (!ok || !datos.id) return json({ error: 'No se pudo crear el pago' }, 502);
    return json({ id: datos.id });
};

const capturarOrden = async (request, env) => {
    const { orden } = await request.json().catch(() => ({}));
    if (!/^[A-Z0-9]{8,40}$/.test(orden ?? '')) return json({ error: 'Orden inválida' }, 400);

    const { ok, datos } = await paypal(env, 'POST', `/v2/checkout/orders/${orden}/capture`);
    const cobro = datos?.purchase_units?.[0]?.payments?.captures?.[0];
    if (!ok || !cobro) return json({ error: 'No se pudo completar el pago' }, 502);

    const esperado = precioDeDiseno(cobro.custom_id);
    const resumen = resumenCobro(cobro);
    resumen.montoCorrecto =
        Boolean(esperado) && resumen.moneda === 'USD' && resumen.monto === esperado.valor;
    resumen.pruebas = env.PAYPAL_ENV !== 'live';
    return json(resumen, resumen.pagado ? 200 : 402);
};

const verificar = async (url, env) => {
    const id = url.searchParams.get('id') ?? '';
    if (!/^[A-Z0-9]{8,40}$/.test(id)) return json({ error: 'ID inválido' }, 400);
    const { ok, status, datos } = await paypal(env, 'GET', `/v2/payments/captures/${id}`);
    if (!ok) return json({ error: status === 404 ? 'No existe un pago con ese ID' : 'No se pudo consultar PayPal' }, status === 404 ? 404 : 502);
    const resumen = resumenCobro(datos);
    const esperado = precioDeDiseno(datos.custom_id);
    resumen.montoCorrecto =
        Boolean(esperado) && resumen.moneda === 'USD' && resumen.monto === esperado.valor;
    resumen.pruebas = env.PAYPAL_ENV !== 'live';
    return json(resumen);
};

export const api = async (request, env) => {
    const url = new URL(request.url);
    const ruta = url.pathname;

    if (ruta === '/api/paypal/config') {
        return json(
            configurado(env)
                ? { activo: true, clientId: env.PAYPAL_CLIENT_ID, pruebas: env.PAYPAL_ENV !== 'live' }
                : { activo: false },
        );
    }
    if (!configurado(env)) return json({ error: 'PayPal no está configurado' }, 503);

    try {
        if (ruta === '/api/paypal/orden' && request.method === 'POST') return await crearOrden(request, env);
        if (ruta === '/api/paypal/capturar' && request.method === 'POST') return await capturarOrden(request, env);
        if (ruta === '/api/paypal/verificar' && request.method === 'GET') return await verificar(url, env);
    } catch (e) {
        console.error(e);
        return json({ error: 'Error al hablar con PayPal' }, 502);
    }
    return json({ error: 'No encontrado' }, 404);
};

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname.startsWith('/api/')) return api(request, env);
        return env.ASSETS.fetch(request);
    },
};
