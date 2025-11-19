// endpoint público

const API_PRODUCTS = 'https://fakestoreapi.com/products';

const API_AUTH = 'https://fakestoreapi.com/auth/login'; // para inicio de sesión (opcional)

// ----- helpers -----

const $ = selector => document.querySelector(selector);

const money = v => '$' + v.toFixed(2);

// ----- carrito: objeto que maneja items y métodos -----

const carrito = {

  items: [],

  agregarItem(producto) {

    // Si ya existe, aumentar cantidad

    const existente = this.items.find(i => i.id === producto.id);

    if (existente) {

      existente.quantity += 1;

    } else {

      // Guardamos sólo los campos necesarios y una cantidad

      this.items.push({

        id: producto.id,

        title: producto.title,

        price: producto.price,

        image: producto.image,

        quantity: 1,

        description: producto.descriptionCustom // description personalizada creada al renderizar

      });

    }

    this.renderizarCarrito();

  },

  quitarItem(id) {

    this.items = this.items.filter(i => i.id !== id);

    this.renderizarCarrito();

  },

  cambiarCantidad(id, delta) {

    const item = this.items.find(i => i.id === id);

    if (!item) return;

    item.quantity += delta;

    if (item.quantity <= 0) this.quitarItem(id);

    else this.renderizarCarrito();

  },

  calcularTotal() {

    return this.items.reduce((sum, it) => sum + it.price * it.quantity, 0);

  },

  renderizarCarrito() {

    const cont = $('#carrito-items');

    cont.innerHTML = '';

    if (this.items.length === 0) {

      cont.innerHTML = '<p>El carrito está vacío</p>';

    } else {

      this.items.forEach(item => {

        const div = document.createElement('div');

        div.className = 'carrito-item';

        div.innerHTML = `
<img src="${item.image}" alt="${escapeHtml(item.title)}" />
<div class="meta">
<p><strong>${escapeHtml(item.title)}</strong></p>
<p>${escapeHtml(item.description)}</p>
<p>C/u: ${money(item.price)}</p>
</div>
<div class="controls">
<button class="btn-decrease" data-id="${item.id}">-</button>
<div>${item.quantity}</div>
<button class="btn-increase" data-id="${item.id}">+</button>
<button class="btn-remove" data-id="${item.id}">Eliminar</button>
</div>

        `;

        cont.appendChild(div);

      });

    }

    // actualizar resumen superior

    $('#carrito-count').textContent = this.items.reduce((a,b)=> a + b.quantity, 0);

    $('#carrito-total').textContent = money(this.calcularTotal());

    $('#carrito-total-footer').textContent = money(this.calcularTotal());

    // listeners botones dentro del carrito (delegation simple)

    cont.querySelectorAll('.btn-remove').forEach(b => {

      b.onclick = e => carrito.quitarItem(Number(e.currentTarget.dataset.id));

    });

    cont.querySelectorAll('.btn-decrease').forEach(b => {

      b.onclick = e => carrito.cambiarCantidad(Number(e.currentTarget.dataset.id), -1);

    });

    cont.querySelectorAll('.btn-increase').forEach(b => {

      b.onclick = e => carrito.cambiarCantidad(Number(e.currentTarget.dataset.id), 1);

    });

  }

};

// escape simple para evitar inyección en textos

function escapeHtml(str = '') {

  return String(str).replace(/[&<>"']/g, match => ({

    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'

  }[match]));

}

// Genera una descripción personalizada y distinta a la que da la API.

// Aquí puedes cambiar el texto para que parezca tuya.

function generateCustomDescription(product) {

  const price = product.price;

  const category = product.category || 'Producto';

  if (price < 50) return `${category} económico, buena relación calidad-precio. Perfecto para uso diario.`;

  if (price < 150) return `${category} recomendado si buscas buen equilibrio entre calidad y precio.`;

  return `${category} premium, ideal si buscas durabilidad y diseño.`;

}

// ----- Renderizado de productos -----

// Función que pide productos a la API y los muestra en el DOM

async function fetchAndRenderProducts() {

  try {

    const resp = await fetch(API_PRODUCTS);

    if (!resp.ok) throw new Error('No se pudo obtener productos');

    const products = await resp.json();

    // renderizar

    const cont = $('#catalogo-productos');

    cont.innerHTML = '';

    products.forEach(prod => {

      // añadimos una descripción personalizada

      prod.descriptionCustom = generateCustomDescription(prod);

      const card = document.createElement('article');

      card.className = 'product-card';

      card.innerHTML = `
<img src="${prod.image}" alt="${escapeHtml(prod.title)}" />
<h3>${escapeHtml(prod.title)}</h3>
<p class="precio">${money(prod.price)}</p>
<p class="desc">${escapeHtml(prod.descriptionCustom)}</p>
<button data-id="${prod.id}" class="btn-add">Añadir al carrito</button>

      `;

      cont.appendChild(card);

    });

    // añadir event listeners a botones (se pudo hacer por delegación pero así es claro)

    cont.querySelectorAll('.btn-add').forEach(b => {

      b.onclick = (e) => {

        const id = Number(e.currentTarget.dataset.id);

        const producto = products.find(p => p.id === id);

        if (producto) carrito.agregarItem(producto);

      };

    });

  } catch (err) {

    console.error(err);

    $('#catalogo-productos').innerHTML = '<p>Error cargando productos. Intenta de nuevo más tarde.</p>';

  }

}

// ----- Login usando API pública (opcional) -----

function setupLogin() {

  $('#btn-open-login').onclick = () => {

    $('#modal-login').classList.remove('hidden');

    $('#login-result').textContent = '';

  };

  $('#close-login').onclick = () => $('#modal-login').classList.add('hidden');

  $('#login-form').onsubmit = async function(e) {

    e.preventDefault();

    $('#login-result').textContent = 'Validando...';

    const username = $('#login-user').value.trim();

    const password = $('#login-pass').value;

    try {

      const resp = await fetch(API_AUTH, {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({ username, password })

      });

      if (!resp.ok) {

        const errText = await resp.text();

        $('#login-result').textContent = 'Error: ' + resp.status + ' ' + errText;

        return;

      }

      const data = await resp.json();

      // La API responde con token si credenciales válidas

      $('#login-result').textContent = 'Login correcto. Token: ' + (data.token || 'sin token');

    } catch (err) {

      console.error(err);

      $('#login-result').textContent = 'Error en la petición.';

    }

  };

}

// vaciar carrito

$('#vaciar-carrito')?.addEventListener('click', () => {

  carrito.items = [];

  carrito.renderizarCarrito();

});

// Iniciar todo al cargar

window.addEventListener('DOMContentLoaded', () => {

  fetchAndRenderProducts();

  carrito.renderizarCarrito();

  setupLogin();

});
 