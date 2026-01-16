// Global state
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let products = [];
let blogPosts = [];
let currentPage = 1;
const postsPerPage = 4;
let currentProduct = null;
let selectedRating = 0;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initAuth();
    loadProducts();
    loadBlogPosts();
    initCart();
    initCheckout();
    initAdminPanel();
    initContactForm();
    initNewsletter();
    initProductSearch();
    initUserProfile();
    updateCartCount();
    updateUserMenu();
});

// Navigation
function initNavigation() {
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('navMenu');

    hamburger.addEventListener('click', () => {
        navMenu.classList.toggle('active');
    });

    document.querySelectorAll('.nav-menu a').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
        });
    });

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

// Authentication System
function initAuth() {
    const authModal = document.getElementById('authModal');
    const loginLink = document.getElementById('loginLink');
    const closeAuth = document.getElementById('closeAuth');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const showRegister = document.getElementById('showRegister');
    const showLogin = document.getElementById('showLogin');

    loginLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (currentUser) {
            openProfileModal();
        } else {
            authModal.classList.add('active');
        }
    });

    closeAuth.addEventListener('click', () => {
        authModal.classList.remove('active');
    });

    authModal.addEventListener('click', (e) => {
        if (e.target === authModal) {
            authModal.classList.remove('active');
        }
    });

    showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        document.getElementById('authModalTitle').innerHTML = '<i class="fas fa-user-plus"></i> Registro';
    });

    showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        registerForm.style.display = 'none';
        loginForm.style.display = 'block';
        document.getElementById('authModalTitle').innerHTML = '<i class="fas fa-user-circle"></i> Iniciar Sesión';
    });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleLogin();
    });

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleRegister();
    });
}

async function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch('tables/users?limit=1000');
        const data = await response.json();
        const user = data.data.find(u => u.email === email);

        if (user && user.password === btoa(password)) {
            currentUser = {
                id: user.id,
                name: user.name,
                email: user.email,
                registered_date: user.registered_date,
                purchases: user.purchases || []
            };
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            document.getElementById('authModal').classList.remove('active');
            updateUserMenu();
            showNotification('¡Bienvenido de nuevo!', 'success');
            document.getElementById('loginForm').reset();
        } else {
            showNotification('Email o contraseña incorrectos', 'error');
        }
    } catch (error) {
        console.error('Error during login:', error);
        showNotification('Error al iniciar sesión', 'error');
    }
}

async function handleRegister() {
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerPasswordConfirm').value;

    if (password !== confirmPassword) {
        showNotification('Las contraseñas no coinciden', 'error');
        return;
    }

    try {
        // Check if email already exists
        const response = await fetch('tables/users?limit=1000');
        const data = await response.json();
        const existingUser = data.data.find(u => u.email === email);

        if (existingUser) {
            showNotification('Este email ya está registrado', 'error');
            return;
        }

        // Create new user
        const userData = {
            name: name,
            email: email,
            password: btoa(password), // Simple encoding (in production use proper hashing)
            registered_date: new Date().toISOString(),
            purchases: [],
            downloads: []
        };

        const createResponse = await fetch('tables/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        if (createResponse.ok) {
            const newUser = await createResponse.json();
            currentUser = {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                registered_date: newUser.registered_date,
                purchases: []
            };
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            document.getElementById('authModal').classList.remove('active');
            updateUserMenu();
            showNotification('¡Cuenta creada exitosamente!', 'success');
            document.getElementById('registerForm').reset();
        }
    } catch (error) {
        console.error('Error during registration:', error);
        showNotification('Error al crear la cuenta', 'error');
    }
}

function updateUserMenu() {
    const userMenuContainer = document.getElementById('userMenuContainer');
    const loginLink = document.getElementById('loginLink');

    if (currentUser) {
        loginLink.innerHTML = `<i class="fas fa-user-circle"></i> ${currentUser.name}`;
    } else {
        loginLink.innerHTML = '<i class="fas fa-user"></i> Iniciar Sesión';
    }
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    updateUserMenu();
    document.getElementById('profileModal').classList.remove('active');
    showNotification('Sesión cerrada correctamente', 'success');
}

