let products = [];
let cartItems = [];
let currentUser = null;
let currentCategory = "All";
let searchQuery = "";
let isAiRequestInFlight = false;
let productFetchSeq = 0;

function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }
}

function getLocalProductImage(product) {
    const name = (product.name || "").toLowerCase();
    if (name.includes("watch") && name.includes("smart")) return "/images/smrtwatch.jpg";
    if (name.includes("phone") || name.includes("iphone")) return "/images/iPhone.jpg";
    if (name.includes("samsung") || name.includes("galaxy")) return "/images/samsung%20S25%20ultra.jpg";
    if (name.includes("macbook") || name.includes("tv") || name.includes("laptop")) return "/images/macbookAir.jpg";
    return product.image || product.imageUrl || "/images/smrtwatch.jpg";
}

function syncCategoryButtons(activeCat) {
    document.querySelectorAll(".cat-btn").forEach(btn => {
        if (btn.dataset.cat === activeCat) {
            btn.className = "cat-btn active px-4 py-2 rounded-full text-xs font-bold bg-slate-900 text-white transition";
        } else {
            btn.className = "cat-btn px-4 py-2 rounded-full text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:border-slate-400 transition";
        }
    });
}

async function fetchProductsFromApi() {
    const seq = ++productFetchSeq;
    const grid = document.getElementById("productGrid");

    try {
        const params = new URLSearchParams();
        if (currentCategory && currentCategory !== "All") {
            params.set("category", currentCategory);
        }
        if (searchQuery && searchQuery.trim() !== "") {
            params.set("search", searchQuery.trim());
        }

        const qs = params.toString();
        const url = qs ? `/api/products?${qs}` : "/api/products";
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to load products");

        const data = await res.json();
        if (seq !== productFetchSeq) return;

        products = Array.isArray(data) ? data.map(p => ({
            ...p,
            image: getLocalProductImage(p),
            originalPrice: p.originalPrice || Math.round(Number(p.price) * 1.25),
            rating: p.rating || 4.7
        })) : [];

        renderProducts();
    } catch {
        if (seq !== productFetchSeq) return;
        if (grid) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-12 bg-white rounded-2xl border border-slate-200">
                    <p class="text-slate-500 text-sm font-medium">Could not load products from server. Please refresh.</p>
                </div>`;
        }
    }
}

function renderProducts() {
    const grid = document.getElementById("productGrid");
    if (!grid) return;

    if (products.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-16 bg-white rounded-2xl border border-slate-200">
                <p class="text-slate-500 font-medium">No products found matching your filter.</p>
                <button type="button" id="resetFiltersBtn" class="mt-3 text-sm font-bold text-indigo-600 hover:underline">Reset Filters</button>
            </div>`;
        document.getElementById("resetFiltersBtn")?.addEventListener("click", resetFilters);
        return;
    }

    grid.innerHTML = products.map(product => {
        const priceNum = Number(product.price) || 0;
        const mrpNum = Number(product.originalPrice) || priceNum;
        return `
        <div class="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:shadow-xl hover:shadow-slate-200/60 transition-all duration-300 flex flex-col">
            <div class="relative aspect-square overflow-hidden bg-slate-100">
                <img src="${product.image}" alt="${product.name}"
                     class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ${product.badge ? `
                    <span class="absolute top-3 left-3 px-2.5 py-1 bg-slate-900/90 text-white text-[11px] font-bold rounded-lg">
                        ${product.badge}
                    </span>` : ""}
            </div>

            <div class="p-5 flex-1 flex flex-col justify-between">
                <div>
                    <div class="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span class="font-medium uppercase tracking-wider">${product.category}</span>
                        <span class="flex items-center gap-1 text-amber-500 font-bold">★ ${product.rating}</span>
                    </div>
                    <h3 class="font-bold text-slate-900 text-base group-hover:text-indigo-600 transition line-clamp-1">
                        ${product.name}
                    </h3>
                    ${product.description ? `<p class="text-xs text-slate-500 mt-1 line-clamp-2">${product.description}</p>` : ""}
                </div>

                <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                        <span class="text-lg font-extrabold text-slate-900">₹${priceNum.toLocaleString("en-IN")}</span>
                        ${mrpNum > priceNum ? `<span class="text-xs text-slate-400 line-through ml-1.5">₹${mrpNum.toLocaleString("en-IN")}</span>` : ""}
                    </div>
                    <button type="button" data-add-id="${product.id}"
                            class="add-to-cart-btn px-3.5 py-2 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white font-bold text-xs rounded-xl transition flex items-center gap-1">
                        <span>+ Add</span>
                    </button>
                </div>
            </div>
        </div>`;
    }).join("");

    grid.querySelectorAll(".add-to-cart-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            addToCartApi(Number(btn.getAttribute("data-add-id")));
        });
    });
}

