/**
 * main.js — Foodie. Delivery Website
 * Handles: Cart, Mobile Nav, Product Fetch, Swiper, Scroll effects
 */

'use strict';

/* ============================================================
   CART STATE
   ============================================================ */
let cart = []; // { id, name, price (string), priceNum, image, quantity }

/* ============================================================
   DOM REFERENCES (cached after DOMContentLoaded)
   ============================================================ */
let cartSidebar, cartOverlay, cartBadge, cartItemsContainer,
    cartTotalEl, hamburger, mobileNav, header;

/* ============================================================
   UTILITY: TOAST NOTIFICATION
   ============================================================ */
function showToast(message, icon = 'fa-check-circle') {
  // Remove existing toast
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<i class="fas ${icon}"></i> ${message}`;
  document.body.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('show'));
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 2800);
}

/* ============================================================
   CART: OPEN / CLOSE
   ============================================================ */
function openCart() {
  cartSidebar.classList.add('open');
  cartOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  cartSidebar.classList.remove('open');
  cartOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

/* ============================================================
   CART: RENDER
   ============================================================ */
function renderCart() {
  cartItemsContainer.innerHTML = '';

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-bag"></i>
        <p>Your cart is empty.<br>Add something delicious!</p>
      </div>
    `;
    updateTotals();
    return;
  }

  cart.forEach(item => {
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.dataset.id = item.id;

    const itemTotal = (item.priceNum * item.quantity).toFixed(2);

    el.innerHTML = `
      <img class="cart-item-img" src="${item.image}" alt="${item.name}">
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">$${itemTotal}</div>
      </div>
      <div class="cart-item-controls">
        <button class="qty-btn decrement-btn" data-id="${item.id}" aria-label="Decrease quantity">
          <i class="fas fa-minus"></i>
        </button>
        <span class="qty-num">${item.quantity}</span>
        <button class="qty-btn increment-btn" data-id="${item.id}" aria-label="Increase quantity">
          <i class="fas fa-plus"></i>
        </button>
      </div>
    `;

    cartItemsContainer.appendChild(el);
  });

  // Attach qty button listeners after render
  cartItemsContainer.querySelectorAll('.increment-btn').forEach(btn => {
    btn.addEventListener('click', () => changeQty(parseInt(btn.dataset.id), 1));
  });
  cartItemsContainer.querySelectorAll('.decrement-btn').forEach(btn => {
    btn.addEventListener('click', () => changeQty(parseInt(btn.dataset.id), -1));
  });

  updateTotals();
}

/* ============================================================
   CART: ADD ITEM
   ============================================================ */
function addToCart(product) {
  const existing = cart.find(item => item.id === product.id);

  if (existing) {
    showToast('Already in your cart!', 'fa-info-circle');
    openCart();
    return;
  }

  cart.push({ ...product, quantity: 1 });
  renderCart();
  updateBadge();
  showToast(`${product.name} added to cart`, 'fa-check-circle');
  openCart();
}

/* ============================================================
   CART: CHANGE QUANTITY (+/-)
   ============================================================ */
function changeQty(id, delta) {
  const idx = cart.findIndex(item => item.id === id);
  if (idx === -1) return;

  cart[idx].quantity += delta;

  if (cart[idx].quantity < 1) {
    // Animate out before removing
    const el = cartItemsContainer.querySelector(`.cart-item[data-id="${id}"]`);
    if (el) {
      el.classList.add('slide-out');
      setTimeout(() => {
        cart.splice(idx, 1);
        renderCart();
        updateBadge();
      }, 300);
    } else {
      cart.splice(idx, 1);
      renderCart();
      updateBadge();
    }
    return;
  }

  // Update just this item's display without full re-render for smoothness
  const el = cartItemsContainer.querySelector(`.cart-item[data-id="${id}"]`);
  if (el) {
    el.querySelector('.qty-num').textContent = cart[idx].quantity;
    el.querySelector('.cart-item-price').textContent =
      `$${(cart[idx].priceNum * cart[idx].quantity).toFixed(2)}`;
  }

  updateTotals();
}

