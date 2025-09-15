// -------------------- Logout --------------------
document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  localStorage.removeItem("userEmail");
  token = null;
  userId = null;
  userEmail = null;
  showSection("auth-section");
  document.getElementById("logoutBtn").classList.add("hidden");
});
const API_BASE = "https://xeno-backend-2cp5.onrender.com/api";
let token = localStorage.getItem("token") || null;
let userId = localStorage.getItem("userId") || null;
let userEmail = localStorage.getItem("userEmail") || null;
let userRole = null;

// Utility to toggle sections
function showSection(section) {
  document.getElementById("auth-section").classList.add("hidden");
  document.getElementById("products-section").classList.add("hidden");
  document.getElementById("cart-section").classList.add("hidden");
  document.getElementById("orders-section")?.classList.add("hidden");
  document.getElementById("admin-panel")?.classList.add("hidden");
  document.getElementById(section).classList.remove("hidden");
  // Show logout button if logged in
  if (token && userId) {
    document.getElementById("logoutBtn").classList.remove("hidden");
  } else {
    document.getElementById("logoutBtn").classList.add("hidden");
  }
}

// -------------------- Signup --------------------
document.getElementById("signupForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("signupEmail").value;
  const password = document.getElementById("signupPassword").value;
  const role = document.getElementById("signupRole").value;
  // Name is not used in backend, ignore

  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, role })
  });
  const data = await res.json();

  if (res.ok) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("userId", data.user.id);
    localStorage.setItem("userEmail", data.user.email);
    token = data.token;
    userId = data.user.id;
    userEmail = data.user.email;
    userRole = data.user.role;
    if (userRole === "admin") {
      showAdminPanel();
    } else {
      fetchProducts();
      showSection("products-section");
    }
    alert("Signup successful!");
  } else {
    alert(data.error || "Signup failed");
  }
});

// -------------------- Login --------------------
document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();

  if (res.ok) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("userId", data.user.id);
    localStorage.setItem("userEmail", data.user.email);
    token = data.token;
    userId = data.user.id;
    userEmail = data.user.email;
    userRole = data.user.role;
    if (userRole === "admin") {
      showAdminPanel();
    } else {
      fetchProducts();
      showSection("products-section");
    }
    alert("Login successful!");
  } else {
    alert(data.error || "Login failed");
  }
});

// -------------------- Fetch Products --------------------
async function fetchProducts() {
  const res = await fetch(`${API_BASE}/products`);
  const products = await res.json();
  const container = document.getElementById("products");
  container.innerHTML = "";
  products.forEach(p => {
    const div = document.createElement("div");
    div.className = "product";
    div.innerHTML = `
      <img src="${p.image_url || 'https://via.placeholder.com/400x300?text=No+Image'}" alt="${p.name}" style="width:100%;height:150px;object-fit:cover;border-radius:4px;">
      <h3>${p.name}</h3>
      <p>${p.description || ''}</p>
      <p>Price: $${p.price}</p>
      <p>Stock: ${p.stock_quantity}</p>
      <button onclick="addToCart(${p.id})">Add to Cart</button>
    `;
    container.appendChild(div);
  });
}

// -------------------- Add to Cart --------------------
async function addToCart(productId) {
  if (!token || !userId) {
    alert("Please login first");
    return;
  }
  const res = await fetch(`${API_BASE}/cart`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ user_id: userId, product_id: productId, quantity: 1 })
  });

  const data = await res.json();
  if (res.ok) {
    alert("Added to cart!");
  } else {
    alert(data.error || "Failed to add to cart");
  }
}

// -------------------- Fetch Cart --------------------
async function fetchCart() {
  if (!token || !userId) {
    alert("Please login first");
    return;
  }
  showSection("cart-section");
  const res = await fetch(`${API_BASE}/cart/${userId}`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  const cart = await res.json();
  const container = document.getElementById("cart");
  container.innerHTML = "";
  let total = 0;
  cart.forEach(item => {
    total += item.price * item.quantity;
    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <img src="${item.image_url || 'https://via.placeholder.com/400x300?text=No+Image'}" alt="${item.name}" style="width:100%;height:80px;object-fit:cover;border-radius:4px;">
      <p><b>${item.name}</b></p>
      <p>Price: $${item.price}</p>
      <p>Quantity: <input type='number' min='1' value='${item.quantity}' style='width:50px' onchange='updateCartItem(${item.id}, this.value)'></p>
      <p>Subtotal: $${(item.price * item.quantity).toFixed(2)}</p>
      <button onclick='removeCartItem(${item.id})'>Remove</button>
    `;
    container.appendChild(div);
  });
  if (cart.length > 0) {
    const totalDiv = document.createElement("div");
    totalDiv.innerHTML = `<b>Total: $${total.toFixed(2)}</b>`;
    container.appendChild(totalDiv);
  }
}

// Update cart item quantity
async function updateCartItem(cartId, quantity) {
  if (!token) return;
  if (quantity < 1) { alert("Quantity must be at least 1"); return; }
  const res = await fetch(`${API_BASE}/cart/${cartId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ quantity: Number(quantity) })
  });
  const data = await res.json();
  if (res.ok) {
    fetchCart();
  } else {
    alert(data.error || "Failed to update cart");
  }
}

