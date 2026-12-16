document.addEventListener("DOMContentLoaded", main);
document.addEventListener("DOMContentLoaded", initDeleteModal);
document.addEventListener("DOMContentLoaded", initBotoComprar);
let carret = null;
let liniaEsborrar = null;
let liniesCarret = [];
let products = [];
let imatges = [];

async function main() {
  let userId = getCurrentUserId();
  let sessionId = localStorage.getItem("sessionId");

  products = await getData(url, "products");
  imatges = await getData(url, "product_images");
  let carrets = await getData(url, "carts");

  let carretsUsuari;
  if (userId) {
    carretsUsuari = carrets.filter((c) => c.client_id == userId);
  } else {
    carretsUsuari = carrets.filter((c) => sessionId && c.session_id == sessionId && c.client_id == null);
  }

  if (carretsUsuari.length == 0) {
    pintarLinies();
    return;
  }

  carret = carretsUsuari.find((c) => c.total_amount > 0) || carretsUsuari[carretsUsuari.length - 1];

  let totesLinies = await getData(url, "cart_details");
  liniesCarret = totesLinies.filter((l) => l.cart_id == carret.id);
  pintarLinies();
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

function pintarLinies() {
  const tbody = document.getElementById("linies");
  buidar(tbody);

  if (liniesCarret.length == 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    const textBuit = document.createTextNode("Tu carrito está vacío.");
    td.appendChild(textBuit);
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  liniesCarret.forEach((linia) => {
    const tr = document.createElement("tr");
    let producte = products.find((product) => product.id == linia.product_id);

    // Celda de imatge
    const tdImatge = document.createElement("td");
    tdImatge.classList.add("cela-imatge");
    let imatge = getImatgeProducte(linia.product_id);
    if (imatge) {
      const img = document.createElement("img");
      img.src = "../img/products/" + imatge.filename;
      img.alt = imatge.alt_text;
      img.classList.add("img-carret");
      tdImatge.appendChild(img);
    }

    tr.appendChild(tdImatge);

    // Celda de producte
    const td = document.createElement("td");
    td.classList.add("cela-producte");

    if (producte) {
      const enllac = document.createElement("a");
      enllac.href = `../product/product-details.html?id=${producte.id}`;
      enllac.append(producte.name);
      td.appendChild(enllac);
    } else {
      td.append("Producto desconocido");
    }

    tr.appendChild(td);

    afegirCela(tr, linia.price.toFixed(2) + " €", "Precio unitario");

    const tdQuantitat = document.createElement("td");
    tdQuantitat.dataset.label = "Cantidad";
    const inpQuantitat = document.createElement("input");
    inpQuantitat.type = "number";
    inpQuantitat.value = linia.quantity;
    inpQuantitat.required = true;
    inpQuantitat.min = 1;
    inpQuantitat.max = producte.stock_real - (producte.stock_reserved - linia.quantity);
    inpQuantitat.setAttribute("aria-label", "Cantidad");
    inpQuantitat.addEventListener("change", () => canviarQuantitat(linia, inpQuantitat));

    const caixaQuantitat = document.createElement("div");
    caixaQuantitat.classList.add("quantitat");

    const btnMenys = crearBotoQuantitat("−", "Quitar una unidad");
    btnMenys.disabled = linia.quantity <= 1;
    btnMenys.addEventListener("click", () => sumarQuantitat(linia, inpQuantitat, -1));

    const btnMes = crearBotoQuantitat("+", "Añadir una unidad");
    btnMes.disabled = linia.quantity >= producte.stock_real - (producte.stock_reserved - linia.quantity);
    btnMes.addEventListener("click", () => sumarQuantitat(linia, inpQuantitat, 1));

    caixaQuantitat.appendChild(btnMenys);
    caixaQuantitat.appendChild(inpQuantitat);
    caixaQuantitat.appendChild(btnMes);
    tdQuantitat.appendChild(caixaQuantitat);
    tr.appendChild(tdQuantitat);

    afegirCela(tr, linia.discount + " %", "Descuento");

    afegirCela(tr, calcSubtotal(linia).toFixed(2) + " €", "Subtotal");

    const tdBorrar = document.createElement("td");
    tdBorrar.classList.add("cela-borrar");
    const btnBorrar = document.createElement("button");
    btnBorrar.type = "button";
    const textBorrar = document.createTextNode("Borrar");
    btnBorrar.appendChild(textBorrar);
    btnBorrar.addEventListener("click", () => openDeleteModal(linia, producte));
    tdBorrar.appendChild(btnBorrar);
    tr.appendChild(tdBorrar);

    tbody.appendChild(tr);
  });

  calcTotal();
  document.getElementById("botoComprar").disabled = liniesCarret.length == 0;
}

function initBotoComprar() {
  document.getElementById("botoComprar").addEventListener("click", () => {
    window.location.href = "../payment/payment.html";
  });
}

function afegirCela(tr, text, etiqueta) {
  const td = document.createElement("td");
  if (etiqueta) {
    td.dataset.label = etiqueta;
  }
  const textCela = document.createTextNode(text);
  td.appendChild(textCela);
  tr.appendChild(td);
}

function calcSubtotal(linia) {
  return linia.price * linia.quantity * (1 - linia.discount / 100);
}

function getTotal() {
  let total = 0;
  liniesCarret.forEach((linia) => {
    total += calcSubtotal(linia);
  });
  return total;
}

function calcTotal() {
  let total = getTotal();

  const elTotal = document.getElementById("total");
  buidar(elTotal);
  const textTotal = document.createTextNode(total.toFixed(2) + " €");
  elTotal.appendChild(textTotal);
}

function crearBotoQuantitat(text, etiqueta) {
  const boto = document.createElement("button");
  boto.type = "button";
  boto.classList.add("boto-quantitat");
  boto.setAttribute("aria-label", etiqueta);
  boto.appendChild(document.createTextNode(text));
  return boto;
}

function sumarQuantitat(linia, inpQuantitat, canvi) {
  let nova = linia.quantity + canvi;
  if (nova < 1 || nova > Number(inpQuantitat.max)) return;
  inpQuantitat.value = nova;
  canviarQuantitat(linia, inpQuantitat);
}

async function canviarQuantitat(linia, inpQuantitat) {
  esborrarError();
  if (!validarQuantitat(inpQuantitat)) {
    inpQuantitat.value = linia.quantity;
    return;
  }

  let quantitat = Number(inpQuantitat.value);
  let liniaActualitzada = await updateData(url, "cart_details", linia.id, { quantity: quantitat });
  if (!liniaActualitzada) return;

  let producte = products.find((p) => p.id == linia.product_id);
  let actual = await getData(url, "products/" + linia.product_id);
  producte.stock_reserved = actual.stock_reserved + quantitat - linia.quantity;
  await updateData(url, "products", producte.id, { stock_reserved: producte.stock_reserved });

  linia.quantity = quantitat;
  pintarLinies();
  await guardarTotal();
}

function initDeleteModal() {
  const modal = document.getElementById("deleteModal");

  document.getElementById("btnDeleteNo").addEventListener("click", closeDeleteModal);
  document.getElementById("btnDeleteYes").addEventListener("click", confirmarEsborrar);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeDeleteModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("active")) closeDeleteModal();
  });
}

