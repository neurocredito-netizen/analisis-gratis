"use strict";
{
  const c = ((window.CONFIG || {}).CONTACTO || "").trim();
  if (c) document.querySelectorAll("[data-contacto]").forEach((e) => { e.textContent = "Escríbenos o llámanos: " + c + "."; });
}
