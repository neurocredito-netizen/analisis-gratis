"use strict";
{
  const C = window.CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const VERSION_CONSENTIMIENTO = "2026-12-29-v2";
  const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "fbclid"];
  const form = $("formulario");

  const ESTADOS = "Alabama,Alaska,Arizona,Arkansas,California,Carolina del Norte,Carolina del Sur,Colorado,Connecticut,Dakota del Norte,Dakota del Sur,Delaware,Florida,Georgia,Hawái,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Luisiana,Maine,Maryland,Massachusetts,Míchigan,Minnesota,Misisipi,Misuri,Montana,Nebraska,Nevada,Nueva Jersey,Nueva York,Nuevo Hampshire,Nuevo México,Ohio,Oklahoma,Oregón,Pensilvania,Puerto Rico,Rhode Island,Tennessee,Texas,Utah,Vermont,Virginia,Virginia Occidental,Washington,Washington D. C.,Wisconsin,Wyoming".split(",");
  const CODIGOS = "AL,AK,AZ,AR,CA,NC,SC,CO,CT,ND,SD,DE,FL,GA,HI,ID,IL,IN,IA,KS,KY,LA,ME,MD,MA,MI,MN,MS,MO,MT,NE,NV,NJ,NY,NH,NM,OH,OK,OR,PA,PR,RI,TN,TX,UT,VT,VA,WV,WA,DC,WI,WY".split(",");
  ESTADOS.forEach((n, i) => $("estado").add(new Option(n, CODIGOS[i])));

  // --- Campaña de origen: se recuerda mientras la pestaña esté abierta ---
  function leerCampana() {
    const q = new URLSearchParams(location.search);
    const nueva = {};
    UTM.forEach((k) => { if (q.get(k)) nueva[k] = q.get(k).slice(0, 300); });
    try {
      if (Object.keys(nueva).length) sessionStorage.setItem("nc_campana", JSON.stringify(nueva));
      else return JSON.parse(sessionStorage.getItem("nc_campana")) || {};
    } catch (e) { /* sin almacenamiento: se usa solo lo que trae la dirección */ }
    return nueva;
  }
  const campana = leerCampana();

  const esHttps = (u) => { try { return new URL(u).protocol === "https:"; } catch (e) { return false; } };
  const webhookValido = (u) => esHttps(u) || (location.hostname === "localhost" && /^http:\/\/localhost[:/]/.test(u || ""));
  const destinoListo =
    (C.DESTINO === "webhook" && webhookValido(C.WEBHOOK_URL)) ||
    (C.DESTINO === "hubspot" && !!C.HUBSPOT_PORTAL_ID && !!C.HUBSPOT_FORM_ID);
  $("aviso-prueba").hidden = destinoListo;

  // --- Revisión de los datos ---
  function telefonoUS(t) {
    let d = t.replace(/\D/g, "");
    if (d.length === 11 && d[0] === "1") d = d.slice(1);
    return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? "+1" + d : "";
  }
  const REGLAS = {
    nombre: (v) => v.length >= 2 ? "" : "Escribe tu nombre.",
    telefono: (v) => telefonoUS(v) ? "" : "Escribe un teléfono de 10 números.",
    correo: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Revisa tu correo. Ejemplo: ana@correo.com",
    ciudad: (v) => v.length >= 2 ? "" : "Escribe tu ciudad.",
    estado: (v) => v ? "" : "Elige tu estado.",
    objetivo: (v) => v ? "" : "Elige una opción.",
    horario: (v) => v ? "" : "Elige un horario."
  };
  const valor = (n) => String(new FormData(form).get(n) || "").trim();
  function revisar(n) {
    const m = REGLAS[n](valor(n));
    $("e-" + n).textContent = m;
    if (n !== "objetivo") $(n).setAttribute("aria-invalid", m ? "true" : "false");
    return !m;
  }
  form.addEventListener("input", (e) => {
    const n = e.target.name;
    if (REGLAS[n] && $("e-" + n).textContent) revisar(n);
  });

  // --- Datos de cada prospecto ---
  const nuevoId = () => window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2);
  const idSolicitud = nuevoId(); // el mismo en los reintentos, para detectar repetidos

  function armarProspecto() {
    const acepta = $("consentimiento").checked;
    const p = {
      id_solicitud: idSolicitud,
      fecha: new Date().toISOString(),
      nombre: valor("nombre"),
      telefono: telefonoUS(valor("telefono")),
      correo: valor("correo").toLowerCase(),
      ciudad: valor("ciudad"),
      estado: valor("estado"),
      objetivo: valor("objetivo"),
      horario: valor("horario"),
      zona_horaria: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
      consentimiento_contacto: acepta,
      consentimiento_texto: $("texto-consentimiento").textContent.trim(),
      consentimiento_version: VERSION_CONSENTIMIENTO,
      pagina: location.origin + location.pathname,
      referido: document.referrer ? document.referrer.slice(0, 300) : ""
    };
    UTM.forEach((k) => { p[k] = campana[k] || ""; });
    return p;
  }

  // Traduce la campaña a las opciones del campo "Canal de origen del prospecto"
  function canalHubspot(p) {
    const s = p.utm_source.toLowerCase();
    const pagado = /ads|paid|cpc|cpm|ppc|anuncio|pagad/.test(p.utm_medium.toLowerCase()) ? "_ads" : "_organic";
    if (/manychat/.test(s)) return "manychat";
    if (/whatsapp|^wa$/.test(s)) return "whatsapp";
    if (/instagram|^ig$/.test(s)) return "instagram" + pagado;
    if (/facebook|^fb$/.test(s)) return "facebook" + pagado;
    return s ? "other" : "website";
  }

  function peticion(p) {
    if (C.DESTINO === "hubspot") {
      const datos = {
        ...p,
        canal: canalHubspot(p),
        resumen: [
          "AUTORIZA CONTACTO: " + (p.consentimiento_contacto ? "SÍ" : "NO"),
          "OBJETIVO: " + p.objetivo,
          "HORARIO: " + p.horario + " - hora del Este (ET)" + (p.zona_horaria ? " | Zona de su dispositivo: " + p.zona_horaria : ""),
          "FECHA DE REGISTRO: " + new Date(p.fecha).toLocaleString("es-US", { timeZone: "America/New_York", dateStyle: "long", timeStyle: "short" }) + " (hora del Este)",
          ...UTM.map((k) => k + ": " + (p[k] || "-")),
          "Página anterior: " + (p.referido || "-"),
          "Texto de autorización mostrado (versión " + p.consentimiento_version + "): " + p.consentimiento_texto,
          "Solicitud: " + p.id_solicitud + " | " + p.fecha
        ].join("\n")
      };
      const q = new URLSearchParams(campana).toString();
      return {
        url: "https://api.hsforms.com/submissions/v3/integration/submit/" + encodeURIComponent(C.HUBSPOT_PORTAL_ID) + "/" + encodeURIComponent(C.HUBSPOT_FORM_ID),
        opciones: {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fields: Object.entries(C.HUBSPOT_CAMPOS || {}).map(([k, name]) => ({ objectTypeId: "0-1", name, value: String(datos[k] ?? "") })).filter((f) => f.value),
            context: { pageUri: p.pagina + (q ? "?" + q : ""), pageName: document.title }
          })
        }
      };
    }
    // JSON enviado como texto simple: así lo aceptan Zapier, Make y similares desde una página web
    return { url: C.WEBHOOK_URL, opciones: { headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(p) } };
  }

  async function enviar(p) {
    const { url, opciones } = peticion(p);
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), 15000);
    try {
      const r = await fetch(url, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", signal: control.signal, ...opciones });
      if (!r.ok) throw new Error("Respuesta " + r.status);
    } finally { clearTimeout(reloj); }
  }

  // --- Pantalla de gracias ---
  function enlaceAgenda() {
    if (!esHttps(C.ENLACE_AGENDA)) return "";
    const u = new URL(C.ENLACE_AGENDA); // solo se añade la campaña, nunca datos personales
    UTM.forEach((k) => { if (k !== "fbclid" && campana[k]) u.searchParams.set(k, campana[k]); });
    return u.href;
  }
  function mostrarGracias(p) {
    const agenda = enlaceAgenda();
    $("g-titulo").textContent = "Gracias, " + p.nombre.split(/\s+/)[0];
    $("g-prueba").hidden = destinoListo;
    let t = destinoListo ? "Recibimos tu solicitud. " : "";
    if (agenda) t += "Elige ahora el día y la hora de tu videollamada de 30 minutos con Carlos Hernández, por Google Meet.";
    if (destinoListo && p.consentimiento_contacto) t += agenda ? " Si prefieres esperar, te contactaremos nosotros." : "Te contactaremos en el horario que elegiste.";
    if (agenda && !p.consentimiento_contacto) t += " Agendar no nos autoriza a enviarte publicidad.";
    $("g-texto").textContent = t;
    if (agenda) { $("g-agenda").href = agenda; $("g-agenda").hidden = false; }
    $("pagina").hidden = true;
    $("gracias").hidden = false;
    form.reset();
    window.scrollTo({ top: 0, behavior: "instant" });
    $("g-titulo").focus({ preventScroll: true });
  }

  let enviando = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (enviando) return;
    const malos = Object.keys(REGLAS).filter((n) => !revisar(n));
    if (malos.length) {
      const primero = malos[0] === "objetivo" ? form.querySelector("[name=objetivo]") : $(malos[0]);
      primero.focus();
      return;
    }
    const p = armarProspecto();
    if ($("sitio_web").value) return mostrarGracias(p); // robot: no se envía nada
    const boton = $("enviar");
    enviando = true;
    boton.disabled = true;
    boton.textContent = "Enviando…";
    $("fallo").hidden = true;
    try {
      if (destinoListo) await enviar(p);
      mostrarGracias(p);
    } catch (err) {
      console.error("No se pudo enviar la solicitud:", err.message);
      $("fallo").textContent = "No pudimos confirmar el envío. Tus datos siguen aquí: revisa tu conexión e inténtalo otra vez.";
      $("fallo").hidden = false;
    } finally {
      enviando = false;
      boton.disabled = false;
      boton.textContent = "Enviar mi solicitud";
    }
  });
}
