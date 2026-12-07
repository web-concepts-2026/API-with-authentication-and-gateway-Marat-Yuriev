const productsList = document.getElementById("products");

let currentPage = 1;
let totalPages = 1;
let cartCount = 0;

let loginForm = document.getElementById("login-form");
let appBlock = document.getElementById("app");
let loginError = document.getElementById("login-error");
let statusText = document.getElementById("status");

function decodeToken(token) {
  let base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  let bytes = Uint8Array.from(atob(base64), function(char) {
    return char.charCodeAt(0);
  });
  return JSON.parse(new TextDecoder().decode(bytes));
}

function showLogin() {
  localStorage.removeItem("token");
  cartCount = 0;
  document.getElementById("cart-count").textContent = cartCount;
  productsList.textContent = "";
  appBlock.classList.add("hidden");
  loginForm.classList.remove("hidden");
}

function showApp() {
  try {
    let payload = decodeToken(localStorage.getItem("token"));
    document.getElementById("username").textContent = payload.login;
  } catch (error) {
    showLogin();
    return;
  }

  loginForm.classList.add("hidden");
  appBlock.classList.remove("hidden");
  loadProducts(1);
}

function loadProducts(page){
  statusText.textContent = "";
  statusText.classList.remove("error");

  fetch("/api/products?page=" + page + "&limit=10", {
    headers: { Authorization: "Bearer " + localStorage.getItem("token") }
  })
  .then(function(response){
    if(response.status === 401){
      showLogin();
      return null;
    }
    if(!response.ok){
      throw new Error("Failed to fetch products");
    }
    return response.json();
  })
  .then(function(data) {
    if (data === null) return;

    productsList.textContent = "";

    currentPage = data.pagination.page;
    totalPages = data.pagination.totalPages;

    data.data.forEach(function(product){
      let card = document.createElement("article");
      card.className = "product";

      if(product.stock_quantity <= 0){
        card.classList.add("out-of-stock");
      }

      if(product.is_featured){
        card.classList.add("featured");
      }

      let name = document.createElement("h2");
      name.className = "product-title";
      name.textContent = product.name;

      let description = document.createElement("p");
      description.className = "product-desc";
      description.textContent = product.description;

      let info = document.createElement("p");
      info.className = "product-meta";
      info.textContent = "Rating: " + product.rating_average + " In stock: " + product.stock_quantity;

      let price = document.createElement("p");
      price.className = "price";
      
      if (product.sale_price != null &&
          Number(product.sale_price) < Number(product.price)) {

        let oldPrice = document.createElement("span");
        oldPrice.className = "old-price";
        oldPrice.textContent = "$" + product.price;

        let salePrice = document.createElement("span");
        salePrice.className = "sale";
        salePrice.textContent = "$" + product.sale_price;

        let discount = document.createElement("span");
        discount.className = "tag tag-sale";
        discount.textContent = "-" + Math.round(
          (1 - Number(product.sale_price) / Number(product.price)) * 100
        ) + "%";

        price.appendChild(oldPrice);
        price.appendChild(salePrice);
        price.appendChild(discount);

      } else {
        price.textContent = "$" + product.price;
      }
      let button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn-primary btn-sm";
      button.textContent = "Add to cart";
      button.disabled = product.stock_quantity <= 0;

      button.addEventListener("click", function() {
        cartCount++;
        document.getElementById("cart-count").textContent = cartCount;
      });

      // Блок з відступами всередині картки
      let body = document.createElement("div");
      body.className = "product-body";

      body.appendChild(name);
      body.appendChild(description);
      body.appendChild(info);
      body.appendChild(price);
      body.appendChild(button);
      card.appendChild(body);

      productsList.appendChild(card);
    });

    document.getElementById("page-info").textContent = "Page " + currentPage + " of " + totalPages;

    document.getElementById("prev-btn").disabled = currentPage === 1;
    
    document.getElementById("next-btn").disabled = currentPage >= totalPages;
  })
  .catch(function(error) {
    statusText.textContent = "Failed to load products";
    statusText.classList.add("error");
    console.log(error);
  });
}

document.getElementById("prev-btn").addEventListener("click", function() {
  loadProducts(currentPage - 1);
});

document.getElementById("next-btn").addEventListener("click", function() {
  loadProducts(currentPage + 1);
});

document.getElementById("logout-btn").addEventListener("click", showLogin);

loginForm.addEventListener("submit", function(event) {
  event.preventDefault();
  loginError.textContent = "";

  fetch("/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      login: document.getElementById("login").value,
      password: document.getElementById("password").value
    })
  })
  .then(function(response) {
    if (!response.ok) {
      throw new Error("Wrong login or password");
    }
    return response.json();
  })
  .then(function(data) {
    localStorage.setItem("token", data.token);
    loginForm.reset();
    showApp();
  })
  .catch(function(error) {
    loginError.textContent = error.message;
  });
});

if (localStorage.getItem("token")) {
  showApp();
} else {
  showLogin();
}