const SUPABASE_URL = 'https://dkhhnvwlfanpewdxixgu.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRraGhudndsZmFucGV3ZHhpeGd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwNDg1NzEsImV4cCI6MjExMTYyNDU3MX0.iUQ67op3hYAD3d4Z4blRSn8Yl5vEHtTkkFSpiQFz1cs';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const LIMITE_OFERTAS = 12;
const contenedorProductos = document.getElementById('contenedor-productos');
const modal = document.getElementById('modal-producto');
const btnCerrarModal = document.getElementById('modal-cerrar');
const modalImg = document.getElementById('modal-img');
const modalCategoria = document.getElementById('modal-categoria');
const modalNombre = document.getElementById('modal-nombre');
const modalDescripcion = document.getElementById('modal-descripcion');
const modalPrecio = document.getElementById('modal-precio');
const modalBoton = document.getElementById('modal-boton');
const modalInput = modal ? modal.querySelector('.cantidad-input') : null;

let ofertas = [];
let productoActual = null;

function formatearPrecio(valor) {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS'
    }).format(valor);
}

function agregarProducto(producto, cantidad = 1) {
    const prod = localStorage.getItem(producto.id);
    if (prod) {
        const prodObj = JSON.parse(prod);
        prodObj.cantidad += cantidad;
        localStorage.setItem(producto.id, JSON.stringify(prodObj));
    } else {
        localStorage.setItem(producto.id, JSON.stringify({ ...producto, cantidad }));
    }
}

function restaurarBotonAgregar(boton) {
    clearTimeout(boton._agregadoTimer);
    boton.classList.remove('agregado');
    boton.innerHTML = '<i class="fa-solid fa-cart-plus"></i> Agregar';
}

function marcarBotonAgregado(boton) {
    clearTimeout(boton._agregadoTimer);
    boton.classList.add('agregado');
    boton.innerHTML = '<i class="fa-solid fa-check"></i> Agregado';
    boton._agregadoTimer = setTimeout(() => {
        restaurarBotonAgregar(boton);
    }, 2000);
}

function manejarAccionesCarrito(e, obtenerProducto) {
    const btnSumar = e.target.closest('.cantidad-sumar');
    if (btnSumar) {
        const input = btnSumar.closest('.card-cantidad').querySelector('.cantidad-input');
        const actual = parseInt(input.value, 10);
        input.value = (isNaN(actual) || actual < 1) ? 1 : actual + 1;
        return true;
    }

    const btnRestar = e.target.closest('.cantidad-restar');
    if (btnRestar) {
        const input = btnRestar.closest('.card-cantidad').querySelector('.cantidad-input');
        const actual = parseInt(input.value, 10);
        input.value = (isNaN(actual) || actual <= 1) ? 1 : actual - 1;
        return true;
    }

    const boton = e.target.closest('.card-boton');
    if (!boton) return false;

    const acciones = boton.closest('.card-acciones');
    const input = acciones.querySelector('.cantidad-input');
    const valor = parseInt(input.value, 10);
    const cantidad = (isNaN(valor) || valor < 1) ? 1 : valor;

    const producto = obtenerProducto(boton);
    if (!producto) return true;

    agregarProducto(producto, cantidad);
    input.value = 1;
    marcarBotonAgregado(boton);
    return true;
}

function crearAccionesCarrito(id) {
    const acciones = document.createElement('div');
    acciones.className = 'card-acciones';

    const controlCantidad = document.createElement('div');
    controlCantidad.className = 'card-cantidad';

    const btnRestar = document.createElement('button');
    btnRestar.type = 'button';
    btnRestar.className = 'cantidad-btn cantidad-restar';
    btnRestar.setAttribute('aria-label', 'Disminuir cantidad');
    btnRestar.textContent = '-';

    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'cantidad-input';
    input.value = '1';
    input.min = '1';
    input.setAttribute('aria-label', 'Cantidad');

    const btnSumar = document.createElement('button');
    btnSumar.type = 'button';
    btnSumar.className = 'cantidad-btn cantidad-sumar';
    btnSumar.setAttribute('aria-label', 'Aumentar cantidad');
    btnSumar.textContent = '+';

    controlCantidad.append(btnRestar, input, btnSumar);

    const botonAgregar = document.createElement('button');
    botonAgregar.type = 'button';
    botonAgregar.className = 'card-boton';
    botonAgregar.dataset.id = id;
    botonAgregar.innerHTML = '<i class="fa-solid fa-cart-plus"></i> Agregar';

    acciones.append(controlCantidad, botonAgregar);
    return acciones;
}

function crearProducto(prod) {
    const tarjeta = document.createElement('div');
    tarjeta.className = 'producto';
    tarjeta.dataset.id = prod.id;

    const etiqueta = document.createElement('span');
    etiqueta.className = 'producto-oferta';
    etiqueta.textContent = 'Oferta';

    const imagen = document.createElement('img');
    imagen.src = prod.img;
    imagen.alt = prod.nombre;
    imagen.loading = 'lazy';

    const descripcion = document.createElement('div');
    descripcion.className = 'producto-descripcion';

    const titulo = document.createElement('h5');
    titulo.textContent = prod.nombre;

    const precio = document.createElement('h4');
    precio.textContent = formatearPrecio(prod.precio);

    descripcion.append(titulo, precio);
    tarjeta.append(etiqueta, imagen, descripcion, crearAccionesCarrito(prod.id));

    return tarjeta;
}

function abrirModal(prod) {
    if (!modal) return;
    productoActual = prod;
    modalImg.src = prod.img;
    modalImg.alt = prod.nombre;
    modalCategoria.textContent = prod.categoria || '';
    modalNombre.textContent = prod.nombre;
    modalDescripcion.textContent = prod.descripcion || '';
    modalPrecio.textContent = formatearPrecio(prod.precio);
    if (modalInput) modalInput.value = '1';
    if (modalBoton) restaurarBotonAgregar(modalBoton);
    modal.showModal();
}

async function cargarOfertas() {
    if (!contenedorProductos) return;

    const { data, error } = await supabaseClient
        .from('producto')
        .select('*')
        .eq('en_oferta', true)
        .order('id', { ascending: false })
        .limit(LIMITE_OFERTAS);

    if (error) {
        console.error(error);
        contenedorProductos.innerHTML = '<p class="productos-estado">No pudimos cargar las ofertas. Probá de nuevo en un rato.</p>';
        return;
    }

    if (!data || data.length === 0) {
        contenedorProductos.innerHTML = '<p class="productos-estado">No hay productos en oferta por el momento.</p>';
        return;
    }

    ofertas = data;
    contenedorProductos.replaceChildren(...ofertas.map(crearProducto));
}

if (contenedorProductos) {
    contenedorProductos.addEventListener('click', (e) => {
        if (e.target.closest('.card-acciones')) {
            manejarAccionesCarrito(e, (boton) => ofertas.find(p => p.id === Number(boton.dataset.id)));
            return;
        }

        const tarjeta = e.target.closest('.producto');
        if (!tarjeta) return;
        const producto = ofertas.find(p => p.id === Number(tarjeta.dataset.id));
        if (producto) abrirModal(producto);
    });
}

if (modal) {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.close();
            return;
        }
        if (e.target.closest('#modal-acciones')) {
            manejarAccionesCarrito(e, () => productoActual);
        }
    });
}

if (btnCerrarModal) {
    btnCerrarModal.addEventListener('click', () => modal.close());
}

document.addEventListener('DOMContentLoaded', cargarOfertas);
