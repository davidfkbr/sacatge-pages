document.addEventListener("DOMContentLoaded", main);

let usuario = null;
let cliente = null;

async function main() {
    usuario = JSON.parse(localStorage.getItem("currentUser"));

    if (usuario === null || usuario.role) {
        window.location.href = "/sacatge-pages/login/login.html";
        return;
    }

    document.getElementById("saludo").textContent = "Hola, " + usuario.name;
    document.getElementById("editar").addEventListener("click", editar);
    document.getElementById("cancelar").addEventListener("click", cancelar);
    document.getElementById("guardar").addEventListener("click", guardar);

    document.getElementById("nombre").addEventListener("input", () => { esborrarError(); validarNombre(); });
    document.getElementById("apellidos").addEventListener("input", () => { esborrarError(); validarApellidos(); });
    document.getElementById("email").addEventListener("input", () => { esborrarError(); validarEmail(); });
    document.getElementById("telefono").addEventListener("input", () => { esborrarError(); validarTelefono(); });
    document.getElementById("password").addEventListener("input", () => { esborrarError(); validarPassword(); });
    document.getElementById("password2").addEventListener("input", () => { esborrarError(); validarConfirmar(); });

    cliente = await getIdData(url, "clients", usuario.id);
    if (cliente === undefined) {
        return;
    }

    pintarDatos();
}

function pintarDatos() {
    document.getElementById("nombre").value = cliente.name;
    document.getElementById("apellidos").value = cliente.last_name;
    document.getElementById("email").value = cliente.email;
    document.getElementById("telefono").value = cliente.phone;
    document.getElementById("password").value = "";
    document.getElementById("password2").value = "";
}

function editar() {
    document.getElementById("cajaDatos").classList.add("editando");
    document.getElementById("campos").disabled = false;
    document.getElementById("botonesForm").hidden = false;
    document.getElementById("editar").hidden = true;
    esborrarError();
}

function cancelar() {
    pintarDatos();
    document.getElementById("cajaDatos").classList.remove("editando");
    document.getElementById("campos").disabled = true;
    document.getElementById("botonesForm").hidden = true;
    document.getElementById("editar").hidden = false;
    esborrarError();
}

async function guardar() {
    if (!validar()) {
        return;
    }

    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    const clientes = await getData(url, "clients");
    if (clientes !== undefined) {
        const existe = clientes.find(c => String(c.email).toLowerCase() === email && String(c.id) !== String(usuario.id));
        if (existe !== undefined) {
            error(document.getElementById("email"), "Ya existe una cuenta con este email");
            return;
        }
    }

    const datos = {
        name: document.getElementById("nombre").value.trim(),
        last_name: document.getElementById("apellidos").value.trim(),
        email: email,
        phone: document.getElementById("telefono").value.trim(),
    };

    if (password !== "") {
        datos.password = password;
    }

    const resultado = await updateData(url, "clients", usuario.id, datos);
    if (resultado === undefined) {
        error(document.getElementById("nombre"), "No se han podido guardar los cambios");
        return;
    }

    cliente = resultado;
    usuario.name = datos.name;
    localStorage.setItem("currentUser", JSON.stringify(usuario));
    document.getElementById("saludo").textContent = "Hola, " + usuario.name;

    cancelar();
    const mensaje = document.getElementById("mensaje");
    mensaje.className = "mensaje-ok";
    mensaje.textContent = "Datos guardados correctamente.";
}

function validar() {
    esborrarError();
    if (validarNombre() && validarApellidos() && validarEmail() && validarTelefono() &&
        validarPassword() && validarConfirmar()) {
        return true;
    } else {
        return false;
    }
}

function validarNombre() {
    let element = document.getElementById("nombre");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce tu nombre");
        }
        if (element.validity.tooShort || element.validity.tooLong) {
            error(element, "El nombre debe tener entre 2 y 50 caracteres");
        }
        return false;
    }
    return true;
}

function validarApellidos() {
    let element = document.getElementById("apellidos");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce tus apellidos");
        }
        if (element.validity.tooShort || element.validity.tooLong) {
            error(element, "Los apellidos deben tener entre 2 y 80 caracteres");
        }
        return false;
    }
    return true;
}

function validarEmail() {
    let element = document.getElementById("email");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce tu email");
        }
        if (element.validity.typeMismatch) {
            error(element, "El email no es válido");
        }
        return false;
    }
    return true;
}

function validarTelefono() {
    let element = document.getElementById("telefono");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce tu teléfono");
        }
        if (element.validity.patternMismatch) {
            error(element, "El teléfono debe tener el formato +34 633 160 252");
        }
        return false;
    }
    return true;
}

function validarPassword() {
    let element = document.getElementById("password");
    if (element.value === "") {
        return true;
    }
    if (element.value.length < 8) {
        error(element, "La contraseña debe tener como mínimo 8 caracteres");
        return false;
    }
    return true;
}

function validarConfirmar() {
    let element = document.getElementById("password2");
    let password = document.getElementById("password").value;

    if (password === "" && element.value === "") {
        return true;
    }
    if (element.value === "") {
        error(element, "Repite la contraseña nueva");
        return false;
    }
    if (element.value !== password) {
        error(element, "Las contraseñas no coinciden");
        return false;
    }
    return true;
}

function error(element, textMiss) {
    let missatge = document.getElementById("mensaje");
    missatge.className = "mensaje-error";
    missatge.textContent = textMiss;
    element.classList.add("error");
    element.focus();
}

function esborrarError() {
    let missatge = document.getElementById("mensaje");
    missatge.className = "";
    missatge.textContent = "";
    let formulari = document.getElementById("formDatos");
    for (let i = 0; i < formulari.elements.length; i++) {
        formulari.elements[i].classList.remove("error");
    }
}
