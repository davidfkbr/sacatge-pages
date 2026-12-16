document.addEventListener("DOMContentLoaded", main);

async function main() {
    // Volver
    if (document.referrer.startsWith(location.origin)) {
        document.getElementById("volver").href = document.referrer;
    }

    const id = new URLSearchParams(window.location.search).get("id");
    const datosProducto = await getIdData(url, 'products', id);

    const imagenes = await getData(url, 'product_images?product_id=' + id);

    // Filtramos aqui porque ?product_id= de json-server no encuentra los ids guardados como texto
    const relacionesCategorias = (await getData(url, 'categories_products')).filter(relacion => String(relacion.product_id) === String(id));
    const todasCategorias = await getData(url, 'categories');
    const idsCategorias = relacionesCategorias.map(relacion => String(relacion.category_id));
    const categorias = todasCategorias.filter(categoria => idsCategorias.includes(String(categoria.id)));

    const descuento = await getDescuento(id);

    const colores = await getData(url, 'colors');
    const color = colores.find(color => color.RAL === datosProducto?.color);

    // Disponibles
    let disponibles = datosProducto ? datosProducto.stock_real - datosProducto.stock_reserved : 0;

    cargarDatos(datosProducto, categorias, imagenes, descuento, color, disponibles);
    const boton = document.getElementById("anadirCarrito");
    boton.addEventListener("click", async () => {
        let cantidad = document.getElementById("cantidad");
        if (Number(cantidad.value) > disponibles) {
            mostrarErrorCantidad(cantidad, errorDeCantidad(cantidad), true, "Solo quedan " + disponibles + " unidades disponibles");
            return;
        }
        await anadirAlCarrito(boton, cantidad, id);

        // Recargar disponibles
        const producto = await getIdData(url, 'products', id);
        if (!producto) return;
        disponibles = producto.stock_real - producto.stock_reserved;
        actualizarStock(disponibles);
    });
}

function actualizarStock(disponibles) {
    document.getElementById("lineaDisponibles").lastChild.textContent = disponibles > 0 ? disponibles : "Sin stock";

    if (disponibles > 0) {
        document.getElementById("cantidad").max = disponibles;
        return;
    }
    document.getElementById("etiquetaCantidad").remove();
    document.getElementById("cantidad").remove();
    const boton = document.getElementById("anadirCarrito");
    boton.disabled = true;
    boton.className = "sin-stock";
    boton.textContent = "Sin stock";
}

async function getDescuento(id) {
    const hoy = fechaLocal(new Date());
    const sales = await getData(url, 'sales');
    const productsSales = await getData(url, 'products_sales');

    let descuento = 0;
    sales.filter(sale => sale.category_id == null ||
        productsSales.some(fila => fila.product_id == id && fila.sale_id == sale.id)).forEach(sale => {
        if (sale.is_active && sale.date_start <= hoy && hoy <= sale.date_end) {
            descuento = Math.max(descuento, sale.percentage);
        }
    });
    return descuento;
}

function formatearNumero(valor, unidad) {
    if (valor === null || valor === undefined || valor === "") return "";
    return valor + " " + unidad;
}

function crearLinea(etiqueta, valor) {
    let p = document.createElement('p');

    let negrita = document.createElement('strong');
    negrita.appendChild(document.createTextNode(etiqueta + ": "));
    p.appendChild(negrita);

    p.appendChild(document.createTextNode(valor ?? ""));
    return p;
}

