// Carrito de compras compartido por index.html, producto.html y carrito.html.
// Los productos se guardan en localStorage para que se mantengan al navegar.
(function () {
  const CLAVE = 'ultrahardware:carrito';
  const ENVIO = 5990;

  function leer() {
    try {
      const datos = JSON.parse(window.localStorage.getItem(CLAVE) || '[]');
      return Array.isArray(datos) ? datos : [];
    } catch (error) {
      return [];
    }
  }

  function guardar(productos) {
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(productos));
    } catch (error) {
      console.error('No se pudo guardar el carrito:', error);
    }

    document.dispatchEvent(new CustomEvent('carrito:actualizado', { detail: productos }));
  }

  function agregar(producto) {
    const productos = leer();
    const id = String(producto.id);
    const nombre = String(producto.nombre || '').trim().toLowerCase();
    const existente = productos.find(function (p) {
      return String(p.id) === id
        || (nombre && String(p.nombre || '').trim().toLowerCase() === nombre);
    });

    if (existente) {
      existente.cantidad = (existente.cantidad || 1) + 1;
    } else {
      productos.push({
        id: producto.id,
        nombre: producto.nombre,
        precio: Number(producto.precio) || 0,
        imagen: producto.imagen || '',
        cantidad: 1
      });
    }

    guardar(productos);
    return productos;
  }

  function eliminar(id) {
    const productos = leer().filter(function (p) {
      return String(p.id) !== String(id);
    });

    guardar(productos);
    return productos;
  }

  function cambiarCantidad(id, delta) {
    const productos = leer();
    const producto = productos.find(function (p) {
      return String(p.id) === String(id);
    });

    if (!producto) {
      return productos;
    }

    producto.cantidad = Math.max(1, (producto.cantidad || 1) + delta);
    guardar(productos);
    return productos;
  }

  function formatearPrecio(valor) {
    return '$' + Number(valor || 0).toLocaleString('es-AR');
  }

  // Cambia el texto del botón por un aviso breve y después lo restaura.
  function confirmar(elemento) {
    if (!elemento.dataset.textoOriginal) {
      elemento.dataset.textoOriginal = elemento.textContent;
    }

    elemento.textContent = '¡Agregado!';
    elemento.classList.add('agregado');
    window.clearTimeout(elemento.tiempoCarrito);
    elemento.tiempoCarrito = window.setTimeout(function () {
      elemento.textContent = elemento.dataset.textoOriginal;
      elemento.classList.remove('agregado');
    }, 1500);
  }

  // Muestra en el nav cuántas unidades hay en el carrito.
  function actualizarContador() {
    const enlace = document.querySelector('header nav[aria-label="Navegación principal"] a[href="carrito.html"]');

    if (!enlace) {
      return;
    }

    let contador = enlace.querySelector('.contador-carrito');

    if (!contador) {
      contador = document.createElement('span');
      contador.className = 'contador-carrito';
      enlace.append(contador);
    }

    const total = leer().reduce(function (acumulado, p) {
      return acumulado + (p.cantidad || 0);
    }, 0);

    contador.textContent = total;
    contador.hidden = total === 0;
    enlace.setAttribute('aria-label', total > 0
      ? 'Carrito, ' + total + (total === 1 ? ' producto' : ' productos')
      : 'Carrito');
  }

  window.Carrito = {
    leer: leer,
    agregar: agregar,
    eliminar: eliminar,
    cambiarCantidad: cambiarCantidad,
    formatearPrecio: formatearPrecio,
    confirmar: confirmar
  };

  // --- Detalle de producto (producto.html) ---
  // Los enlaces "Agregar al carrito" de esa página no tienen datos propios:
  // se toman el nombre, el precio y la imagen del artículo visible.
  document.addEventListener('click', function (evento) {
    const enlace = evento.target.closest('main > article section:last-of-type a[href="#"]');

    if (!enlace) {
      return;
    }

    const articulo = enlace.closest('article');

    if (!articulo) {
      return;
    }

    evento.preventDefault();

    const titulo = articulo.querySelector('h1');
    const precio = articulo.querySelector('section:last-of-type p strong');
    const imagen = articulo.querySelector('img');

    agregar({
      id: articulo.id || (titulo ? titulo.textContent : 'producto'),
      nombre: titulo ? titulo.textContent.trim() : 'Producto',
      precio: precio ? Number(precio.textContent.replace(/[^\d]/g, '')) : 0,
      imagen: imagen ? imagen.src : ''
    });

    confirmar(enlace);
  });

  // --- Página del carrito (carrito.html) ---
  function iniciarPaginaCarrito() {
    const tbody = document.getElementById('carrito-items');

    if (!tbody) {
      return;
    }

    const tabla = document.getElementById('carrito-tabla');
    const vacio = document.getElementById('carrito-vacio');
    const subtotalEl = document.getElementById('subtotal');
    const envioEl = document.getElementById('envio');
    const totalEl = document.getElementById('total');

    function renderizar() {
      const productos = leer();
      tbody.textContent = '';

      productos.forEach(function (p) {
        const fila = document.createElement('tr');

        const nombre = document.createElement('td');
        nombre.dataset.label = 'Producto';
        nombre.textContent = p.nombre;

        const precio = document.createElement('td');
        precio.dataset.label = 'Precio unitario';
        precio.textContent = formatearPrecio(p.precio);

        const cantidad = document.createElement('td');
        cantidad.dataset.label = 'Cantidad';

        const controles = document.createElement('div');
        controles.className = 'control-cantidad';

        const restar = document.createElement('button');
        restar.type = 'button';
        restar.className = 'btn-cantidad btn-restar';
        restar.dataset.id = p.id;
        restar.dataset.delta = '-1';
        restar.textContent = '\u2212';
        restar.setAttribute('aria-label', 'Restar una unidad de ' + p.nombre);
        restar.disabled = p.cantidad <= 1;

        const valor = document.createElement('span');
        valor.className = 'cantidad-valor';
        valor.textContent = p.cantidad;

        const sumar = document.createElement('button');
        sumar.type = 'button';
        sumar.className = 'btn-cantidad btn-sumar';
        sumar.dataset.id = p.id;
        sumar.dataset.delta = '1';
        sumar.textContent = '+';
        sumar.setAttribute('aria-label', 'Sumar una unidad de ' + p.nombre);

        controles.append(restar, valor, sumar);
        cantidad.append(controles);

        const subtotal = document.createElement('td');
        subtotal.dataset.label = 'Subtotal';
        subtotal.textContent = formatearPrecio(p.precio * p.cantidad);

        const acciones = document.createElement('td');
        acciones.dataset.label = 'Acciones';

        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'btn-eliminar';
        boton.dataset.id = p.id;
        boton.textContent = 'Eliminar';
        boton.setAttribute('aria-label', 'Eliminar ' + p.nombre + ' del carrito');
        acciones.append(boton);

        fila.append(nombre, precio, cantidad, subtotal, acciones);
        tbody.append(fila);
      });

      const totalProductos = productos.reduce(function (acumulado, p) {
        return acumulado + p.precio * p.cantidad;
      }, 0);
      const envio = productos.length > 0 ? ENVIO : 0;
      const hayProductos = productos.length > 0;

      if (subtotalEl) {
        subtotalEl.textContent = formatearPrecio(totalProductos);
      }
      if (envioEl) {
        envioEl.textContent = formatearPrecio(envio);
      }
      if (totalEl) {
        totalEl.textContent = formatearPrecio(totalProductos + envio);
      }
      if (tabla) {
        tabla.hidden = !hayProductos;
      }
      if (vacio) {
        vacio.hidden = hayProductos;
      }
    }

    tbody.addEventListener('click', function (evento) {
      const eliminarBtn = evento.target.closest('.btn-eliminar');

      if (eliminarBtn) {
        eliminar(eliminarBtn.dataset.id);
        return;
      }

      const cantidadBtn = evento.target.closest('.btn-cantidad');

      if (cantidadBtn) {
        cambiarCantidad(cantidadBtn.dataset.id, Number(cantidadBtn.dataset.delta));
      }
    });

    document.addEventListener('carrito:actualizado', renderizar);
    renderizar();
  }

  document.addEventListener('carrito:actualizado', actualizarContador);
  actualizarContador();
  iniciarPaginaCarrito();
})();
