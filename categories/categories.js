document.addEventListener("DOMContentLoaded", main);

const sinFoto = "../img/logo.png";

let categorias = [];
let productos = [];
let relaciones = [];
let imagenes = [];
let detallesCarrito = [];
let categoriaActual = null;
let busqueda = "";

function normalizar(texto) {
    return String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

async function main() {

    categorias = await getData(url, "categories");
    productos = await getData(url, "products");
    relaciones = await getData(url, "categories_products");
    imagenes = await getData(url, "product_images");
    detallesCarrito = await getData(url, "cart_details");
    await cargarDescuentos();

    if (imagenes === undefined) imagenes = [];
    if (detallesCarrito === undefined) detallesCarrito = [];

    if (categorias === undefined || productos === undefined || relaciones === undefined) {
        document.getElementById("mensaje").textContent = "No se han podido cargar los productos.";
        return;
    }

    categorias = categorias.filter((c) => c.is_active);
    productos = productos.filter((p) => p.is_active);
    cargarCategorias();

    document.getElementById("soloDescuento").addEventListener("change", mostrarProductos);

    let parametros = new URLSearchParams(window.location.search);
    busqueda = (parametros.get("q") || "").trim().slice(0, 100);
    document.getElementById("quitarBusqueda").addEventListener("click", quitarBusqueda);

    let idInicial = parametros.get("id");
    seleccionarCategoria(idInicial);
    if (idInicial !== null && idInicial !== "" && categoriaActual === null) {
        mostrarAvisoCategoria("Esta categoría no está disponible ahora mismo. Te mostramos todos los productos.");
    }
}

function productosDeCategoria(idCategoria) {
    if (idCategoria === null) return productos;
    let ids = relaciones
        .filter((r) => String(r.category_id) === String(idCategoria))
        .map((r) => String(r.product_id));
    return productos.filter((p) => ids.includes(String(p.id)));
}

function fotoDeProducto(idProducto) {
    let propias = imagenes
        .filter((i) => String(i.product_id) === String(idProducto))
        .sort((a, b) => a.index_order - b.index_order);
    return propias.length === 0 ? sinFoto : "../img/products/" + propias[0].filename;
}

function fotoDeCategoria(categoria) {
    if (categoria.image && !categoria.image.endsWith("default.png")) return ".." + categoria.image;
    let conFoto = productosDeCategoria(categoria.id).find((p) => fotoDeProducto(p.id) !== sinFoto);
    return conFoto === undefined ? sinFoto : fotoDeProducto(conFoto.id);
}

function crearCirculo(id, nombre, foto) {
    let boton = document.createElement("button");
    boton.type = "button";
    boton.className = "categoria";
    boton.dataset.id = id === null ? "" : id;

    let circulo = document.createElement("span");
    circulo.className = "categoria-circulo";
    let img = document.createElement("img");
    img.src = foto;
    img.alt = id === null ? "Ver todas las categorías" : "Ver categoría " + nombre;
    if (foto === sinFoto) img.className = "sin-foto";
    circulo.appendChild(img);
    boton.appendChild(circulo);

    let texto = document.createElement("span");
    texto.className = "categoria-nombre";
    texto.appendChild(document.createTextNode(nombre));
    boton.appendChild(texto);

    boton.addEventListener("click", () => seleccionarCategoria(id));
    return boton;
}

function cargarCategorias() {
    let lista = document.getElementById("listaCategorias");
    lista.appendChild(crearCirculo(null, "Todas", "../img/categories/todas.jpg"));
    categorias.forEach((c) => {
        lista.appendChild(crearCirculo(c.id, c.name, fotoDeCategoria(c)));
    });

    let select = document.getElementById("selectCategorias");
    select.appendChild(new Option("Todas", ""));
    [...categorias]
        .sort((a, b) => a.name.localeCompare(b.name, "es"))
        .forEach((c) => {
            select.appendChild(new Option(c.name, c.id));
        });
    select.addEventListener("change", () => seleccionarCategoria(select.value === "" ? null : select.value));
}

function mostrarAvisoCategoria(texto) {
    let aviso = document.getElementById("avisoCategoria");
    aviso.textContent = texto;
}

function quitarBusqueda() {
    busqueda = "";
    let campo = document.getElementById("buscador-q");
    if (campo !== null) campo.value = "";
    seleccionarCategoria(categoriaActual, true);
}

function seleccionarCategoria(id, conservarAviso) {
    if (conservarAviso !== true) mostrarAvisoCategoria("");
    let categoria = categorias.find((c) => String(c.id) === String(id));
    if (categoria === undefined) id = null;

    let idMarcado = id === null ? "" : String(id);
    document.getElementById("selectCategorias").value = idMarcado;
    document.querySelectorAll(".categoria").forEach((b) => {
        b.classList.toggle("activa", b.dataset.id === idMarcado);
        if (b.dataset.id === idMarcado) {
            let lista = b.parentElement;
            lista.scrollTo({ left: b.offsetLeft - (lista.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
        }
    });

    if (categoria === undefined) {
        document.getElementById("tituloProductos").textContent = "Todos los productos";
        document.getElementById("descripcionCategoria").textContent = "Encuentre la solución idónea para el empaquetado y resguardo de sus cultivos.";
    } else {
        document.getElementById("tituloProductos").textContent = categoria.name;
        document.getElementById("descripcionCategoria").textContent = categoria.description;
    }

    actualizarMigas(categoria);

    let parametros = new URLSearchParams();
    if (id !== null) parametros.set("id", id);
    if (busqueda !== "") parametros.set("q", busqueda);
    let texto = parametros.toString();
    history.replaceState(null, "", location.pathname + (texto === "" ? "" : "?" + texto) + location.hash);

    categoriaActual = id;
    mostrarProductos();
}

function actualizarMigas(categoria) {
    let migas = document.getElementById("migas");
    migas.replaceChildren();

    let inicioLi = document.createElement("li");
    let enlaceInicio = document.createElement("a");
    enlaceInicio.href = "/sacatge-pages/index.html";
    enlaceInicio.title = "Ir al inicio";
    enlaceInicio.textContent = "Inicio";
    inicioLi.appendChild(enlaceInicio);
    migas.appendChild(inicioLi);

    let productosLi = document.createElement("li");
    migas.appendChild(productosLi);
    if (categoria === undefined && busqueda === "") {
        productosLi.textContent = "Productos";
        productosLi.setAttribute("aria-current", "page");
        return;
    }
    let enlace = document.createElement("a");
    enlace.href = "/sacatge-pages/categories/categories.html";
    enlace.title = "Ver todos los productos";
    enlace.textContent = "Productos";
    productosLi.replaceChildren(enlace);

    if (categoria !== undefined) {
        let categoriaLi = document.createElement("li");
        migas.appendChild(categoriaLi);
        if (busqueda === "") {
            categoriaLi.setAttribute("aria-current", "page");
            categoriaLi.textContent = categoria.name;
        } else {
            let enlaceCategoria = document.createElement("a");
            enlaceCategoria.href = "/sacatge-pages/categories/categories.html?id=" + encodeURIComponent(categoria.id);
            enlaceCategoria.title = "Ver la categoría " + categoria.name + " sin buscar";
            enlaceCategoria.textContent = categoria.name;
            categoriaLi.appendChild(enlaceCategoria);
        }
    }
    if (busqueda !== "") {
        let actual = document.createElement("li");
        actual.setAttribute("aria-current", "page");
        actual.textContent = "Búsqueda: " + busqueda;
        migas.appendChild(actual);
    }
}

function mostrarProductos() {
    let lista = productosDeCategoria(categoriaActual);
    let soloDescuento = document.getElementById("soloDescuento").checked;

    if (busqueda !== "") {
        let palabras = normalizar(busqueda).split(/\s+/).filter((w) => w !== "");
        lista = lista.filter((p) => {
            let nombre = normalizar(p.name || "");
            return palabras.every((w) => nombre.includes(w));
        });
    }
    mostrarResultadosBusqueda();

    if (soloDescuento) {
        lista = lista.filter((p) => descuentoDe(p.id) > 0);
    }

    cargarProductos(lista);

    if (lista.length === 0 && busqueda !== "") {
        document.getElementById("mensaje").textContent = "No hemos encontrado productos para «" + busqueda + "»" + (soloDescuento ? " en descuento." : ".");
    } else if (lista.length === 0 && soloDescuento) {
        document.getElementById("mensaje").textContent = "No hay productos en descuento en esta categoría.";
    }
}

function mostrarResultadosBusqueda() {
    document.getElementById("resultadosBusqueda").hidden = busqueda === "";
    document.getElementById("textoBusqueda").textContent = "Resultados para «" + busqueda + "»";
}

function cargarProductos(lista) {
    let contenedor = document.getElementById("listaProductos");
    contenedor.replaceChildren();

    if (lista.length === 0) {
        document.getElementById("mensaje").textContent = "Todavía no hay productos en esta categoría.";
    } else {
        document.getElementById("mensaje").textContent = "";
    }

    lista.forEach((producto) => {
        let tarjeta = document.createElement("div");
        tarjeta.className = "producto";
        let enlaceDetalle = "../product/product-details.html?id=" + producto.id;

        let enlaceFoto = document.createElement("a");
        enlaceFoto.href = enlaceDetalle;
        let foto = document.createElement("img");
        foto.className = "producto-foto";
        let ruta = fotoDeProducto(producto.id);
        foto.src = ruta;
        if (ruta === sinFoto) foto.classList.add("sin-foto");
        foto.alt = producto.name;
        enlaceFoto.appendChild(foto);
        tarjeta.appendChild(enlaceFoto);

        let info = document.createElement("div");
        info.className = "producto-info";

        let nombre = document.createElement("h3");
        let enlaceNombre = document.createElement("a");
        enlaceNombre.href = enlaceDetalle;
        enlaceNombre.appendChild(document.createTextNode(producto.name));
        nombre.appendChild(enlaceNombre);
        info.appendChild(nombre);

        let descuento = descuentoDe(producto.id);
        info.appendChild(crearPrecio(producto.price, descuento));

        info.appendChild(crearCompraConStock(producto));

        tarjeta.appendChild(info);
        marcarOferta(tarjeta, descuento);

        let columna = document.createElement("div");
        columna.className = "col-3";
        columna.appendChild(tarjeta);
        contenedor.appendChild(columna);
    });
}

function disponiblesDe(producto) {
    let disponibles = producto.stock_real;
    detallesCarrito.forEach(detalle => {
        if (String(detalle.product_id) === String(producto.id)) {
            disponibles -= Number(detalle.quantity);
        }
    });
    return disponibles;
}

function crearCompraConStock(producto) {
    let disponibles = disponiblesDe(producto);
    const compra = crearCompra(producto.id, disponibles);
    const cantidad = compra.querySelector("input");
    if (cantidad === null) return compra;

    cantidad.max = disponibles;
    const botonAnterior = compra.querySelector("button");
    const boton = botonAnterior.cloneNode(true);
    botonAnterior.replaceWith(boton);
    boton.addEventListener("click", async () => {
        const texto = cantidad.value.trim();
        if (!/^\d+$/.test(texto) || Number(texto) < 1) {
            mostrarErrorCantidad(cantidad, errorDeCantidad(cantidad), true, "La cantidad debe ser un número entero entre 1 y " + disponibles);
            return;
        }
        if (Number(texto) > disponibles) {
            mostrarErrorCantidad(cantidad, errorDeCantidad(cantidad), true, "Solo quedan " + disponibles + " unidades disponibles");
            return;
        }
        const unidades = Number(texto);
        await anadirAlCarrito(boton, cantidad, producto.id);

        const aviso = document.getElementById("avisoCarrito");
        if (aviso === null || aviso.classList.contains("aviso-error") || cantidad.getAttribute("aria-invalid") === "true") return;
        disponibles -= unidades;
        cantidad.max = disponibles;
        cantidad.value = "1";
        if (disponibles <= 0) {
            compra.replaceChildren(boton);
            boton.disabled = true;
            boton.className = "sin-stock";
            boton.textContent = "Sin stock";
        }
    });
    return compra;
}
