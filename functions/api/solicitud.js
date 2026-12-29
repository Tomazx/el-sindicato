/*
  Recibe las solicitudes del formulario y las deja en un canal del Discord.
  Funciona en Cloudflare Pages. El link del webhook se guarda allá, como variable
  secreta con el nombre DISCORD_WEBHOOK. Nunca se escribe en este archivo ni en la página:
  cualquiera que lo vea puede escribir en el canal.
*/
const EDAD_MINIMA = 13;
const ESPERA = 300; // segundos entre una solicitud y otra desde la misma conexión
const DISPOSITIVOS = ['PC', 'Celular', 'Tablet', 'Consola'];

const responde = (estado, mensaje) => new Response(JSON.stringify({ mensaje }), {
  status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});
const limpio = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
/* Quita el formato de Discord para que nadie esconda links ni menciones en su respuesta. */
const plano = (v) => v.replace(/[\\*_`~|<>[\]()#@:/-]/g, '\\$&');

function perfilRoblox(v) {
  try {
    const u = new URL(v), h = u.hostname.toLowerCase();
    const suyo = h === 'roblox.com' || h.endsWith('.roblox.com') || h === 'ro.blox.com';
    return suyo && /^https?:$/.test(u.protocol) && !u.username && !u.password && !u.port && (u.pathname.length > 1 || u.search) ? u.href : '';
  } catch (e) { return ''; }
}

function revisa(d) {
  const v = {
    discord: limpio(d.discord, 40), roblox: perfilRoblox(limpio(d.roblox, 200)), pais: limpio(d.pais, 40), edad: limpio(d.edad, 3),
    origen: limpio(d.origen, 600), dispositivo: limpio(d.dispositivo, 10), microfono: limpio(d.microfono, 3)
  };
  const bien = /^(?!.*\.\.)[a-z0-9_.]{2,32}$/.test(v.discord) && v.roblox && v.pais.length > 1 && /^\d{1,2}$/.test(v.edad) && Number(v.edad) >= EDAD_MINIMA
    && v.origen.length > 11 && DISPOSITIVOS.includes(v.dispositivo) && ['Sí', 'No'].includes(v.microfono);
  return bien ? v : null;
}

export async function onRequestPost({ request, env }) {
  if (!env.DISCORD_WEBHOOK) return responde(503, 'Falta configurar DISCORD_WEBHOOK.');

  const origen = request.headers.get('Origin');
  if (origen && origen !== new URL(request.url).origin) return responde(403, 'Solo se reciben solicitudes desde la página.');
  if (!/^application\/json/i.test(request.headers.get('Content-Type') || '')) return responde(415, 'Formato no aceptado.');

  let d;
  try {
    const crudo = await request.text();
    if (crudo.length > 5000) return responde(413, 'Solicitud demasiado larga.');
    d = JSON.parse(crudo);
  } catch (e) { return responde(400, 'No se pudo leer la solicitud.'); }
  if (!d || typeof d !== 'object') return responde(400, 'No se pudo leer la solicitud.');
  if (d.web) return responde(200, 'Recibida.'); // casilla escondida: solo la llenan los robots

  const v = revisa(d);
  if (!v) return responde(422, 'Faltan datos o alguno no es válido.');

  const conexion = request.headers.get('CF-Connecting-IP') || 'sin-ip';
  const turno = new Request(new URL('/_espera/' + encodeURIComponent(conexion), request.url).href);
  if (await caches.default.match(turno)) return responde(429, 'Ya recibimos una solicitud hace poco.');

  const campo = (name, value, inline) => ({ name, value, inline: !!inline });
  let r;
  try {
    r = await fetch(env.DISCORD_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        allowed_mentions: { parse: [] },
        embeds: [{
          title: 'Solicitud de ingreso', color: 0x5b7040, timestamp: new Date().toISOString(),
          fields: [
            campo('Discord', plano(v.discord), true), campo('País', plano(v.pais), true), campo('Edad', v.edad, true),
            campo('Dispositivo', v.dispositivo, true), campo('Micrófono', v.microfono, true),
            campo('Roblox', v.roblox), campo('¿De dónde conoció la facción?', plano(v.origen).slice(0, 1024))
          ]
        }]
      })
    });
  } catch (e) { return responde(502, 'Discord no respondió.'); }
  if (!r.ok) return responde(502, 'Discord no aceptó la solicitud.');

  await caches.default.put(turno, new Response('1', { headers: { 'Cache-Control': 'max-age=' + ESPERA } }));
  return responde(200, 'Recibida.');
}