// Remove cart item
async function removeCartItem(cartId) {
  if (!token) return;
  const res = await fetch(`${API_BASE}/cart/${cartId}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data = await res.json();
  if (res.ok) {
    fetchCart();
  } else {
    alert(data.error || "Failed to remove item");
  }
}

// -------------------- Place Order --------------------
async function placeOrder() {
  if (!token || !userId) {
    alert("Please login first");
    return;
  }
  const res = await fetch(`${API_BASE}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ user_id: userId })
  });

  const data = await res.json();
  if (res.ok) {
    alert("Order placed successfully!");
    fetchCart();
    fetchOrders();
  } else {
    alert(data.error || "Failed to place order");
  }
}

// -------------------- Fetch Orders --------------------
async function fetchOrders() {
  if (!token || !userId) {
    alert("Please login first");
    return;
  }
  showSection("orders-section");
  const res = await fetch(`${API_BASE}/orders/user/${userId}`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  const orders = await res.json();
  const container = document.getElementById("orders");
  container.innerHTML = "";
  if (!orders.length) {
    container.innerHTML = "<p>No orders yet.</p>";
    return;
  }
  orders.forEach(order => {
    const div = document.createElement("div");
    div.className = "order-item";
    div.innerHTML = `
      <b>Order #${order.id}</b> | Total: $${order.total_amount} | Status: ${order.status}<br>
      <small>${new Date(order.created_at).toLocaleString()}</small>
      <ul style='margin:8px 0;'>
        ${(order.items||[]).map(i => `<li>${i.product_name} x${i.quantity} ($${i.price})</li>`).join('')}
      </ul>
    `;
    container.appendChild(div);
  });
}

// Auto-show products or admin panel if already logged in
if (token && userId) {
  // Try to get user role from backend
  fetch(`${API_BASE}/users/${userId}`, {
    headers: { "Authorization": `Bearer ${token}` }
  })
    .then(res => res.json())
    .then(user => {
      userRole = user.role;
      if (userRole === "admin") {
        showAdminPanel();
      } else {
        fetchProducts();
        showSection("products-section");
      }
    })
    .catch(() => {
      fetchProducts();
      showSection("products-section");
    });
}

// -------------------- Admin Panel Logic --------------------
function showAdminPanel() {
  showSection("admin-panel");
  fetchAdminProducts();
}

// Fetch all products for admin panel
async function fetchAdminProducts() {
  const res = await fetch(`${API_BASE}/products`);
  const products = await res.json();
  const container = document.getElementById("adminProducts");
  container.innerHTML = "";
  products.forEach(p => {
    const div = document.createElement("div");
    div.className = "product";
    div.innerHTML = `
      <img src="${p.image_url || 'https://via.placeholder.com/400x300?text=No+Image'}" alt="${p.name}" style="width:100%;height:100px;object-fit:cover;border-radius:4px;">
      <h3>${p.name}</h3>
      <p>${p.description || ''}</p>
      <p>Price: $${p.price}</p>
      <p>Stock: ${p.stock_quantity}</p>
      <button onclick="editProduct(${p.id})">Edit</button>
      <button onclick="deleteProduct(${p.id})">Delete</button>
    `;
    container.appendChild(div);
  });
}

// Add product
document.getElementById("addProductForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("productName").value;
  const description = document.getElementById("productDesc").value;
  const price = document.getElementById("productPrice").value;
  const stock_quantity = document.getElementById("productStock").value;
  const image_url = document.getElementById("productImage").value;
  const res = await fetch(`${API_BASE}/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify({ name, description, price, stock_quantity, image_url })
  });
  if (res.ok) {
    alert("Product added");
    fetchAdminProducts();
    e.target.reset();
  } else {
    const data = await res.json();
    alert(data.error || "Failed to add product");
  }
});

// Edit product (simple prompt-based)
window.editProduct = async function(id) {
  const res = await fetch(`${API_BASE}/products/${id}`);
  const p = await res.json();
  const name = prompt("Edit name", p.name);
  if (name === null) return;
  const description = prompt("Edit description", p.description);
  if (description === null) return;
  const price = prompt("Edit price", p.price);
  if (price === null) return;
  const stock_quantity = prompt("Edit stock quantity", p.stock_quantity);
  if (stock_quantity === null) return;
  const image_url = prompt("Edit image URL", p.image_url);
  if (image_url === null) return;
  const updateRes = await fetch(`${API_BASE}/products/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify({ name, description, price, stock_quantity, image_url })
  });
  if (updateRes.ok) {
    alert("Product updated");
    fetchAdminProducts();
  } else {
    const data = await updateRes.json();
    alert(data.error || "Failed to update product");
  }
}

// Delete product
window.deleteProduct = async function(id) {
  if (!confirm("Are you sure you want to delete this product?")) return;
  const res = await fetch(`${API_BASE}/products/${id}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (res.ok) {
    alert("Product deleted");
    fetchAdminProducts();
  } else {
    const data = await res.json();
    alert(data.error || "Failed to delete product");
  }
}

// Add navigation for orders
window.fetchCart = fetchCart;
window.addToCart = addToCart;
window.updateCartItem = updateCartItem;
window.removeCartItem = removeCartItem;
window.fetchOrders = fetchOrders;
