function usuarioActual() {
    let guardado = localStorage.getItem("currentUser");
    if (guardado === null) return null;
    try {
        let usuario = JSON.parse(guardado);
        if (usuario.role) {
            return null;
        }
        return usuario;
    } catch (error) {
        return null;
    }
}

function crearEnlace(texto, href) {
    let enlace = document.createElement("a");
    enlace.href = href;
    enlace.appendChild(document.createTextNode(texto));
    return enlace;
}

function prepararMenuUsuario() {
    let boton = document.getElementById("botonUsuario");
    let menu = document.getElementById("menuUsuario");
    let usuario = usuarioActual();

    if (usuario === null) {
        let pagina = location.pathname + location.search;
        let enlaceLogin = "/sacatge-pages/login/login.html";
        if (!pagina.includes("/sacatge-pages/login/") && !pagina.includes("/sacatge-pages/register/")) {
            enlaceLogin = "/sacatge-pages/login/login.html?volver=" + encodeURIComponent(pagina);
        }
        menu.appendChild(crearEnlace("Iniciar sesión", enlaceLogin));
        menu.appendChild(crearEnlace("Registrarse", "/sacatge-pages/register/register.html"));
    } else {
        let saludo = document.createElement("p");
        saludo.className = "menu-saludo";
        saludo.appendChild(document.createTextNode("Hola, " + usuario.name));
        menu.appendChild(saludo);
        menu.appendChild(crearEnlace("Mi área personal", "/sacatge-pages/account/account.html"));
        menu.appendChild(crearEnlace("Ver Mis Pedidos", "/sacatge-pages/order/order.html"));
        menu.appendChild(crearEnlace("Ver Direcciones", "/sacatge-pages/address/address.html"));
        menu.appendChild(crearEnlace("Cerrar sesión", "/sacatge-pages/logout/logout.html"));

        let icono = document.createElement("i");
        icono.className = "fa-solid fa-user-check";
        boton.replaceChildren(icono);
        boton.classList.add("conectado");
    }

    boton.addEventListener("click", (e) => {
        e.stopPropagation();
        abrirMenu(menu.hidden);
    });
    document.addEventListener("click", (e) => {
        if (!menu.contains(e.target)) abrirMenu(false);
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") abrirMenu(false);
    });
}

function abrirMenu(abrir) {
    document.getElementById("menuUsuario").hidden = !abrir;
    document.getElementById("botonUsuario").setAttribute("aria-expanded", abrir);
}