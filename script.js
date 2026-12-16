// ======================================
// GIFTLY - THOUGHTFUL GIFTING
// ======================================


// STORAGE

let gifts = JSON.parse(localStorage.getItem("giftly-gifts")) || [];

let budget = Number(localStorage.getItem("giftly-budget")) || 0;

let personalWishlist =
    JSON.parse(localStorage.getItem("giftly-wishlist")) || [];

let recipientWishlists =
    JSON.parse(localStorage.getItem("giftly-recipient-wishlists")) || [];

let editingGiftId = null;


// HELPER FUNCTIONS

function saveGifts() {
    localStorage.setItem("giftly-gifts", JSON.stringify(gifts));
}

function saveBudget() {
    localStorage.setItem("giftly-budget", budget);
}

function savePersonalWishlist() {
    localStorage.setItem(
        "giftly-wishlist",
        JSON.stringify(personalWishlist)
    );
}

function saveRecipientWishlists() {
    localStorage.setItem(
        "giftly-recipient-wishlists",
        JSON.stringify(recipientWishlists)
    );
}

function formatMoney(amount) {
    return "$" + Number(amount).toFixed(2);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(character) {
        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];
    });
}

function isValidLink(link) {
    if (!link) {
        return false;
    }

    try {
        const url = new URL(link);

        return url.protocol === "https:" || url.protocol === "http:";

    } catch {
        return false;
    }
}

function createProductLink(link) {
    if (!isValidLink(link)) {
        return "";
    }

    return `
        <a
            href="${escapeHTML(link)}"
            target="_blank"
            rel="noopener noreferrer"
            class="product-link"
        >
            View Product ↗
        </a>
    `;
}


// ======================================
// GIFT PLANNER
// ======================================

const giftForm = document.getElementById("gift-form");

const giftList = document.getElementById("gift-list");

const recipientInput = document.getElementById("recipient");

const giftNameInput = document.getElementById("gift-name");

const giftPriceInput = document.getElementById("gift-price");

const occasionInput = document.getElementById("occasion");

const giftStatusInput = document.getElementById("gift-status");

const giftFormTitle = document.getElementById("gift-form-title");

const cancelEditButton = document.getElementById("cancel-edit-button");


giftForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const recipient = recipientInput.value.trim();

    const name = giftNameInput.value.trim();

    const price = Number(giftPriceInput.value);

    const occasion = occasionInput.value;

    const status = giftStatusInput.value;

    if (!recipient || !name || !occasion || giftPriceInput.value === "") {
        return;
    }

    if (!Number.isFinite(price) || price < 0) {
        alert("Please enter a valid gift price.");
        return;
    }

    if (editingGiftId !== null) {

        gifts = gifts.map(function(gift) {

            if (gift.id === editingGiftId) {

                return {
                    ...gift,
                    recipient,
                    name,
                    price,
                    occasion,
                    status
                };

            }

            return gift;

        });

        editingGiftId = null;

        giftFormTitle.textContent = "Add a New Gift";

        cancelEditButton.classList.add("hidden");

    } else {

        const newGift = {
            id: Date.now(),
            recipient,
            name,
            price,
            occasion,
            status
        };

        gifts.push(newGift);

    }

    saveGifts();

    giftForm.reset();

    giftStatusInput.value = "Planned";

    renderGifts();

});


