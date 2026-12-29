// ============================================================
//  CONFIGURACIÓN DE LA PÁGINA — es el único archivo que cambias
//  Escribe siempre entre las comillas "" y no borres las comas.
//  No pongas aquí contraseñas ni claves: este archivo es público.
// ============================================================
window.CONFIG = {

  // 1) ENLACE DE AGENDA (Calendly, HubSpot u otro).
  //    Si lo dejas vacío "", el botón de agendar no aparece.
  ENLACE_AGENDA: "https://calendly.com/neurocredito/30min",

  // 2) DESTINO DE LOS DATOS
  //    ""         = modo de prueba: NO guarda prospectos y la página lo avisa
  //    "webhook"  = envía cada prospecto a WEBHOOK_URL (Zapier, Make, un CRM...)
  //    "hubspot"  = envía cada prospecto a un formulario de HubSpot
  DESTINO: "hubspot",

  //    Si DESTINO es "webhook", pega aquí la dirección (empieza por https://)
  WEBHOOK_URL: "",

  //    Si DESTINO es "hubspot", completa estos dos datos del formulario
  HUBSPOT_PORTAL_ID: "246579275",
  HUBSPOT_FORM_ID: "e2276f55-1cf7-4ad4-9d97-93df70a78318",
  //    dato de la página : nombre interno del campo en HubSpot.
  //    El formulario de HubSpot debe tener todos estos campos.
  HUBSPOT_CAMPOS: {
    nombre: "firstname",
    telefono: "phone",
    correo: "email",
    ciudad: "city",
    estado: "state",
    canal: "lead_source_channel",
    resumen: "message" // consentimiento, objetivo, horario, fecha y campaña
  },
  //    El estado (Lead Status) NO se envía a propósito: HubSpot pone "Nuevo prospecto"
  //    solo al crear el contacto, y así no se reinicia a quien ya es cliente.

  // 3) CONTACTO que se muestra en Privacidad y Términos (correo o teléfono)
  CONTACTO: "neurocredito@gmail.com"
};