function openDeleteModal(linia, producte) {
  liniaEsborrar = linia;
  const nom = document.getElementById("nomProducteModal");
  buidar(nom);
  nom.appendChild(document.createTextNode(producte ? producte.name : "este producto"));
  document.getElementById("deleteModal").classList.add("active");
}

function closeDeleteModal() {
  document.getElementById("deleteModal").classList.remove("active");
  liniaEsborrar = null;
}

async function confirmarEsborrar() {
  const linia = liniaEsborrar;
  closeDeleteModal();
  if (linia) await esborrarLinia(linia);
}

async function esborrarLinia(linia) {
  esborrarError();
  await delData(url, "cart_details", linia.id);

  let producte = products.find((p) => p.id == linia.product_id);
  let actual = await getData(url, "products/" + linia.product_id);
  producte.stock_reserved = actual.stock_reserved - linia.quantity;
  await updateData(url, "products", producte.id, { stock_reserved: producte.stock_reserved });

  liniesCarret = liniesCarret.filter((l) => l != linia);
  pintarLinies();
  await guardarTotal();
}

async function guardarTotal() {
  if (!carret) return;
  let total = Number(getTotal().toFixed(2));
  await updateData(url, "carts", carret.id, { total_amount: total, date: fechaLocal(new Date()) });
}

function validarQuantitat(element) {
  if (!element.checkValidity()) {
    if (element.validity.valueMissing) {
      error(element, "Introduce la cantidad");
    }
    if (element.validity.rangeUnderflow) {
      error(element, "La cantidad mínima es 1");
    }
    if (element.validity.rangeOverflow) {
      error(element, "Solo quedan " + element.max + " unidades disponibles");
    }
    if (element.validity.badInput || element.validity.stepMismatch) {
      error(element, "La cantidad debe ser un número entero");
    }
    return false;
  }
  return true;
}

function error(element, textMiss) {
  let miss = document.createTextNode(textMiss);
  let missatge = document.getElementById("missatge");
  missatge.appendChild(miss);
  missatge.classList.add("error");
  element.classList.add("error");
  element.focus();
}

function esborrarError() {
  let missatge = document.getElementById("missatge");
  missatge.textContent = "";
  missatge.classList.remove("error");
  let inputs = document.getElementById("linies").getElementsByTagName("input");
  for (let i = 0; i < inputs.length; i++) {
    inputs[i].classList.remove("error");
  }
}

function buidar(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

function getImatgeProducte(productId) {
  return imatges.find((img) => img.product_id == productId && img.index_order == 1);
}