function renderGifts() {

    giftList.innerHTML = "";

    const searchValue =
        document.getElementById("search-gifts").value.toLowerCase();

    const statusFilter =
        document.getElementById("filter-status").value;

    const occasionFilter =
        document.getElementById("filter-occasion").value;

    const sortValue =
        document.getElementById("sort-price").value;


    let filteredGifts = gifts.filter(function(gift) {

        const matchesSearch =
            gift.name.toLowerCase().includes(searchValue) ||
            gift.recipient.toLowerCase().includes(searchValue);

        const matchesStatus =
            statusFilter === "All" || gift.status === statusFilter;

        const matchesOccasion =
            occasionFilter === "All" ||
            (gift.occasion || "Other") === occasionFilter;

        return matchesSearch && matchesStatus && matchesOccasion;

    });


    if (sortValue === "low-high") {

        filteredGifts.sort((a, b) => a.price - b.price);

    } else if (sortValue === "high-low") {

        filteredGifts.sort((a, b) => b.price - a.price);

    }


    if (filteredGifts.length === 0) {

        giftList.innerHTML = `
            <div class="empty-message">
                <p>No gifts found. Time to add some thoughtful ideas! 🎁</p>
            </div>
        `;

    }


    filteredGifts.forEach(function(gift) {

        const giftCard = document.createElement("div");

        giftCard.className = "gift-card";

        giftCard.innerHTML = `

            <div class="gift-card-top">

                <div>
                    <h4>${escapeHTML(gift.name)}</h4>

                    <p>For ${escapeHTML(gift.recipient)}</p>
                </div>

                <span class="gift-price">
                    ${formatMoney(gift.price)}
                </span>

            </div>

            <div class="gift-meta">

                <span class="badge">
                    ${escapeHTML(gift.occasion || "Other")}
                </span>

            </div>

            <label for="status-${gift.id}">Gift Status</label>

            <select
                class="status-select"
                id="status-${gift.id}"
                data-id="${gift.id}"
            >

                <option value="Planned"
                    ${gift.status === "Planned" ? "selected" : ""}>
                    Planned
                </option>

                <option value="Purchased"
                    ${gift.status === "Purchased" ? "selected" : ""}>
                    Purchased
                </option>

                <option value="Wrapped"
                    ${gift.status === "Wrapped" ? "selected" : ""}>
                    Wrapped
                </option>

            </select>

            <div class="card-actions">

                <button
                    class="action-button edit-gift"
                    data-id="${gift.id}"
                >
                    Edit
                </button>

                <button
                    class="action-button delete-button delete-gift"
                    data-id="${gift.id}"
                >
                    Delete
                </button>

            </div>

        `;

        giftList.appendChild(giftCard);

    });


    updateDashboard();

    updateBudget();

    updateProgressMessage();

}


// CHANGE GIFT STATUS

giftList.addEventListener("change", function(event) {

    if (event.target.classList.contains("status-select")) {

        const giftId = Number(event.target.dataset.id);

        const newStatus = event.target.value;

        gifts = gifts.map(function(gift) {

            if (gift.id === giftId) {
                return {
                    ...gift,
                    status: newStatus
                };
            }

            return gift;

        });

        saveGifts();

        renderGifts();

    }

});


// EDIT AND DELETE GIFTS

giftList.addEventListener("click", function(event) {

    const giftId = Number(event.target.dataset.id);

    if (event.target.classList.contains("edit-gift")) {

        const gift = gifts.find(item => item.id === giftId);

        if (!gift) {
            return;
        }

        recipientInput.value = gift.recipient;

        giftNameInput.value = gift.name;

        giftPriceInput.value = gift.price;

        occasionInput.value = gift.occasion || "Other";

        giftStatusInput.value = gift.status;

        editingGiftId = gift.id;

        giftFormTitle.textContent = "Edit Gift";

        cancelEditButton.classList.remove("hidden");

        giftForm.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    }


    if (event.target.classList.contains("delete-gift")) {

        const confirmed = confirm("Are you sure you want to delete this gift?");

        if (!confirmed) {
            return;
        }

        gifts = gifts.filter(item => item.id !== giftId);

        saveGifts();

        if (editingGiftId === giftId) {
            resetGiftForm();
        }

        renderGifts();

    }

});


function resetGiftForm() {

    giftForm.reset();

    giftStatusInput.value = "Planned";

    editingGiftId = null;

    giftFormTitle.textContent = "Add a New Gift";

    cancelEditButton.classList.add("hidden");

}


cancelEditButton.addEventListener("click", resetGiftForm);


// DASHBOARD

function updateDashboard() {

    document.getElementById("total-gifts").textContent = gifts.length;

    document.getElementById("planned-gifts").textContent =
        gifts.filter(gift => gift.status === "Planned").length;

    document.getElementById("purchased-gifts").textContent =
        gifts.filter(gift => gift.status === "Purchased").length;

    document.getElementById("wrapped-gifts").textContent =
        gifts.filter(gift => gift.status === "Wrapped").length;

}


// PROGRESS MESSAGE

