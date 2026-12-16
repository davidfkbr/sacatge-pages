document.addEventListener("DOMContentLoaded", main);

function main() {
    document.getElementById("registerForm").addEventListener("submit", registrar);

    document.getElementById("name").addEventListener("input", () => { esborrarError(); validarNombre(); });
    document.getElementById("last_name").addEventListener("input", () => { esborrarError(); validarApellidos(); });
    document.getElementById("phone").addEventListener("input", () => { esborrarError(); validarTelefono(); });
    document.getElementById("email").addEventListener("input", () => { esborrarError(); validarEmail(); });
    document.getElementById("password").addEventListener("input", () => { esborrarError(); validarPassword(); });
    document.getElementById("confirm_password").addEventListener("input", () => { esborrarError(); validarConfirmar(); });
    document.getElementById("id_number").addEventListener("input", () => { esborrarError(); validarDocumento(); });
    document.getElementById("id_type").addEventListener("change", () => { esborrarError(); validarTipoDocumento(); });
    document.getElementById("privacidad").addEventListener("change", () => { esborrarError(); validarPrivacidad(); });
}

async function registrar(event) {
    event.preventDefault();

    if (!validar()) {
        return;
    }

    const email = document.getElementById("email").value.trim().toLowerCase();
    const clientes = await getData(url, "clients");

    if (clientes === undefined) {
        error(document.getElementById("email"), "No se ha podido conectar con el servidor");
        return;
    }

    const existe = clientes.find(c => String(c.email).toLowerCase() === email);
    if (existe !== undefined) {
        error(document.getElementById("email"), "Ya existe una cuenta con este email");
        return;
    }

    const client = {
        name: document.getElementById("name").value.trim(),
        last_name: document.getElementById("last_name").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        email: email,
        password: document.getElementById("password").value.trim(),
        id_type: document.getElementById("id_type").value,
        id_number: document.getElementById("id_number").value.trim().toUpperCase(),
        is_active: true,
    };

    const nouClient = await addData(url, "clients", client);

    if (nouClient === undefined) {
        error(document.getElementById("name"), "No se ha podido crear la cuenta. Inténtalo de nuevo");
        return;
    }

    const sessionId = localStorage.getItem("sessionId");
    if (sessionId) {
        const carrets = await getData(url, "carts");
        if (carrets !== undefined) {
            const carretSessio = carrets.find(c => c.session_id == sessionId && c.client_id == null);
            if (carretSessio) {
                await updateData(url, "carts", carretSessio.id, { client_id: nouClient.id });
            }
        }
    }

    window.location.href = "../login/login.html";
}

function validar() {
    esborrarError();
    if (validarNombre() && validarApellidos() && validarTelefono() && validarEmail() &&
        validarPassword() && validarConfirmar() && validarTipoDocumento() && validarDocumento() &&
        validarPrivacidad()) {
        return true;
    } else {
        return false;
    }
}

function validarNombre() {
    let element = document.getElementById("name");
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
    let element = document.getElementById("last_name");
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

function validarTelefono() {
    let element = document.getElementById("phone");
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

function validarPassword() {
    let element = document.getElementById("password");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce una contraseña");
        }
        if (element.validity.tooShort) {
            error(element, "La contraseña debe tener como mínimo 8 caracteres");
        }
        return false;
    }
    return true;
}

function validarConfirmar() {
    let element = document.getElementById("confirm_password");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Repite la contraseña");
        }
        if (element.validity.tooShort) {
            error(element, "La contraseña debe tener como mínimo 8 caracteres");
        }
        return false;
    }
    if (element.value !== document.getElementById("password").value) {
        error(element, "Las contraseñas no coinciden");
        return false;
    }
    return true;
}

function validarTipoDocumento() {
    let element = document.getElementById("id_type");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Selecciona el tipo de documento");
        }
        return false;
    }
    return true;
}

function validarDocumento() {
    let element = document.getElementById("id_number");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce el número de documento");
        }
        return false;
    }

    let tipo = document.getElementById("id_type").value;
    let numero = element.value.trim().toUpperCase();
    let correcto = true;

    if (tipo === "DNI" || tipo === "NIF") {
        correcto = /^[0-9]{8}[A-Z]$/.test(numero) && letraCorrecta(numero);
    } else if (tipo === "NIE") {
        correcto = /^[XYZ][0-9]{7}[A-Z]$/.test(numero) && letraCorrecta(numero);
    } else if (tipo === "CIF") {
        correcto = /^[A-Z][0-9]{7}[A-Z0-9]$/.test(numero);
    } else if (tipo === "Pasaporte") {
        correcto = /^[A-Z0-9]{6,9}$/.test(numero);
    }

    if (!correcto) {
        error(element, "El número no es válido para un " + tipo);
        return false;
    }
    return true;
}

function letraCorrecta(numero) {
    const letras = "TRWAGMYFPDXBNJZSQVHLCKE";
    const cifras = numero.slice(0, -1).replace("X", "0").replace("Y", "1").replace("Z", "2");
    return letras[Number(cifras) % 23] === numero.slice(-1);
}

function validarPrivacidad() {
    let element = document.getElementById("privacidad");
    if (element.checked) {
        return true;
    } else {
        error(element, "Acepta la política de privacidad");
        return false;
    }
}

function error(element, textMiss) {
    let missatge = document.getElementById("error-message");
    missatge.textContent = textMiss;
    element.classList.add("error");
    element.focus();
}

function esborrarError() {
    let missatge = document.getElementById("error-message");
    missatge.textContent = "";
    let formulari = document.getElementById("registerForm");
    for (let i = 0; i < formulari.elements.length; i++) {
        formulari.elements[i].classList.remove("error");
    }
}
