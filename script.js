const productsList = document.getElementById("products");

let currentPage = 1;
let totalPages = 1;

function loadProducts(page){
  fetch("https://http-api-1.zavhorodnii.org/api/products?page=" + page + "&limit=10")
  .then(function(response){
    if(!response.ok){
      throw new Error("Failed to fetch products");
    }
    return response.json();
  })
  .then(function(data) {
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
      card.appendChild(name);
      card.appendChild(description);
      card.appendChild(info);
      card.appendChild(price);

      productsList.appendChild(card);
    });

    document.getElementById("page-info").textContent = "Page " + currentPage + " of " + totalPages;

    document.getElementById("prev-btn").disabled = currentPage === 1;
    
    document.getElementById("next-btn").disabled = currentPage === totalPages;
  })
  .catch(function(error) {
    productsList.textContent = "failed to load produtcs";
    console.log(error);
  });
}

document.getElementById("prev-btn").addEventListener("click", function() {
  loadProducts(currentPage - 1);
});

document.getElementById("next-btn").addEventListener("click", function() {
  loadProducts(currentPage + 1);
});

loadProducts(1);