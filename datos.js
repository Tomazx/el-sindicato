/*
  EL SINDICATO: textos, fotos y enlaces de la página.
  Este es el único archivo que hay que tocar para cambiar el contenido.
  Lo que quede vacío ("" o []) la página lo resuelve sola: lo esconde o muestra "En preparación".
*/
window.DATOS = {

  // Link de invitación al Discord, de los que no vencen. Ejemplo: "https://discord.gg/abc123"
  // Con esto aparecen los botones de Discord y la cantidad real de miembros.
  discord: "",

  // Foto de los muchachos para la portada. Se guarda en la carpeta imagenes y aquí va su nombre.
  // Ejemplo: "imagenes/muchachos.jpg". La página la tiñe de verde y le pone la visión nocturna.
  fotoPortada: "",

  // Logo original de la facción, cuadrado. Ejemplo: "imagenes/logo.png".
  // Vacío: si hay link de Discord se usa el ícono del servidor, y si no, el emblema dibujado para la página.
  logo: "",

  // rol: opcional, sale en verde bajo el nombre. Ejemplo: "Líder".
  // discordId: el número que sale con clic derecho en la persona, "Copiar ID del usuario".
  // Con ese número la foto se toma de su perfil de Discord y se actualiza sola cuando la cambia.
  // Sin número, o si Discord no responde, se ve la foto de "foto".
  fundadores: [
    { nombre: "Misa",     rol: "", discordId: "", foto: "imagenes/fundador-1.webp" },
    { nombre: "Niko",     rol: "", discordId: "", foto: "imagenes/fundador-2.webp" },
    { nombre: "Carvajal", rol: "", discordId: "", foto: "imagenes/fundador-3.webp" }
  ],

  // El lore va entre las comillas invertidas ` `. Una línea en blanco separa los párrafos.
  historial: {
    titulo: "",
    texto: ``,
    foto: "imagenes/historial.webp"
  },

  // Momentos importantes, del más nuevo al más antiguo.
  // { fecha: "24 de diciembre de 2026", titulo: "...", texto: "..." },
  registros: [
  ],

  // Fotos de la galería, en el orden en que se ven.
  // "nota" es la línea que va bajo el título. Cuando estén las fotos de ustedes, se borra.
  galeria: {
    nota: "Mientras llegan las fotos del equipo, estas son de Ronograd abandonada, el mapa de la facción.",
    fotos: [
      { archivo: "imagenes/galeria/planta.webp",      texto: "Planta eléctrica" },
      { archivo: "imagenes/galeria/avion.webp",       texto: "El avión caído" },
      { archivo: "imagenes/galeria/helicoptero.webp", texto: "El helicóptero" },
      { archivo: "imagenes/galeria/radar.webp",       texto: "Muelle del radar" },
      { archivo: "imagenes/galeria/torre.webp",       texto: "Torre de vigía" },
      { archivo: "imagenes/galeria/mina.webp",        texto: "La mina y el memorial" }
    ]
  },

  // Reglas, en orden. Se numeran solas.
  // { titulo: "Respeto", texto: "..." },
  reglamento: [
  ],

  // Formulario de ingreso.
  // envioDirecto: false = la persona copia su solicitud y la pega en el Discord.
  // envioDirecto: true  = llega sola a un canal del Discord (necesita el paso del LEEME).
  ingreso: {
    envioDirecto: false,
    edadMinima: 13
  }
};
