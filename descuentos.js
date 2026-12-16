let sales = [];
let productsSales = [];

async function cargarDescuentos() {
    sales = await getData(url, "sales") || [];
    productsSales = await getData(url, "products_sales") || [];
}

function descuentoDe(idProducto) {
    let hoy = new Date().toISOString().slice(0, 10);
    let descuento = 0;

    sales.forEach((oferta) => {
        let aplica = oferta.category_id == null || productsSales.some((fila) =>
            String(fila.product_id) === String(idProducto) && String(fila.sale_id) === String(oferta.id));
        if (!aplica || !oferta.is_active) return;
        if (oferta.date_start > hoy || oferta.date_end < hoy) return;
        if (oferta.percentage > descuento) descuento = oferta.percentage;
    });

    return descuento;
}

function crearEtiquetaDescuento(descuento) {
    let etiqueta = document.createElement("span");
    etiqueta.className = "etiqueta-descuento";
    etiqueta.textContent = "-" + descuento + "%";
    return etiqueta;
}

function crearPrecio(precioBase, descuento) {
    let precio = document.createElement("p");
    precio.className = "precio";

    if (descuento > 0) {
        precio.classList.add("precio-oferta");

        let precioViejo = document.createElement("span");
        precioViejo.className = "precio-viejo";
        precioViejo.textContent = precioBase.toFixed(2) + " €";
        precio.appendChild(precioViejo);

        let precioNuevo = document.createElement("span");
        precioNuevo.className = "precio-nuevo";
        precioNuevo.textContent = (precioBase * (1 - descuento / 100)).toFixed(2) + " €";
        precio.appendChild(precioNuevo);
    } else {
        precio.textContent = precioBase.toFixed(2) + " €";
    }

    return precio;
}

function marcarOferta(tarjeta, descuento) {
    if (descuento > 0) {
        tarjeta.classList.add("en-oferta");
        tarjeta.appendChild(crearEtiquetaDescuento(descuento));
    }
}
