async function afegirAlCarret(productId, quantitat = 1) {
  let producte = await getData(url, "products/" + productId);
  if (!producte || !producte.id) return;

  let sessionId = localStorage.getItem("sessionId");
  if (!sessionId) {
    sessionId = "sess_" + Date.now() + Math.random().toString(16).slice(2, 8);
    localStorage.setItem("sessionId", sessionId);
  }

  let userId = null;
  let currentUser = localStorage.getItem("currentUser");
  if (currentUser) {
    try {
      let user = JSON.parse(currentUser);
      userId = typeof user === "object" ? user.id : user;
    } catch (e) {
      userId = currentUser;
    }
  }

  let productsSales = await getData(url, "products_sales");
  let salesProducte = productsSales.filter((ps) => ps.product_id == productId);

  let ofertes = await getData(url, "sales");
  let ara = new Date();
  let avui = ara.getFullYear() + "-" + String(ara.getMonth() + 1).padStart(2, "0") + "-" + String(ara.getDate()).padStart(2, "0");
  let descompte = 0;
  ofertes.forEach((sale) => {
    let aplica = sale.category_id == null || salesProducte.some((ps) => ps.sale_id == sale.id);
    let vigent = aplica && sale.is_active && sale.date_start <= avui && avui <= sale.date_end;
    if (vigent && sale.percentage > descompte) {
      descompte = sale.percentage;
    }
  });

  let carrets = await getData(url, "carts");
  let carret;
  if (userId) {
    carret = carrets.find((c) => c.client_id == userId);
  } else {
    carret = carrets.find((c) => c.session_id == sessionId && c.client_id == null);
  }

  if (!carret) {
    carret = await addData(url, "carts", {
      session_id: sessionId,
      date: avui,
      user_agent: navigator.userAgent,
      total_amount: 0,
      client_id: userId ? userId : null,
    });
    if (!carret) return;
  }

  let linies = await getData(url, "cart_details?cart_id=" + carret.id);
  let linia = linies.find((l) => l.product_id == productId);

  if (linia) {
    let novaQuantitat = linia.quantity + quantitat;
    if (novaQuantitat > 99999) return "limite";
    let actualitzada = await updateData(url, "cart_details", linia.id, {
      quantity: novaQuantitat,
      price: producte.price,
      discount: descompte,
    });
    if (!actualitzada) return;
    linia.quantity = novaQuantitat;
    linia.price = producte.price;
    linia.discount = descompte;
  } else {
    let novaLinia = await addData(url, "cart_details", {
      cart_id: carret.id,
      product_id: Number(productId),
      quantity: quantitat,
      price: producte.price,
      discount: descompte,
    });
    if (!novaLinia) return;
    linies.push(novaLinia);
  }

  await updateData(url, "products", producte.id, { stock_reserved: producte.stock_reserved + quantitat });

  let total = 0;
  linies.forEach((l) => {
    total += l.price * l.quantity * (1 - l.discount / 100);
  });
  await updateData(url, "carts", carret.id, { total_amount: Number(total.toFixed(2)), date: avui });
  return true;
}

function crearCompra(productId, stock) {
  let compra = document.createElement("div");
  compra.className = "compra-tarjeta";

  if (!(stock > 0)) {
    let agotado = document.createElement("button");
    agotado.type = "button";
    agotado.className = "sin-stock";
    agotado.disabled = true;
    agotado.textContent = "Sin stock";
    compra.appendChild(agotado);
    return compra;
  }

  contadorCantidad++;
  let idCantidad = "cantidad-" + productId + "-" + contadorCantidad;
  let etiqueta = document.createElement("label");
  etiqueta.htmlFor = idCantidad;
  etiqueta.className = "cantidad-label";
  etiqueta.textContent = "Cantidad";
  compra.appendChild(etiqueta);

  let cantidad = document.createElement("input");
  cantidad.type = "number";
  cantidad.id = idCantidad;
  cantidad.min = "1";
  cantidad.max = "99999";
  cantidad.value = "1";
  compra.appendChild(cantidad);

  let boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = "Añadir al carrito";
  boton.addEventListener("click", () => anadirAlCarrito(boton, cantidad, productId));
  compra.appendChild(boton);

  errorDeCantidad(cantidad);

  return compra;
}

let contadorCantidad = 0;

function errorDeCantidad(cantidad) {
  let id = "error-" + (cantidad.id || "cantidad-" + (++contadorCantidad));
  let error = document.getElementById(id);
  if (error !== null) return error;

  error = document.createElement("p");
  error.id = id;
  error.className = "error-cantidad";
  error.setAttribute("role", "alert");
  error.hidden = true;
  cantidad.parentElement.appendChild(error);
  cantidad.setAttribute("aria-describedby", id);
  cantidad.addEventListener("input", () => {
    if (!error.hidden && cantidadValida(cantidad)) mostrarErrorCantidad(cantidad, error, false);
  });
  return error;
}

function cantidadValida(cantidad) {
  let texto = cantidad.value.trim();
  return /^\d+$/.test(texto) && Number(texto) >= 1 && Number(texto) <= 99999;
}

function mostrarErrorCantidad(cantidad, error, hayError, texto) {
  error.hidden = !hayError;
  if (hayError) error.textContent = texto || "La cantidad debe ser un número entero entre 1 y 99999.";
  if (hayError) cantidad.setAttribute("aria-invalid", "true");
  else cantidad.removeAttribute("aria-invalid");
}

async function anadirAlCarrito(boton, cantidad, productId, error = errorDeCantidad(cantidad)) {
  if (!cantidadValida(cantidad)) {
    mostrarErrorCantidad(cantidad, error, true);
    cantidad.focus();
    return;
  }
  mostrarErrorCantidad(cantidad, error, false);
  let unidades = Number(cantidad.value);
  boton.disabled = true;
  boton.textContent = "Añadiendo…";
  let anadido = await afegirAlCarret(productId, unidades);
  boton.disabled = false;
  boton.textContent = "Añadir al carrito";

  if (anadido === "limite") {
    mostrarErrorCantidad(cantidad, error, true, "No se puede superar el máximo de 99999 unidades en el carrito.");
    return;
  }
  if (!anadido) {
    mostrarAviso("No se ha podido añadir al carrito. Inténtalo de nuevo.", true);
    return;
  }

  let globo = document.querySelector(".cercle-carret");
  if (globo && typeof contarCarrito === "function") contarCarrito(globo);
  mostrarAviso(unidades + (unidades === 1 ? " unidad añadida" : " unidades añadidas") + " al carrito", false);
}

let temporizadorAviso = null;

function mostrarAviso(texto, esError) {
  let aviso = document.getElementById("avisoCarrito");
  if (aviso === null) {
    aviso = document.createElement("div");
    aviso.id = "avisoCarrito";
    aviso.className = "aviso-carrito";
    aviso.setAttribute("role", "status");
    document.body.appendChild(aviso);
  }

  aviso.replaceChildren();
  aviso.classList.toggle("aviso-error", esError);

  let icono = document.createElement("i");
  icono.className = esError ? "fa-solid fa-circle-exclamation" : "fa-solid fa-circle-check";
  aviso.appendChild(icono);

  let mensaje = document.createElement("span");
  mensaje.textContent = texto;
  aviso.appendChild(mensaje);

  if (!esError) {
    let enlace = document.createElement("a");
    enlace.href = "/sacatge-pages/cart/cart.html";
    enlace.textContent = "Ver carrito";
    aviso.appendChild(enlace);
  }

  aviso.classList.add("visible");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove("visible"), 3500);
}
