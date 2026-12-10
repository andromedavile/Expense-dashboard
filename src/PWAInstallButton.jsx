import { useEffect, useState } from "react";
import { Smartphone, WifiOff, X } from "lucide-react";

function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  });
  const [platform] = useState(() => {
    if (typeof window === "undefined") return "desktop";
    const ua = window.navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) return "ios";
    if (/android/.test(ua)) return "android";
    return "desktop";
  });

  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const onMqChange = (ev) => {
      if (ev.matches) setIsInstalled(true);
    };

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    mq.addEventListener?.("change", onMqChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      mq.removeEventListener?.("change", onMqChange);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    platform,
    install,
  };
}

export function PWAInstallButton({ alwaysShowGuide = false, label = "Install App" }) {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const canShowButton = isInstallable || platform === "ios" || platform === "android" || alwaysShowGuide;
  if (!canShowButton) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button type="button" className="ghost-btn" onClick={handleClick} title="Install Money Dashboard as an app">
        <Smartphone size={15} />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pwa-guide-title" onClick={() => setShowGuide(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-head" style={{ marginBottom: 6 }}>
              <h2 id="pwa-guide-title">
                {platform === "ios" ? "Install on iPhone / iPad" : "Install on Android & Desktop"}
              </h2>
              <button type="button" className="icon-btn" onClick={() => setShowGuide(false)} aria-label="Close install instructions">
                <X size={16} />
              </button>
            </div>
            {platform === "ios" ? (
              <p style={{ margin: "8px 0 0", color: "var(--ink-dim)", fontSize: 14, lineHeight: 1.6 }}>
                1. Open this site in <strong>Safari</strong>.<br />
                2. Tap the <strong>Share</strong> icon in the toolbar.<br />
                3. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
            ) : (
              <p style={{ margin: "8px 0 0", color: "var(--ink-dim)", fontSize: 14, lineHeight: 1.6 }}>
                1. Open this site in <strong>Chrome</strong> (not an in-app preview).<br />
                2. Tap the <strong>⋮ Menu</strong> in the top-right corner.<br />
                3. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong> to download it as a standalone Android app.
              </p>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}>
              <button type="button" onClick={() => setShowGuide(false)}>
                <span>Got it</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      className="toast"
      role="status"
      style={{
        bottom: 16,
        left: 16,
        transform: "none",
        borderColor: "var(--warn)",
        color: "var(--warn)",
      }}
    >
      <WifiOff size={15} />
      <span>Offline mode — cached data is active</span>
    </div>
  );
}
