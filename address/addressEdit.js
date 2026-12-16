document.addEventListener("DOMContentLoaded", main);

async function main() {
    const usuario = JSON.parse(localStorage.getItem("currentUser"));

    if (usuario === null || usuario.role) {
        window.location.href = "/sacatge-pages/login/login.html";
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const idDireccion = urlParams.get("id");

    // Comprobar que la dirección es de este cliente
    const relaciones = await getData(url, "clients_addresses");
    const esSuya = relaciones.find(fila => String(fila.client_id) === String(usuario.id) && String(fila.address_id) === String(idDireccion));

    if (esSuya === undefined) {
        window.location.href = "address.html";
        return;
    }

    await cargarPaises();
    document.getElementById("pais").addEventListener("change", cargarProvincias);
    document.getElementById("provincia").addEventListener("change", cargarCiudades);

    await cargarDireccion(idDireccion);

    document.getElementById("guardar").addEventListener("click", () => guardarDireccion(idDireccion));

    document.getElementById("nombre").addEventListener("input", () => { esborrarError(); validarNombre(); });
    document.getElementById("calle").addEventListener("input", () => { esborrarError(); validarCalle(); });
    document.getElementById("numero").addEventListener("input", () => { esborrarError(); validarNumero(); });
    document.getElementById("letra").addEventListener("input", () => { esborrarError(); validarLetra(); });
    document.getElementById("codigoPostal").addEventListener("input", () => { esborrarError(); validarCodigoPostal(); });
    document.getElementById("pais").addEventListener("change", () => { esborrarError(); validarPais(); });
    document.getElementById("provincia").addEventListener("change", () => { esborrarError(); validarProvincia(); });
    document.getElementById("ciudad").addEventListener("change", () => { esborrarError(); validarCiudad(); });
}

async function cargarDireccion(id) {
    const direccion = await getIdData(url, "addresses", id);

    document.getElementById("pais").value = direccion.state_id;
    await cargarProvincias();
    document.getElementById("provincia").value = direccion.province_id;
    await cargarCiudades();
    document.getElementById("ciudad").value = direccion.city_id;
    document.getElementById("nombre").value = direccion.name;
    document.getElementById("calle").value = direccion.street;
    document.getElementById("numero").value = direccion.number;
    document.getElementById("letra").value = direccion.letter === null || direccion.letter === undefined ? "" : direccion.letter;
    document.getElementById("codigoPostal").value = direccion.zipcode;
}

async function guardarDireccion(idDireccion) {
    if (!validar()) {
        return;
    }
    document.getElementById("guardar").disabled = true;

    const letra = document.getElementById("letra").value.trim().toUpperCase();
    const direccion = {
        name: document.getElementById("nombre").value.trim(),
        street: document.getElementById("calle").value.trim(),
        number: Number(document.getElementById("numero").value),
        letter: letra === "" ? null : letra,
        zipcode: document.getElementById("codigoPostal").value.trim(),
        state_id: parseInt(document.getElementById("pais").value),
        province_id: parseInt(document.getElementById("provincia").value),
        city_id: parseInt(document.getElementById("ciudad").value),
    };

    const guardada = await updateData(url, "addresses", idDireccion, direccion);

    if (guardada === undefined) {
        document.getElementById("guardar").disabled = false;
        error(document.getElementById("nombre"), "No se han podido guardar los cambios. Inténtalo de nuevo");
        return;
    }

    window.location.href = "address.html";
}

async function cargarPaises() {
    const paises = await getData(url, "countries");

    for (const pais of paises) {
        let opcion = document.createElement("option");
        opcion.value = pais.id;
        opcion.appendChild(document.createTextNode(pais.name));
        document.getElementById("pais").appendChild(opcion);
    }
}

async function cargarProvincias() {
    const idPais = document.getElementById("pais").value;
    const provincias = await getData(url, "provinces?country_id=" + idPais);
    provincias.sort((a, b) => a.name.localeCompare(b.name));

    document.getElementById("provincia").textContent = "";

    for (const provincia of provincias) {
        let opcion = document.createElement("option");
        opcion.value = provincia.id;
        opcion.appendChild(document.createTextNode(provincia.name));
        document.getElementById("provincia").appendChild(opcion);
    }
    await cargarCiudades();
}

async function cargarCiudades() {
    const idProvincia = document.getElementById("provincia").value;

    if (idProvincia === "") {
        document.getElementById("ciudad").textContent = "";
        return;
    }

    const ciudades = await getData(url, "cities?province_id=" + idProvincia);

    document.getElementById("ciudad").textContent = "";

    for (const ciudad of ciudades) {
        let opcion = document.createElement("option");
        opcion.value = ciudad.id;
        opcion.appendChild(document.createTextNode(ciudad.name));
        document.getElementById("ciudad").appendChild(opcion);
    }
}

function validar() {
    esborrarError();
    if (validarNombre() && validarPais() && validarProvincia() && validarCiudad() &&
        validarCalle() && validarNumero() && validarLetra() && validarCodigoPostal()) {
        return true;
    } else {
        return false;
    }
}
function validarNombre() {
    let element = document.getElementById("nombre");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce un nombre para la dirección");
        }
        if (element.validity.tooLong) {
            error(element, "El nombre no puede tener más de 30 caracteres");
        }
        return false;
    }
    return true;
}

function validarPais() {
    let element = document.getElementById("pais");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Selecciona un país");
        }
        return false;
    }
    return true;
}

function validarProvincia() {
    let element = document.getElementById("provincia");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Selecciona una provincia");
        }
        return false;
    }
    return true;
}

function validarCiudad() {
    let element = document.getElementById("ciudad");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Selecciona una ciudad");
        }
        return false;
    }
    return true;
}

function validarCalle() {
    let element = document.getElementById("calle");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce la calle");
        }
        return false;
    }
    return true;
}

function validarNumero() {
    let element = document.getElementById("numero");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce el número");
        }
        if (element.validity.badInput || element.validity.stepMismatch) {
            error(element, "El número tiene que ser un número entero");
        }
        if (element.validity.rangeUnderflow) {
            error(element, "El número tiene que ser 1 o mayor");
        }
        return false;
    }
    return true;
}

function validarLetra() {
    let element = document.getElementById("letra");
    if (!element.checkValidity()) {
        if (element.validity.patternMismatch || element.validity.tooLong) {
            error(element, "La letra tiene que ser una sola letra (A-Z)");
        }
        return false;
    }
    return true;
}

function validarCodigoPostal() {
    let element = document.getElementById("codigoPostal");
    if (!element.checkValidity()) {
        if (element.validity.valueMissing) {
            error(element, "Introduce el código postal");
        }
        if (element.validity.patternMismatch) {
            error(element, "El código postal debe tener 5 dígitos");
        }
        return false;
    }
    return true;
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
    let formulari = document.getElementById("addressForm");
    for (let i = 0; i < formulari.elements.length; i++) {
        formulari.elements[i].classList.remove("error");
    }
}