function cargarDatos(datosProducto, categorias, imagenes, descuento, color, disponibles) {

    if (!datosProducto || !datosProducto.is_active) {
        document.getElementById("detalle").hidden = true;
        document.getElementById("noDisponible").hidden = false;
        let titulo = document.getElementById("nombreProducto");
        titulo.textContent = "Producto no disponible";
        document.getElementById("noDisponible").prepend(titulo);
        document.title = "Producto no disponible - Sacatge";
        return;
    }

    document.title = datosProducto.name + " - Sacatge";

    // Migas de pan
    let migas = document.getElementById("migas");
    let categoriaMigas = categorias[0];
    if (document.referrer.includes("/sacatge-pages/categories/categories.html")) {
        let idAnterior = new URL(document.referrer).searchParams.get("id");
        categoriaMigas = categorias.find(categoria => String(categoria.id) === idAnterior) || categorias[0];
    }
    if (categoriaMigas) {
        let liCategoria = document.createElement('li');
        let enlaceCategoria = document.createElement('a');
        enlaceCategoria.href = "/sacatge-pages/categories/categories.html?id=" + categoriaMigas.id;
        enlaceCategoria.title = "Ver la categoría " + categoriaMigas.name;
        enlaceCategoria.appendChild(document.createTextNode(categoriaMigas.name));
        liCategoria.appendChild(enlaceCategoria);
        migas.appendChild(liCategoria);
    }
    let liProducto = document.createElement('li');
    liProducto.appendChild(document.createTextNode(datosProducto.name));
    migas.appendChild(liProducto);

    document.getElementById("nombreProducto").appendChild(document.createTextNode(datosProducto.name));

    // Precio
    const precio = crearPrecio(Number(datosProducto.price), descuento);
    const unidad = document.createElement("span");
    unidad.className = "precio-unidad";
    unidad.appendChild(document.createTextNode(" / unidad"));
    precio.appendChild(unidad);
    document.getElementById("precioProducto").appendChild(precio);

    document.getElementById("descripcionProducto").appendChild(document.createTextNode(datosProducto.description ?? ""));

    const CAMPOS = [
    { etiqueta: "Disponibles", valor: disponibles > 0 ? disponibles : "Sin stock", id: "lineaDisponibles" },
    { etiqueta: "Largo", valor: formatearNumero(datosProducto.length, "cm") },
    { etiqueta: "Ancho", valor: formatearNumero(datosProducto.width, "cm") },
    { etiqueta: "Capacidad", valor: formatearNumero(datosProducto.capacity_kg, "kg") },
    { etiqueta: "Tipo de cierre", valor: datosProducto.closure_type },
    { etiqueta: "Material", valor: datosProducto.fabric_type },
    { etiqueta: "Tipo de tejido", valor: datosProducto.warp_weft_type },
    { etiqueta: "Diseño personalizado", valor: datosProducto.has_band ? "Sí" : "No" },
    { etiqueta: "Color", valor: color ? color.Spanish + " (" + color.RAL + ")" : datosProducto.color, id: "lineaColor" },
    { etiqueta: "Categorías", valor: categorias.map(categoria => categoria.name).join(", ") || "Sin categoría" }
];



    CAMPOS.forEach(campo => {
        if (campo.valor === "" || campo.valor == null) return;
        let linea = crearLinea(campo.etiqueta, campo.valor);
        if (campo.id) linea.id = campo.id;
        document.getElementById("datosProducto").appendChild(linea);
    });

    // Color
    if (color) {
        let circulo = document.createElement('span');
        circulo.classList.add("mostra");
        // El RGB viene con guiones
        circulo.style.setProperty("--c", "rgb(" + color.RGB.split("-").map(Number).join(",") + ")");
        document.getElementById("lineaColor").firstChild.after(circulo);

        let info = document.createElement('i');
        info.className = "info fa-solid fa-circle-info";
        let explicacion = document.createElement('small');
        explicacion.className = "explicacion";
        explicacion.appendChild(document.createTextNode("RAL: código estándar para identificar colores"));
        document.getElementById("lineaColor").appendChild(info);
        document.getElementById("lineaColor").appendChild(explicacion);
    }

    actualizarStock(disponibles);

    // Imagenes
    let principal = document.getElementById("imagenPrincipal");
    if (imagenes.length > 0) {
        principal.src = "../img/products/" + imagenes[0].filename;
        principal.alt = imagenes[0].alt_text || datosProducto.name;
    } else {
        document.getElementById("botonPrincipal").hidden = true;
    }
    if (imagenes.length > 1) {
        imagenes.forEach(imagenObj => {
            let miniatura = document.createElement('button');
            miniatura.type = "button";
            let img = document.createElement('img');
            img.src = "../img/products/" + imagenObj.filename;
            img.alt = imagenObj.alt_text || datosProducto.name;
            miniatura.appendChild(img);
            miniatura.addEventListener("click", () => {
                principal.src = img.src;
                principal.alt = img.alt;
            });
            document.getElementById("miniaturas").appendChild(miniatura);
        });
    }

    // Zoom
    let zoom = document.getElementById("zoom");
    document.getElementById("botonPrincipal").addEventListener("click", () => {
        document.getElementById("imagenZoom").src = principal.src;
        zoom.showModal();
    });
    document.getElementById("cerrarZoom").addEventListener("click", () => zoom.close());
    zoom.addEventListener("click", (event) => {
        if (event.target === zoom) zoom.close();
    });

    if (descuento > 0) {
        document.getElementById("imagenes").appendChild(crearEtiquetaDescuento(descuento));
    }
}