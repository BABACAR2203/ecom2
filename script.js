// script.js (version corrigée / sneakers)

// === Données : sneakers uniquement ===
const products = [
  { id:1, name:"Nike Air Force 1", price:119.99, category:"nike",
    description:"Classique indémodable avec cuir premium et semelle confortable.",
    image:"https://images.unsplash.com/photo-1618225930654-c7d84b018e08?auto=format&fit=crop&w=500&q=80",
    featured:true,
    variations:[ {name:"Pointure", options:["38","39","40","41","42","43","44","45"]},
                 {name:"Couleur", options:["Blanc","Noir","Rouge"]} ]
  },
  { id:2, name:"Adidas Superstar", price:99.99, category:"adidas",
    description:"Coque avant renforcée et bandes latérales emblématiques.",
    image:"https://images.unsplash.com/photo-1584735174921-0c5a1a9ef97e?auto=format&fit=crop&w=500&q=80",
    featured:true,
    variations:[ {name:"Pointure", options:["36","37","38","39","40","41","42","43"]},
                 {name:"Couleur", options:["Blanc/Noir","Noir/Blanc"]} ]
  },
  { id:3, name:"Air Jordan 1 Retro", price:179.99, category:"jordan",
    description:"Modèle mythique, mélange de style et performance.",
    image:"https://images.unsplash.com/photo-1606813902872-c98ec4a56d0a?auto=format&fit=crop&w=500&q=80",
    featured:true,
    variations:[ {name:"Pointure", options:["39","40","41","42","43","44"]},
                 {name:"Couleur", options:["Rouge/Noir","Blanc/Bleu","Noir/Gris"]} ]
  },
  { id:4, name:"Converse Chuck Taylor", price:79.99, category:"converse",
    description:"Toile intemporelle pour un look casual streetwear.",
    image:"https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=500&q=80",
    featured:false,
    variations:[ {name:"Pointure", options:["36","37","38","39","40","41","42","43"]},
                 {name:"Couleur", options:["Noir","Blanc","Rouge"]} ]
  },
  { id:5, name:"Nike Dunk Low", price:139.99, category:"nike",
    description:"Style rétro avec une touche moderne.",
    image:"https://images.unsplash.com/photo-1603808033192-082d59b83a52?auto=format&fit=crop&w=500&q=80",
    featured:false,
    variations:[ {name:"Pointure", options:["38","39","40","41","42","43","44"]},
                 {name:"Couleur", options:["Blanc/Vert","Bleu/Blanc"]} ]
  }
];

