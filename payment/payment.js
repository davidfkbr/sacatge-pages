document.addEventListener("DOMContentLoaded", main);

const COST_ENVIAMENT = 12.9;
const ENVIAMENT_GRATIS = 500;

let carret = null;
let liniesCarret = [];
let products = [];
let imatges = [];

async function main() {
  thereIsUser("../login/login.html");
  let userId = getCurrentUserId();
  if (!userId) return;

  products = await getData(url, "products");
  imatges = (await getData(url, "product_images")) || [];
  let carrets = await getData(url, "carts");
  let carretsUsuari = carrets.filter((c) => c.client_id == userId);

  if (carretsUsuari.length > 0) {
    carret = carretsUsuari.find((c) => c.total_amount > 0) || carretsUsuari[carretsUsuari.length - 1];
    let totesLinies = await getData(url, "cart_details");
    liniesCarret = totesLinies.filter((l) => l.cart_id == carret.id);
  }

  // Carret buit: l'avís va dins del resum (pintarResum), com en la pàgina del carret
  if (liniesCarret.length == 0) {
    document.getElementById("confirmar").disabled = true;
  }

  pintarResum();
  await carregarAdreces(userId);

  document.getElementsByName("pagament").forEach((radio) => {
    radio.addEventListener("change", canviarMetode);
  });
  document.getElementById("confirmar").addEventListener("click", confirmarComanda);
  validacioEnDirecte();
}

// Camps de text i la funcio que els valida
const VALIDADORS = {
  titular: validarTitular,
  numTargeta: validarNumTargeta,
  caducitat: validarCaducitat,
  cvv: validarCvv,
  emailPaypal: validarEmailPaypal,
  telBizum: validarTelBizum,
};

// Mentre valida un camp en directe, error() no mou el focus ni escriu baix del botó
let enDirecte = false;

// Es valida al eixir del camp, i si ja tenia error es torna a validar mentre s'escriu
// (aixi l'error es lleva de seguida que el camp està bé)
function validacioEnDirecte() {
  Object.keys(VALIDADORS).forEach((id) => {
    let element = document.getElementById(id);
    element.addEventListener("blur", () => {
      if (element.value != "" || element.classList.contains("error")) validarCamp(id);
    });
    element.addEventListener("input", () => {
      if (element.classList.contains("error")) validarCamp(id);
    });
  });
}

function validarCamp(id) {
  let element = document.getElementById(id);
  netejarCamp(element);
  enDirecte = true;
  VALIDADORS[id]();
  enDirecte = false;
}

