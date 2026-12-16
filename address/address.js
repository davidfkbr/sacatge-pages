document.addEventListener("DOMContentLoaded", main);
let idRelacionBorrar = null;
let idDireccionBorrar = null;

async function main() {
    const usuario = JSON.parse(localStorage.getItem("currentUser"));

    if (usuario === null || usuario.role) {
        window.location.href = "/sacatge-pages/login/login.html";
        return;
    }

    // Eventos del modal
    document.getElementById("btnCancel").addEventListener("click", cerrarModal);
    document.getElementById("btnConfirm").addEventListener("click", borrarDireccion);
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            cerrarModal();
        }
    });

    const relaciones = await getData(url, "clients_addresses");
    const misRelaciones = relaciones.filter(fila => String(fila.client_id) === String(usuario.id));

    if (misRelaciones.length === 0) {
        document.getElementById("mensaje").textContent = "Todavía no tienes direcciones guardadas.";
        return;
    }

    const direcciones = await getData(url, "addresses");

    for (const fila of misRelaciones) {
        const direccion = direcciones.find(d => String(d.id) === String(fila.address_id));
        if (direccion !== undefined) {
            await mostrarDireccion(direccion, fila);
        }
    }
}

async function mostrarDireccion(direccion, fila) {
    const pais = await getIdData(url, "countries", direccion.state_id);
    const provincia = await getIdData(url, "provinces", direccion.province_id);
    const ciudad = await getIdData(url, "cities", direccion.city_id);

    // Calle, número y letra (si tiene)
    let calle = direccion.street + ", " + direccion.number;
    if (direccion.letter) {
        calle = calle + " " + direccion.letter;
    }

    // Código postal y ciudad
    let lugar = direccion.zipcode;
    if (ciudad !== undefined) {
        lugar = lugar + " " + ciudad.name;
    }

    // Provincia y país
    let zona = "";
    if (provincia !== undefined) {
        zona = provincia.name;
    }
    if (pais !== undefined) {
        zona = zona + " (" + pais.name + ")";
    }

    // Tarjeta
    let tarjeta = document.createElement("div");
    tarjeta.classList.add("tarjeta");

    // Parte izquierda: información
    let info = document.createElement("div");
    info.classList.add("tarjeta-info");

    let titulo = document.createElement("h2");
    titulo.appendChild(document.createTextNode(direccion.name));
    info.appendChild(titulo);

    let pTipo = document.createElement("p");
    pTipo.classList.add("tipo");
    pTipo.appendChild(document.createTextNode(fila.type));
    info.appendChild(pTipo);

    let pCalle = document.createElement("p");
    pCalle.appendChild(document.createTextNode(calle));
    info.appendChild(pCalle);

    let pLugar = document.createElement("p");
    pLugar.appendChild(document.createTextNode(lugar));
    info.appendChild(pLugar);

    let pZona = document.createElement("p");
    pZona.appendChild(document.createTextNode(zona));
    info.appendChild(pZona);

    tarjeta.appendChild(info);

    // Parte derecha: botones
    let botones = document.createElement("div");
    botones.classList.add("tarjeta-botones");

    let btnEditar = document.createElement("button");
    btnEditar.classList.add("btn-editar");
    btnEditar.appendChild(document.createTextNode("Editar"));
    btnEditar.addEventListener("click", () => window.location.href = `addressEdit.html?id=${direccion.id}`);
    botones.appendChild(btnEditar);

    let btnBorrar = document.createElement("button");
    btnBorrar.classList.add("btn-eliminar");
    btnBorrar.appendChild(document.createTextNode("Eliminar"));
    btnBorrar.addEventListener("click", () => abrirModal(fila.id, direccion.id, direccion.name));
    botones.appendChild(btnBorrar);

    tarjeta.appendChild(botones);

    let columna = document.createElement("div");
    columna.classList.add("col-6");
    columna.classList.add("columna-tarjeta");
    columna.appendChild(tarjeta);

    document.getElementById("listaDirecciones").appendChild(columna);
}

async function borrarDireccion() {
    const pedidos = await getData(url, "orders");
    if (pedidos !== undefined) {
        const usada = pedidos.find(p => String(p.address_id) === String(idDireccionBorrar));
        if (usada !== undefined) {
            document.getElementById("errorBorrar").textContent = "No se puede borrar: esta dirección tiene pedidos.";
            return;
        }
    }
    await delData(url, "clients_addresses", idRelacionBorrar);
    await delData(url, "addresses", idDireccionBorrar);
    location.reload();
}

function abrirModal(idRelacion, idDireccion, nombre) {
    idRelacionBorrar = idRelacion;
    idDireccionBorrar = idDireccion;
    document.getElementById("nombreDireccion").textContent = nombre;
    document.getElementById("deleteModal").classList.add("active");
}

function cerrarModal() {
    document.getElementById("deleteModal").classList.remove("active");
    document.getElementById("errorBorrar").textContent = "";
    idRelacionBorrar = null;
    idDireccionBorrar = null;
}