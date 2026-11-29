// Shared helpers for the in-world pages.
// A BS Browser adds window.O to the page once it starts loading; messages to the world go through it.
// See the Altspace Creator SDK docs: Browser > Messages.

export function toSpace(message) {
  if (window.O && typeof window.O.sendMessage === "function") {
    window.O.sendMessage("app", JSON.stringify(message));
  } else {
    setTimeout(() => toSpace(message), 100);
  }
}

// Messages from the world arrive as "bsmessage" events.
export function onSpaceMessage(handler) {
  window.addEventListener("bsmessage", (e) => {
    try {
      handler(JSON.parse(e.detail.message));
    } catch (err) {
      console.log("bad message from space", err);
    }
  });
}

export async function loadProducts() {
  const res = await fetch("products.json?t=" + Date.now(), { cache: "no-store" });
  const data = await res.json();
  return data.products;
}

export function param(name, fallback = "") {
  return new URLSearchParams(location.search).get(name) || fallback;
}

let toastTimer;
export function toast(text) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1600);
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
