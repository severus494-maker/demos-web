/* Lógica de captación generada por radar_clientes (sin dependencias externas) */
(function () {
  "use strict";

  var CLIENT_CONFIG = {
  "nombreComercial": "Clínica Salud Alcobendas",
  "sector": "clinica",
  "ciudad": "Alcobendas",
  "telefonoWhatsApp": "34671230335",
  "webhookUrl": "",
  "etiquetaZonaDisponibilidad": "Disponibilidad horaria preferida"
};

  var params = new URLSearchParams(window.location.search);
  var isDummyMode =
    params.get("modo") === "prueba" ||
    params.get("dummy") === "1" ||
    window.RADAR_DUMMY_MODE === true;

  var form = document.getElementById("lead-form");
  var chips = document.querySelectorAll(".chip[data-service]");
  var hiddenService = document.getElementById("servicio-seleccionado");
  var statusBox = document.getElementById("form-status");

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  if (isDummyMode && document.body) {
    var banner = document.createElement("div");
    banner.className = "dummy-banner";
    banner.textContent =
      "MODO PRUEBA DUMMY ACTIVO: el formulario simula el envío en pantalla sin abrir WhatsApp ni disparar webhooks reales.";
    document.body.insertBefore(banner, document.body.firstChild);

    document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (link) {
      link.addEventListener("click", function (ev) {
        ev.preventDefault();
        showStatus(
          "success",
          "<strong>Simulación (botón WhatsApp directo):</strong> no se ha abierto WhatsApp real." +
            '<div class="dummy-preview-box"><strong>Enlace que abriría en producción:</strong>' +
            "<pre>" +
            escapeHtml(link.getAttribute("href")) +
            "</pre></div>"
        );
        if (statusBox) {
          statusBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    });
  }

  function setActiveChip(selectedChip) {
    chips.forEach(function (chip) {
      var active = chip === selectedChip;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (hiddenService && selectedChip) {
      hiddenService.value = selectedChip.getAttribute("data-service") || "";
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      setActiveChip(chip);
    });
  });

  function buildWhatsAppMessage(data) {
    var lines = [
      "Hola " + CLIENT_CONFIG.nombreComercial + ", os escribo desde la web:",
      "- Servicio: " + data.servicio,
      "- Nombre: " + data.nombre,
      "- Teléfono: " + data.telefono,
      "- " + CLIENT_CONFIG.etiquetaZonaDisponibilidad + ": " + data.zona_disponibilidad,
      "- Detalles: " + data.detalles
    ];
    return lines.join("\n");
  }

  function buildWhatsAppUrl(message) {
    return (
      "https://wa.me/" +
      CLIENT_CONFIG.telefonoWhatsApp +
      "?text=" +
      encodeURIComponent(message)
    );
  }

  function showStatus(type, htmlContent) {
    if (!statusBox) {
      return;
    }
    statusBox.hidden = false;
    statusBox.className = "form-status " + (type === "error" ? "is-error" : "is-success");
    statusBox.innerHTML = htmlContent;
  }

  function sendToWebhook(payload) {
    if (!CLIENT_CONFIG.webhookUrl) {
      return;
    }
    try {
      fetch(CLIENT_CONFIG.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () {
        /* Silencioso: WhatsApp sigue funcionando aunque el webhook falle */
      });
    } catch (_err) {
      /* No bloquear el flujo de WhatsApp */
    }
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var servicio = hiddenService ? hiddenService.value.trim() : "";
      var nombre = (document.getElementById("input-nombre").value || "").trim();
      var telefono = (document.getElementById("input-telefono").value || "").trim();
      var zona = (document.getElementById("input-zona").value || "").trim();
      var detalles = (document.getElementById("input-detalles").value || "").trim();

      if (!nombre || !telefono || !zona || !detalles) {
        showStatus(
          "error",
          "Por favor, completa nombre, teléfono, " +
            CLIENT_CONFIG.etiquetaZonaDisponibilidad.toLowerCase() +
            " y los detalles de tu consulta."
        );
        return;
      }

      var payload = {
        negocio: CLIENT_CONFIG.nombreComercial,
        sector: CLIENT_CONFIG.sector,
        ciudad: CLIENT_CONFIG.ciudad,
        servicio: servicio || "General",
        nombre: nombre,
        telefono: telefono,
        zona_disponibilidad: zona,
        detalles: detalles,
        fecha_iso: new Date().toISOString(),
        origen: window.location.href
      };

      var waMessage = buildWhatsAppMessage(payload);
      var waUrl = buildWhatsAppUrl(waMessage);

      if (isDummyMode) {
        var webhookLabel = CLIENT_CONFIG.webhookUrl
          ? "Webhook simulado (NO enviado): " + escapeHtml(CLIENT_CONFIG.webhookUrl)
          : "Webhook no configurado (en producción solo abriría WhatsApp)";
        showStatus(
          "success",
          "<strong>Prueba dummy completada — no se ha enviado nada real.</strong>" +
            '<div class="dummy-preview-box">' +
            "<strong>1. Mensaje que se abriría en WhatsApp:</strong>" +
            "<pre>" +
            escapeHtml(waMessage) +
            "</pre>" +
            "<strong>2. URL generada (sin abrir):</strong>" +
            "<pre>" +
            escapeHtml(waUrl) +
            "</pre>" +
            "<strong>3. Payload JSON (" +
            webhookLabel +
            "):</strong>" +
            "<pre>" +
            escapeHtml(JSON.stringify(payload, null, 2)) +
            "</pre>" +
            "</div>"
        );
        form.reset();
        if (chips.length > 0) {
          setActiveChip(chips[0]);
        }
        return;
      }

      /* 1. Enviar al webhook en paralelo si está configurado */
      sendToWebhook(payload);

      /* 2. Abrir WhatsApp de forma síncrona dentro del clic para evitar bloqueos en móvil */
      window.open(waUrl, "_blank", "noopener,noreferrer");

      var webhookNote = CLIENT_CONFIG.webhookUrl
        ? " También hemos registrado tu solicitud automáticamente."
        : "";

      showStatus(
        "success",
        "¡Listo, " +
          escapeHtml(nombre) +
          "! Se ha preparado tu mensaje de WhatsApp." +
          webhookNote +
          ' Si no se abrió automáticamente, <a href="' +
          waUrl +
          '" target="_blank" rel="noopener noreferrer">pulsa aquí para abrir WhatsApp</a>.'
      );

      form.reset();
      if (chips.length > 0) {
        setActiveChip(chips[0]);
      }
    });
  }
})();
