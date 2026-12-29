"use strict";
{
  const c = ((window.CONFIG || {}).CONTACTO || "").trim();
  if (c) document.querySelectorAll("[data-contacto]").forEach((e) => { e.textContent = (c.includes("@") ? "Escríbenos a " : "Llámanos al ") + c + "."; });
}
