/* Loaded by the loopback server only in --microinteractions-preview mode. */
(() => {
  const delayResponse = () => new Promise((resolve) => setTimeout(resolve, 1350));
  const isAccessPage = Boolean(document.querySelector("#request-form"));
  const failureButton = document.createElement("button");
  failureButton.type = "button";
  failureButton.className = "button button-secondary";
  failureButton.textContent = isAccessPage ? "次の送信を失敗させる" : "次の保存を失敗させる";
  failureButton.setAttribute("aria-pressed", "false");
  const feedback = document.createElement("p");
  feedback.setAttribute("role", "status");
  feedback.hidden = true;
  let failNext = false;

  function armFailure(armed) {
    failNext = armed;
    failureButton.setAttribute("aria-pressed", String(armed));
    feedback.hidden = !armed;
    feedback.textContent = armed ? (isAccessPage ? "次の確認コード送信は失敗します。" : "次の保存は失敗します。") : "";
  }

  function consumeFailure() {
    const wasArmed = failNext;
    if (wasArmed) armFailure(false);
    return wasArmed;
  }

  failureButton.addEventListener("click", () => armFailure(!failNext));

  const style = document.createElement("style");
  style.textContent = `
    .motion-preview-controls > summary {
      padding: .2rem .4rem;
      border: 1px solid var(--color-rule-strong);
      border-radius: var(--radius-control);
      color: var(--color-ink);
      cursor: pointer;
      white-space: nowrap;
    }
    .motion-preview-controls > summary:focus-visible { outline: 2px solid var(--color-focus); }
    .motion-preview-panel {
      display: grid;
      gap: var(--space-xs);
      padding: var(--space-sm);
      border: 1px solid var(--color-rule);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
      color: var(--color-ink);
      font: var(--text-sm) / 1.5 var(--font-body);
    }
    .motion-preview-panel p { margin: 0; }
    .motion-preview-panel a { color: var(--color-accent); }
    .motion-preview-panel button[aria-pressed="true"] { border-color: var(--color-danger); }
    .status-footer .motion-preview-panel {
      position: fixed;
      inset-inline-start: var(--space-sm);
      inset-block-end: 3rem;
      width: min(calc(100vw - var(--space-lg)), 20rem);
      box-shadow: 0 .25rem 1rem var(--color-shadow);
    }
    .access-card .motion-preview-controls { margin-block-start: var(--space-md); }
    .access-card .motion-preview-panel { margin-block-start: var(--space-xs); }
    @media print { .motion-preview-controls { display: none; } }
  `;
  document.head.append(style);

  const controls = document.createElement("details");
  controls.className = "motion-preview-controls";
  const summary = document.createElement("summary");
  summary.textContent = "試用メニュー";
  const panel = document.createElement("div");
  panel.className = "motion-preview-panel";
  const instructions = document.createElement("p");
  const pageLink = document.createElement("a");
  controls.append(summary, panel);
  panel.append(instructions, failureButton, feedback, pageLink);

  if (isAccessPage) {
    const demoEmail = "demo@example.com";
    const demoCode = "12345678";
    instructions.textContent = `試用メールアドレスは ${demoEmail}、確認コードは ${demoCode}。メール送信は模擬応答です。`;
    pageLink.href = "/src/index.html";
    pageLink.textContent = "工程一覧のテストに戻る";
    controls.open = true;
    document.querySelector(".access-card").append(controls);
    document.querySelector("#open-app").href = pageLink.href;

    window.google = { script: {
      get run() {
        let success = () => {};
        let failure = () => {};
        return {
          withSuccessHandler(handler) { success = handler; return this; },
          withFailureHandler(handler) { failure = handler; return this; },
          async requestAccessCode() {
            const shouldFail = consumeFailure();
            await delayResponse();
            if (shouldFail) failure(new Error("試用用の送信エラーです。"));
            else success({ ok: true });
          },
          async verifyAccessCode({ email, code }) {
            await delayResponse();
            success({ ok: email.toLowerCase() === demoEmail && code === demoCode });
          },
          async restoreAccessSession() {
            await delayResponse();
            success({ ok: false });
          },
        };
      },
    } };
    return;
  }

  instructions.textContent = "保存と読み込みに待ち時間を入れたローカル試用です。";
  pageLink.href = "/src/access.html";
  pageLink.textContent = "本人確認画面を試す";
  document.querySelector(".status-footer > div").append(controls);

  function intakeSample(parserVersion) {
    const id = crypto.randomUUID();
    return {
      id: `PREVIEW-INTAKE-${id}`,
      sourceType: "text",
      sourceRef: `preview:${id}`,
      subject: "試用の注文依頼",
      sender: "",
      originalText: "得意先：見本医科\n品名：ケリソンパンチ 直 2mm\n数量：5丁",
      receivedAt: new Date().toISOString(),
      status: "pending",
      confidence: 0.95,
      parserVersion,
      parsed: { customer: "見本医科", product: "ケリソンパンチ 直 2mm", quantity: 5, serialNo: `試用-${id.slice(0, 6)}` },
    };
  }

  window.MotionPreview = {
    createApi(demo, parserVersion) {
      const readMetadata = demo.productMetadata.bind(demo);
      let metadataEndpointReachable = true;
      demo.productMetadata = async (data) => {
        if (metadataEndpointReachable) {
          try {
            return await readMetadata(data);
          } catch (error) {
            if (error?.name !== "TypeError") throw error;
            metadataEndpointReachable = false;
          }
        }
        return {
          jobs: data.jobs,
          productMasterStatus: { status: "snapshot", warning: "試用データで表示しています。" },
        };
      };

      const readOrder = demo.createIntakeFromImage.bind(demo);
      demo.createIntakeFromImage = async (input) => {
        try {
          return await readOrder(input);
        } catch (error) {
          if (error?.name !== "TypeError") throw error;
          throw new Error("注文の読取に接続できません。試用メニューの「取込候補の見本を追加」で動きをお試しください。");
        }
      };

      const initial = demo.read();
      if (!initial.motionPreviewSeeded) {
        initial.intake.unshift(intakeSample(parserVersion));
        for (const [id, shippingStatus] of [["DEMO-004", "not_ready"], ["DEMO-005", "waiting"], ["DEMO-008", "shipped"]]) {
          const job = initial.jobs.find((entry) => entry.id === id);
          if (!job) continue;
          const { quantity, updatedAt: at } = job;
          const returned = shippingStatus !== "not_ready";
          const history = [{ requestId: `preview-send-${id}`, action: "send", quantity, at }];
          if (returned) history.push({ requestId: `preview-return-${id}`, action: "return", quantity, at });
          job.polishing = { sentQuantity: quantity, returnedQuantity: returned ? quantity : 0, history };
          job.shippingStatus = shippingStatus;
          if (shippingStatus === "shipped") job.completedAt = at;
        }
        initial.motionPreviewSeeded = true;
        demo.write(initial);
      }

      const addSample = document.createElement("button");
      addSample.type = "button";
      addSample.className = "button button-secondary";
      addSample.textContent = "取込候補の見本を追加";
      addSample.addEventListener("click", async () => {
        const add = () => {
          const next = demo.read();
          next.intake.unshift(intakeSample(parserVersion));
          demo.write(next);
        };
        if (navigator.locks) await navigator.locks.request(`${demo.storageKey}:intake-approval`, add);
        else add();
        // The sending BroadcastChannel does not receive its own messages.
        demo.channel?.dispatchEvent(new MessageEvent("message"));
        controls.open = false;
        summary.focus();
      });
      panel.insertBefore(addSample, pageLink);

      // Bind to the demo instance so a compound operation incurs a single wait.
      const delayedReads = new Set(["getSnapshot", "getIntakeSnapshot", "getMaterialInventory", "getCastingInventory", "getCastingInventoryHistory", "getFinishedStock"]);
      const facade = { channel: demo.channel };
      for (const name of Object.getOwnPropertyNames(Object.getPrototypeOf(demo))) {
        if (name === "constructor") continue;
        const method = demo[name].bind(demo);
        const writes = /^(save|set|approve|reject|mark|start|receive|ship|openFinishedStock|reverse|updateMaterialOrder|adjust|cancelMaterialOrder|revoke|forget|createIntake)/.test(name);
        facade[name] = writes || delayedReads.has(name) ? async (...args) => {
          const shouldFail = writes && consumeFailure();
          await delayResponse();
          if (shouldFail) throw new Error("テスト用の保存エラーです。もう一度操作すると保存できます。");
          return method(...args);
        } : method;
      }
      return facade;
    },
  };
})();
