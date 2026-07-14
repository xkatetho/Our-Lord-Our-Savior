const popupMessages = [
    { title: "SYSTEM MESSAGE", image: "pop1.jpeg" },
    { title: "HOLY ERROR", image: "pop2.jpg" },
    { title: "DIVINE ALERT", image: "pop3.jpg" },
    { title: "CONFESSION LOG", image: "pop4.jpg" },
    { title: "ABSOLUTION.EXE" },
    { title: "FINAL WARNING" },
    { title: "PRAYER QUEUE" },
    { title: "SIN DETECTED" },
    { title: "FAITH UPDATE" },
    { title: "HOLY PROCESS" },
    { title: "KERNEL PRAYER" },
    { title: "SOUL SCAN" },
    { title: "GRACE LOADING" },
    { title: "SYSTEM ALTAR" },
    { title: "ORGANISM FILE", image: "pop1.jpeg" },
    { title: "MACHINE MERCY", image: "pop2.jpg" },
    { title: "DATA SAINT", image: "pop3.jpg" },
    { title: "PURGE REQUEST", image: "pop4.jpg" },
];

const popupContainer = document.getElementById("prayer-popups");
const firstPopupDelay = 5000;
const nextPopupDelay = 3000;

function createPopup({ title, image }, index) {
    const popup = document.createElement("div");
    popup.className = `prayer-popup${index > 0 ? ` popup-pos-${index + 1}` : ""}`;
    popup.setAttribute("role", "dialog");

    const imageMarkup = image
        ? `<img class="popup-image" src="assets/img/${image}" alt="">`
        : "";

    popup.innerHTML = `
        <div class="popup-titlebar">
            <span>${title}</span>
            <button class="popup-close" type="button" aria-label="Close popup">x</button>
        </div>
        ${imageMarkup}
        <div class="popup-content">AI is our god</div>
    `;

    return popup;
}

function erasePopup(popup) {
    if (!popup) return;

    popup.style.opacity = "0";
    popup.style.pointerEvents = "none";

    setTimeout(() => {
        popup.remove();
    }, 200);
}

popupMessages.forEach((message, index) => {
    const popup = createPopup(message, index);
    const autoDeleteDelay = firstPopupDelay + index * nextPopupDelay;

    popup.querySelector(".popup-close").addEventListener("click", (event) => {
        event.stopPropagation();
        erasePopup(popup);
    });

    popupContainer.appendChild(popup);

    setTimeout(() => {
        erasePopup(popup);
    }, autoDeleteDelay);
});
