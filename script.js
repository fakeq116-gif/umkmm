// Ganti dengan nomor WhatsApp UMKM (gunakan kode negara 62 tanpa tanda +)
const WHATSAPP_NUMBER = "6283898926816";

// Data Produk UMKM
const products = [
    {
        id: 1,
        name: "Keripik Pisang Cokelat",
        category: "makanan",
        price: 18000,
        desc: "Keripik pisang renyah dengan balutan cokelat lumer tebal, isi 200gr."
    },
    {
        id: 2,
        name: "Sambal Bawang Merah",
        category: "sambal",
        price: 25000,
        desc: "Sambal rumahan pedas gurih dengan irisan bawang merah segar, botol 150gr."
    },
    {
        id: 3,
        name: "Kopi Susu Aren Botol",
        category: "minuman",
        price: 15000,
        desc: "Perpaduan espresso arabika lokal, susu segar, dan gula aren asli 250ml."
    },
    {
        id: 4,
        name: "Keripik Singkong Balado",
        category: "makanan",
        price: 16000,
        desc: "Singkong pilihan diiris tipis dan dibumbui balado manis pedas, isi 200gr."
    },
    {
        id: 5,
        name: "Sambal Cumi Asin",
        category: "sambal",
        price: 32000,
        desc: "Potongan cumi asin melimpah dimasak dengan cabai rawit pilihan, botol 150gr."
    },
    {
        id: 6,
        name: "Wedang Jahe Rempah",
        category: "minuman",
        price: 20000,
        desc: "Minuman jahe merah instan dengan serai dan kayu manis, 1 pack isi 5 sachet."
    }
];

let cart = [];
let activeCategory = "semua";
let searchQuery = "";

// Format Rupiah
const formatRupiah = (amount) => {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0
    }).format(amount);
};

// Elemen DOM
const productGrid = document.getElementById("productGrid");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const cartCount = document.getElementById("cartCount");
const cartItemsContainer = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const openCartBtn = document.getElementById("openCartBtn");
const closeCartBtn = document.getElementById("closeCartBtn");
const checkoutForm = document.getElementById("checkoutForm");
const toastEl = document.getElementById("toast");
const paymentSelect = document.getElementById("paymentMethod");
const qrisBox = document.getElementById("qrisBox");
const qrisCanvas = document.getElementById("qrisCanvas");
const qrisAmount = document.getElementById("qrisAmount");
const saveQrisBtn = document.getElementById("saveQrisBtn");

// Tampilkan Notifikasi Singkat
let toastTimeout;
function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toastEl.hidden = true;
    }, 2200);
}

// Render Daftar Produk
function renderProducts() {
    const filtered = products.filter((item) => {
        const matchCategory = activeCategory === "semua" || item.category === activeCategory;
        const matchSearch =
            item.name.toLowerCase().includes(searchQuery) ||
            item.desc.toLowerCase().includes(searchQuery);
        return matchCategory && matchSearch;
    });

    productGrid.innerHTML = "";

    if (filtered.length === 0) {
        emptyState.hidden = false;
        return;
    }

    emptyState.hidden = true;

    filtered.forEach((product) => {
        const card = document.createElement("article");
        card.className = "product-card";
        card.innerHTML = `
            <div class="product-thumb">${product.category}</div>
            <div class="product-body">
                <span class="product-category">${product.category}</span>
                <h3 class="product-title">${product.name}</h3>
                <p class="product-desc">${product.desc}</p>
                <div class="product-footer">
                    <span class="product-price">${formatRupiah(product.price)}</span>
                    <button class="btn btn-primary" data-add="${product.id}">+ Tambah</button>
                </div>
            </div>
        `;
        productGrid.appendChild(card);
    });
}

// Tampilkan QRIS sesuai total belanja
function renderQris(total) {
    const show = paymentSelect.value === "QRIS" && total > 0;
    qrisBox.hidden = !show;
    if (!show) return;
    drawQris(qrisCanvas, buildDynamicQris(total));
    qrisAmount.textContent = formatRupiah(total);
}

paymentSelect.addEventListener("change", () => {
    renderCart();
    if (!qrisBox.hidden) qrisBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

saveQrisBtn.addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = qrisCanvas.toDataURL("image/png");
    link.download = "qris-nusantara-rasa.png";
    link.click();
});

// Render Keranjang
function renderCart() {
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    cartCount.textContent = totalQty;
    cartTotal.textContent = formatRupiah(totalPrice);
    renderQris(totalPrice);

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `<p class="empty-cart">Keranjang masih kosong.</p>`;
        return;
    }

    cartItemsContainer.innerHTML = cart
        .map(
            (item) => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <span>${formatRupiah(item.price)} x ${item.qty}</span>
                </div>
                <div class="qty-controls">
                    <button class="qty-btn" data-dec="${item.id}" aria-label="Kurangi">-</button>
                    <span>${item.qty}</span>
                    <button class="qty-btn" data-inc="${item.id}" aria-label="Tambah">+</button>
                </div>
            </div>
        `
        )
        .join("");
}

// Tambah ke Keranjang
function addToCart(productId) {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const existing = cart.find((item) => item.id === productId);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ ...product, qty: 1 });
    }

    renderCart();
    showToast(`${product.name} ditambahkan ke keranjang`);
}

// Ubah Jumlah Item
function updateQty(productId, delta) {
    const item = cart.find((i) => i.id === productId);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
        cart = cart.filter((i) => i.id !== productId);
    }
    renderCart();
}

// Buka / Tutup Drawer Keranjang
function openCart() {
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    cartOverlay.hidden = false;
}

function closeCart() {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    cartOverlay.hidden = true;
}

// Event Listeners
productGrid.addEventListener("click", (e) => {
    const addId = e.target.getAttribute("data-add");
    if (addId) {
        addToCart(Number(addId));
    }
});

cartItemsContainer.addEventListener("click", (e) => {
    const incId = e.target.getAttribute("data-inc");
    const decId = e.target.getAttribute("data-dec");
    if (incId) updateQty(Number(incId), 1);
    if (decId) updateQty(Number(decId), -1);
});

searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderProducts();
});

filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        filterButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeCategory = btn.getAttribute("data-category");
        renderProducts();
    });
});

openCartBtn.addEventListener("click", openCart);
closeCartBtn.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

// Checkout ke WhatsApp
checkoutForm.addEventListener("submit", (e) => {
    e.preventDefault();

    if (cart.length === 0) {
        showToast("Tambahkan produk ke keranjang terlebih dahulu.");
        return;
    }

    const name = document.getElementById("customerName").value.trim();
    const address = document.getElementById("customerAddress").value.trim();
    const payment = document.getElementById("paymentMethod").value;

    const itemLines = cart
        .map((item) => `- ${item.name} (${item.qty}x) = ${formatRupiah(item.price * item.qty)}`)
        .join("\n");

    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    const message = [
        `Halo, saya ingin memesan produk:`,
        ``,
        itemLines,
        ``,
        `Total: ${formatRupiah(total)}`,
        `Nama: ${name}`,
        `Alamat: ${address}`,
        `Pembayaran: ${payment}`,
        ...(payment === "QRIS" ? ["Bukti bayar QRIS saya kirim menyusul."] : [])
    ].join("\n");

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
});

// Inisialisasi Awal
renderProducts();
renderCart();
