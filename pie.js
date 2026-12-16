function crearColumnaPie(clases, titulo, elementos) {
    let columna = document.createElement("div");
    columna.className = clases;

    let h4 = document.createElement("h4");
    h4.className = "titol-llista-footer";
    h4.appendChild(document.createTextNode(titulo));
    columna.appendChild(h4);

    let ul = document.createElement("ul");
    ul.className = "llista-footer";
    elementos.forEach(([texto, href, ajustar]) => {
        let li = document.createElement("li");
        let enlace = crearEnlace(texto, href);
        if (typeof ajustar === "function") ajustar(enlace);
        li.appendChild(enlace);
        ul.appendChild(li);
    });
    columna.appendChild(ul);
    return columna;
}

function marcarExterno(enlace, descripcion) {
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.title = descripcion + " (se abre en una pestaña nueva)";
    let icono = crearIcono("fa-solid fa-arrow-up-right-from-square icono-externo");
    icono.setAttribute("aria-hidden", "true");
    enlace.appendChild(icono);
}

function crearPie() {
    let footer = document.getElementById("contacto");
    let row = crearContenedor(footer);

    let logo = document.createElement("div");
    logo.className = "col-3 logo-footer";
    let enlaceLogo = document.createElement("a");
    enlaceLogo.href = "/sacatge-pages/index.html";
    let img = document.createElement("img");
    img.src = "/sacatge-pages/img/logo web Horizontal.svg";
    img.alt = "Sacatge, ir al inicio";
    enlaceLogo.appendChild(img);
    logo.appendChild(enlaceLogo);
    row.appendChild(logo);

    let eslogan = document.createElement("div");
    eslogan.className = "col-12 eslogan";
    let p = document.createElement("p");
    p.appendChild(document.createTextNode("Soluciones innovadoras de envasado y empaquetamiento para la industria agrícola global."));
    eslogan.appendChild(p);
    row.appendChild(eslogan);

    row.appendChild(crearColumnaPie("col-2 columna-llista", "PRODUCTOS", [
        ["Sacos de Rafia", "/sacatge-pages/categories/categories.html?id=1"],
        ["Sacos de Yute", "/sacatge-pages/categories/categories.html?id=8"],
        ["Sacos de Malla", "/sacatge-pages/categories/categories.html?id=2"],
        ["Big Bags", "/sacatge-pages/categories/categories.html?id=3"],
    ]));
    row.appendChild(crearColumnaPie("col-2 columna-llista", "COMPAÑÍA", [
        ["Sobre Nosotros", "/sacatge-pages/company/company.html#sobre-nosotros"],
        ["Tecnología", "/sacatge-pages/company/company.html#tecnologia"],
        ["Sostenibilidad", "/sacatge-pages/company/company.html#sostenibilidad"],
        ["Blog", "/sacatge-pages/company/company.html#blog"],
    ]));
    row.appendChild(crearColumnaPie("col-2 columna-llista", "LEGAL", [
        ["Aviso Legal", "/sacatge-pages/legal/aviso-legal.html"],
        ["Privacidad", "/sacatge-pages/legal/privacidad.html"],
        ["Cookies", "/sacatge-pages/legal/cookies.html"],
        ["Condiciones", "/sacatge-pages/legal/condiciones.html"],
        ["Envíos y devoluciones", "/sacatge-pages/legal/envios-devoluciones.html"],
        ["Mapa web", "/sacatge-pages/mapa-web/mapa-web.html"],
    ]));

    row.appendChild(crearColumnaPie("col-3 contacte", "CONTACTO", [["Página de contacto", "/sacatge-pages/contact/contact.html"]]));
    let separador = document.createElement("div");
    separador.className = "col-12 separador";
    row.appendChild(separador);

    let copy = document.createElement("div");
    copy.className = "col-6 border-top";
    let textoCopy = document.createElement("p");
    textoCopy.className = "copyright";
    textoCopy.appendChild(document.createTextNode("© 2026 Sacatge. Todos los derechos reservados."));
    copy.appendChild(textoCopy);
    row.appendChild(copy);

    let social = document.createElement("div");
    social.className = "col-6 social";
    [
        ["fa-brands fa-facebook-f", "Facebook", "https://www.facebook.com"],
        ["fa-brands fa-x-twitter", "X (Twitter)", "https://twitter.com"],
        ["fa-brands fa-instagram", "Instagram", "https://www.instagram.com"],
    ].forEach(([clases, nombre, href]) => {
        let enlace = crearEnlace("", href);
        enlace.appendChild(crearIcono(clases));
        enlace.target = "_blank";
        enlace.rel = "noopener noreferrer";
        enlace.setAttribute("aria-label", nombre + " (se abre en una pestaña nueva)");
        social.appendChild(enlace);
    });
    row.appendChild(social);
}

document.addEventListener("DOMContentLoaded", crearPie);