function getCurrentUserId() {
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

function calcSubtotal(linia) {
  return linia.price * linia.quantity * (1 - linia.discount / 100);
}

function getTotalProductes() {
  let total = 0;
  liniesCarret.forEach((linia) => {
    total += calcSubtotal(linia);
  });
  return Number(total.toFixed(2));
}

function getEnviament() {
  let total = getTotalProductes();
  if (total == 0 || total >= ENVIAMENT_GRATIS) return 0;
  return COST_ENVIAMENT;
}

function pintarResum() {
  const tbody = document.getElementById("resum");
  buidar(tbody);

  if (liniesCarret.length == 0) {
    const tr = document.createElement("tr");
    tr.classList.add("buit");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.appendChild(document.createTextNode("Tu carrito está vacío."));
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  liniesCarret.forEach((linia) => {
    const tr = document.createElement("tr");
    let producte = products.find((p) => p.id == linia.product_id);

    // Foto del producto (la primera, como en el carrito)
    const tdImatge = document.createElement("td");
    let imatge = getImatgeProducte(linia.product_id);
    if (imatge) {
      const img = document.createElement("img");
      img.src = "../img/products/" + imatge.filename;
      img.alt = imatge.alt_text;
      tdImatge.appendChild(img);
    }
    tr.appendChild(tdImatge);

    afegirCela(tr, producte ? producte.name : "Producto desconocido");
    afegirCela(tr, linia.price.toFixed(2) + " €");
    afegirCela(tr, linia.quantity);
    afegirCela(tr, linia.discount + " %");
    afegirCela(tr, calcSubtotal(linia).toFixed(2) + " €");

    tbody.appendChild(tr);
  });

  let productes = getTotalProductes();
  let enviament = getEnviament();
  posarText("subtotal", productes.toFixed(2) + " €");
  posarText("enviament", enviament == 0 ? "Gratis" : enviament.toFixed(2) + " €");
  posarText("total", (productes + enviament).toFixed(2) + " €");
}

// Una opció (radio) per cada adreça d'enviament, amb el mateix estil que els mètodes de pagament.
// Normalment són poques, per això es veuen totes en lloc d'un desplegable.
async function carregarAdreces(userId) {
  const caixa = document.getElementById("adreces");
  let relacions = await getData(url, "clients_addresses");
  let adreces = await getData(url, "addresses");

  let relacionsClient = relacions.filter((r) => r.client_id == userId && r.type.includes("nvío"));
  let primera = true;

  relacionsClient.forEach((r) => {
    let adreca = adreces.find((a) => a.id == r.address_id);
    if (!adreca) return;

    const label = document.createElement("label");
    label.classList.add("opcio");

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "adreca";
    radio.value = adreca.id;
    radio.required = true;
    // La primera ja ve marcada, com la targeta en el pagament
    radio.checked = primera;
    primera = false;
    label.appendChild(radio);

    let text = adreca.name + " - " + adreca.street + " " + adreca.number;
    if (adreca.letter) text += " " + adreca.letter;
    text += ", " + adreca.zipcode;
    const span = document.createElement("span");
    span.classList.add("opcio-text");
    span.appendChild(document.createTextNode(text));
    label.appendChild(span);

    caixa.appendChild(label);
  });

  // Sense adreces: s'avisa en el mateix lloc, com en "Mis direcciones", i l'enllaç de baix ja porta a afegir-ne una
  if (primera) {
    document.getElementById("ajudaAdreca").firstChild.textContent = "Todavía no tienes direcciones de envío. ";
  }
}

function getAdreca() {
  return document.querySelector('input[name="adreca"]:checked');
}

function getMetodePagament() {
  let radios = document.getElementsByName("pagament");
  for (let i = 0; i < radios.length; i++) {
    if (radios[i].checked) return radios[i].value;
  }
  return null;
}

function canviarMetode() {
  let metode = getMetodePagament();
  let targeta = metode == "Credit Card";
  let paypal = metode == "paypal";
  let bizum = metode == "bizum";

  document.getElementById("dadesTargeta").hidden = !targeta;
  document.getElementById("dadesPaypal").hidden = !paypal;
  document.getElementById("dadesBizum").hidden = !bizum;
  document.getElementById("dadesEfectiu").hidden = metode != "cash";
  document.getElementById("dadesTransferencia").hidden = metode != "bank transfer";

  ["titular", "numTargeta", "caducitat", "cvv"].forEach((id) => {
    document.getElementById(id).required = targeta;
  });
  document.getElementById("emailPaypal").required = paypal;
  document.getElementById("telBizum").required = bizum;
}

function validarAdreca() {
  if (getAdreca() == null) {
    let radio = document.querySelector('input[name="adreca"]');
    if (radio) error(radio, "Selecciona una dirección de envío");
    else error(document.getElementById("adreces"), "Añade una dirección de envío para hacer el pedido");
    return false;
  }
  return true;
}

function validarMetode() {
  let radios = document.getElementsByName("pagament");
  if (!radios[0].checkValidity()) {
    if (radios[0].validity.valueMissing) {
      error(radios[0], "Selecciona un método de pago");
    }
    return false;
  }
  return true;
}

function validarTitular() {
  let element = document.getElementById("titular");
  if (!element.checkValidity()) {
    if (element.validity.valueMissing) {
      error(element, "Introduce el titular de la tarjeta");
    }
    if (element.validity.tooShort || element.validity.tooLong) {
      error(element, "El titular debe tener entre 3 y 80 caracteres");
    }
    return false;
  }
  return true;
}

function validarNumTargeta() {
  let element = document.getElementById("numTargeta");
  if (!element.checkValidity()) {
    if (element.validity.valueMissing) {
      error(element, "Introduce el número de tarjeta");
    }
    if (element.validity.patternMismatch) {
      error(element, "El número de tarjeta debe tener 16 dígitos");
    }
    return false;
  }
  return true;
}

function validarCaducitat() {
  let element = document.getElementById("caducitat");
  if (!element.checkValidity()) {
    if (element.validity.valueMissing) {
      error(element, "Introduce la fecha de caducidad");
    }
    if (element.validity.patternMismatch) {
      error(element, "La caducidad debe tener el formato MM/AA");
    }
    return false;
  }
  let parts = element.value.split("/");
  let mes = Number(parts[0]);
  let any = 2000 + Number(parts[1]);
  let avui = new Date();
  if (any < avui.getFullYear() || (any == avui.getFullYear() && mes < avui.getMonth() + 1)) {
    error(element, "La tarjeta está caducada");
    return false;
  }
  return true;
}

function validarCvv() {
  let element = document.getElementById("cvv");
  if (!element.checkValidity()) {
    if (element.validity.valueMissing) {
      error(element, "Introduce el CVV");
    }
    if (element.validity.patternMismatch) {
      error(element, "El CVV debe tener 3 dígitos");
    }
    return false;
  }
  return true;
}

function validarEmailPaypal() {
  let element = document.getElementById("emailPaypal");
  if (!element.checkValidity()) {
    if (element.validity.valueMissing) {
      error(element, "Introduce el email de PayPal");
    }
    if (element.validity.typeMismatch) {
      error(element, "El email no es válido");
    }
    return false;
  }
  return true;
}

function validarTelBizum() {
  let element = document.getElementById("telBizum");
  if (!element.checkValidity()) {
    if (element.validity.valueMissing) {
      error(element, "Introduce el teléfono de Bizum");
    }
    if (element.validity.patternMismatch) {
      error(element, "El teléfono debe tener 9 dígitos");
    }
    return false;
  }
  return true;
}

function validarDadesPagament() {
  let metode = getMetodePagament();
  if (metode == "Credit Card") {
    return validarTitular() && validarNumTargeta() && validarCaducitat() && validarCvv();
  }
  if (metode == "paypal") {
    return validarEmailPaypal();
  }
  if (metode == "bizum") {
    return validarTelBizum();
  }
  return true;
}

function validarPolitica() {
  let element = document.getElementById ("politica");
  if (element.checked) {
    return true;
  }
  else {
    error(element, "Acepta la política");
    return false;
  }
}

function validar() {
  esborrarError();
  if (validarAdreca() && validarMetode() && validarDadesPagament() && validarPolitica()) {
    return true;
  } else {
    return false;
  }
}

function dataLocal() {
  let ara = new Date();
  ara.setMinutes(ara.getMinutes() - ara.getTimezoneOffset());
  return ara.toISOString().slice(0, 19);
}

async function confirmarComanda() {
  if (!validar()) return;
  if (liniesCarret.length == 0) return;

  const btn = document.getElementById("confirmar");
  btn.disabled = true;

  for (let linia of liniesCarret) {
    let producte = await getData(url, "products/" + linia.product_id);
    if (!producte || linia.quantity > producte.stock_real) {
      let nom = producte ? producte.name : "un producto";
      let queden = producte ? Math.max(producte.stock_real, 0) : 0;
      error(btn, "No hay stock suficiente de " + nom + " (quedan " + queden + ")");
      btn.disabled = false;
      return;
    }
  }

  let userId = getCurrentUserId();
  let comanda = await addData(url, "orders", {
    date: dataLocal(),
    payment: getMetodePagament(),
    total_amount: Number((getTotalProductes() + getEnviament()).toFixed(2)),
    shipping_amount: getEnviament(),
    status: "Confirmat",
    client_id: userId,
    address_id: getAdreca().value,
  });

  if (!comanda) {
    error(btn, "No se ha podido crear el pedido. Inténtalo de nuevo");
    btn.disabled = false;
    return;
  }

  for (let linia of liniesCarret) {
    await addData(url, "order_details", {
      order_id: comanda.id,
      product_id: linia.product_id,
      quantity: linia.quantity,
      price: linia.price,
      discount: linia.discount,
    });
  }

  for (let linia of liniesCarret) {
    await delData(url, "cart_details", linia.id);

    let producte = await getData(url, "products/" + linia.product_id);
    await updateData(url, "products", producte.id, {
      stock_real: producte.stock_real - linia.quantity,
      stock_reserved: producte.stock_reserved - linia.quantity,
    });
  }
  await updateData(url, "carts", carret.id, { total_amount: 0 });
  localStorage.removeItem("sessionId");

  mostrarConfirmacio(comanda);
}

function mostrarConfirmacio(comanda) {
  let total = comanda.total_amount.toFixed(2) + " €";

  posarText("titolPagina", "Pedido realizado");
  posarText("numComanda", comanda.id);
  posarText("confAdreca", getAdreca().parentElement.querySelector(".opcio-text").textContent);
  posarText("confPagament", getTextMetode());
  posarText("confInstruccions", getInstruccionsPagament(getMetodePagament(), total));
  document.getElementById("veureComanda").href = "../order/order_detail/order_detail.html?id=" + comanda.id;

  document.getElementById("formPagament").hidden = true;
  document.getElementById("accions").hidden = true;
  document.getElementById("tornar").hidden = true;
  document.getElementById("confirmacio").hidden = false;

  let globus = document.querySelector(".cercle-carret");
  if (globus) globus.hidden = true;

  window.scrollTo(0, 0);
  document.getElementById("titolPagina").focus();
}

function getInstruccionsPagament(metode, total) {
  if (metode == "bank transfer") {
    return "Haz la transferencia de " + total + " a ES00 0000 0000 0000 0000 0000 indicando tu nombre y el número de pedido. El pedido se enviará al recibir el pago.";
  }
  if (metode == "cash") {
    return "Pagarás " + total + " en efectivo al recibir el pedido.";
  }
  return "Pago de " + total + " realizado.";
}

function getTextMetode() {
  let radios = document.getElementsByName("pagament");
  for (let i = 0; i < radios.length; i++) {
    if (radios[i].checked) {
      return radios[i].parentElement.querySelector(".opcio-text").textContent;
    }
  }
  return "";
}

function getImatgeProducte(productId) {
  return imatges.find((img) => img.product_id == productId && img.index_order == 1);
}

function error(element, textMiss) {
  element.classList.add("error");
  // Els camps de text tenen el seu missatge just baix
  let missCamp = document.getElementById(element.id + "Error");
  if (missCamp) {
    missCamp.textContent = textMiss;
    element.setAttribute("aria-invalid", "true");
  }
  if (enDirecte) return;

  let miss = document.createTextNode(textMiss);
  let missatge = document.getElementById("missatge");
  // Si ja hi ha un missatge (p. ex. carret buit i sense adreça), el nou va en una altra línia
  if (missatge.textContent != "") missatge.appendChild(document.createElement("br"));
  missatge.appendChild(miss);
  missatge.classList.add("error");
  element.focus();
}

function netejarCamp(element) {
  element.classList.remove("error");
  element.removeAttribute("aria-invalid");
  let missCamp = document.getElementById(element.id + "Error");
  if (missCamp) missCamp.textContent = "";
}

function esborrarError() {
  let missatge = document.getElementById("missatge");
  missatge.textContent = "";
  missatge.classList.remove("error");
  let formulari = document.getElementById("formPagament");
  for (let i = 0; i < formulari.elements.length; i++) {
    netejarCamp(formulari.elements[i]);
  }
}

function afegirCela(tr, text) {
  const td = document.createElement("td");
  td.appendChild(document.createTextNode(text));
  tr.appendChild(td);
}

function posarText(id, text) {
  const element = document.getElementById(id);
  buidar(element);
  element.appendChild(document.createTextNode(text));
}

function buidar(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}