/* ============================================================
   CART: UPDATE TOTALS
   ============================================================ */
function updateTotals() {
  const total = cart.reduce((sum, item) => sum + item.priceNum * item.quantity, 0);
  cartTotalEl.textContent = `$${total.toFixed(2)}`;
}

/* ============================================================
   CART: UPDATE BADGE
   ============================================================ */
function updateBadge() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartBadge.textContent = count;
  cartBadge.style.display = count > 0 ? 'flex' : 'none';
}

/* ============================================================
   MOBILE NAV
   ============================================================ */
function toggleMobileNav() {
  hamburger.classList.toggle('open');
  mobileNav.classList.toggle('open');
  document.body.style.overflow = mobileNav.classList.contains('open') ? 'hidden' : '';
}

/* ============================================================
   FETCH & RENDER PRODUCTS
   ============================================================ */
async function loadProducts() {
  const grid = document.getElementById('menu-grid');

  // Loading state
  grid.innerHTML = `
    <div style="grid-column:1/-1; text-align:center; padding:60px 0; color:var(--text-muted)">
      <i class="fas fa-spinner fa-spin" style="font-size:32px; margin-bottom:16px; display:block"></i>
      Loading menu...
    </div>
  `;

  try {
    const res = await fetch('products.json');
    if (!res.ok) throw new Error('Failed to load products');
    const products = await res.json();

    grid.innerHTML = '';

    products.forEach((product, index) => {
      const card = document.createElement('div');
      card.className = 'menu-card';
      card.style.animationDelay = `${index * 0.08}s`;

      card.innerHTML = `
        <div class="menu-card-img-wrap">
          <img class="menu-card-img" src="${product.image}" alt="${product.name}" loading="lazy">
          ${product.tag ? `<span class="menu-card-tag">${product.tag}</span>` : ''}
        </div>
        <div class="menu-card-body">
          <h3 class="menu-card-name">${product.name}</h3>
          <span class="menu-card-price">${product.price}</span>
        </div>
        <div class="menu-card-footer">
          <button class="add-to-cart-btn" data-id="${product.id}">
            <i class="fas fa-shopping-bag"></i>
            Add to Cart
          </button>
        </div>
      `;

      // Add to cart button
      card.querySelector('.add-to-cart-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        addToCart(product);
      });

      grid.appendChild(card);
    });

    // Fade-in cards
    const cards = grid.querySelectorAll('.menu-card');
    cards.forEach((card, i) => {
      card.style.opacity = '0';
      card.style.transform = 'translateY(24px)';
      setTimeout(() => {
        card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
        card.style.opacity = '1';
        card.style.transform = 'translateY(0)';
      }, 80 * i);
    });

  } catch (err) {
    console.error(err);
    grid.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:60px 0; color:var(--text-muted)">
        <i class="fas fa-exclamation-circle" style="font-size:32px; margin-bottom:16px; display:block; color:var(--accent-deep)"></i>
        <p>Couldn't load menu items. Please try again later.</p>
      </div>
    `;
  }
}

/* ============================================================
   SWIPER.JS INITIALIZATION
   ============================================================ */
function initSwiper() {
  if (typeof Swiper === 'undefined') {
    console.warn('Swiper not loaded');
    return;
  }

  new Swiper('.reviews-swiper', {
    slidesPerView: 1,
    spaceBetween: 28,
    loop: true,
    autoplay: {
      delay: 4500,
      disableOnInteraction: false,
    },
    pagination: {
      el: '.swiper-pagination',
      clickable: true,
    },
    navigation: {
      nextEl: '.swiper-next',
      prevEl: '.swiper-prev',
    },
    breakpoints: {
      640: { slidesPerView: 1 },
      768: { slidesPerView: 2 },
      1024: { slidesPerView: 3 },
    },
  });
}

/* ============================================================
   HEADER SCROLL EFFECT
   ============================================================ */
function initScrollEffects() {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }, { passive: true });
}

/* ============================================================
   NEWSLETTER FORM
   ============================================================ */
function initNewsletter() {
  const form = document.getElementById('newsletter-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input[type="email"]');
    if (input.value) {
      showToast('Subscribed! Welcome to the family 🎉', 'fa-heart');
      input.value = '';
    }
  });
}

/* ============================================================
   SMOOTH SCROLL FOR NAV LINKS
   ============================================================ */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      // Close mobile nav if open
      if (mobileNav.classList.contains('open')) toggleMobileNav();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

/* ============================================================
   INTERSECTION OBSERVER FOR REVEAL ANIMATIONS
   ============================================================ */
function initRevealAnimations() {
  const style = document.createElement('style');
  style.textContent = `
    .reveal { opacity: 0; transform: translateY(32px); transition: opacity 0.6s ease, transform 0.6s ease; }
    .reveal.visible { opacity: 1; transform: translateY(0); }
  `;
  document.head.appendChild(style);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.service-card, .review-card, .app-banner-inner, .newsletter-inner')
    .forEach(el => {
      el.classList.add('reveal');
      observer.observe(el);
    });
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Cache DOM
  cartSidebar       = document.getElementById('cart-sidebar');
  cartOverlay       = document.getElementById('cart-overlay');
  cartBadge         = document.getElementById('cart-badge');
  cartItemsContainer = document.getElementById('cart-items');
  cartTotalEl       = document.getElementById('cart-total');
  hamburger         = document.getElementById('hamburger');
  mobileNav         = document.getElementById('mobile-nav');
  header            = document.querySelector('header');

  // Cart toggle
  document.getElementById('cart-toggle-btn')
    .addEventListener('click', openCart);
  document.getElementById('cart-close-btn')
    .addEventListener('click', closeCart);
  cartOverlay
    .addEventListener('click', closeCart);

  // Checkout button is wired in initCheckoutModal()

  // Mobile nav
  hamburger.addEventListener('click', toggleMobileNav);

  // Init badge state
  cartBadge.style.display = 'none';

  // Initial cart render (empty state)
  renderCart();

  // Load products from JSON
  loadProducts();

  // Scroll effects
  initScrollEffects();

  // Newsletter
  initNewsletter();

  // Smooth scroll
  initSmoothScroll();

  // Reveal animations
  initRevealAnimations();

  // Init Swiper (may need brief delay for CDN)
  setTimeout(initSwiper, 100);

  // Init modals
  initSignInModal();
  initCheckoutModal();
});

/* ============================================================
   SIGN IN MODAL
   ============================================================ */
function initSignInModal() {
  const overlay    = document.getElementById('signin-overlay');
  const openBtn    = document.getElementById('signin-open-btn');
  const closeBtn   = document.getElementById('signin-close-btn');
  const signinForm = document.getElementById('signin-form');
  const signupForm = document.getElementById('signup-form');
  const toSignup   = document.getElementById('switch-to-signup');
  const toSignin   = document.getElementById('switch-to-signin');
  const togglePw   = document.getElementById('toggle-pw');
  const pwInput    = document.getElementById('signin-password');
  const brand      = overlay.querySelector('.modal-brand p');

  function openModal() {
    overlay.classList.add('open');
    overlay.removeAttribute('aria-hidden');
    document.body.style.overflow = 'hidden';
    setTimeout(() => document.getElementById('signin-email').focus(), 300);
  }
  function closeModal() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    // Reset to sign-in view
    signinForm.style.display = '';
    signupForm.style.display = 'none';
    brand.textContent = 'Welcome back! Sign in to continue.';
    clearErrors(signinForm);
    clearErrors(signupForm);
  }

  openBtn .addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  overlay .addEventListener('click', e => { if (e.target === overlay) closeModal(); });

  // Toggle sign in / sign up views
  toSignup.addEventListener('click', e => {
    e.preventDefault();
    signinForm.style.display = 'none';
    signupForm.style.display = '';
    brand.textContent = 'Create your free account.';
    clearErrors(signupForm);
  });
  toSignin.addEventListener('click', e => {
    e.preventDefault();
    signupForm.style.display = 'none';
    signinForm.style.display = '';
    brand.textContent = 'Welcome back! Sign in to continue.';
    clearErrors(signinForm);
  });

  // Show/hide password
  togglePw.addEventListener('click', () => {
    const isText = pwInput.type === 'text';
    pwInput.type = isText ? 'password' : 'text';
    togglePw.querySelector('i').className = isText ? 'fas fa-eye' : 'fas fa-eye-slash';
  });

  // Sign In form submit
  signinForm.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('signin-email');
    const pw    = pwInput;
    let valid   = true;

    clearErrors(signinForm);

    if (!email.value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
      showFieldError('email-error', 'Please enter a valid email address.');
      email.classList.add('error'); valid = false;
    }
    if (!pw.value || pw.value.length < 6) {
      showFieldError('pw-error', 'Password must be at least 6 characters.');
      pw.classList.add('error'); valid = false;
    }
    if (!valid) return;

    // Simulate login success
    const btn = signinForm.querySelector('.modal-submit');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
    btn.disabled = true;

    setTimeout(() => {
      closeModal();
      openBtn.textContent = '👋 ' + email.value.split('@')[0];
      openBtn.disabled = true;
      showToast('Welcome back! You\'re signed in.', 'fa-check-circle');
      btn.innerHTML = 'Sign In <i class="fas fa-arrow-right"></i>';
      btn.disabled = false;
    }, 1200);
  });

  // Sign Up form submit
  signupForm.addEventListener('submit', e => {
    e.preventDefault();
    const name  = document.getElementById('signup-name');
    const email = document.getElementById('signup-email');
    const pw    = document.getElementById('signup-password');
    let valid   = true;

    clearErrors(signupForm);

    if (!name.value.trim()) {
      showFieldError('name-error', 'Please enter your name.'); name.classList.add('error'); valid = false;
    }
    if (!email.value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
      showFieldError('signup-email-error', 'Please enter a valid email.'); email.classList.add('error'); valid = false;
    }
    if (!pw.value || pw.value.length < 6) {
      showFieldError('signup-pw-error', 'Password must be at least 6 characters.'); pw.classList.add('error'); valid = false;
    }
    if (!valid) return;

    const btn = signupForm.querySelector('.modal-submit');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';
    btn.disabled = true;

    setTimeout(() => {
      closeModal();
      openBtn.textContent = '👋 ' + name.value.trim().split(' ')[0];
      openBtn.disabled = true;
      showToast('Account created! Welcome to Foodie.', 'fa-check-circle');
      btn.innerHTML = 'Create Account <i class="fas fa-arrow-right"></i>';
      btn.disabled = false;
    }, 1200);
  });
}

/* ============================================================
   CHECKOUT MODAL
   ============================================================ */
function initCheckoutModal() {
  const overlay       = document.getElementById('checkout-overlay');
  const closeBtn      = document.getElementById('checkout-modal-close');
  const deliveryForm  = document.getElementById('delivery-form');
  const paymentForm   = document.getElementById('payment-form');
  const doneBtn       = document.getElementById('done-btn');
  const cardTypesBtns = document.querySelectorAll('.card-type-btn');
  const cardFields    = document.getElementById('card-fields');
  const altMsg        = document.getElementById('alt-payment-msg');

  // Card number auto-format
  const cardNumInput = document.getElementById('co-cardnum');
  cardNumInput.addEventListener('input', () => {
    let v = cardNumInput.value.replace(/\D/g, '').substring(0, 16);
    cardNumInput.value = v.replace(/(.{4})/g, '$1 ').trim();
  });

  // Expiry auto-format
  const expiryInput = document.getElementById('co-expiry');
  expiryInput.addEventListener('input', () => {
    let v = expiryInput.value.replace(/\D/g, '').substring(0, 4);
    if (v.length >= 3) v = v.substring(0,2) + ' / ' + v.substring(2);
    expiryInput.value = v;
  });

  // CVV digits only
  document.getElementById('co-cvv').addEventListener('input', function() {
    this.value = this.value.replace(/\D/g, '');
  });

  // Card type toggle
  cardTypesBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      cardTypesBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (btn.dataset.type === 'card') {
        cardFields.style.display = '';
        altMsg.style.display = 'none';
      } else {
        cardFields.style.display = 'none';
        altMsg.style.display = '';
      }
    });
  });

  function openCheckout() {
    if (cart.length === 0) {
      showToast('Your cart is empty!', 'fa-info-circle');
      return;
    }
    // Populate order summary
    populateOrderSummary();
    // Reset to step 1
    goToStep(1);
    overlay.classList.add('open');
    overlay.removeAttribute('aria-hidden');
    document.body.style.overflow = 'hidden';
    // Close cart sidebar
    closeCart();
  }

  function closeCheckout() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function goToStep(n) {
    [1,2,3].forEach(i => {
      document.getElementById(`step-${i}`).style.display = i === n ? '' : 'none';
    });
    // Update step indicators
    document.querySelectorAll('.checkout-steps .step').forEach(s => {
      const sn = parseInt(s.dataset.step);
      s.classList.remove('active', 'completed');
      if (sn === n)  s.classList.add('active');
      if (sn < n)    s.classList.add('completed');
    });
    // Scroll modal to top
    overlay.querySelector('.modal').scrollTop = 0;
  }

  function populateOrderSummary() {
    const container = document.getElementById('checkout-summary-items');
    container.innerHTML = '';
    cart.forEach(item => {
      const row = document.createElement('div');
      row.className = 'order-summary-row';
      row.innerHTML = `
        <span>${item.name} × ${item.quantity}</span>
        <span>$${(item.priceNum * item.quantity).toFixed(2)}</span>
      `;
      container.appendChild(row);
    });
    document.getElementById('checkout-summary-total').textContent =
      '$' + cart.reduce((s,i) => s + i.priceNum * i.quantity, 0).toFixed(2);
  }

  // Wire checkout button in cart sidebar
  document.getElementById('checkout-btn').addEventListener('click', openCheckout);

  closeBtn.addEventListener('click', closeCheckout);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeCheckout(); });

  // Step 1 → Step 2
  deliveryForm.addEventListener('submit', e => {
    e.preventDefault();
    const required = deliveryForm.querySelectorAll('[required]');
    let valid = true;
    required.forEach(f => {
      f.classList.remove('error');
      if (!f.value.trim()) { f.classList.add('error'); valid = false; }
    });
    if (!valid) {
      showToast('Please fill in all required fields.', 'fa-exclamation-circle');
      return;
    }
    goToStep(2);
    populateOrderSummary();
  });

  // Step 2 → Step 3 (place order)
  paymentForm.addEventListener('submit', e => {
    e.preventDefault();
    const activeType = document.querySelector('.card-type-btn.active').dataset.type;

    if (activeType === 'card') {
      const required = cardFields.querySelectorAll('[required]');
      let valid = true;
      required.forEach(f => {
        f.classList.remove('error');
        if (!f.value.trim()) { f.classList.add('error'); valid = false; }
      });
      if (!valid) {
        showToast('Please fill in all payment details.', 'fa-exclamation-circle');
        return;
      }
    }

    const btn = paymentForm.querySelector('.modal-submit');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    btn.disabled = true;

    setTimeout(() => {
      // Generate random order number
      document.getElementById('order-number').textContent =
        Math.floor(100000 + Math.random() * 900000);

      goToStep(3);

      // Clear cart
      cart = [];
      renderCart();
      updateBadge();

      btn.innerHTML = 'Place Order <i class="fas fa-check"></i>';
      btn.disabled = false;
    }, 1800);
  });

  // Done button — close and scroll to menu
  doneBtn.addEventListener('click', () => {
    closeCheckout();
    document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
  });
}

/* ---- Helper: show field error ---- */
function showFieldError(elId, msg) {
  const el = document.getElementById(elId);
  if (el) el.textContent = msg;
}

/* ---- Helper: clear all errors inside a form ---- */
function clearErrors(form) {
  form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
  form.querySelectorAll('.field-error').forEach(el => el.textContent = '');
}

/* ---- Attach modal inits — called from the main DOMContentLoaded above ---- */