// User Profile
function initUserProfile() {
    const profileModal = document.getElementById('profileModal');
    const closeProfile = document.getElementById('closeProfile');
    const logoutBtn = document.getElementById('logoutBtn');
    const profileTabs = document.querySelectorAll('.profile-tab');

    closeProfile.addEventListener('click', () => {
        profileModal.classList.remove('active');
    });

    profileModal.addEventListener('click', (e) => {
        if (e.target === profileModal) {
            profileModal.classList.remove('active');
        }
    });

    logoutBtn.addEventListener('click', handleLogout);

    profileTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            
            profileTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            document.querySelectorAll('.profile-tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(`${tabName}Tab`).classList.add('active');

            if (tabName === 'orders') {
                loadUserOrders();
            } else if (tabName === 'downloads') {
                loadUserDownloads();
            }
        });
    });
}

async function openProfileModal() {
    if (!currentUser) {
        showNotification('Debes iniciar sesión primero', 'warning');
        return;
    }

    document.getElementById('profileName').textContent = currentUser.name;
    document.getElementById('profileEmail').textContent = currentUser.email;
    document.getElementById('profileDate').textContent = new Date(currentUser.registered_date).toLocaleDateString('es-ES');

    document.getElementById('profileModal').classList.add('active');
    loadUserOrders();
}

async function loadUserOrders() {
    if (!currentUser) return;

    try {
        const response = await fetch('tables/orders?limit=1000&sort=-order_date');
        const data = await response.json();
        const userOrders = data.data.filter(order => order.customer_email === currentUser.email);

        const ordersList = document.getElementById('userOrdersList');

        if (userOrders.length === 0) {
            ordersList.innerHTML = '<div class="empty-state"><i class="fas fa-shopping-bag"></i><p>No has realizado ningún pedido</p></div>';
            return;
        }

        ordersList.innerHTML = userOrders.map(order => `
            <div class="order-item">
                <h5>${order.order_number}</h5>
                <p><strong>Fecha:</strong> ${new Date(order.order_date).toLocaleDateString('es-ES')}</p>
                <p><strong>Total:</strong> €${order.total.toFixed(2)}</p>
                <p><strong>Estado:</strong> <span style="color: var(--success-color)">${order.status}</span></p>
                <p><strong>Productos:</strong></p>
                <ul>
                    ${order.items.map(item => `<li>${item.name}</li>`).join('')}
                </ul>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading user orders:', error);
    }
}

async function loadUserDownloads() {
    if (!currentUser) return;

    try {
        const response = await fetch('tables/orders?limit=1000');
        const data = await response.json();
        const userOrders = data.data.filter(order => 
            order.customer_email === currentUser.email && 
            order.status === 'completed'
        );

        const downloadsList = document.getElementById('userDownloadsList');

        if (userOrders.length === 0) {
            downloadsList.innerHTML = '<div class="empty-state"><i class="fas fa-download"></i><p>No tienes productos disponibles para descarga</p></div>';
            return;
        }

        // Get all purchased products
        const purchasedProducts = [];
        userOrders.forEach(order => {
            order.items.forEach(item => {
                if (!purchasedProducts.find(p => p.id === item.id)) {
                    purchasedProducts.push(item);
                }
            });
        });

        // Get full product details
        const productsResponse = await fetch('tables/products?limit=1000');
        const productsData = await productsResponse.json();

        downloadsList.innerHTML = purchasedProducts.map(item => {
            const product = productsData.data.find(p => p.id === item.id);
            return `
                <div class="download-item">
                    <div>
                        <h4>${item.name}</h4>
                        <p>Comprado el ${new Date(userOrders.find(o => o.items.find(i => i.id === item.id)).order_date).toLocaleDateString('es-ES')}</p>
                    </div>
                    <button class="btn-download" onclick="downloadProduct('${item.id}', '${product?.file_url || ''}')">
                        <i class="fas fa-download"></i> Descargar
                    </button>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading downloads:', error);
    }
}

async function downloadProduct(productId, fileUrl) {
    if (!currentUser) {
        showNotification('Debes iniciar sesión para descargar', 'warning');
        return;
    }

    try {
        // Record download
        const downloadData = {
            product_id: productId,
            user_id: currentUser.id,
            download_date: new Date().toISOString(),
            file_url: fileUrl
        };

        await fetch('tables/downloads', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(downloadData)
        });

        showNotification('Descarga iniciada correctamente', 'success');
        
        // In a real application, this would trigger actual file download
        // For demo purposes, we show a notification
        setTimeout(() => {
            showNotification('En producción, el archivo se descargaría automáticamente', 'info');
        }, 1000);
    } catch (error) {
        console.error('Error recording download:', error);
    }
}

