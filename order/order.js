document.addEventListener("DOMContentLoaded",main);
document.addEventListener("DOMContentLoaded",initCancelModal);
document.addEventListener("DOMContentLoaded",initFiltreEstat);
let currentOrderId = null;
let dadesOrdres = [];
let dadesDireccions = [];
let filtres = { status: "pendientes" };
let pagina = 1;

async function main () {
// Comprovar que hi ha usuari
thereIsUser("../login/login.html");
let userId = getCurrentUserId();
if (!userId) return;

// Obtindre dades
dadesOrdres = await getData(url,"orders?client_id=" + userId);
if (dadesOrdres === undefined) {
    window.location.href = "/404.html";
    return;
}
dadesDireccions = await getData(url,"addresses") || [];
pintarPedidos();
}

function initFiltreEstat () {
    initFilter("filterForm", (values) => {
        filtres = values;
        pagina = 1;
        pintarPedidos();
    });
}

function dataISO (fecha) {
    let d = new Date(fecha);
    let mes = String(d.getMonth() + 1).padStart(2, "0");
    let dia = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mes + "-" + dia;
}

function cumpleixEstat (ordre) {
    if (filtres.status === "entregados") return ordre.status === "rebut";
    if (filtres.status === "cancelados") return ordre.status === "cancelat";
    return ordre.status !== "rebut" && ordre.status !== "cancelat";
}

function ordresFiltrades () {
    return dadesOrdres.filter((ordre) =>
        cumpleixEstat(ordre) &&
        (!filtres.from || dataISO(ordre.date) >= filtres.from) &&
        (!filtres.to || dataISO(ordre.date) <= filtres.to)
    ).sort((a, b) => new Date(b.date) - new Date(a.date));
}

function pintarPedidos () {
    buidar(document.getElementById("data"));
    let lista = ordresFiltrades();
    let visibles = paginar("paginacion", lista, 10, pagina, (nova) => {
        pagina = nova;
        pintarPedidos();
        document.getElementById("filterResult").scrollIntoView({ block: "start" });
    });
    loadData(visibles, dadesDireccions);
    if (typeof showFilterResult === "function") {
        showFilterResult("filterResult", lista.length, dadesOrdres.length, "pedidos");
    }
}

function getCurrentUserId () {
    let currentUser = localStorage.getItem("currentUser");
    if (currentUser === null) return null;
    try {
        let user = JSON.parse(currentUser);
        if (typeof user === "object") {
            return user.id;
        }
        return user;
    } catch (error) {
        return currentUser;
    }
}

