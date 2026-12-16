document.addEventListener("DOMContentLoaded", main);

const sinFoto = "img/logo.png";

let imagenes = [];
let detallesCarrito = [];

async function main() {
    let dadesProducts = await getData(url, "products");
    imagenes = await getData(url, "product_images");
    detallesCarrito = await getData(url, "cart_details");
    await cargarDescuentos();

    if (imagenes === undefined) imagenes = [];
    if (detallesCarrito === undefined) detallesCarrito = [];
    if (dadesProducts === undefined) return;

    cargarProductos(dadesProducts);
}

function fotoDeProducto(idProducto) {
    let propias = imagenes
        .filter((i) => String(i.product_id) === String(idProducto))
        .sort((a, b) => a.index_order - b.index_order);
    return propias.length === 0 ? sinFoto : "img/products/" + propias[0].filename;
}

function cargarProductos(dadesProducts) {
    let lista = document.getElementById("listaProductos");

    let elegidos = dadesProducts
        .filter((p) => p.is_active && disponiblesDe(p) > 0)
        .sort((a, b) => descuentoDe(b.id) - descuentoDe(a.id))
        .slice(0, 4);

    elegidos.forEach((producto) => {
        let descuento = descuentoDe(producto.id);
        let enlaceDetalle = "product/product-details.html?id=" + producto.id;

        let tarjeta = document.createElement("div");
        tarjeta.className = "producto";

        let enlaceFoto = document.createElement("a");
        enlaceFoto.href = enlaceDetalle;
        let foto = document.createElement("img");
        foto.className = "producto-foto";
        foto.src = fotoDeProducto(producto.id);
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

        let datos = [producto.fabric_type, producto.capacity_kg ? "Capacidad " + producto.capacity_kg + "kg" : null]
            .filter((d) => d);
        if (datos.length > 0) {
            let detalle = document.createElement("p");
            detalle.className = "producto-detalle";
            detalle.appendChild(document.createTextNode(datos.join(" · ")));
            info.appendChild(detalle);
        }

        let precio = crearPrecio(producto.price, descuento);
        let unidad = document.createElement("span");
        unidad.className = "precio-unidad";
        unidad.appendChild(document.createTextNode(" / unidad"));
        precio.appendChild(unidad);
        info.appendChild(precio);

        info.appendChild(crearCompraConStock(producto));

        tarjeta.appendChild(info);
        marcarOferta(tarjeta, descuento);

        let columna = document.createElement("div");
        columna.className = "col-3";
        columna.appendChild(tarjeta);
        lista.appendChild(columna);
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