function updateProgressMessage() {

    const message = document.getElementById("progress-message");

    if (gifts.length === 0) {

        message.textContent =
            "Your thoughtful gifting journey starts here! 🎁";

        return;

    }

    const allWrapped =
        gifts.every(gift => gift.status === "Wrapped");

    const allPurchasedOrWrapped =
        gifts.every(gift =>
            gift.status === "Purchased" ||
            gift.status === "Wrapped"
        );

    if (allWrapped) {

        message.textContent =
            "Amazing! All your gifts are wrapped and ready! 🎀";

    } else if (allPurchasedOrWrapped) {

        message.textContent =
            "All your gifts have been purchased! Time to wrap them! 🎁";

    } else {

        message.textContent =
            "You're making lovely progress with your gift planning! 💗";

    }

}


// SEARCH AND FILTERS

document.getElementById("search-gifts")
    .addEventListener("input", renderGifts);

document.getElementById("filter-status")
    .addEventListener("change", renderGifts);

document.getElementById("filter-occasion")
    .addEventListener("change", renderGifts);

document.getElementById("sort-price")
    .addEventListener("change", renderGifts);


document.getElementById("clear-filters")
    .addEventListener("click", function() {

        document.getElementById("search-gifts").value = "";

        document.getElementById("filter-status").value = "All";

        document.getElementById("filter-occasion").value = "All";

        document.getElementById("sort-price").value = "default";

        renderGifts();

    });


// ======================================
// BUDGET
// ======================================

const budgetForm = document.getElementById("budget-form");

const budgetInput = document.getElementById("budget-input");


document.getElementById("edit-budget-button")
    .addEventListener("click", function() {

        budgetInput.value = budget || "";

        budgetForm.classList.toggle("hidden");

    });


budgetForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const newBudget = Number(budgetInput.value);

    if (budgetInput.value === "" || !Number.isFinite(newBudget) || newBudget < 0) {

        alert("Please enter a valid budget.");

        return;

    }

    budget = newBudget;

    saveBudget();

    budgetForm.classList.add("hidden");

    updateBudget();

});


function updateBudget() {

    const spent = gifts.reduce(function(total, gift) {

        if (gift.status === "Purchased" || gift.status === "Wrapped") {
            return total + Number(gift.price);
        }

        return total;

    }, 0);


    const remaining = budget - spent;

    const percentage =
        budget > 0 ? (spent / budget) * 100 : 0;


    document.getElementById("budget-display").textContent =
        formatMoney(budget);

    document.getElementById("spent-display").textContent =
        formatMoney(spent);

    document.getElementById("remaining-display").textContent =
        formatMoney(remaining);


    const progressBar = document.getElementById("budget-progress");

    progressBar.style.width =
        Math.min(percentage, 100) + "%";

    progressBar.classList.toggle("over-budget", spent > budget);


    const budgetMessage = document.getElementById("budget-message");

    if (budget === 0) {

        budgetMessage.textContent =
            "Set your budget to get started.";

    } else if (spent > budget) {

        budgetMessage.textContent =
            "You've gone over budget. Review your spending.";

    } else {

        budgetMessage.textContent =
            "You're within budget. Lovely planning! 💗";

    }

}


// ======================================
// RECIPIENT WISHLIST
// ======================================

const recipientWishlistForm =
    document.getElementById("recipient-wishlist-form");

const recipientWishlistList =
    document.getElementById("recipient-wishlist-list");


recipientWishlistForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const recipient =
        document.getElementById("wishlist-recipient").value.trim();

    const item =
        document.getElementById("wishlist-item").value.trim();

    const priceInput =
        document.getElementById("wishlist-price").value;

    const price = Number(priceInput);

    const link =
        document.getElementById("wishlist-link").value.trim();


    if (!recipient || !item || priceInput === "") {
        return;
    }

    if (!Number.isFinite(price) || price < 0) {

        alert("Please enter a valid price.");

        return;

    }

    if (link && !isValidLink(link)) {

        alert("Please enter a valid product link beginning with http:// or https://.");

        return;

    }


    const newItem = {

        id: Date.now(),

        recipient,

        item,

        price,

        link,

        addedToPlanner: false

    };


    recipientWishlists.push(newItem);

    saveRecipientWishlists();

    recipientWishlistForm.reset();

    renderRecipientWishlist();

});