// === AppState ===
const AppState = {
  currentPage: 'home',
  currentProduct: null,
  cart: [],
  orders: [],

  init() {
    this.loadCart();
    this.loadOrders();
    this.setupEventListeners();
    this.renderPage('home');
    this.updateCartCount();
  },

  loadCart() {
    const saved = localStorage.getItem('cart');
    if (saved) this.cart = JSON.parse(saved);
  },
  saveCart() { localStorage.setItem('cart', JSON.stringify(this.cart)); },

  loadOrders() {
    const saved = localStorage.getItem('orders');
    if (saved) this.orders = JSON.parse(saved);
  },
  saveOrders() { localStorage.setItem('orders', JSON.stringify(this.orders)); },

  navigateTo(page) {
    this.renderPage(page);
    window.scrollTo(0,0);
  },

  // alias si tu avais utilisé showPage(...) dans HTML
  showPage(page) { this.navigateTo(page); },

  // Écouteurs robustes via délégation
  setupEventListeners() {
    // délégation globale pour [data-page], [data-action="view"], etc.
    document.addEventListener('click', (e) => {
      const pageBtn = e.target.closest('[data-page]');
      if (pageBtn) {
        e.preventDefault();
        const page = pageBtn.getAttribute('data-page');
        this.navigateTo(page);
        return;
      }

      const viewBtn = e.target.closest('[data-action="view"]');
      if (viewBtn) {
        const id = parseInt(viewBtn.getAttribute('data-product-id'));
        if (!isNaN(id)) this.viewProduct(id);
        return;
      }

      // variation-option (sélection de taille/couleur) sur la page détail
      const varOpt = e.target.closest('.variation-option');
      if (varOpt) {
        const variationName = varOpt.getAttribute('data-variation');
        const container = document.getElementById('detail-variations');
        if (container) {
          container.querySelectorAll(`.variation-option[data-variation="${variationName}"]`).forEach(opt => opt.classList.remove('selected'));
          varOpt.classList.add('selected');
        }
        return;
      }

      // bouton ajouter au panier (sur la page détail)
      if (e.target.closest('#add-to-cart-btn')) {
        e.preventDefault();
        this.addToCart();
        return;
      }

      // boutons quantité + / - dans le panier
      const qtyBtn = e.target.closest('.quantity-btn');
      if (qtyBtn) {
        const index = parseInt(qtyBtn.getAttribute('data-index'));
        const action = qtyBtn.getAttribute('data-action');
        if (!isNaN(index)) {
          if (action === 'increase') this.cart[index].quantity += 1;
          else if (action === 'decrease') {
            if (this.cart[index].quantity > 1) this.cart[index].quantity -= 1;
            else this.cart.splice(index, 1);
          }
          this.saveCart();
          this.updateCartCount();
          this.renderCart();
        }
        return;
      }

      // suppression d'un article
      const rem = e.target.closest('.remove-btn');
      if (rem) {
        const index = parseInt(rem.getAttribute('data-index'));
        if (!isNaN(index)) {
          this.cart.splice(index,1);
          this.saveCart();
          this.updateCartCount();
          this.renderCart();
        }
        return;
      }
    });

    // écoute sur les filtres (change)
    document.addEventListener('change', (e) => {
      if (e.target && (e.target.id === 'category-filter' || e.target.id === 'sort-filter')) {
        this.renderProducts();
      }
    });

    // formulaire checkout (existe sur la page checkout)
    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.processCheckout();
      });
    }
  },

  // Affichage des pages (cache/affiche)
  renderPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const el = document.getElementById(`${page}-page`);
    if (el) {
      el.classList.add('active');
      this.currentPage = page;
    }

    // actions spécifiques
    if (page === 'home') this.renderHome();
    if (page === 'products') this.renderProducts();
    if (page === 'cart') this.renderCart();
    if (page === 'checkout') this.renderCheckout();
    // product-detail & confirmation sont mis à jour par viewProduct / processCheckout
  },

  getCategoryName(cat) {
    const map = { nike:'Nike', adidas:'Adidas', jordan:'Jordan', converse:'Converse' };
    return map[cat] || cat;
  },

  // Home : montrer les featured
  renderHome() {
    const container = document.getElementById('featured-products');
    if (!container) return;
    const featured = products.filter(p => p.featured);
    container.innerHTML = featured.map(product => `
      <div class="product-card">
        <img src="${product.image}" alt="${product.name}" class="product-image">
        <div class="product-info">
          <h3 class="product-title">${product.name}</h3>
          <p class="product-price">${product.price.toFixed(2)} €</p>
          <p class="product-category">${this.getCategoryName(product.category)}</p>
          <button class="btn-primary" data-action="view" data-product-id="${product.id}">Voir le produit</button>
        </div>
      </div>
    `).join('');
  },

  // Products : affiche TOUT (ou filtré)
  renderProducts() {
    const container = document.getElementById('all-products');
    if (!container) return;

    const categoryFilter = document.getElementById('category-filter');
    const sortFilter = document.getElementById('sort-filter');

    const categoryValue = categoryFilter ? categoryFilter.value : 'all';
    const sortValue = sortFilter ? sortFilter.value : 'default';

    let filtered = products.slice(); // copie

    if (categoryValue && categoryValue !== 'all') {
      filtered = filtered.filter(p => p.category === categoryValue);
    }

    // tri
    if (sortValue === 'price-asc') filtered.sort((a,b)=>a.price-b.price);
    else if (sortValue === 'price-desc') filtered.sort((a,b)=>b.price-a.price);
    else if (sortValue === 'name') filtered.sort((a,b)=>a.name.localeCompare(b.name));

    container.innerHTML = filtered.map(product => `
      <div class="product-card">
        <img src="${product.image}" alt="${product.name}" class="product-image">
        <div class="product-info">
          <h3 class="product-title">${product.name}</h3>
          <p class="product-price">${product.price.toFixed(2)} €</p>
          <p class="product-category">${this.getCategoryName(product.category)}</p>
          <button class="btn-primary" data-action="view" data-product-id="${product.id}">Voir le produit</button>
        </div>
      </div>
    `).join('');
  },

  viewProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    this.currentProduct = product;

    const img = document.getElementById('detail-image');
    const title = document.getElementById('detail-title');
    const price = document.getElementById('detail-price');
    const desc = document.getElementById('detail-description');
    const variationsContainer = document.getElementById('detail-variations');

    if (img) img.src = product.image;
    if (title) title.textContent = product.name;
    if (price) price.textContent = `${product.price.toFixed(2)} €`;
    if (desc) desc.textContent = product.description;

    if (variationsContainer) {
      variationsContainer.innerHTML = product.variations.map(v => `
        <div class="variation">
          <label>${v.name}:</label>
          <div class="variation-options">
            ${v.options.map(opt => `<span class="variation-option" data-variation="${v.name}" data-value="${opt}">${opt}</span>`).join('')}
          </div>
        </div>
      `).join('');
    }

    this.navigateTo('product-detail');
  },

  addToCart() {
    if (!this.currentProduct) {
      alert('Aucun produit sélectionné.');
      return;
    }
    const quantity = parseInt(document.getElementById('quantity')?.value) || 1;

    // variations sélectionnées
    const selected = {};
    document.querySelectorAll('.variation-option.selected').forEach(opt => {
      selected[opt.getAttribute('data-variation')] = opt.getAttribute('data-value');
    });

    const existingIndex = this.cart.findIndex(item =>
      item.product.id === this.currentProduct.id &&
      JSON.stringify(item.variations) === JSON.stringify(selected)
    );

    if (existingIndex !== -1) this.cart[existingIndex].quantity += quantity;
    else this.cart.push({ product: this.currentProduct, quantity, variations: selected });

    this.saveCart();
    this.updateCartCount();
    alert('Produit ajouté au panier !');
  },

  updateCartCount() {
    const el = document.getElementById('cart-count');
    if (!el) return;
    const total = this.cart.reduce((s,i)=>s+i.quantity,0);
    el.textContent = total;
  },

  renderCart() {
    const container = document.getElementById('cart-items');
    const subtotalEl = document.getElementById('subtotal');
    const shippingEl = document.getElementById('shipping');
    const totalEl = document.getElementById('total');
    if (!container || !subtotalEl || !shippingEl || !totalEl) return;

    if (this.cart.length === 0) {
      container.innerHTML = '<p class="empty-cart">Votre panier est vide.</p>';
      subtotalEl.textContent = '0,00 €';
      shippingEl.textContent = '0,00 €';
      totalEl.textContent = '0,00 €';
      return;
    }

    const subtotal = this.cart.reduce((s,i)=>s + i.product.price * i.quantity, 0);
    const shipping = subtotal > 80 ? 0 : 4.99;
    const total = subtotal + shipping;

    subtotalEl.textContent = `${subtotal.toFixed(2)} €`;
    shippingEl.textContent = `${shipping.toFixed(2)} €`;
    totalEl.textContent = `${total.toFixed(2)} €`;

    container.innerHTML = this.cart.map((item, index) => {
      const varText = Object.keys(item.variations).length ? `<p class="cart-item-variations">${Object.entries(item.variations).map(([k,v])=>`${k}: ${v}`).join(', ')}</p>` : '';
      return `
        <div class="cart-item">
          <img src="${item.product.image}" alt="${item.product.name}" class="cart-item-image">
          <div class="cart-item-details">
            <h3>${item.product.name}</h3>
            ${varText}
            <p class="cart-item-price">${item.product.price.toFixed(2)} €</p>
          </div>
          <div class="cart-item-actions">
            <div class="cart-item-quantity">
              <button class="quantity-btn" data-index="${index}" data-action="decrease">-</button>
              <span>${item.quantity}</span>
              <button class="quantity-btn" data-index="${index}" data-action="increase">+</button>
            </div>
            <button class="remove-btn" data-index="${index}">Supprimer</button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderCheckout() {
    const container = document.getElementById('checkout-items');
    const sub = document.getElementById('checkout-subtotal');
    const ship = document.getElementById('checkout-shipping');
    const tot = document.getElementById('checkout-total');
    if (!container || !sub || !ship || !tot) return;

    if (this.cart.length === 0) { this.navigateTo('cart'); return; }

    const subtotal = this.cart.reduce((s,i)=>s + i.product.price * i.quantity, 0);
    const shipping = subtotal > 80 ? 0 : 4.99;
    const total = subtotal + shipping;

    sub.textContent = `${subtotal.toFixed(2)} €`;
    ship.textContent = `${shipping.toFixed(2)} €`;
    tot.textContent = `${total.toFixed(2)} €`;

    container.innerHTML = this.cart.map(item => {
      const varText = Object.keys(item.variations).length ? `<p>${Object.entries(item.variations).map(([k,v])=>`${k}: ${v}`).join(', ')}</p>` : '';
      return `
        <div class="checkout-item">
          <div class="checkout-item-info">
            <h4>${item.product.name}</h4>
            ${varText}
            <p>Quantité: ${item.quantity}</p>
          </div>
          <p class="checkout-item-price">${(item.product.price * item.quantity).toFixed(2)} €</p>
        </div>
      `;
    }).join('');
  },

  processCheckout() {
    const formData = {
      firstname: document.getElementById('firstname')?.value || '',
      lastname: document.getElementById('lastname')?.value || '',
      email: document.getElementById('email')?.value || '',
      address: document.getElementById('address')?.value || '',
      city: document.getElementById('city')?.value || '',
      postalcode: document.getElementById('postalcode')?.value || '',
      cardnumber: document.getElementById('cardnumber')?.value || '',
      expiry: document.getElementById('expiry')?.value || '',
      cvv: document.getElementById('cvv')?.value || ''
    };

    if (!this.validateForm(formData)) {
      alert('Veuillez remplir tous les champs correctement.');
      return;
    }

    const subtotal = this.cart.reduce((s,i)=>s + i.product.price * i.quantity, 0);
    const shipping = subtotal > 80 ? 0 : 4.99;
    const total = subtotal + shipping;

    const order = {
      id: Date.now(),
      date: new Date().toISOString(),
      items: [...this.cart],
      total,
      customer: {
        firstname: formData.firstname,
        lastname: formData.lastname,
        email: formData.email,
        address: formData.address,
        city: formData.city,
        postalcode: formData.postalcode
      }
    };

    this.orders.push(order);
    this.saveOrders();

    // vider panier
    this.cart = [];
    this.saveCart();
    this.updateCartCount();

    // afficher confirmation
    document.getElementById('order-number').textContent = order.id;
    document.getElementById('customer-email').textContent = order.customer.email;
    document.getElementById('shipping-address').textContent = `${order.customer.address}, ${order.customer.postalcode} ${order.customer.city}`;
    const orderItemsContainer = document.getElementById('order-items');
    if (orderItemsContainer) {
      orderItemsContainer.innerHTML = order.items.map(item => {
        const varText = Object.keys(item.variations).length ? `<p>${Object.entries(item.variations).map(([k,v])=>`${k}: ${v}`).join(', ')}</p>` : '';
        return `<div class="order-item"><h4>${item.product.name} x${item.quantity}</h4>${varText}<p class="order-item-price">${(item.product.price * item.quantity).toFixed(2)} €</p></div>`;
      }).join('');
    }

    this.navigateTo('confirmation');
  },

  validateForm(data) {
    for (const k in data) {
      if (!data[k] || !String(data[k]).trim()) return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) return false;
    return true;
  }
};

// Lancer l'app
document.addEventListener('DOMContentLoaded', () => AppState.init());
document.addEventListener('DOMContentLoaded', () => {

    // Sélectionne tous les éléments avec data-page
    document.querySelectorAll('[data-page]').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            const page = el.getAttribute('data-page');
            navigateTo(page);
        });
    });

    // Fonction pour naviguer entre les pages
    function navigateTo(page) {
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        const target = document.getElementById(page + '-page');
        if (target) target.classList.add('active');
        window.scrollTo(0,0);
    }

});
