document.addEventListener("DOMContentLoaded",main);


async function main () {
// Obtindre dades
thereIsUser("../../login/login.html");
let userId = getCurrentUserId();
if (!userId) return;

let ordreId = new URLSearchParams(window.location.search).get("id");
const ordre = await getIdData(url,"orders", ordreId)

if (!ordre || ordre.client_id != userId) {
    mostrarAvisNoTrobat();
    return;
}

const dadesOrdre = await getData(url, "order_details?order_id=" + ordre.id)

let products = [];
for (const element of dadesOrdre) {
    let producte = await getIdData(url, "products", element.product_id)
    products.push(producte);
}

const address = await getIdData(url,"addresses", ordre.address_id)

const city = await getIdData(url,"cities", address.city_id)

const country = await getIdData(url,"countries", address.state_id)

const province = await getIdData(url,"provinces", address.province_id)

const client = await getIdData(url,"clients", ordre.client_id)

await loadData (ordre, dadesOrdre, address, city, country, province, client, products);
}

async function loadData  (ordre, dadesOrdre, address, city, country, province, client, products) {
    if (!ordre) {
        mostrarAvisNoTrobat();
        return;
    } else {
        // ID Ordre
        let eleTD = document.getElementById("orderNumber");
        let text = document.createTextNode(ordre.id);
        eleTD.appendChild(text);
        // Data Ordre
        let eleTDData = document.getElementById("orderDate");
        let data = new Date(ordre.date);
        let ordreData = document.createTextNode(data.toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short"}));
        eleTDData.appendChild(ordreData);
        // Pagament ordre
        let eleTDPago = document.getElementById("orderPaymentMethod");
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
        // Total ordre
        let eleTDTotal = document.getElementById("orderTotal");
        let ordreTotal = document.createTextNode(ordre.total_amount.toFixed(2) + " €");
        eleTDTotal.appendChild(ordreTotal);
        // Coste envío ordre
        let eleTDCostEnvio = document.getElementById("orderShippingCost");
        let ordreCostEnvio = document.createTextNode(Number(ordre.shipping_amount).toFixed(2) + " €");
        eleTDCostEnvio.appendChild(ordreCostEnvio);
        // Estado ordre
        let eleTDEstado = document.getElementById("orderStatus");
        let estat = ordre.status;
        switch (estat) {
            case "Confirmat":
                estat = "Confirmado";
                break;
            case "preparat":
                estat = "Preparado";
                break;
            case "processant":
                estat = "En proceso";
                break;
            case "enviat":
                estat = "Enviado";
                break;
            case "rebut":
                estat = "Entregado";
                break;
            case "cancelat":
                estat = "Cancelado";
                break;
            default:
                estat = "Desconocido";
        }
        let ordreEstat = document.createTextNode(estat);
        eleTDEstado.appendChild(ordreEstat);
        // Client ordre
        let eleTDClient = document.getElementById("customerName");
        let nomClient = client ? client.name + " " + client.last_name : "Cliente desconocido";
        let ordreClient = document.createTextNode(nomClient);
        eleTDClient.appendChild(ordreClient);
        // Document ordre
        let eleTDTipusDocument = document.getElementById("tipoDocumento");
        const tipusValids = ["DNI", "NIE", "NIF", "CIF", "Pasaporte"];
        let tipusDocument = client && tipusValids.includes(client.id_type)
            ? client.id_type
            : "Tipo de documento desconocido";
        let ordreTipusDocument = document.createTextNode(tipusDocument + ":");
        eleTDTipusDocument.appendChild(ordreTipusDocument);
        let eleTDDocument = document.getElementById("customerDocument");
        let documentClient = client && client.id_number ? client.id_number : "Documento desconocido";
        let ordreDocument = document.createTextNode(documentClient);
        // Nom direcció ordre
        let eleTDDirName = document.getElementById("customerAddressName");
        if (address) {
            eleTDDirName.appendChild(crearEnllac(address.name, "../../address/address.html"));
        } else {
            eleTDDirName.appendChild(document.createTextNode("Dirección desconocida"));
        }
        eleTDDocument.appendChild(ordreDocument);
        // Direcció ordre
        let eleTDDireccio = document.getElementById("customerAddress");
        let nomCiutat = undefinedAddressVerify (city);
        let nomProvincia = undefinedAddressVerify (province);
        let nomPais = undefinedAddressVerify (country);
        let nomDireccio = address ? address.street : "Dirección desconocida";
        let ordreDireccio = document.createTextNode(nomDireccio + ", " + nomCiutat + ", " + nomProvincia + ", " + nomPais + ".");
        eleTDDireccio.appendChild(ordreDireccio);
        // Telèfon ordre
        let eleTDTelefon = document.getElementById("customerPhone");
        let telefonClient = client && client.phone ? client.phone : "Teléfono desconocido";
        let ordreTelefon = document.createTextNode(telefonClient);
        eleTDTelefon.appendChild(ordreTelefon);
        // Email ordre
        let eleTDEmail = document.getElementById("customerEmail");
        let emailClient = client && client.email ? client.email : "Email desconocido";
        let ordreEmail = document.createTextNode(emailClient);
        eleTDEmail.appendChild(ordreEmail);
        // Productes ordre
        dadesOrdre.forEach(dOrdre => {
        let tr = document.createElement("tr");

        let product = products.find(product => product.id == dOrdre.product_id);
        let total = dOrdre.quantity * dOrdre.price * (1 - dOrdre.discount / 100);

        // Cada cel·la amb la seua etiqueta (per a la vista de targetes en mòbil)
        const data = [
            { text: product ? product.name : "", etiqueta: "", classe: "cela-producte", href: product ? "../../product/product-details.html?id=" + product.id : null },
            { text: dOrdre.price.toFixed(2) + " €", etiqueta: "Precio unitario" },
            { text: dOrdre.quantity, etiqueta: "Cantidad" },
            { text: dOrdre.discount + " %", etiqueta: "Descuento" },
            { text: total.toFixed(2) + " €", etiqueta: "Precio total" },
        ];

        data.forEach(dato => {
            let td = document.createElement("td");
            if (dato.etiqueta) {
                td.dataset.label = dato.etiqueta;
            }
            if (dato.classe) {
                td.classList.add(dato.classe);
            }
            if (dato.href) {
                td.appendChild(crearEnllac(dato.text, dato.href));
            } else {
                td.appendChild(document.createTextNode(dato.text ?? ""));
            }
            tr.appendChild(td);
        });

        document.getElementById("orderProducts").appendChild(tr);
        });
    }
}

function undefinedAddressVerify (data) {
        if (data == undefined)
            return "Desconocido";
        else
            return data.name;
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

function mostrarAvisNoTrobat() {
    let main = document.querySelector("main");
    while (main.firstChild) {
        main.removeChild(main.firstChild);
    }

    let avis = document.createElement("div");
    avis.classList.add("avis-comanda");

    let titol = document.createElement("h1");
    titol.appendChild(document.createTextNode("Pedido no encontrado"));
    avis.appendChild(titol);

    let text = document.createElement("p");
    text.appendChild(document.createTextNode("No hemos encontrado el pedido que buscas. Es posible que el enlace no sea correcto o que el pedido ya no exista."));
    avis.appendChild(text);

    let enllac = document.createElement("a");
    enllac.href = "../order.html";
    enllac.classList.add("tornar");
    enllac.appendChild(document.createTextNode("← Volver a mis pedidos"));
    avis.appendChild(enllac);

    main.appendChild(avis);
}