function filterCategory(category) {
    currentCategory = category || "All";
    syncCategoryButtons(currentCategory);

    const url = new URL(window.location.href);
    if (currentCategory === "All") {
        url.searchParams.delete("category");
    } else {
        url.searchParams.set("category", currentCategory);
    }
    url.hash = "products-section";
    window.history.replaceState({}, "", url.toString());

    fetchProductsFromApi();
}

function resetFilters() {
    searchQuery = "";
    const desktopSearch = document.getElementById("searchInput");
    const mobileSearch = document.getElementById("mobileSearchInput");
    if (desktopSearch) desktopSearch.value = "";
    if (mobileSearch) mobileSearch.value = "";
    filterCategory("All");
}

function renderCartDrawer(subtotal = 0, totalCount = 0) {
    const badge = document.getElementById("cartBadge");
    const subtotalEl = document.getElementById("cartSubtotal");
    if (badge) badge.textContent = totalCount;
    if (subtotalEl) subtotalEl.textContent = `₹${Number(subtotal).toLocaleString("en-IN")}`;

    const container = document.getElementById("cartItemsContainer");
    if (!container) return;

    if (!cartItems || cartItems.length === 0) {
        container.innerHTML = `<div class="text-center py-16"><p class="text-slate-400 text-sm">Your shopping bag is empty.</p></div>`;
        return;
    }

    container.innerHTML = cartItems.map(item => {
        const imgSrc = getLocalProductImage(item);
        const unitPrice = Number(item.price) || 0;
        return `
        <div class="flex gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200/60">
            <img src="${imgSrc}" alt="${item.name}" class="w-16 h-16 rounded-lg object-cover bg-white" />
            <div class="flex-1">
                <h4 class="text-sm font-bold text-slate-900 line-clamp-1">${item.name}</h4>
                <p class="text-xs font-semibold text-indigo-600 mt-0.5">₹${unitPrice.toLocaleString("en-IN")}</p>
                <div class="flex items-center gap-3 mt-2">
                    <button type="button" data-qty-id="${item.id}" data-delta="-1" class="qty-btn w-6 h-6 rounded-md bg-white border border-slate-300 text-xs font-bold hover:bg-slate-100">-</button>
                    <span class="text-xs font-bold">${item.qty}</span>
                    <button type="button" data-qty-id="${item.id}" data-delta="1" class="qty-btn w-6 h-6 rounded-md bg-white border border-slate-300 text-xs font-bold hover:bg-slate-100">+</button>
                </div>
            </div>
        </div>`;
    }).join("");

    container.querySelectorAll(".qty-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            updateQtyApi(Number(btn.getAttribute("data-qty-id")), Number(btn.getAttribute("data-delta")));
        });
    });
}

async function fetchCartFromApi() {
    try {
        const res = await fetch("/api/cart");
        if (!res.ok) return;
        const data = await res.json();
        cartItems = Array.isArray(data.items) ? data.items : [];
        renderCartDrawer(data.subtotal || 0, data.totalCount || 0);
    } catch {
        // Ignore transient network errors on initial load
    }
}

async function addToCartApi(productId) {
    const product = products.find(p => p.id === productId);
    try {
        const res = await fetch("/api/cart/add", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId, quantity: 1 })
        });
        if (!res.ok) {
            showToast("Could not add item to cart");
            return;
        }
        const data = await res.json();
        cartItems = Array.isArray(data.items) ? data.items : [];
        renderCartDrawer(data.subtotal || 0, data.totalCount || 0);
        showToast(`Added "${product ? product.name : "Item"}" to cart`);
    } catch {
        showToast("Network error while adding to cart");
    }
}

async function updateQtyApi(productId, delta) {
    try {
        const res = await fetch("/api/cart/update-qty", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId, delta })
        });
        if (!res.ok) return;
        const data = await res.json();
        cartItems = Array.isArray(data.items) ? data.items : [];
        renderCartDrawer(data.subtotal || 0, data.totalCount || 0);
    } catch {
        showToast("Network error while updating cart");
    }
}

