const kitIconos = "";

function cargarIconos() {
    if (document.querySelector('script[src="' + kitIconos + '"]')) return;
    let script = document.createElement("script");
    script.src = kitIconos;
    script.crossOrigin = "anonymous";
    document.head.appendChild(script);
}

function crearIcono(clases) {
    let i = document.createElement("i");
    i.className = clases;
    return i;
}

function crearContenedor(destino) {
    let fluid = document.createElement("div");
    fluid.className = "container-fluid";
    let container = document.createElement("div");
    container.className = "container";
    let row = document.createElement("div");
    row.className = "row";
    container.appendChild(row);
    fluid.appendChild(container);
    destino.appendChild(fluid);
    return row;
}

function enlaceMenu(texto, href) {
    let enlace = crearEnlace(texto, href);
    if (location.pathname === href || (href === "/sacatge-pages/index.html" && location.pathname === "/") ||
        (href === "/sacatge-pages/categories/categories.html" && location.pathname.startsWith("/sacatge-pages/product/"))) {
        enlace.classList.add("seleccionat");
        enlace.setAttribute("aria-current", "page");
    }
    return enlace;
}

function fechaLocal(fecha) {
    return fecha.getFullYear() + "-" + String(fecha.getMonth() + 1).padStart(2, "0") + "-" + String(fecha.getDate()).padStart(2, "0");
}

async function caducarCarritos() {
    if (typeof getData !== "function") return;
    let limite = new Date();
    limite.setDate(limite.getDate() - 2);
    let fechaLimite = fechaLocal(limite);

    let carritos = await getData(url, "carts");
    let lineas = await getData(url, "cart_details");
    if (carritos === undefined || lineas === undefined) return;
    let productos = [];
    for (let carrito of carritos) {
        if (carrito.date >= fechaLimite) continue;
        for (let linea of lineas.filter((l) => String(l.cart_id) === String(carrito.id))) {
            await delData(url, "cart_details", linea.id);
            if (!productos.includes(String(linea.product_id))) productos.push(String(linea.product_id));
        }
        if (carrito.total_amount !== 0) await updateData(url, "carts", carrito.id, { total_amount: 0 });
    }
    if (productos.length === 0) return;

    let restantes = await getData(url, "cart_details");
    if (restantes === undefined) return;
    for (let productoId of productos) {
        let reservado = 0;
        restantes.forEach((l) => {
            if (String(l.product_id) === productoId) reservado += Number(l.quantity);
        });
        await updateData(url, "products", productoId, { stock_reserved: reservado });
    }
}

async function contarCarrito(globo) {
    let usuario = usuarioActual();
    if (usuario === null || typeof getData !== "function") return;
    let idUsuario = typeof usuario === "object" ? usuario.id : usuario;
    let carrets = await getData(url, "carts");
    if (carrets === undefined) return;
    let propio = carrets.find((c) => c.client_id == idUsuario);
    if (propio === undefined) return;
    let lineas = await getData(url, "cart_details?cart_id=" + propio.id);
    if (lineas === undefined || lineas.length === 0) return;
    globo.textContent = lineas.length;
    globo.hidden = false;
}

function crearBuscador() {
    let form = document.createElement("form");
    form.id = "buscador-form";
    form.className = "buscador-form";
    form.setAttribute("role", "search");
    form.action = "/sacatge-pages/categories/categories.html";
    form.method = "get";

    let etiqueta = document.createElement("label");
    etiqueta.className = "buscador-etiqueta";
    etiqueta.htmlFor = "buscador-q";
    etiqueta.textContent = "Buscar productos";
    form.appendChild(etiqueta);

    let input = document.createElement("input");
    input.type = "search";
    input.id = "buscador-q";
    input.name = "q";
    input.placeholder = "Buscar sacos, mallas...";
    input.autocomplete = "off";
    input.maxLength = 100;
    input.required = true;
    input.pattern = ".*\\S.*";
    input.title = "Escribe algo para buscar";
    if (location.pathname === "/sacatge-pages/categories/categories.html") {
        input.value = (new URLSearchParams(location.search).get("q") || "").slice(0, 100);
    }
    form.appendChild(input);

    let boton = document.createElement("button");
    boton.type = "submit";
    boton.title = "Buscar";
    boton.setAttribute("aria-label", "Buscar");
    boton.appendChild(crearIcono("fa-solid fa-magnifying-glass"));
    form.appendChild(boton);
    return form;
}

function crearCabecera() {
    cargarIconos();
    let header = document.getElementById("cabecera");
    let row = crearContenedor(header);

    let nav = document.createElement("div");
    nav.className = "col-12 nav";

    let logo = document.createElement("div");
    logo.className = "logo";
    let enlaceLogo = document.createElement("a");
    enlaceLogo.href = "/sacatge-pages/index.html";
    let imgLogo = document.createElement("img");
    imgLogo.src = "/sacatge-pages/img/logo web Horizontal.svg";
    imgLogo.alt = "Sacatge";
    enlaceLogo.appendChild(imgLogo);
    logo.appendChild(enlaceLogo);
    nav.appendChild(logo);

    let links = document.createElement("div");
    links.className = "links";
    links.id = "menuPrincipal";
    links.appendChild(enlaceMenu("Inicio", "/sacatge-pages/index.html"));
    links.appendChild(enlaceMenu("Productos", "/sacatge-pages/categories/categories.html"));
    links.appendChild(enlaceMenu("Compañía", "/sacatge-pages/company/company.html"));
    links.appendChild(enlaceMenu("Contactar", "/sacatge-pages/contact/contact.html"));
    links.appendChild(crearBuscador());
    nav.appendChild(links);

    let carret = document.createElement("div");
    carret.className = "carret";

    let destinoCarret = "/sacatge-pages/cart/cart.html";

    let linkCarret = crearEnlace("", destinoCarret);
    linkCarret.className = "link-carret";
    linkCarret.title = "Carrito";
    linkCarret.appendChild(crearIcono("fa-solid fa-cart-shopping img-carret"));
    let globo = document.createElement("span");
    globo.className = "cercle-carret";
    globo.hidden = true;
    linkCarret.appendChild(globo);
    carret.appendChild(linkCarret);

    let usuario = document.createElement("div");
    usuario.className = "usuario";

    let boton = document.createElement("button");
    boton.type = "button";
    boton.id = "botonUsuario";
    boton.className = "boton-icono";
    boton.title = "Mi cuenta";
    boton.setAttribute("aria-haspopup", "true");
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-controls", "menuUsuario");
    boton.appendChild(crearIcono("fa-solid fa-user"));
    usuario.appendChild(boton);

    let menu = document.createElement("div");
    menu.id = "menuUsuario";
    menu.className = "menu-usuario";
    menu.hidden = true;
    usuario.appendChild(menu);
    carret.appendChild(usuario);

    let hamburguesa = document.createElement("button");
    hamburguesa.type = "button";
    hamburguesa.className = "hamburguesa";
    hamburguesa.title = "Menú";
    hamburguesa.setAttribute("aria-expanded", "false");
    hamburguesa.setAttribute("aria-controls", "menuPrincipal");
    hamburguesa.appendChild(crearIcono("fa-solid fa-bars"));
    hamburguesa.addEventListener("click", () => {
        let abierto = header.classList.toggle("menu-obert");
        hamburguesa.setAttribute("aria-expanded", String(abierto));
    });
    carret.appendChild(hamburguesa);

    nav.appendChild(carret);
    row.appendChild(nav);

    prepararMenuUsuario();
    caducarCarritos().then(() => contarCarrito(globo));
}

document.addEventListener("DOMContentLoaded", crearCabecera);
