(() => {
  const CLOUD_URL = "https://kairoveda-app.onrender.com/api/ingest";
  const LOCAL_URL = "http://localhost:5300/api/ingest";
  let lastSentKey = "";

  function showToast(msg) {
    let el = document.getElementById("kairoveda-sync-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "kairoveda-sync-toast";
      el.style.cssText =
        "position:fixed;bottom:20px;right:20px;z-index:999999;background:#059669;color:#fff;" +
        "padding:10px 16px;border-radius:12px;font-family:sans-serif;font-size:13px;font-weight:600;" +
        "box-shadow:0 8px 24px rgba(5,150,105,0.35);transition:opacity 0.3s;";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    setTimeout(() => { el.style.opacity = "0"; }, 4000);
  }

  function isStreaming() {
    return Boolean(document.querySelector('button[data-testid="stop-button"], button[aria-label*="Stop"]'));
  }

  function scanLatestTurn() {
    if (isStreaming()) return;
    const userMsgs = document.querySelectorAll('[data-message-author-role="user"]');
    const assistantMsgs = document.querySelectorAll('[data-message-author-role="assistant"]');
    if (!userMsgs.length || !assistantMsgs.length) return;

    const latestUser = userMsgs[userMsgs.length - 1].innerText.trim();
    const latestAssistant = assistantMsgs[assistantMsgs.length - 1].innerText.trim();
    if (!latestUser || !latestAssistant) return;

    const key = latestUser + "::" + latestAssistant.slice(0, 80);
    if (key === lastSentKey) return;
    lastSentKey = key;

    const payload = JSON.stringify({
      query: latestUser,
      chatgpt_answer: latestAssistant
    });

    showToast("KairoVeda: Syncing to 24/7 Cloud & Local Studio...");
    Promise.any([
      fetch(CLOUD_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: payload }).then((r) => r.json()),
      fetch(LOCAL_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: payload }).then((r) => r.json())
    ])
      .then((data) => {
        showToast("KairoVeda Ready! (" + (data.scoreboard?.verdictHeadline || "Synced") + ")");
      })
      .catch((err) => {
        console.warn("KairoVeda sync error:", err);
      });
  }

  setInterval(scanLatestTurn, 2500);
  console.log("KairoVeda 24/7 Auto-Sync extension active on ChatGPT.");
})();