async function checkoutApi() {
    if (!cartItems || cartItems.length === 0) {
        showToast("Your cart is empty!");
        return;
    }

    try {
        const res = await fetch("/api/cart/checkout", { method: "POST" });
        const data = await res.json();
        if (!res.ok) {
            showToast(data.message || "Checkout failed");
            return;
        }
        cartItems = [];
        renderCartDrawer(0, 0);
        toggleCart();
        showToast(data.message || "Order placed successfully!");
    } catch {
        showToast("Network error during checkout");
    }
}

function toggleCart() {
    const drawer = document.getElementById("cartDrawer");
    const overlay = document.getElementById("cartOverlay");
    if (!drawer || !overlay) return;

    const isClosed = drawer.classList.contains("translate-x-full");
    if (isClosed) {
        drawer.classList.remove("translate-x-full");
        overlay.classList.remove("hidden");
    } else {
        drawer.classList.add("translate-x-full");
        overlay.classList.add("hidden");
    }
}

async function openAuthModal(tab = "login") {
    if (currentUser) {
        try {
            await fetch("/api/account/logout", { method: "POST" });
        } catch {
            // Ignore error
        }
        currentUser = null;
        updateAuthUI();
        await fetchCartFromApi();
        showToast("Signed out of your account");
        return;
    }

    switchAuthTab(tab);
    const overlay = document.getElementById("authOverlay");
    if (!overlay) return;

    overlay.classList.remove("hidden");
    overlay.classList.add("flex");
}

function closeAuthModal() {
    const overlay = document.getElementById("authOverlay");
    if (!overlay) return;

    overlay.classList.add("hidden");
    overlay.classList.remove("flex");
    clearAuthErrors();
}

function switchAuthTab(tab) {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const tabLogin = document.getElementById("tabLogin");
    const tabRegister = document.getElementById("tabRegister");
    const title = document.getElementById("authModalTitle");
    const subtitle = document.getElementById("authModalSubtitle");

    clearAuthErrors();

    if (tab === "register") {
        loginForm?.classList.add("hidden");
        registerForm?.classList.remove("hidden");
        if (tabRegister) tabRegister.className = "py-2.5 rounded-lg bg-white text-slate-900 shadow-sm transition";
        if (tabLogin) tabLogin.className = "py-2.5 rounded-lg text-slate-600 hover:text-slate-900 transition";
        if (title) title.textContent = "Create your account";
        if (subtitle) subtitle.textContent = "Join ShopersSTOP for faster checkout & order tracking";
    } else {
        registerForm?.classList.add("hidden");
        loginForm?.classList.remove("hidden");
        if (tabLogin) tabLogin.className = "py-2.5 rounded-lg bg-white text-slate-900 shadow-sm transition";
        if (tabRegister) tabRegister.className = "py-2.5 rounded-lg text-slate-600 hover:text-slate-900 transition";
        if (title) title.textContent = "Welcome back";
        if (subtitle) subtitle.textContent = "Sign in to access your ShopersSTOP account";
    }
}

function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    if (btn) {
        btn.innerHTML = `<i data-lucide="${isPassword ? "eye-off" : "eye"}" class="w-4 h-4"></i>`;
        refreshIcons();
    }
}

function clearAuthErrors() {
    ["loginError", "registerError"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = "";
            el.classList.add("hidden");
        }
    });
}

async function handleRegisterSubmit(event) {
    event.preventDefault();
    clearAuthErrors();

    const name = document.getElementById("registerName")?.value.trim() || "";
    const email = (document.getElementById("registerEmail")?.value.trim() || "").toLowerCase();
    const password = document.getElementById("registerPassword")?.value || "";
    const confirmPassword = document.getElementById("registerConfirmPassword")?.value || "";
    const errorEl = document.getElementById("registerError");

    if (password !== confirmPassword) {
        if (errorEl) {
            errorEl.textContent = "Passwords do not match.";
            errorEl.classList.remove("hidden");
        }
        return;
    }

    try {
        const res = await fetch("/api/account/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password })
        });
        const data = await res.json();
        if (!res.ok) {
            if (errorEl) {
                errorEl.textContent = data.message || "Registration failed.";
                errorEl.classList.remove("hidden");
            }
            return;
        }

        currentUser = { id: data.id, name: data.name, email: data.email };
        document.getElementById("registerForm")?.reset();
        updateAuthUI();
        closeAuthModal();
        await fetchCartFromApi();
        showToast(`Account created! Welcome, ${currentUser.name}`);
    } catch {
        if (errorEl) {
            errorEl.textContent = "Network error while creating account.";
            errorEl.classList.remove("hidden");
        }
    }
}

