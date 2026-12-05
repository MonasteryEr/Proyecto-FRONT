const SUPABASE_URL = 'https://dkhhnvwlfanpewdxixgu.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRraGhudndsZmFucGV3ZHhpeGd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwNDg1NzEsImV4cCI6MjExMTYyNDU3MX0.iUQ67op3hYAD3d4Z4blRSn8Yl5vEHtTkkFSpiQFz1cs';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const grilla = document.getElementById('grilla-productos');
const estado = document.getElementById('estado');
const contador = document.getElementById('contador');
const buscador = document.getElementById('buscador');
const filtroCategoria = document.getElementById('filtro-categoria');
const filtroOferta = document.getElementById('filtro-oferta');

let productos = [];

function formatearPrecio(valor) {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS'
    }).format(valor);
}

function escapar(texto = '') {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

function crearTarjeta(prod) {
    return `
        <article class="card-producto">
            <div class="card-imagen">
                <img src="${escapar(prod.img)}" alt="${escapar(prod.nombre)}" loading="lazy">
                ${prod.en_oferta ? '<span class="card-etiqueta">Oferta</span>' : ''}
            </div>
            <div class="card-info">
                <span class="card-categoria">${escapar(prod.categoria)}</span>
                <h3 class="card-nombre">${escapar(prod.nombre)}</h3>
                <p class="card-descripcion">${escapar(prod.descripcion)}</p>
                <p class="card-precio">${formatearPrecio(prod.precio)}</p>
                <div class="card-acciones">
                    <div class="card-cantidad">
                        <button type="button" class="cantidad-btn cantidad-restar" aria-label="Disminuir cantidad">-</button>
                        <input type="number" class="cantidad-input" value="1" min="1" aria-label="Cantidad">
                        <button type="button" class="cantidad-btn cantidad-sumar" aria-label="Aumentar cantidad">+</button>
                    </div>
                    <button class="card-boton" data-id="${prod.id}">
                        <i class="fa-solid fa-cart-plus"></i> Agregar
                    </button>
                </div>
            </div>
        </article>
    `;
}
    
function renderizar(lista) {
    estado.textContent = '';
    contador.textContent = `${lista.length} producto${lista.length === 1 ? '' : 's'}`;

    if (lista.length === 0) {
        grilla.innerHTML = '';
        estado.textContent = 'No encontramos productos con esos filtros.';
        return;
    }

    grilla.innerHTML = lista.map(crearTarjeta).join('');
}

function aplicarFiltros() {
    const texto = buscador.value.trim().toLowerCase();
    const categoria = filtroCategoria.value;
    const soloOfertas = filtroOferta.checked;

    const filtrados = productos.filter(p =>
        p.nombre.toLowerCase().includes(texto) &&
        (categoria === 'todas' || p.categoria === categoria) &&
        (!soloOfertas || p.en_oferta)
    );

    renderizar(filtrados);
}

function agregarProducto(producto, cantidad = 1) {
    let prod = localStorage.getItem(producto.id);
    if (prod) {
        let prodObj = JSON.parse(prod);
        prodObj.cantidad += cantidad;
        localStorage.setItem(producto.id, JSON.stringify(prodObj));
    } else {
        localStorage.setItem(producto.id, JSON.stringify({ ...producto, cantidad }));
    }
}

async function cargarTienda() {
    grilla.innerHTML = '<div class="card-skeleton"></div>'.repeat(8);

    const { data, error } = await supabaseClient
        .from('producto')
        .select('*')
        .order('id', { ascending: false });

    if (error) {
        console.error(error);
        grilla.innerHTML = '';
        estado.textContent = 'No pudimos cargar los productos. Probá de nuevo en un rato.';
        return;
    }

    productos = data;
    renderizar(productos);
}

buscador.addEventListener('input', aplicarFiltros);
filtroCategoria.addEventListener('change', aplicarFiltros);
filtroOferta.addEventListener('change', aplicarFiltros);

grilla.addEventListener('click', (e) => {
    const btnSumar = e.target.closest('.cantidad-sumar');
    if (btnSumar) {
        const input = btnSumar.closest('.card-cantidad').querySelector('.cantidad-input');
        const actual = parseInt(input.value, 10);
        input.value = (isNaN(actual) || actual < 1) ? 1 : actual + 1;
        return;
    }

    const btnRestar = e.target.closest('.cantidad-restar');
    if (btnRestar) {
        const input = btnRestar.closest('.card-cantidad').querySelector('.cantidad-input');
        const actual = parseInt(input.value, 10);
        input.value = (isNaN(actual) || actual <= 1) ? 1 : actual - 1;
        return;
    }

    const boton = e.target.closest('.card-boton');
    if (!boton) return;

    const tarjeta = boton.closest('.card-producto');
    const input = tarjeta.querySelector('.cantidad-input');
    const valor = parseInt(input.value, 10);
    const cantidad = (isNaN(valor) || valor < 1) ? 1 : valor;

    const id = Number(boton.dataset.id);
    const producto = productos.find(p => p.id === id);
    if (!producto) return;

    agregarProducto(producto, cantidad);
    input.value = 1;

    clearTimeout(boton._agregadoTimer);
    boton.classList.add('agregado');
    boton.innerHTML = '<i class="fa-solid fa-check"></i> Agregado';
    boton._agregadoTimer = setTimeout(() => {
        boton.classList.remove('agregado');
        boton.innerHTML = '<i class="fa-solid fa-cart-plus"></i> Agregar';
    }, 2000);
});

document.addEventListener('DOMContentLoaded', cargarTienda);