function renderRecipientWishlist() {

    recipientWishlistList.innerHTML = "";

    document.getElementById("recipient-wishlist-count").textContent =
        recipientWishlists.length +
        (recipientWishlists.length === 1 ? " item" : " items");


    if (recipientWishlists.length === 0) {

        recipientWishlistList.innerHTML = `
            <div class="empty-message">
                <p>No wishlist ideas saved yet. Start collecting lovely ideas! 💌</p>
            </div>
        `;

        return;

    }


    recipientWishlists.forEach(function(item) {

        const wishlistCard = document.createElement("div");

        wishlistCard.className = "wishlist-item";


        wishlistCard.innerHTML = `

            <div class="wishlist-item-top">

                <div>

                    <h4>${escapeHTML(item.item)}</h4>

                    <p>Wishlist for ${escapeHTML(item.recipient)}</p>

                </div>

                <strong class="gift-price">
                    ${formatMoney(item.price)}
                </strong>

            </div>

            ${createProductLink(item.link)}

            <div class="card-actions">

                ${
                    item.addedToPlanner
                    ? `<span class="badge">Added to Gift Planner ✓</span>`
                    : `
                        <button
                            class="action-button add-to-planner"
                            data-id="${item.id}"
                        >
                            Add to Gift Planner
                        </button>
                    `
                }

                <button
                    class="action-button edit-recipient-item"
                    data-id="${item.id}"
                >
                    Edit
                </button>

                <button
                    class="action-button delete-button delete-recipient-item"
                    data-id="${item.id}"
                >
                    Delete
                </button>

            </div>

        `;


        recipientWishlistList.appendChild(wishlistCard);

    });

}


// RECIPIENT WISHLIST ACTIONS

recipientWishlistList.addEventListener("click", function(event) {

    const itemId = Number(event.target.dataset.id);

    const item = recipientWishlists.find(
        wishlistItem => wishlistItem.id === itemId
    );

    if (!item) {
        return;
    }


    // ADD TO GIFT PLANNER

    if (event.target.classList.contains("add-to-planner")) {

        const occasion = prompt(
            "What is the occasion? Enter an occasion such as Christmas, Birthday, Wedding, Graduation, or Other:"
        );

        if (occasion === null) {
            return;
        }

        const validOccasions = [
            "Christmas",
            "Birthday",
            "Anniversary",
            "Valentine's Day",
            "Wedding",
            "Graduation",
            "Other"
        ];

        const selectedOccasion = validOccasions.find(
            value => value.toLowerCase() === occasion.trim().toLowerCase()
        );

        if (!selectedOccasion) {

            alert("Please enter one of the listed occasions.");

            return;

        }


        const newGift = {

            id: Date.now(),

            recipient: item.recipient,

            name: item.item,

            price: item.price,

            occasion: selectedOccasion,

            status: "Planned"

        };


        gifts.push(newGift);

        item.addedToPlanner = true;

        saveGifts();

        saveRecipientWishlists();

        renderGifts();

        renderRecipientWishlist();

        alert("Lovely! This gift has been added to your Gift Planner. 🎁");

    }


    // EDIT RECIPIENT WISHLIST ITEM

    if (event.target.classList.contains("edit-recipient-item")) {

        const newRecipient = prompt(
            "Edit recipient's name:",
            item.recipient
        );

        if (newRecipient === null) {
            return;
        }

        const newItem = prompt(
            "Edit gift idea:",
            item.item
        );

        if (newItem === null) {
            return;
        }

        const newPriceInput = prompt(
            "Edit estimated price:",
            item.price
        );

        if (newPriceInput === null) {
            return;
        }

        const newPrice = Number(newPriceInput);

        if (
            !newRecipient.trim() ||
            !newItem.trim() ||
            newPriceInput.trim() === "" ||
            !Number.isFinite(newPrice) ||
            newPrice < 0
        ) {

            alert("Please enter valid information.");

            return;

        }

        const newLink = prompt(
            "Edit product link (optional):",
            item.link || ""
        );

        if (newLink === null) {
            return;
        }

        if (newLink.trim() && !isValidLink(newLink.trim())) {

            alert("Please enter a valid product link.");

            return;

        }


        item.recipient = newRecipient.trim();

        item.item = newItem.trim();

        item.price = newPrice;

        item.link = newLink.trim();

        item.addedToPlanner = false;

        saveRecipientWishlists();

        renderRecipientWishlist();

    }


    // DELETE RECIPIENT WISHLIST ITEM

    if (event.target.classList.contains("delete-recipient-item")) {

        const confirmed = confirm(
            "Are you sure you want to delete this wishlist item?"
        );

        if (!confirmed) {
            return;
        }

        recipientWishlists = recipientWishlists.filter(
            wishlistItem => wishlistItem.id !== itemId
        );

        saveRecipientWishlists();

        renderRecipientWishlist();

    }

});


