const mensajesError = {
    nombre: { vacio: "Escribe tu nombre." },
    email: { vacio: "Escribe tu correo electrónico.", formato: "El correo no es válido. Ejemplo: nombre@dominio.com" },
    asunto: { vacio: "Escribe el asunto del mensaje." },
    mensaje: { vacio: "Escribe tu mensaje.", corto: "El mensaje es demasiado corto (mínimo 10 caracteres)." },
};

function main() {
    let form = document.getElementById("formContacto");
    let campos = [...form.querySelectorAll("input, textarea")];

    campos.forEach((campo) => {
        campo.addEventListener("input", () => {
            if (campo.hasAttribute("aria-invalid")) validarCampo(campo);
        });
        campo.addEventListener("blur", () => validarCampo(campo));
    });

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        document.getElementById("mensajeEnviado").hidden = true;
        document.getElementById("errorEnvio").hidden = true;

        let primeroInvalido = null;
        campos.forEach((campo) => {
            if (!validarCampo(campo) && primeroInvalido === null) primeroInvalido = campo;
        });
        if (primeroInvalido !== null) {
            primeroInvalido.focus();
            return;
        }

        let boton = form.querySelector("button[type=submit]");
        boton.disabled = true;
        try {
            await enviarMensaje({
                nombre: form.nombre.value.trim(),
                email: form.email.value.trim(),
                asunto: form.asunto.value.trim(),
                mensaje: form.mensaje.value.trim(),
            });
            form.reset();
            document.getElementById("mensajeEnviado").hidden = false;
        } catch (error) {
            document.getElementById("errorEnvio").hidden = false;
        } finally {
            boton.disabled = false;
        }
    });
}

async function enviarMensaje(datos) {
    await new Promise((resolver) => setTimeout(resolver, 400));
}

function validarCampo(campo) {
    let textos = mensajesError[campo.id];
    let valor = campo.value.trim();
    let error = null;

    if (valor === "") {
        error = textos.vacio;
    } else if (campo.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
        error = textos.formato;
    } else if (campo.id === "mensaje" && valor.length < 10) {
        error = textos.corto;
    }

    let parrafo = document.getElementById("error-" + campo.id);
    parrafo.textContent = error === null ? "" : error;
    parrafo.hidden = error === null;
    if (error === null) campo.removeAttribute("aria-invalid");
    else campo.setAttribute("aria-invalid", "true");
    return error === null;
}

document.addEventListener("DOMContentLoaded", main);
