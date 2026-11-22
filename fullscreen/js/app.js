// The Rockstar Files - app.js

// 1. Menú para celular
const botonMenu = document.getElementById("menuToggle");
const menu = document.getElementById("menu");

botonMenu.addEventListener("click", () => {
  const abierto = menu.classList.toggle("abierto");
  botonMenu.setAttribute("aria-expanded", String(abierto));
});

menu.querySelectorAll("a").forEach((enlace) => {
  enlace.addEventListener("click", () => {
    menu.classList.remove("abierto");
    botonMenu.setAttribute("aria-expanded", "false");
  });
});

// 2. Botón "Ver más / Ver menos" en cada card
document.querySelectorAll(".btn-mas").forEach((boton) => {
  boton.addEventListener("click", () => {
    const extra = boton.parentElement.querySelector(".card__extra");
    const estabaAbierto = boton.getAttribute("aria-expanded") === "true";

    extra.hidden = estabaAbierto;
    boton.setAttribute("aria-expanded", String(!estabaAbierto));
    boton.innerHTML = estabaAbierto
      ? 'Ver más <i class="fa-solid fa-chevron-down"></i>'
      : 'Ver menos <i class="fa-solid fa-chevron-up"></i>';
  });
});

// 3. Formulario: mensaje de confirmación
const formulario = document.getElementById("formulario");
const estado = document.getElementById("estadoForm");

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const nombre = document.getElementById("nombre").value.trim();
  const mensaje = document.getElementById("mensaje").value.trim();

  if (nombre === "" || mensaje === "") {
    estado.textContent = "Escribe tu nombre y tu mensaje.";
    return;
  }

  estado.textContent = "¡Gracias, " + nombre + "! Tu mensaje ya forma parte de nuestra historia.";
  formulario.reset();
});


// 4. Registro del Service Worker para funcionamiento PWA y modo offline
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then((registro) => console.log("Service Worker registrado:", registro.scope))
      .catch((error) => console.error("Error al registrar el Service Worker:", error));
  });
}
