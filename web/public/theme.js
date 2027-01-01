// Runs before first paint. A file of its own because the server's
// Content-Security-Policy blocks inline scripts.
(() => {
  let theme;
  try {
    theme = localStorage.getItem("mailonym-theme");
  } catch {
    // Private browsing can disable storage.
  }
  theme ||= matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();
