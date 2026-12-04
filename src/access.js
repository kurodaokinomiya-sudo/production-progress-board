(() => {
  "use strict";

  const emailInput = document.getElementById("email");
  const codeInput = document.getElementById("code");
  const requestForm = document.getElementById("request-form");
  const verifyForm = document.getElementById("verify-form");
  const requestButton = document.getElementById("request-code");
  const verifyButton = document.getElementById("verify-code");
  const status = document.getElementById("access-status");
  const toast = document.getElementById("access-toast");
  const toastMessage = document.getElementById("access-toast-message");
  const openApp = document.getElementById("open-app");
  const retryAccess = document.getElementById("retry-access");
  const title = document.getElementById("access-title");
  const intro = document.getElementById("access-intro");
  const RESEND_WAIT_MS = 60_000;
  const FEEDBACK_MS = 3_000;
  const inputShakes = new WeakMap();
  let resendAllowedAt = 0;
  let resendTimer = null;
  let toastTimer = null;
  let requestBusy = false;
  let verifyBusy = false;
  let verified = false;
  let restoring = false;

  function showStatus(message, tone = "") {
    status.textContent = message;
    status.setAttribute("role", tone === "error" ? "alert" : "status");
    status.setAttribute("aria-live", tone === "error" ? "assertive" : "polite");
    if (tone) status.dataset.tone = tone;
    else delete status.dataset.tone;
    if (toast && (tone === "success" || tone === "error")) {
      toast.dataset.tone = tone;
      toastMessage.textContent = message;
      toast.hidden = false;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => { toast.hidden = true; }, FEEDBACK_MS);
    }
  }

  function markInvalid(input) {
    input.setAttribute("aria-invalid", "true");
    if (!input.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    inputShakes.get(input)?.cancel();
    inputShakes.set(input, input.animate(
      [0, -3, 3, -2, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 220, easing: "ease-out" },
    ));
  }

  function remainingSeconds() {
    return Math.max(0, Math.ceil((resendAllowedAt - Date.now()) / 1000));
  }

  function updateControls() {
    const busy = requestBusy || verifyBusy || restoring;
    emailInput.disabled = busy || verified;
    verifyButton.disabled = busy || verified;
    verifyButton.setAttribute("aria-busy", String(verifyBusy));
    verifyButton.textContent = verifyBusy ? "確認中…" : "確認する";
    if (retryAccess) retryAccess.disabled = busy;
    const remaining = remainingSeconds();
    requestButton.disabled = busy || remaining > 0 || verified;
    requestButton.setAttribute("aria-busy", String(requestBusy));
    requestButton.textContent = requestBusy
      ? "送信中…"
      : remaining > 0 ? `再送信まで ${remaining} 秒` : "確認コードを送信";
    if (!requestBusy && remaining > (RESEND_WAIT_MS - FEEDBACK_MS) / 1000) requestButton.dataset.state = "accepted";
    else delete requestButton.dataset.state;
    if (remaining === 0 && resendTimer !== null) {
      window.clearInterval(resendTimer);
      resendTimer = null;
    }
  }

  function updateResendButton() {
    updateControls();
  }

  function startResendWait() {
    resendAllowedAt = Date.now() + RESEND_WAIT_MS;
    if (resendTimer !== null) window.clearInterval(resendTimer);
    resendTimer = window.setInterval(updateResendButton, 250);
    updateControls();
  }

  function serverCall(method, payload) {
    return new Promise((resolve, reject) => {
      const runner = window.google?.script?.run;
      if (!runner) {
        reject(new Error("service-unavailable"));
        return;
      }
      runner.withSuccessHandler(resolve).withFailureHandler(() => reject(new Error("service-unavailable")))[method](payload);
    });
  }

  requestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!emailInput.reportValidity()) return;
    if (requestBusy || verifyBusy || restoring || verified || remainingSeconds() > 0) return;
    const payload = { email: emailInput.value.trim() };
    requestBusy = true;
    updateControls();
    showStatus("送信しています…");
    try {
      await serverCall("requestAccessCode", payload);
      showStatus("送信のリクエストを受け付けました。受信箱にある最新の確認コードをお使いください。", "success");
      startResendWait();
    } catch {
      showStatus("確認コードを送信できませんでした。時間をおいてからもう一度お試しください。", "error");
    } finally {
      requestBusy = false;
      updateControls();
    }
  });

  verifyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    codeInput.value = codeInput.value.trim();
    if (!emailInput.reportValidity() || !codeInput.reportValidity()) return;
    if (requestBusy || verifyBusy || restoring || verified) return;
    const payload = { email: emailInput.value.trim(), code: codeInput.value, openApp: true };
    codeInput.setAttribute("aria-invalid", "false");
    verifyBusy = true;
    updateControls();
    showStatus("確認しています…");
    try {
      const result = await serverCall("verifyAccessCode", payload);
      if (!result?.ok) {
        if (codeInput.value.trim() === payload.code) markInvalid(codeInput);
        throw new Error("verification-failed");
      }
      const remembered = !result.deviceToken || window.AppAccessSession?.save(result.deviceToken);
      verified = true;
      verifyForm.hidden = true;
      requestForm.hidden = true;
      showStatus(remembered ? "確認が完了しました。アプリを開けます。" : "本人確認は完了しました。このブラウザーでは本人確認を保存できないため、ブラウザーの保存設定を確認してください。", "success");
      if (result.appHtml && window.ProductionAppBootstrap) {
        try {
          await window.ProductionAppBootstrap.open(result.appHtml);
          return;
        } catch { /* Keep the normal application link available if loading fails. */ }
      }
      openApp.hidden = false;
      openApp.focus();
    } catch {
      showStatus("確認できませんでした。コードとメールアドレスを確認して、もう一度お試しください。", "error");
    } finally {
      verifyBusy = false;
      updateControls();
    }
  });

  [emailInput, codeInput].forEach((input) => {
    input.addEventListener("invalid", () => markInvalid(input));
    input.addEventListener("input", () => {
      input.setAttribute("aria-invalid", "false");
      inputShakes.get(input)?.cancel();
      if (!verified && !requestBusy && !verifyBusy && !restoring) showStatus("");
    });
  });

  async function restoreRememberedAccess() {
    if (restoring || !window.AppAccessSession?.hasCredential()) return;
    restoring = true;
    requestForm.hidden = true;
    verifyForm.hidden = true;
    if (retryAccess) retryAccess.hidden = true;
    if (title) title.textContent = "ロード中…";
    if (intro) intro.hidden = true;
    updateControls();
    showStatus("保存済みの本人確認で接続しています…", "loading");
    try {
      const result = await window.AppAccessSession.restore({ openApp: true });
      if (!result?.ok) {
        requestForm.hidden = false;
        verifyForm.hidden = false;
        if (title) title.textContent = "利用アカウントの確認";
        if (intro) intro.hidden = false;
        showStatus("");
        return;
      }
      if (result.appHtml && window.ProductionAppBootstrap) {
        await window.ProductionAppBootstrap.open(result.appHtml);
        return;
      }
      verified = true;
      showStatus("本人確認を復元しました。アプリを開けます。", "success");
      openApp.hidden = false;
      openApp.focus();
    } catch {
      showStatus("接続できませんでした。通信状態を確認して、もう一度お試しください。", "error");
      if (retryAccess) retryAccess.hidden = false;
    } finally {
      restoring = false;
      updateControls();
    }
  }

  retryAccess?.addEventListener("click", () => { void restoreRememberedAccess(); });
  void restoreRememberedAccess();
})();
