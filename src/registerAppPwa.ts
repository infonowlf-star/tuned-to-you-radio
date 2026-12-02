import { registerSW } from "virtual:pwa-register";

const APP_SW_PATH = `${import.meta.env.BASE_URL || "/"}sw.js`;

interface PwaInstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let installPrompt: PwaInstallPrompt | null = null;

export async function promptPwaInstall(): Promise<boolean> {
  if (!installPrompt) return false;
  await installPrompt.prompt();
  const choice = await installPrompt.userChoice;
  installPrompt = null;
  return choice.outcome === "accepted";
}

function isGithubPages() {
  return window.location.hostname.endsWith(".github.io") || window.location.hostname === "github.io";
}

function isInIframe() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isPreviewHost(hostname: string) {
  return (
    hostname.startsWith("id-preview--") ||
    hostname.startsWith("preview--") ||
    hostname === "lovableproject.com" ||
    hostname.endsWith(".lovableproject.com") ||
    hostname === "lovableproject-dev.com" ||
    hostname.endsWith(".lovableproject-dev.com") ||
    hostname === "beta.lovable.dev" ||
    hostname.endsWith(".beta.lovable.dev")
  );
}

async function unregisterAppServiceWorkers() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    const safeScopes = new Set([
      `${window.location.origin}/`,
      `${window.location.origin}${import.meta.env.BASE_URL || "/"}`,
    ]);

    await Promise.all(
      registrations
        .filter((registration) => {
          const scriptUrl = registration.active?.scriptURL || registration.installing?.scriptURL || "";
          const matchesSw = scriptUrl.includes("/sw.js") || scriptUrl.includes("workbox");
          const matchesScope = safeScopes.has(registration.scope) || registration.scope.endsWith(`${import.meta.env.BASE_URL || "/"}`);
          return matchesSw || matchesScope;
        })
        .map((registration) => registration.unregister()),
    );
  } catch {
    // Preview safety cleanup must never block app startup.
  }
}

export function registerAppPwa() {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event as PwaInstallPrompt;
  });

  const shouldRefuseRegistration =
    !import.meta.env.PROD ||
    isInIframe() ||
    isPreviewHost(window.location.hostname) ||
    new URLSearchParams(window.location.search).get("sw") === "off";

  if (shouldRefuseRegistration) {
    void unregisterAppServiceWorkers();
    return;
  }

  registerSW({ immediate: true });
}