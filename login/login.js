document.addEventListener("DOMContentLoaded", main);

function main() {
    document.getElementById("loginForm").addEventListener("submit", iniciarSesion);

    document.getElementById("email").addEventListener("input", () => {
        esborrarError();
        validarEmail();
    });
    document.getElementById("password").addEventListener("input", () => {
        esborrarError();
        validarPassword();
    });
}

async function iniciarSesion(event) {
    event.preventDefault();

    if (!validar()) {
        return;
    }

    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value.trim();

    const clientes = await getData(url, "clients");
    if (clientes === undefined) {
        error(document.getElementById("email"), "No se ha podido conectar con el servidor");
        return;
    }

    const cliente = clientes.find(c => String(c.email).toLowerCase() === email && c.password === password);

    if (cliente === undefined) {
        error(document.getElementById("email"), "Email o contraseña incorrectos");
        return;
    }
    if (!cliente.is_active) {
        error(document.getElementById("email"), "Tu cuenta está dada de baja");
        return;
    }

    const usuario = {
        id: cliente.id,
        name: cliente.name,
    };
    localStorage.setItem("currentUser", JSON.stringify(usuario));

    await pasarCarritoAnonimo();

    const carritos = await getData(url, "carts");
    let carritoCliente = undefined;
    if (carritos !== undefined) {
        carritoCliente = carritos.find(c => String(c.client_id) === String(cliente.id));
    }

    if (carritos !== undefined && carritoCliente === undefined) {
        const nuevoCarrito = {
            session_id: "sess_" + Date.now(),
            date: new Date().toISOString().slice(0, 10),
            user_agent: navigator.userAgent,
            total_amount: 0,
            client_id: cliente.id,
        };
        await addData(url, "carts", nuevoCarrito);
    }

    const parametros = new URLSearchParams(window.location.search);
    const volver = parametros.get("volver");

    if (volver === "carrito") {
        window.location.href = "/sacatge-pages/cart/cart.html";
    } else if (volver !== null && volver.startsWith("/") && !volver.startsWith("//")) {
        window.location.href = volver;
    } else {
        window.location.href = "/sacatge-pages/account/account.html";
    }
}

async function pasarCarritoAnonimo() {
    const sessionId = localStorage.getItem("sessionId");
    if (sessionId === null) return;

    const carritos = await getData(url, "carts");
    if (carritos === undefined) return;
    const carritoAnonimo = carritos.find(c => c.session_id === sessionId && c.client_id == null);
    if (carritoAnonimo === undefined) return;

    const lineas = await getData(url, "cart_details?cart_id=" + carritoAnonimo.id);
    for (const linea of lineas) {
        await afegirAlCarret(linea.product_id, linea.quantity);
        await delData(url, "cart_details", linea.id);
        const producto = await getData(url, "products/" + linea.product_id);
        if (producto !== undefined) {
            await updateData(url, "products", producto.id, { stock_reserved: producto.stock_reserved - linea.quantity });
        }
    }
    await delData(url, "carts", carritoAnonimo.id);
    localStorage.removeItem("sessionId");
}

function validar() {
    esborrarError();
    if (validarEmail() && validarPassword()) {
        return true;
    } else {
        return false;
    }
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
            error(element, "Introduce tu contraseña");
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
    let formulari = document.getElementById("loginForm");
    for (let i = 0; i < formulari.elements.length; i++) {
        formulari.elements[i].classList.remove("error");
    }
}