// ======================================
// PERSONAL WISHLIST
// ======================================

const personalWishlistForm =
    document.getElementById("personal-wishlist-form");

const personalWishlistList =
    document.getElementById("personal-wishlist-list");


personalWishlistForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name =
        document.getElementById("personal-item").value.trim();

    const priceInput =
        document.getElementById("personal-price").value;

    const price = Number(priceInput);

    const link =
        document.getElementById("personal-link").value.trim();


    if (!name || priceInput === "") {
        return;
    }

    if (!Number.isFinite(price) || price < 0) {

        alert("Please enter a valid price.");

        return;

    }

    if (link && !isValidLink(link)) {

        alert("Please enter a valid product link beginning with http:// or https://.");

        return;

    }


    const newItem = {

        id: Date.now(),

        name,

        price,

        link

    };


    personalWishlist.push(newItem);

    savePersonalWishlist();

    personalWishlistForm.reset();

    renderPersonalWishlist();

});


function renderPersonalWishlist() {

    personalWishlistList.innerHTML = "";


    if (personalWishlist.length === 0) {

        personalWishlistList.innerHTML = `
            <div class="empty-message">
                <p>Your personal wishlist is waiting for a little magic! ✨</p>
            </div>
        `;

    }


    personalWishlist.forEach(function(item) {

        const wishlistCard = document.createElement("div");

        wishlistCard.className = "wishlist-item";


        wishlistCard.innerHTML = `

            <div class="wishlist-item-top">

                <h4>${escapeHTML(item.name)}</h4>

                <strong class="gift-price">
                    ${formatMoney(item.price)}
                </strong>

            </div>

            ${createProductLink(item.link)}

            <div class="card-actions">

                <button
                    class="action-button edit-personal-item"
                    data-id="${item.id}"
                >
                    Edit
                </button>

                <button
                    class="action-button delete-button delete-personal-item"
                    data-id="${item.id}"
                >
                    Delete
                </button>

            </div>

        `;


        personalWishlistList.appendChild(wishlistCard);

    });


    const total = personalWishlist.reduce(
        (sum, item) => sum + Number(item.price),
        0
    );


    document.getElementById("personal-wishlist-total").textContent =
        "Total: " + formatMoney(total);

}


// PERSONAL WISHLIST ACTIONS

personalWishlistList.addEventListener("click", function(event) {

    const itemId = Number(event.target.dataset.id);

    const item = personalWishlist.find(
        wishlistItem => wishlistItem.id === itemId
    );

    if (!item) {
        return;
    }


    // EDIT PERSONAL WISHLIST

    if (event.target.classList.contains("edit-personal-item")) {

        const newName = prompt(
            "Edit item name:",
            item.name
        );

        if (newName === null) {
            return;
        }

        const newPriceInput = prompt(
            "Edit estimated price:",
            item.price
        );

        if (newPriceInput === null) {
            return;
        }

        const newPrice = Number(newPriceInput);

        if (
            !newName.trim() ||
            newPriceInput.trim() === "" ||
            !Number.isFinite(newPrice) ||
            newPrice < 0
        ) {

            alert("Please enter valid information.");

            return;

        }

        const newLink = prompt(
            "Edit product link (optional):",
            item.link || ""
        );

        if (newLink === null) {
            return;
        }

        if (newLink.trim() && !isValidLink(newLink.trim())) {

            alert("Please enter a valid product link.");

            return;

        }


        item.name = newName.trim();

        item.price = newPrice;

        item.link = newLink.trim();

        savePersonalWishlist();

        renderPersonalWishlist();

    }


    // DELETE PERSONAL WISHLIST

    if (event.target.classList.contains("delete-personal-item")) {

        const confirmed = confirm(
            "Are you sure you want to delete this wishlist item?"
        );

        if (!confirmed) {
            return;
        }

        personalWishlist = personalWishlist.filter(
            wishlistItem => wishlistItem.id !== itemId
        );

        savePersonalWishlist();

        renderPersonalWishlist();

    }

});


// ======================================
// INITIAL DISPLAY
// ======================================

renderGifts();

updateBudget();

renderRecipientWishlist();

renderPersonalWishlist();