function loadData  (dadesOrdres, dadesDireccions) {
    let missatge = document.getElementById("missatge");
    let caixaTaula = document.querySelector(".caixa-taula");
    missatge.textContent = "";
    caixaTaula.hidden = false;
    if (dadesOrdres.length == 0) {
        let text = textBuit();
        let textMissatge = document.createTextNode(text);
        missatge.appendChild(textMissatge);
        caixaTaula.hidden = true;
        return;
    }

    dadesOrdres.forEach(ordre => {
        let eleTR = document.createElement("tr");
        // ID Ordre
        let eleTD = document.createElement("td");
        eleTD.classList.add("c-principal");
        let spanTitol = document.createElement("span");
        spanTitol.classList.add("titol");
        let text = document.createTextNode("Pedido nº " + ordre.id);
        spanTitol.appendChild(text);
        eleTD.appendChild(spanTitol);
        // Data Ordre
        let spanData = document.createElement("span");
        spanData.classList.add("subtitol");
        let data = new Date(ordre.date);
        let ordreData = document.createTextNode(data.toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short"}));
        spanData.appendChild(ordreData);
        eleTD.appendChild(spanData);
        eleTR.appendChild(eleTD);
        // Pagament ordre
        let eleTDPago = document.createElement("td");
        eleTDPago.setAttribute("data-label", "Método de pago");
        let pagament = ordre.payment;
        switch (pagament) {
            case "Credit Card":
                pagament = "Tarjeta de crédito";
                break;
            case "paypal":
                pagament = "PayPal";
                break;
            case "bizum":
                pagament = "Bizum";
                break;
            case "cash":
                pagament = "Efectivo";
                break;
            case "bank transfer":
                pagament = "Transferencia bancaria";
                break;
            default:
                pagament = "Desconegut";
        }
        let ordrePagament = document.createTextNode(pagament);
        eleTDPago.appendChild(ordrePagament);
        eleTR.appendChild(eleTDPago);
        // Direcció ordre
        let eleTDDireccio = document.createElement("td");
        eleTDDireccio.setAttribute("data-label", "Dirección");
        let nomDireccio = "";
        let findDireccio = dadesDireccions.find(direccio => direccio.id == ordre.address_id);
        if (findDireccio) {
        nomDireccio = findDireccio.name;
        } else {
        nomDireccio = "Dirección desconocida";
        }
        let ordreDireccio = document.createTextNode(nomDireccio);
        eleTDDireccio.appendChild(ordreDireccio);
        eleTR.appendChild(eleTDDireccio);
        // Cantitat productes ordre
        let eleTDCostEnvio = document.createElement("td");
        eleTDCostEnvio.setAttribute("data-label", "Envío");
        eleTDCostEnvio.classList.add("num", "opt");
        let ordreCostEnvio = document.createTextNode(ordre.shipping_amount.toFixed(2) + " €");
        eleTDCostEnvio.appendChild(ordreCostEnvio);
        eleTR.appendChild(eleTDCostEnvio);
        // Estat ordre
        let eleTDEstat = document.createElement("td");
        eleTDEstat.classList.add("c-estat");
        let badge = document.createElement("span");
        badge.classList.add("badge");
        let estat = ordre.status;
        switch (estat) {
            case "Confirmat":
                estat = "Confirmado";
                badge.classList.add("badge--baix");
                break;
            case "preparat":
                estat = "Preparado";
                badge.classList.add("badge--baix");
                break;
            case "processant":
                estat = "En proceso";
                badge.classList.add("badge--baix");
                break;
            case "enviat":
                estat = "Enviado";
                badge.classList.add("badge--actiu");
                break;
            case "rebut":
                estat = "Entregado";
                badge.classList.add("badge--actiu");
                break;
            case "cancelat":
                estat = "Cancelado";
                badge.classList.add("badge--esgotat");
                break;
            default:
                estat = "Desconocido";
                badge.classList.add("badge--esborrany");
        }
        let ordreEstat = document.createTextNode(estat);
        badge.appendChild(ordreEstat);
        eleTDEstat.appendChild(badge);
        eleTR.appendChild(eleTDEstat);
        // Total productes ordre
        let eleTDTotal = document.createElement("td");
        eleTDTotal.setAttribute("data-label", "Total");
        eleTDTotal.classList.add("num", "c-destacat");
        let ordreTotal = document.createTextNode(ordre.total_amount.toFixed(2) + " €");
        eleTDTotal.appendChild(ordreTotal);
        eleTR.appendChild(eleTDTotal);
        // Accions
        let acciones = document.createElement("td");
        acciones.classList.add("c-accions");
        // Veure ordre
        let btnVeure = document.createElement("button");
        btnVeure.type = "button";
        btnVeure.classList.add("accio", "accio--editar");
        btnVeure.setAttribute("aria-label", "Ver detalles");
        let icoVeure = document.createElement("i");
        icoVeure.classList.add("fa-solid", "fa-eye");
        btnVeure.appendChild(icoVeure);
        let spanVeure = document.createElement("span");
        spanVeure.classList.add("text");
        let textVeure = document.createTextNode("Ver detalles");
        spanVeure.appendChild(textVeure);
        btnVeure.appendChild(spanVeure);
        btnVeure.addEventListener("click", () => detailsOrder(ordre.id));
        acciones.appendChild(btnVeure);
        // Cancel·lar ordre
        let noCancelables = ["cancelat", "rebut", "enviat"];
        if (!noCancelables.includes(ordre.status)) {
            let btnCancelar = document.createElement("button");
            btnCancelar.type = "button";
            btnCancelar.classList.add("accio", "accio--esborrar");
            btnCancelar.setAttribute("aria-label", "Cancelar");
            let icoCancelar = document.createElement("i");
            icoCancelar.classList.add("fa-solid", "fa-xmark");
            btnCancelar.appendChild(icoCancelar);
            let spanCancelar = document.createElement("span");
            spanCancelar.classList.add("text");
            let textCancelar = document.createTextNode("Cancelar");
            spanCancelar.appendChild(textCancelar);
            btnCancelar.appendChild(spanCancelar);
            btnCancelar.addEventListener("click", () => openCancelModal(ordre.id));
            acciones.appendChild(btnCancelar);
        }
        eleTR.appendChild(acciones);
        document.getElementById("data").appendChild(eleTR);

    });
}

function textBuit () {
    if (dadesOrdres.length == 0) return "Todavía no tienes ningún pedido.";
    if (filtres.from || filtres.to) return "No tienes pedidos que coincidan con el filtro.";
    if (filtres.status === "entregados") return "No tienes pedidos entregados.";
    if (filtres.status === "cancelados") return "No tienes pedidos cancelados.";
    return "No tienes pedidos pendientes.";
}

function detailsOrder (id) {
    window.location.href = "./order_detail/order_detail.html?id=" + id;
}

function initCancelModal () {
    const modal = document.getElementById("cancelModal");

    document.getElementById("btnCancelNo").addEventListener("click", closeCancelModal);
    document.getElementById("btnCancelYes").addEventListener("click", cancelOrder);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            closeCancelModal();
        }
    });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && modal.classList.contains("active")) {
            closeCancelModal();
        }
    });
}

function openCancelModal (id) {
    currentOrderId = id;
    const text = document.getElementById("orderIdText");
    buidar(text);
    const textId = document.createTextNode("#" + id);
    text.appendChild(textId);
    document.getElementById("cancelModal").classList.add("active");
}

function closeCancelModal () {
    document.getElementById("cancelModal").classList.remove("active");
    currentOrderId = null;
}

async function cancelOrder () {
    if (!currentOrderId) return;

    let ordreActualitzada = await updateData(url, "orders", currentOrderId, { status: "cancelat" });
    closeCancelModal();
    if (!ordreActualitzada) return;

    main();
}

function buidar (element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}