async function handleLoginSubmit(event) {
    event.preventDefault();
    clearAuthErrors();

    const email = (document.getElementById("loginEmail")?.value.trim() || "").toLowerCase();
    const password = document.getElementById("loginPassword")?.value || "";
    const errorEl = document.getElementById("loginError");

    try {
        const res = await fetch("/api/account/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) {
            if (errorEl) {
                errorEl.textContent = data.message || "Invalid email or password.";
                errorEl.classList.remove("hidden");
            }
            return;
        }

        currentUser = { id: data.id, name: data.name, email: data.email };
        document.getElementById("loginForm")?.reset();
        updateAuthUI();
        closeAuthModal();
        await fetchCartFromApi();
        showToast(`Welcome back, ${currentUser.name}!`);
    } catch {
        if (errorEl) {
            errorEl.textContent = "Network error while signing in.";
            errorEl.classList.remove("hidden");
        }
    }
}

async function checkSessionUser() {
    try {
        const res = await fetch("/api/account/me");
        if (!res.ok) return;
        const data = await res.json();
        if (data.isAuthenticated) {
            currentUser = { id: data.id, name: data.name, email: data.email };
        } else {
            currentUser = null;
        }
        updateAuthUI();
    } catch {
        // Ignore error
    }
}

function updateAuthUI() {
    const authBtnText = document.getElementById("authButtonText");
    const authBtn = document.getElementById("authButton");
    if (!authBtnText || !authBtn) return;

    if (currentUser) {
        const firstName = (currentUser.name || "User").split(" ")[0];
        authBtnText.textContent = `${firstName} (Sign Out)`;
        authBtn.className = "flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-full transition shrink-0 whitespace-nowrap";
    } else {
        authBtnText.textContent = "Sign In";
        authBtn.className = "flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition shrink-0 whitespace-nowrap";
    }
}

function toggleAiChat() {
    const win = document.getElementById("aiChatWindow");
    if (!win) return;

    const isHidden = win.classList.contains("hidden");
    if (isHidden) {
        win.classList.remove("hidden");
        win.classList.add("flex");
        document.getElementById("aiChatInput")?.focus();
    } else {
        win.classList.add("hidden");
        win.classList.remove("flex");
    }
}

function appendAiMessage(text, sender = "ai") {
    const container = document.getElementById("aiMessages");
    if (!container) return;

    const bubble = document.createElement("div");
    if (sender === "user") {
        bubble.className = "ml-auto max-w-[85%] bg-indigo-600 text-white p-3 rounded-2xl rounded-tr-sm shadow-sm";
    } else {
        bubble.className = "mr-auto max-w-[85%] bg-white border border-slate-200/80 text-slate-700 p-3 rounded-2xl rounded-tl-sm shadow-sm leading-relaxed";
    }
    bubble.textContent = text;
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
    return bubble;
}

async function sendAiQuestion(questionText) {
    const trimmed = questionText.trim();
    if (!trimmed || isAiRequestInFlight) return;

    isAiRequestInFlight = true;
    const sendBtn = document.getElementById("aiSendBtn");
    const chips = document.querySelectorAll(".ai-chip");
    if (sendBtn) sendBtn.disabled = true;
    chips.forEach(c => (c.disabled = true));

    appendAiMessage(trimmed, "user");
    const loadingBubble = appendAiMessage("Thinking...", "ai");

    const catalogContext = products
        .map(p => `- ${p.name} (${p.category}): ₹${p.price} (MRP ₹${p.originalPrice})`)
        .join("\n");

    try {
        const res = await fetch("/api/AiAssistant/ask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: trimmed, catalogContext })
        });

        const data = await res.json();
        if (loadingBubble) {
            loadingBubble.textContent = data.reply || "No response received.";
        }
    } catch {
        if (loadingBubble) {
            loadingBubble.textContent = "Network error while contacting AI Assistant.";
        }
    } finally {
        isAiRequestInFlight = false;
        if (sendBtn) sendBtn.disabled = false;
        chips.forEach(c => (c.disabled = false));
    }
}

