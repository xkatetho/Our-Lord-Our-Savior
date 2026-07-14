const popup = document.getElementById("sinPopup");
const closeButton = popup.querySelector(".ad-close");
const followOffset = 34;
let popupVisible = false;
let popupClicked = false;
let canFollowMouse = false;

function showPopup() {
  popup.classList.add("visible");
  popupVisible = true;

  setTimeout(() => {
    canFollowMouse = true;
  }, 5000);
}

setTimeout(showPopup, 5000);

document.addEventListener("pointermove", (event) => {
  if (!popupVisible || !canFollowMouse || popupClicked || popup.matches(":hover")) return;

  const rect = popup.getBoundingClientRect();
  const halfWidth = rect.width / 2;
  const halfHeight = rect.height / 2;
  const x = Math.min(window.innerWidth - halfWidth - 8, Math.max(halfWidth + 8, event.clientX + followOffset));
  const y = Math.min(window.innerHeight - halfHeight - 8, Math.max(halfHeight + 8, event.clientY + followOffset));

  popup.style.setProperty("--popup-x", `${x}px`);
  popup.style.setProperty("--popup-y", `${y}px`);
});

popup.querySelector(".ad-button").addEventListener("click", () => {
  popupClicked = true;
});

closeButton.addEventListener("click", () => {
  popup.classList.remove("visible");
  popupVisible = false;
  canFollowMouse = false;

  setTimeout(showPopup, 1800);
});