// Product Search and Filters
function initProductSearch() {
    const searchInput = document.getElementById('searchInput');
    const priceRange = document.getElementById('priceRange');
    const priceValue = document.getElementById('priceValue');

    searchInput.addEventListener('input', filterProducts);
    priceRange.addEventListener('input', (e) => {
        priceValue.textContent = `€${e.target.value}`;
        filterProducts();
    });
}

function filterProducts() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const maxPrice = parseFloat(document.getElementById('priceRange').value);
    const activeFilter = document.querySelector('.filter-btn.active').dataset.filter;

    let filtered = products;

    // Apply type filter
    if (activeFilter !== 'todos') {
        filtered = filtered.filter(p => p.type === activeFilter);
    }

    // Apply search filter
    if (searchTerm) {
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(searchTerm) || 
            p.description.toLowerCase().includes(searchTerm)
        );
    }

    // Apply price filter
    filtered = filtered.filter(p => p.price <= maxPrice);

    displayProducts(filtered);
}

// Load Products
async function loadProducts() {
    try {
        const response = await fetch('tables/products?limit=100');
        const data = await response.json();
        products = data.data;
        displayProducts(products);
        setupProductFilters();
    } catch (error) {
        console.error('Error loading products:', error);
        document.getElementById('productsGrid').innerHTML = `
            <div class="loading">
                <p>Error al cargar productos. Por favor, intenta de nuevo más tarde.</p>
            </div>
        `;
    }
}