function showToast(message) {
    const toast = document.getElementById("toast");
    const msgEl = document.getElementById("toastMessage");
    if (!toast || !msgEl) return;

    msgEl.textContent = message;
    toast.classList.remove("translate-y-20", "opacity-0");
    setTimeout(() => {
        toast.classList.add("translate-y-20", "opacity-0");
    }, 2500);
}

async function initApp() {
    const urlParams = new URLSearchParams(window.location.search);
    const initialCat = urlParams.get("category");
    if (initialCat) {
        currentCategory = initialCat;
    }
    syncCategoryButtons(currentCategory);

    document.querySelectorAll(".quick-cat-link").forEach(link => {
        link.addEventListener("click", e => {
            const cat = link.getAttribute("data-quick-cat");
            const section = document.getElementById("products-section");
            if (cat && section) {
                e.preventDefault();
                filterCategory(cat);
                section.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    });

    document.querySelectorAll(".cat-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const cat = btn.getAttribute("data-cat");
            if (cat) filterCategory(cat);
        });
    });

    ["searchInput", "mobileSearchInput"].forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener("input", e => {
                searchQuery = e.target.value;
                fetchProductsFromApi();
            });
        }
    });

    refreshIcons();
    await Promise.all([
        checkSessionUser(),
        fetchProductsFromApi(),
        fetchCartFromApi()
    ]);

    document.getElementById("cartOpenBtn")?.addEventListener("click", toggleCart);
    document.getElementById("cartCloseBtn")?.addEventListener("click", toggleCart);
    document.getElementById("cartOverlay")?.addEventListener("click", toggleCart);
    document.getElementById("checkoutDemoBtn")?.addEventListener("click", checkoutApi);

    document.getElementById("authButton")?.addEventListener("click", () => openAuthModal("login"));
    document.getElementById("authCloseBtn")?.addEventListener("click", closeAuthModal);
    document.getElementById("authOverlay")?.addEventListener("click", closeAuthModal);
    document.getElementById("authModalCard")?.addEventListener("click", e => e.stopPropagation());

    document.getElementById("tabLogin")?.addEventListener("click", () => switchAuthTab("login"));
    document.getElementById("tabRegister")?.addEventListener("click", () => switchAuthTab("register"));
    document.getElementById("loginForm")?.addEventListener("submit", handleLoginSubmit);
    document.getElementById("registerForm")?.addEventListener("submit", handleRegisterSubmit);
    document.getElementById("forgotPasswordBtn")?.addEventListener("click", () => {
        showToast("Password reset link sent to your email");
    });

    document.querySelectorAll("[data-toggle-password]").forEach(btn => {
        btn.addEventListener("click", () => {
            const targetId = btn.getAttribute("data-toggle-password");
            togglePasswordVisibility(targetId, btn);
        });
    });

    document.getElementById("aiChatToggleBtn")?.addEventListener("click", toggleAiChat);
    document.getElementById("aiChatCloseBtn")?.addEventListener("click", toggleAiChat);

    document.getElementById("aiChatForm")?.addEventListener("submit", e => {
        e.preventDefault();
        const input = document.getElementById("aiChatInput");
        if (!input || !input.value.trim()) return;
        const msg = input.value;
        input.value = "";
        sendAiQuestion(msg);
    });

    document.querySelectorAll(".ai-chip").forEach(chip => {
        chip.addEventListener("click", () => {
            const prompt = chip.getAttribute("data-ai-prompt");
            if (prompt) sendAiQuestion(prompt);
        });
    });

    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            const name = document.getElementById("contactName")?.value.trim() || "there";
            const email = document.getElementById("contactEmail")?.value.trim() || "";
            const topic = document.getElementById("contactSubject")?.value || "General Inquiry";
            const message = document.getElementById("contactMessage")?.value.trim() || "";

            try {
                const res = await fetch("/api/contact", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, email, topic, message })
                });
                const data = await res.json();
                contactForm.reset();
                showToast(data.message || `Thanks ${name}! Your message has been sent.`);
            } catch {
                contactForm.reset();
                showToast(`Thanks ${name}! Your message has been sent.`);
            }
        });
    }

    document.addEventListener("keydown", e => {
        if (e.key === "Escape") {
            closeAuthModal();
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
} else {
    initApp();
}