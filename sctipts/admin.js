// 1. Configuración de Supabase
const SUPABASE_URL = 'https://dkhhnvwlfanpewdxixgu.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRraGhudndsZmFucGV3ZHhpeGd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwNDg1NzEsImV4cCI6MjExMTYyNDU3MX0.iUQ67op3hYAD3d4Z4blRSn8Yl5vEHtTkkFSpiQFz1cs';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Referencias al DOM
const form = document.getElementById('form-producto');
const inputFoto = document.getElementById('foto');
const previewBox = document.getElementById('preview-box');
const previewImg = document.getElementById('preview-img');
const btnSubmit = document.getElementById('btn-submit');
const mensajeEstado = document.getElementById('mensaje-estado');
const listaProductos = document.getElementById('lista-productos');

// 2. Vista previa de la foto seleccionada
inputFoto.addEventListener('change', () => {
    const archivo = inputFoto.files[0];
    if (archivo) {
        previewImg.src = URL.createObjectURL(archivo);
        previewBox.style.display = 'block';
    } else {
        previewBox.style.display = 'none';
    }
});

// 3. Función para mostrar mensajes en pantalla
function mostrarMensaje(texto, tipo) {
    mensajeEstado.textContent = texto;
    mensajeEstado.className = `mensaje ${tipo}`;
    setTimeout(() => {
        mensajeEstado.style.display = 'none';
    }, 4000);
}

// 4. Envío del formulario (Subir foto + Guardar fila en BD)
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const archivo = inputFoto.files[0];
    if (!archivo) return;

    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Subiendo producto...';

    try {
        // Limpiar el nombre del archivo para evitar errores con espacios o tildes
        const extension = archivo.name.split('.').pop();
        const nombreArchivo = `${Date.now()}.${extension}`;

        // Paso A: Subir imagen al Bucket "productos"
        const { error: errorStorage } = await supabaseClient.storage
            .from('producto')
            .upload(nombreArchivo, archivo);

        if (errorStorage) throw errorStorage;

        // Paso B: Obtener URL pública
        const { data: urlData } = supabaseClient.storage
            .from('producto')
            .getPublicUrl(nombreArchivo);

        // Paso C: Insertar registro en la tabla "productos"
        const nuevoProducto = {
            nombre: document.getElementById('nombre').value.trim(),
            precio: parseFloat(document.getElementById('precio').value),
            categoria: document.getElementById('categoria').value,
            descripcion: document.getElementById('descripcion').value.trim(),
            en_oferta: document.getElementById('en_oferta').checked,
            img: urlData.publicUrl
        };

        const { error: errorDB } = await supabaseClient
            .from('producto')
            .insert([nuevoProducto]);

        if (errorDB) throw errorDB;

        mostrarMensaje('¡Producto guardado correctamente!', 'exito');
        form.reset();
        previewBox.style.display = 'none';
        cargarProductos(); // Actualizar la lista de abajo

    } catch (error) {
        console.error('Error:', error);
        mostrarMensaje('Hubo un error al guardar: ' + error.message, 'error');
    } finally {
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'Guardar Producto';
    }
});

// 5. Cargar y listar productos existentes
async function cargarProductos() {
    const { data, error } = await supabaseClient
        .from('producto')
        .select('*')
        .order('id', { ascending: false });

    if (error) {
        listaProductos.innerHTML = '<p>Error al cargar los productos.</p>';
        return;
    }

    if (data.length === 0) {
        listaProductos.innerHTML = '<p style="text-align:center;">Todavía no hay productos cargados.</p>';
        return;
    }

    listaProductos.innerHTML = data.map(prod => `
        <div class="item-lista">
            <div class="item-info">
                <img src="${prod.img}" alt="${prod.nombre}">
                <div>
                    <strong>${prod.nombre}</strong><br>
                    <span>$${prod.precio} · ${prod.categoria} ${prod.en_oferta ? '🔥' : ''}</span>
                </div>
            </div>
            <button class="btn-eliminar" onclick="eliminarProducto(${prod.id})">Borrar</button>
        </div>
    `).join('');
}

// 6. Eliminar producto
async function eliminarProducto(id) {
    if (!confirm('¿Segura que querés borrar este producto?')) return;

    const { error } = await supabaseClient
        .from('producto')
        .delete()
        .eq('id', id);

    if (error) {
        alert('No se pudo borrar: ' + error.message);
    } else {
        cargarProductos();
    }
}

// Inicializar lista al abrir la página
document.addEventListener('DOMContentLoaded', cargarProductos);