function displayProducts(productsToShow) {
    const grid = document.getElementById('productsGrid');
    
    if (productsToShow.length === 0) {
        grid.innerHTML = '<div class="loading"><p>No se encontraron productos.</p></div>';
        return;
    }

    grid.innerHTML = productsToShow.map(product => {
        const stars = generateStars(product.rating || 0);
        return `
            <div class="product-card" data-type="${product.type}" onclick="openProductDetail('${product.id}')">
                <img src="${product.image}" alt="${product.name}" class="product-image">
                <div class="product-body">
                    <span class="product-type">${product.type === 'libro' ? '📚 Libro' : '📊 Análisis Técnico'}</span>
                    <h3 class="product-name">${product.name}</h3>
                    <div class="product-rating">
                        <div class="stars">${stars}</div>
                        <span>(${product.review_count || 0} reseñas)</span>
                    </div>
                    <p class="product-description">${product.description}</p>
                    <div class="product-footer">
                        <span class="product-price">€${product.price.toFixed(2)}</span>
                        <button class="btn-add-cart" onclick="event.stopPropagation(); addToCart('${product.id}')">
                            <i class="fas fa-cart-plus"></i> Añadir
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function generateStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            stars += '<i class="fas fa-star"></i>';
        } else if (i - 0.5 <= rating) {
            stars += '<i class="fas fa-star-half-alt"></i>';
        } else {
            stars += '<i class="far fa-star"></i>';
        }
    }
    return stars;
}

function setupProductFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            filterProducts();
        });
    });
}

// Product Detail Modal
async function openProductDetail(productId) {
    currentProduct = products.find(p => p.id === productId);
    if (!currentProduct) return;

    const modal = document.getElementById('productModal');
    
    document.getElementById('productDetailTitle').textContent = currentProduct.name;
    document.getElementById('productDetailImage').src = currentProduct.image;
    document.getElementById('productDetailImage').alt = currentProduct.name;
    document.getElementById('productDetailType').textContent = currentProduct.type === 'libro' ? '📚 Libro' : '📊 Análisis Técnico';
    document.getElementById('productDetailStars').innerHTML = generateStars(currentProduct.rating || 0);
    document.getElementById('productDetailRating').textContent = `${(currentProduct.rating || 0).toFixed(1)}/5 (${currentProduct.review_count || 0} reseñas)`;
    document.getElementById('productDetailDescription').textContent = currentProduct.description;
    document.getElementById('productDetailPrice').textContent = `€${currentProduct.price.toFixed(2)}`;
    
    document.getElementById('productDetailAddCart').onclick = () => {
        addToCart(productId);
    };

    document.getElementById('closeProduct').onclick = () => {
        modal.classList.remove('active');
    };

    modal.onclick = (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    };

    await loadProductReviews(productId);
    setupReviewForm(productId);
    modal.classList.add('active');
}

async function loadProductReviews(productId) {
    try {
        const response = await fetch('tables/reviews?limit=1000');
        const data = await response.json();
        const productReviews = data.data.filter(r => r.product_id === productId);

        const reviewsContainer = document.getElementById('productReviews');

        if (productReviews.length === 0) {
            reviewsContainer.innerHTML = '<p class="empty-state">Aún no hay reseñas para este producto. ¡Sé el primero en opinar!</p>';
            return;
        }

        reviewsContainer.innerHTML = productReviews.map(review => `
            <div class="review-item">
                <div class="review-header">
                    <div>
                        <div class="review-author">${review.user_name}</div>
                        <div class="review-stars">${generateStars(review.rating)}</div>
                    </div>
                    <div class="review-date">${new Date(review.review_date).toLocaleDateString('es-ES')}</div>
                </div>
                <div class="review-comment">${review.comment}</div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading reviews:', error);
    }
}

function setupReviewForm(productId) {
    const reviewForm = document.getElementById('reviewForm');
    const starRating = document.querySelectorAll('.star-rating i');
    const reviewRatingInput = document.getElementById('reviewRating');
    const addReviewSection = document.getElementById('addReviewSection');

    if (!currentUser) {
        addReviewSection.style.display = 'none';
    } else {
        addReviewSection.style.display = 'block';
    }

    starRating.forEach(star => {
        star.addEventListener('click', () => {
            selectedRating = parseInt(star.dataset.rating);
            reviewRatingInput.value = selectedRating;
            
            starRating.forEach(s => {
                if (parseInt(s.dataset.rating) <= selectedRating) {
                    s.classList.remove('far');
                    s.classList.add('fas', 'active');
                } else {
                    s.classList.remove('fas', 'active');
                    s.classList.add('far');
                }
            });
        });

        star.addEventListener('mouseenter', () => {
            const hoverRating = parseInt(star.dataset.rating);
            starRating.forEach(s => {
                if (parseInt(s.dataset.rating) <= hoverRating) {
                    s.classList.remove('far');
                    s.classList.add('fas');
                } else {
                    s.classList.remove('fas');
                    s.classList.add('far');
                }
            });
        });
    });

    document.querySelector('.star-rating').addEventListener('mouseleave', () => {
        starRating.forEach(s => {
            if (parseInt(s.dataset.rating) <= selectedRating) {
                s.classList.remove('far');
                s.classList.add('fas', 'active');
            } else {
                s.classList.remove('fas', 'active');
                s.classList.add('far');
            }
        });
    });

    reviewForm.onsubmit = async (e) => {
        e.preventDefault();
        await submitReview(productId);
    };
}

async function submitReview(productId) {
    if (!currentUser) {
        showNotification('Debes iniciar sesión para escribir una reseña', 'warning');
        return;
    }

    const rating = parseInt(document.getElementById('reviewRating').value);
    const comment = document.getElementById('reviewComment').value;

    if (!rating) {
        showNotification('Por favor selecciona una calificación', 'warning');
        return;
    }

    try {
        const reviewData = {
            product_id: productId,
            user_id: currentUser.id,
            user_name: currentUser.name,
            rating: rating,
            comment: comment,
            review_date: new Date().toISOString()
        };

        const response = await fetch('tables/reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(reviewData)
        });

        if (response.ok) {
            showNotification('¡Reseña publicada exitosamente!', 'success');
            document.getElementById('reviewForm').reset();
            selectedRating = 0;
            document.querySelectorAll('.star-rating i').forEach(s => {
                s.classList.remove('fas', 'active');
                s.classList.add('far');
            });
            
            await updateProductRating(productId);
            await loadProductReviews(productId);
            await loadProducts();
        }
    } catch (error) {
        console.error('Error submitting review:', error);
        showNotification('Error al publicar la reseña', 'error');
    }
}

