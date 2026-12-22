// Deliberate third-party request made by JavaScript, for the negative browser test.
window.addEventListener("load", () => {
  setTimeout(() => fetch("https://tracker.example.com/beacon?page=1", { mode: "no-cors" }).catch(() => {}), 100);
});
