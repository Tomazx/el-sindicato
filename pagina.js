/* EL SINDICATO: lo que hace funcionar la página. El contenido se cambia en datos.js. */
(() => {
  'use strict';

  const D = window.DATOS || {};
  const $ = (id) => document.getElementById(id);
  const todos = (sel, raiz) => Array.from((raiz || document).querySelectorAll(sel));
  const txt = (v) => (typeof v === 'string' ? v.trim() : '');
  const lista = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)');

  function crea(etiqueta, clase, texto) {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto) n.textContent = texto;
    return n;
  }
  function tachado(anchos) {
    const caja = crea('div', 'tachado');
    caja.setAttribute('aria-hidden', 'true');
    anchos.forEach((a) => { const i = crea('i'); i.style.width = a + '%'; caja.append(i); });
    return caja;
  }
  function quitaSeccion(id) {
    $(id).hidden = true;
    todos('a[href="#' + id + '"]').forEach((a) => a.remove());
  }
  /* Separa en párrafos por línea en blanco y respeta los saltos simples. */
  function parrafos(texto) {
    return txt(texto).split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean).map((t) => {
      const p = crea('p');
      t.split('\n').forEach((renglon, i) => { if (i) p.append(crea('br')); p.append(renglon.trim()); });
      return p;
    });
  }

  /* ---------- servicios de fuera (Discord) ---------- */
  async function pide(url) {
    const clave = 'sindicato:' + url;
    try {
      const g = JSON.parse(sessionStorage.getItem(clave));
      if (g && Date.now() - g.t < 600000) return g.d;
    } catch (e) { /* sin memoria del navegador: se pide de nuevo */ }
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), 7000);
    try {
      const r = await fetch(url, { signal: corte.signal, referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error('respuesta ' + r.status);
      const d = await r.json();
      try { sessionStorage.setItem(clave, JSON.stringify({ t: Date.now(), d })); } catch (e) { /* igual sirve */ }
      return d;
    } finally { clearTimeout(reloj); }
  }
  /* Cambia una imagen solo cuando la nueva ya cargó, para no dejar nunca un hueco. */
  function cambiaImagen(img, url) {
    return new Promise((bien, mal) => {
      const n = new Image();
      n.referrerPolicy = 'no-referrer';
      n.onload = () => { img.referrerPolicy = 'no-referrer'; img.src = url; bien(); };
      n.onerror = () => mal(new Error('no cargó ' + url));
      n.src = url;
    });
  }
  /* Copia un texto. Si el navegador no deja, lo selecciona y prueba a la antigua. */
  async function copia(texto, selecciona) {
    try { await navigator.clipboard.writeText(texto); return true; } catch (e) {
      selecciona();
      try { return document.execCommand('copy'); } catch (e2) { return false; }
    }
  }

  function ponLogo(url) {
    todos('[data-emblema]').forEach((img) => cambiaImagen(img, url).then(() => img.classList.add('es-foto')).catch(() => {}));
  }

  const enlace = /^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]+)\/?(?:\?.*)?$/i.exec(txt(D.discord));
  if (enlace) {
    todos('[data-discord-link]').forEach((a) => { a.href = 'https://discord.gg/' + enlace[1]; a.hidden = false; });
    pide('https://discord.com/api/v10/invites/' + encodeURIComponent(enlace[1]) + '?with_counts=true').then((d) => {
      const total = d.approximate_member_count, vivos = d.approximate_presence_count;
      if (total > 0) {
        todos('[data-discord-vivo]').forEach((p) => {
          p.replaceChildren(crea('strong', '', total.toLocaleString('es')), total === 1 ? ' miembro' : ' miembros');
          if (vivos > 0) p.append(', ', crea('strong', '', vivos.toLocaleString('es')), ' en línea');
          p.hidden = false;
        });
      }
      if (!txt(D.logo) && d.guild && d.guild.icon) ponLogo('https://cdn.discordapp.com/icons/' + d.guild.id + '/' + d.guild.icon + '.png?size=512');
    }).catch(() => { /* sin respuesta de Discord: quedan los botones, sin números */ });
  }
  if (txt(D.logo)) ponLogo(txt(D.logo));

  /* Foto de perfil: se prueba un servicio tras otro y, si ninguno responde, queda la foto guardada. */
  async function fotoDeDiscord(img, id, lado) {
    const armar = (h) => 'https://cdn.discordapp.com/avatars/' + id + '/' + h + '.png?size=' + lado;
    const caminos = [
      async () => (await pide('https://japi.rest/discord/v1/user/' + id)).data.avatar,
      async () => (await pide('https://api.lanyard.rest/v1/users/' + id)).data.discord_user.avatar
    ];
    for (const camino of caminos) {
      try {
        const h = await camino();
        if (typeof h === 'string' && /^\w+$/.test(h)) { await cambiaImagen(img, armar(h)); return; }
      } catch (e) { /* se prueba el siguiente */ }
    }
    await cambiaImagen(img, 'https://dcdn.dstn.to/avatars/' + id).catch(() => {});
  }

  /* ---------- fundadores ---------- */
  const fundadores = lista(D.fundadores);
  if (!fundadores.length) quitaSeccion('fundadores');
  $('retratos').style.setProperty('--n', Math.max(1, Math.min(4, fundadores.length)));
  fundadores.forEach((f) => {
    const li = crea('li', 'retrato'), img = crea('img'), pie = crea('div'), nombre = txt(f.nombre) || 'Sin nombre';
    img.alt = 'Foto de ' + nombre; img.width = 960; img.height = 1200; img.loading = 'lazy';
    if (txt(f.foto)) img.src = txt(f.foto);
    pie.append(crea('h3', '', nombre));
    if (txt(f.rol)) pie.append(crea('p', '', txt(f.rol)));
    li.append(img, pie);
    $('retratos').append(li);
    if (/^\d{17,20}$/.test(txt(f.discordId))) fotoDeDiscord(img, txt(f.discordId), 512);
  });

  /* ---------- historial ---------- */
  const H = D.historial || {}, cajaH = $('historialTexto');
  if (txt(H.foto)) $('historialFoto').src = txt(H.foto); else $('historialFoto').remove();
  if (txt(H.titulo)) cajaH.before(crea('h3', '', txt(H.titulo)));
  if (txt(H.texto)) cajaH.append(...parrafos(H.texto));
  else {
    const p = crea('div', 'pendiente');
    p.append(tachado([96, 88, 99, 73, 0, 92, 97, 84, 41]), crea('p', 'timbre', 'En preparación'));
    cajaH.append(p, crea('p', '', 'La historia de la facción va a quedar escrita aquí.'));
  }
  const registros = lista(D.registros);
  registros.forEach((r) => {
    const li = crea('li');
    li.append(crea('p', 'fecha', txt(r.fecha)), crea('h3', '', txt(r.titulo)));
    li.append(...parrafos(r.texto));
    $('registros').append(li);
  });
  $('registros').hidden = !registros.length;

  /* ---------- galería ---------- */
  const G = D.galeria || {}, fotos = lista(G.fotos).filter((f) => txt(f.archivo)), visor = $('visorFotos');
  let actual = 0;
  if (txt(G.nota)) $('galeriaNota').textContent = txt(G.nota);
  if (!fotos.length) quitaSeccion('galeria');
  /* Forma del mosaico: grupos de seis (una grande y cinco chicas) y el resto se reparte para no dejar huecos. */
  function forma(i, n) {
    const resto = n % 6, inicio = n - resto;
    if (i < inicio) return i % 6 === 0 ? 'grande' : '';
    const k = i - inicio;
    if (resto === 1) return 'entera';
    if (resto === 2 || resto === 4) return 'media';
    if (resto === 5) return k === 0 ? 'grande' : k > 2 ? 'media' : '';
    return '';
  }
  fotos.forEach((f, i) => {
    const b = crea('button', ('foto ' + forma(i, fotos.length)).trim()), img = crea('img');
    b.type = 'button';
    img.src = txt(f.archivo); img.alt = txt(f.texto) || 'Foto ' + (i + 1); img.loading = 'lazy';
    b.append(img);
    if (txt(f.texto)) { const s = crea('span', '', txt(f.texto)); s.setAttribute('aria-hidden', 'true'); b.append(s); }
    b.addEventListener('click', () => { muestra(i); visor.showModal(); });
    $('mosaico').append(b);
  });
  /* En el celular van de a dos: si después de una grande queda una sola al final, ocupa todo el ancho. */
  (() => {
    let sueltas = 0, ultima = null;
    todos('.foto').forEach((b) => {
      if (b.matches('.grande, .entera')) { if (sueltas % 2 && ultima) ultima.classList.add('suelta'); sueltas = 0; ultima = null; } else { sueltas++; ultima = b; }
    });
    if (sueltas % 2 && ultima) ultima.classList.add('suelta');
  })();
  function muestra(i) {
    actual = (i + fotos.length) % fotos.length;
    const f = fotos[actual];
    $('fotoGrande').src = txt(f.archivo);
    $('fotoGrande').alt = txt(f.texto) || 'Foto ' + (actual + 1);
    $('fotoTexto').textContent = txt(f.texto);
  }
  $('fotoAnt').hidden = $('fotoSig').hidden = fotos.length < 2;
  $('fotoAnt').addEventListener('click', () => muestra(actual - 1));
  $('fotoSig').addEventListener('click', () => muestra(actual + 1));
  $('fotoCerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.tagName === 'FIGURE') visor.close(); });
  visor.addEventListener('keydown', (e) => {
    if (fotos.length < 2) return;
    if (e.key === 'ArrowLeft') muestra(actual - 1);
    if (e.key === 'ArrowRight') muestra(actual + 1);
  });

  /* ---------- reglamento ---------- */
  const reglas = lista(D.reglamento);
  if (reglas.length) {
    reglas.forEach((r) => {
      const li = crea('li'), c = crea('div');
      if (txt(r.titulo)) c.append(crea('h3', '', txt(r.titulo)));
      c.append(...parrafos(r.texto));
      li.append(c);
      $('reglas').append(li);
    });
  } else {
    [[34, 88], [46, 72], [28, 94], [40, 81]].forEach((a) => { const li = crea('li'); li.append(tachado(a)); li.setAttribute('aria-hidden', 'true'); $('reglas').append(li); });
    $('reglas').after(crea('p', 'timbre', 'En preparación'));
  }

  /* ---------- barra y menú ---------- */
  const barra = $('barra'), menu = $('menu'), botonMenu = $('menuBoton');
  const alBajar = () => barra.classList.toggle('solida', window.scrollY > 24);
  function abreMenu(si) {
    menu.classList.toggle('abierto', si);
    barra.classList.toggle('con-menu', si);
    botonMenu.setAttribute('aria-expanded', String(si));
  }
  addEventListener('scroll', alBajar, { passive: true });
  alBajar();
  botonMenu.addEventListener('click', () => abreMenu(!menu.classList.contains('abierto')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) abreMenu(false); });
  document.addEventListener('click', (e) => { if (!barra.contains(e.target)) abreMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { abreMenu(false); botonMenu.focus(); } });

  /* ---------- portada: visión nocturna que sigue al cursor ---------- */
  (() => {
    const portada = $('inicio'), escena = $('escena'), visor = $('visor'), texto = document.querySelector('.portada-texto');
    /* Cuatro tubos, como un visor panorámico. En el celular el CSS deja dos. */
    const base = visor.querySelector('.tubo');
    for (let i = 1; i < 4; i++) { const t = base.cloneNode(true); t.style.setProperty('--i', i); visor.append(t); }
    const copias = todos('.visor-foto', visor), img = copias[0].querySelector('img');
    const propia = txt(D.fotoPortada);
    if (propia) {
      portada.classList.add('con-foto');
      todos('source', escena).forEach((s) => s.remove());
      todos('img', escena).forEach((i) => { i.src = propia; });
    }
    /* Dónde está cada operador en la imagen (fracción del ancho y del alto). */
    const PUNTOS = { ancha: [[.17, .272], [.5, .262], [.835, .297]], alta: [[.40, .27], [.5, .262], [.60, .27]], propia: [[.25, .4], [.5, .38], [.75, .4]] };
    let W = 0, A = 0, vw = 0, vh = 0, techo = 0, piso = 0, x = 0, y = 0, tx = 0, ty = 0, cuadro = 0, visible = true, manual = 0, turno = 1, cambio = 0, listo = false;

    function punto(i) {
      const iw = img.naturalWidth || 16, ih = img.naturalHeight || 9, k = Math.max(W / iw, A / ih);
      const p = (propia ? PUNTOS.propia : iw > ih ? PUNTOS.ancha : PUNTOS.alta)[i], ancla = iw > ih ? .2 : 0;
      return [(W - iw * k) / 2 + p[0] * iw * k, (A - ih * k) * ancla + p[1] * ih * k];
    }
    function apunta(px, py) {
      tx = Math.max(vw * .18, Math.min(W - vw * .18, px));
      ty = Math.max(techo, Math.min(Math.max(techo, piso), py));
    }
    function mide() {
      const r = escena.getBoundingClientRect(), t = texto.getBoundingClientRect();
      W = r.width; A = r.height; vw = visor.offsetWidth; vh = visor.offsetHeight;
      techo = barra.offsetHeight * .95 + vh / 2; piso = t.top - r.top - vh * .52;
      escena.style.setProperty('--ancho', W + 'px'); escena.style.setProperty('--alto', A + 'px');
      if (!manual) apunta(...punto(turno));
      if (!listo || calma.matches) { x = tx; y = ty; }
      pinta();
    }
    function pinta() {
      const ix = x - vw / 2, iy = y - vh / 2;
      visor.style.transform = 'translate3d(' + ix.toFixed(2) + 'px,' + iy.toFixed(2) + 'px,0)';
      copias.forEach((c, i) => { c.style.transform = 'translate3d(' + (-ix - i * .52 * vh).toFixed(2) + 'px,' + (-iy).toFixed(2) + 'px,0)'; });
    }
    function paso(ahora) {
      cuadro = 0;
      if (!visible || document.hidden || calma.matches) return;
      const solo = !manual || ahora - manual > 4500;
      if (solo && ahora > cambio) {                               /* sin cursor: recorre a los tres, uno por uno */
        manual = 0;
        if (cambio) turno = [1, 0, 1, 2][paso.i = ((paso.i || 0) + 1) % 4];
        cambio = ahora + 3600;
        apunta(...punto(turno));
      }
      const f = solo ? .028 : .16;
      x += (tx - x) * f; y += (ty - y) * f;
      pinta();
      cuadro = requestAnimationFrame(paso);
    }
    const arranca = () => { if (!cuadro && !calma.matches) cuadro = requestAnimationFrame(paso); };
    function sigue(e) {
      if (calma.matches) return;
      const r = escena.getBoundingClientRect();
      manual = performance.now(); cambio = 0;
      apunta(e.clientX - r.left, e.clientY - r.top);
      arranca();
    }
    portada.addEventListener('pointermove', sigue, { passive: true });
    portada.addEventListener('pointerdown', sigue, { passive: true });
    new IntersectionObserver((v) => { visible = v[0].isIntersecting; escena.classList.toggle('quieto', !visible); if (visible) arranca(); }).observe(portada);
    document.addEventListener('visibilitychange', arranca);
    new ResizeObserver(mide).observe(escena);
    calma.addEventListener('change', () => { mide(); arranca(); });

    const enciende = () => {
      if (listo) return;
      mide(); listo = true;
      visor.classList.add('encendido');
      if (!calma.matches) visor.classList.add('enciende');
      arranca();
    };
    if (img.complete && img.naturalWidth) enciende(); else img.addEventListener('load', enciende);
    img.addEventListener('load', mide);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mide);
  })();

  /* ---------- formulario de ingreso ---------- */
  (() => {
    const F = $('ficha'), I = D.ingreso || {}, directo = I.envioDirecto === true, edadMin = Number(I.edadMinima) || 13;
    const CAMPOS = ['discord', 'roblox', 'pais', 'edad', 'origen', 'dispositivo', 'microfono'];
    let intentado = false;

    ['Argentina', 'Bolivia', 'Brasil', 'Chile', 'Colombia', 'Costa Rica', 'Cuba', 'Ecuador', 'El Salvador', 'España', 'Estados Unidos', 'Guatemala', 'Honduras', 'México', 'Nicaragua', 'Panamá', 'Paraguay', 'Perú', 'Puerto Rico', 'República Dominicana', 'Uruguay', 'Venezuela']
      .forEach((p) => { const o = crea('option'); o.value = p; $('paises').append(o); });
    $('enviar').textContent = directo ? 'Enviar solicitud' : 'Preparar solicitud';
    $('fichaNota').textContent = directo ? 'Llega al Discord de la facción.' : 'Al final la copias y la pegas en el Discord de la facción.';

    const limpio = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    function lee() {
      const d = new FormData(F), v = {};
      CAMPOS.concat('web').forEach((c) => { v[c] = limpio(d.get(c)); });
      v.discord = v.discord.replace(/^@/, '').toLowerCase();
      if (v.roblox && !/^[a-z][a-z\d+.-]*:/i.test(v.roblox)) v.roblox = 'https://' + v.roblox.replace(/^\/+/, '');
      return v;
    }
    const REVISA = {
      discord: (v) => (!v ? 'Escribe tu usuario de Discord.' : /^(?!.*\.\.)[a-z0-9_.]{2,32}$/.test(v) ? '' : 'Ese no parece un usuario de Discord. Lleva solo letras, números, puntos y guiones bajos.'),
      roblox: (v) => {
        if (!v) return 'Pega el link de tu perfil de Roblox.';
        let u; try { u = new URL(v); } catch (e) { u = null; }
        const h = u ? u.hostname.toLowerCase() : '';
        const bien = u && /^https?:$/.test(u.protocol) && (h === 'roblox.com' || h.endsWith('.roblox.com') || h === 'ro.blox.com') && (u.pathname.length > 1 || u.search);
        return bien ? '' : 'Tiene que ser el link de tu perfil. Ejemplo: https://www.roblox.com/users/123456/profile';
      },
      pais: (v) => (v.length < 2 ? 'Escribe tu país.' : ''),
      edad: (v) => {
        if (!v) return 'Escribe tu edad.';
        if (!/^\d{1,2}$/.test(v) || Number(v) < 1) return 'Escribe tu edad solo con números.';
        return Number(v) < edadMin ? (edadMin === 13 ? 'Discord pide tener al menos 13 años.' : 'La edad mínima es de ' + edadMin + ' años.') : '';
      },
      origen: (v) => (!v ? 'Cuéntanos de dónde conociste la facción.' : v.length < 12 ? 'Especifica un poco más: quién te invitó o en qué lugar nos viste.' : ''),
      dispositivo: (v) => (v ? '' : 'Elige en qué juegas.'),
      microfono: (v) => (v ? '' : 'Elige una opción.')
    };
    function marca(campo, error) {
      const caja = F.querySelector('[data-campo="' + campo + '"]');
      $('e-' + campo).textContent = error;
      caja.classList.toggle('con-error', !!error);
      todos('input, textarea', caja).forEach((n) => { if (error) n.setAttribute('aria-invalid', 'true'); else n.removeAttribute('aria-invalid'); });
    }
    function revisa(v, soloUno) {
      return CAMPOS.filter((c) => {
        if (soloUno && c !== soloUno) return false;
        const e = REVISA[c](v[c]); marca(c, e); return !!e;
      });
    }
    F.addEventListener('input', (e) => { if (intentado && CAMPOS.includes(e.target.name)) revisa(lee(), e.target.name); });
    F.addEventListener('change', (e) => { if (e.target.value && CAMPOS.includes(e.target.name)) revisa(lee(), e.target.name); });

    function arma(v) {
      return ['**SOLICITUD DE INGRESO**', '**Discord:** ' + v.discord, '**Roblox:** <' + v.roblox + '>', '**País:** ' + v.pais, '**Edad:** ' + v.edad,
        '**¿De dónde conoció la facción?** ' + v.origen, '**Dispositivo:** ' + v.dispositivo, '**Micrófono:** ' + v.microfono].join('\n');
    }
    function termina(titulo, texto, mensaje) {
      $('listoTitulo').textContent = titulo; $('listoTexto').textContent = texto; $('copiarAviso').textContent = '';
      $('solicitud').value = mensaje || ''; $('solicitud').hidden = $('copiar').hidden = !mensaje;
      F.classList.toggle('enviada', !mensaje);
      const l = $('listo'); l.hidden = false; l.focus({ preventScroll: true });
      l.scrollIntoView({ block: mensaje ? 'nearest' : 'center', behavior: calma.matches ? 'auto' : 'smooth' });
    }
    const COPIAR = 'Cópiala y pégala en el Discord de El Sindicato. Si algo está mal, corrígelo arriba y prepárala de nuevo.';

    F.addEventListener('submit', async (e) => {
      e.preventDefault();
      intentado = true;
      const v = lee(), malos = revisa(v);
      if (malos.length) { $('listo').hidden = true; $('f-' + malos[0]).focus(); return; }
      if (!directo) { termina('Tu solicitud está lista', COPIAR, arma(v)); return; }
      const b = $('enviar'); b.disabled = true; b.textContent = 'Enviando…';
      try {
        const r = await fetch('/api/solicitud', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
        if (r.status === 429) { termina('Ya recibimos una solicitud tuya', 'Espera unos minutos antes de mandar otra.', arma(v)); return; }
        if (!r.ok) throw new Error('respuesta ' + r.status);
        termina('Solicitud enviada', 'Ya está en el Discord de El Sindicato. Quédate atento a tus mensajes, ' + v.discord + '.', '');
      } catch (err) {
        termina('No se pudo enviar', 'No perdiste nada: ' + COPIAR.charAt(0).toLowerCase() + COPIAR.slice(1), arma(v));
      } finally { b.disabled = false; b.textContent = 'Enviar solicitud'; }
    });

    $('copiar').addEventListener('click', async () => {
      const t = $('solicitud'), bien = await copia(t.value, () => { t.focus(); t.select(); });
      $('copiarAviso').textContent = bien ? 'Copiada. Ahora pégala en el Discord.' : 'Tu navegador no dejó copiar. Mantén presionado el texto y cópialo a mano.';
    });
  })();

  /* ---------- quién hizo la página ---------- */
  (() => {
    const perfil = $('perfil'), usuario = $('perfilUsuario'), boton = $('copiarUsuario'), texto = $('creditoTexto');
    const normal = [texto.textContent, boton.textContent];
    let reloj;
    boton.hidden = false;
    boton.addEventListener('click', async () => {
      const bien = await copia(usuario.textContent, () => getSelection().selectAllChildren(usuario));
      texto.textContent = bien ? 'Ahora pégalo en Discord' : 'Cópialo a mano';
      boton.textContent = bien ? 'Copiado' : normal[1];
      clearTimeout(reloj);
      reloj = setTimeout(() => { texto.textContent = normal[0]; boton.textContent = normal[1]; }, 5000);
    });

    const id = (/\/users\/(\d{17,20})$/.exec(perfil.getAttribute('href') || '') || [])[1];
    if (!id) { perfil.addEventListener('click', () => boton.click()); return; }
    /* La foto de Discord se pide recién cuando el pie está por verse. */
    new IntersectionObserver((vistos, ojo) => {
      if (vistos.some((v) => v.isIntersecting)) { ojo.disconnect(); fotoDeDiscord(perfil.querySelector('img'), id, 256); }
    }, { rootMargin: '500px' }).observe(perfil);
  })();
})();