async function updateProductRating(productId) {
    try {
        const reviewsResponse = await fetch('tables/reviews?limit=1000');
        const reviewsData = await reviewsResponse.json();
        const productReviews = reviewsData.data.filter(r => r.product_id === productId);

        if (productReviews.length === 0) return;

        const avgRating = productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length;

        await fetch(`tables/products/${productId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                rating: parseFloat(avgRating.toFixed(1)),
                review_count: productReviews.length
            })
        });
    } catch (error) {
        console.error('Error updating product rating:', error);
    }
}

// Cart functionality
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existingItem = cart.find(item => item.id === productId);
    if (existingItem) {
        showNotification('Este producto ya está en el carrito', 'warning');
        return;
    }

    cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image
    });

    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    showNotification('Producto añadido al carrito', 'success');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    displayCartItems();
}

function updateCartCount() {
    const cartCount = document.getElementById('cartCount');
    cartCount.textContent = cart.length;
}

function displayCartItems() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');

    if (cart.length === 0) {
        cartItems.innerHTML = '<div class="cart-empty"><p>El carrito está vacío</p></div>';
        cartTotal.textContent = '€0.00';
        return;
    }

    const total = cart.reduce((sum, item) => sum + item.price, 0);

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" class="cart-item-image">
            <div class="cart-item-details">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">€${item.price.toFixed(2)}</div>
            </div>
            <button class="cart-item-remove" onclick="removeFromCart('${item.id}')">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');

    cartTotal.textContent = `€${total.toFixed(2)}`;
}

function initCart() {
    const cartIcon = document.getElementById('cartIcon');
    const cartModal = document.getElementById('cartModal');
    const closeCart = document.getElementById('closeCart');
    const closeCartBtn = document.getElementById('closeCartBtn');
    const checkoutBtn = document.getElementById('checkoutBtn');

    cartIcon.addEventListener('click', (e) => {
        e.preventDefault();
        displayCartItems();
        cartModal.classList.add('active');
    });

    closeCart.addEventListener('click', () => {
        cartModal.classList.remove('active');
    });

    closeCartBtn.addEventListener('click', () => {
        cartModal.classList.remove('active');
    });

    checkoutBtn.addEventListener('click', () => {
        if (cart.length === 0) {
            showNotification('El carrito está vacío', 'warning');
            return;
        }
        cartModal.classList.remove('active');
        openCheckoutModal();
    });

    cartModal.addEventListener('click', (e) => {
        if (e.target === cartModal) {
            cartModal.classList.remove('active');
        }
    });
}

// Checkout functionality
function openCheckoutModal() {
    const checkoutModal = document.getElementById('checkoutModal');
    const checkoutItems = document.getElementById('checkoutItems');
    const checkoutTotal = document.getElementById('checkoutTotal');

    const total = cart.reduce((sum, item) => sum + item.price, 0);

    if (currentUser) {
        document.getElementById('fullName').value = currentUser.name;
        document.getElementById('email').value = currentUser.email;
    }

    checkoutItems.innerHTML = cart.map(item => `
        <div class="checkout-item">
            <span>${item.name}</span>
            <span>€${item.price.toFixed(2)}</span>
        </div>
    `).join('');

    checkoutTotal.textContent = `€${total.toFixed(2)}`;
    checkoutModal.classList.add('active');
}

function initCheckout() {
    const checkoutModal = document.getElementById('checkoutModal');
    const closeCheckout = document.getElementById('closeCheckout');
    const checkoutForm = document.getElementById('checkoutForm');
    const paymentMethods = document.querySelectorAll('input[name="paymentMethod"]');
    const cardPaymentForm = document.getElementById('cardPaymentForm');

    closeCheckout.addEventListener('click', () => {
        checkoutModal.classList.remove('active');
    });

    checkoutModal.addEventListener('click', (e) => {
        if (e.target === checkoutModal) {
            checkoutModal.classList.remove('active');
        }
    });

    paymentMethods.forEach(method => {
        method.addEventListener('change', (e) => {
            if (e.target.value === 'card') {
                cardPaymentForm.style.display = 'block';
            } else {
                cardPaymentForm.style.display = 'none';
            }
        });
    });

    const cardNumberInput = document.getElementById('cardNumber');
    if (cardNumberInput) {
        cardNumberInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\s/g, '');
            let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
            e.target.value = formattedValue;
        });
    }

    const expiryDateInput = document.getElementById('expiryDate');
    if (expiryDateInput) {
        expiryDateInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = value.slice(0, 2) + '/' + value.slice(2, 4);
            }
            e.target.value = value;
        });
    }

    checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await processOrder();
    });
}

async function processOrder() {
    const orderNumber = 'ORD-' + Date.now();
    const total = cart.reduce((sum, item) => sum + item.price, 0);

    const orderData = {
        order_number: orderNumber,
        customer_name: document.getElementById('fullName').value,
        customer_email: document.getElementById('email').value,
        address: document.getElementById('address').value,
        city: document.getElementById('city').value,
        postal_code: document.getElementById('postalCode').value,
        payment_method: document.querySelector('input[name="paymentMethod"]:checked').value,
        items: cart,
        total: total,
        status: 'completed',
        order_date: new Date().toISOString()
    };

    try {
        const response = await fetch('tables/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });

        if (response.ok) {
            if (currentUser) {
                const purchases = currentUser.purchases || [];
                cart.forEach(item => {
                    if (!purchases.includes(item.id)) {
                        purchases.push(item.id);
                    }
                });
                currentUser.purchases = purchases;
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
            }

            cart = [];
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartCount();

            document.getElementById('checkoutModal').classList.remove('active');
            showSuccessModal(orderNumber);
        } else {
            showNotification('Error al procesar el pedido', 'error');
        }
    } catch (error) {
        console.error('Error processing order:', error);
        showNotification('Error al procesar el pedido', 'error');
    }
}

function showSuccessModal(orderNumber) {
    const successModal = document.getElementById('successModal');
    document.getElementById('orderNumber').textContent = orderNumber;
    successModal.classList.add('active');

    document.getElementById('closeSuccess').addEventListener('click', () => {
        successModal.classList.remove('active');
    });

    successModal.addEventListener('click', (e) => {
        if (e.target === successModal) {
            successModal.classList.remove('active');
        }
    });
}

// Blog functionality
async function loadBlogPosts() {
    try {
        const response = await fetch('tables/blog?limit=100&sort=-published_date');
        const data = await response.json();
        blogPosts = data.data;
        displayBlogPosts();
    } catch (error) {
        console.error('Error loading blog posts:', error);
        document.getElementById('blogGrid').innerHTML = `
            <div class="loading">
                <p>Error al cargar artículos. Por favor, intenta de nuevo más tarde.</p>
            </div>
        `;
    }
}

function displayBlogPosts() {
    const grid = document.getElementById('blogGrid');
    
    if (blogPosts.length === 0) {
        grid.innerHTML = '<div class="loading"><p>No hay artículos disponibles.</p></div>';
        return;
    }

    const startIndex = (currentPage - 1) * postsPerPage;
    const endIndex = startIndex + postsPerPage;
    const postsToShow = blogPosts.slice(startIndex, endIndex);

    grid.innerHTML = postsToShow.map(post => `
        <div class="blog-card">
            <img src="${post.image}" alt="${post.title}" class="blog-image">
            <div class="blog-body">
                <div class="blog-meta">
                    <span><i class="fas fa-user"></i> ${post.author}</span>
                    <span><i class="fas fa-calendar"></i> ${new Date(post.published_date).toLocaleDateString('es-ES')}</span>
                </div>
                <h3 class="blog-title">${post.title}</h3>
                <p class="blog-excerpt">${post.excerpt}</p>
            </div>
        </div>
    `).join('');

    displayBlogPagination();
}

function displayBlogPagination() {
    const pagination = document.getElementById('blogPagination');
    const totalPages = Math.ceil(blogPosts.length / postsPerPage);

    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }

    let paginationHTML = '';
    for (let i = 1; i <= totalPages; i++) {
        paginationHTML += `
            <button class="pagination-btn ${i === currentPage ? 'active' : ''}" 
                    onclick="changePage(${i})">${i}</button>
        `;
    }

    pagination.innerHTML = paginationHTML;
}

function changePage(page) {
    currentPage = page;
    displayBlogPosts();
    document.getElementById('blog').scrollIntoView({ behavior: 'smooth' });
}

// Newsletter
function initNewsletter() {
    const newsletterForm = document.getElementById('newsletterForm');
    
    newsletterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await subscribeToNewsletter();
    });
}

async function subscribeToNewsletter() {
    const email = document.getElementById('newsletterEmail').value;

    try {
        const response = await fetch('tables/newsletter?limit=1000');
        const data = await response.json();
        const existing = data.data.find(sub => sub.email === email);

        if (existing) {
            showNotification('Este email ya está suscrito', 'warning');
            return;
        }

        const subscriptionData = {
            email: email,
            subscribed_date: new Date().toISOString(),
            active: true
        };

        const createResponse = await fetch('tables/newsletter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(subscriptionData)
        });

        if (createResponse.ok) {
            showNotification('¡Suscripción exitosa! Recibirás nuestras actualizaciones.', 'success');
            document.getElementById('newsletterForm').reset();
        }
    } catch (error) {
        console.error('Error subscribing to newsletter:', error);
        showNotification('Error al suscribirse', 'error');
    }
}

// Admin Panel
function initAdminPanel() {
    const adminToggle = document.getElementById('adminToggle');
    const adminContent = document.getElementById('adminContent');
    const adminTabs = document.querySelectorAll('.admin-tab');
    const adminTabContents = document.querySelectorAll('.admin-tab-content');

    adminToggle.addEventListener('click', () => {
        adminContent.classList.toggle('active');
    });

    adminTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            
            adminTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            adminTabContents.forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(`${tabName}Admin`).classList.add('active');

            if (tabName === 'orders') {
                loadOrders();
            } else if (tabName === 'newsletter') {
                loadNewsletterSubscribers();
            }
        });
    });

    document.getElementById('addProductForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const productData = {
            name: document.getElementById('productName').value,
            type: document.getElementById('productType').value,
            description: document.getElementById('productDescription').value,
            price: parseFloat(document.getElementById('productPrice').value),
            image: document.getElementById('productImage').value,
            file_url: document.getElementById('productFileUrl').value,
            available: true,
            rating: 0,
            review_count: 0
        };

        try {
            const response = await fetch('tables/products', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productData)
            });

            if (response.ok) {
                showNotification('Producto agregado exitosamente', 'success');
                e.target.reset();
                loadProducts();
            }
        } catch (error) {
            console.error('Error adding product:', error);
            showNotification('Error al agregar producto', 'error');
        }
    });

    document.getElementById('addBlogForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const blogData = {
            title: document.getElementById('blogTitle').value,
            author: document.getElementById('blogAuthor').value,
            excerpt: document.getElementById('blogExcerpt').value,
            content: document.getElementById('blogContent').value,
            image: document.getElementById('blogImage').value,
            published_date: new Date().toISOString()
        };

        try {
            const response = await fetch('tables/blog', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(blogData)
            });

            if (response.ok) {
                showNotification('Artículo publicado exitosamente', 'success');
                e.target.reset();
                loadBlogPosts();
            }
        } catch (error) {
            console.error('Error adding blog post:', error);
            showNotification('Error al publicar artículo', 'error');
        }
    });
}

async function loadOrders() {
    try {
        const response = await fetch('tables/orders?limit=100&sort=-order_date');
        const data = await response.json();
        displayOrders(data.data);
    } catch (error) {
        console.error('Error loading orders:', error);
        document.getElementById('ordersList').innerHTML = '<p>Error al cargar pedidos</p>';
    }
}

function displayOrders(orders) {
    const ordersList = document.getElementById('ordersList');
    
    if (orders.length === 0) {
        ordersList.innerHTML = '<p>No hay pedidos registrados</p>';
        return;
    }

    ordersList.innerHTML = orders.map(order => `
        <div class="order-item">
            <h5>${order.order_number}</h5>
            <p><strong>Cliente:</strong> ${order.customer_name}</p>
            <p><strong>Email:</strong> ${order.customer_email}</p>
            <p><strong>Total:</strong> €${order.total.toFixed(2)}</p>
            <p><strong>Método:</strong> ${order.payment_method}</p>
            <p><strong>Fecha:</strong> ${new Date(order.order_date).toLocaleDateString('es-ES')}</p>
            <p><strong>Estado:</strong> ${order.status}</p>
            <details>
                <summary>Ver productos</summary>
                <ul>
                    ${order.items.map(item => `<li>${item.name} - €${item.price.toFixed(2)}</li>`).join('')}
                </ul>
            </details>
        </div>
    `).join('');
}

async function loadNewsletterSubscribers() {
    try {
        const response = await fetch('tables/newsletter?limit=1000&sort=-subscribed_date');
        const data = await response.json();
        
        const subscribersList = document.getElementById('subscribersList');
        
        if (data.data.length === 0) {
            subscribersList.innerHTML = '<p>No hay suscriptores registrados</p>';
            return;
        }

        subscribersList.innerHTML = data.data.map(subscriber => `
            <div class="subscriber-item ${!subscriber.active ? 'inactive' : ''}">
                <div>
                    <strong>${subscriber.email}</strong>
                    <br>
                    <small>Suscrito: ${new Date(subscriber.subscribed_date).toLocaleDateString('es-ES')}</small>
                </div>
                <span style="color: ${subscriber.active ? 'var(--success-color)' : 'var(--warning-color)'}">
                    ${subscriber.active ? 'Activo' : 'Inactivo'}
                </span>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading subscribers:', error);
        document.getElementById('subscribersList').innerHTML = '<p>Error al cargar suscriptores</p>';
    }
}

// Contact Form
function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = document.getElementById('contactName').value;
        const email = document.getElementById('contactEmail').value;
        const message = document.getElementById('contactMessage').value;

        showNotification('Mensaje enviado correctamente. Te contactaremos pronto.', 'success');
        contactForm.reset();
    });
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 90px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? '#00b894' : type === 'warning' ? '#fdcb6e' : type === 'error' ? '#e94560' : '#0984e3'};
        color: white;
        border-radius: 5px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 3000;
        animation: slideIn 0.3s;
        max-width: 350px;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100px); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Make functions available globally
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.changePage = changePage;
window.openProductDetail = openProductDetail;
window.downloadProduct = downloadProduct;
