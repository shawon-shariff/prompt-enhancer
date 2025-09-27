document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("promptForm");
  const enhanceBtn = document.getElementById("enhanceBtn");
  const resultSection = document.getElementById("resultSection");
  const resultOutput = document.getElementById("resultOutput");
  const loadingSpinner = document.getElementById("loadingSpinner");
  const copyBtn = document.getElementById("copyBtn");
  const toastContainer = document.getElementById("toastContainer");
  const themeToggle = document.getElementById("themeToggle");
  const body = document.documentElement;

  const WEBHOOK_URL = "https://n8n.srv915514.hstgr.cloud/webhook/prompt-enhancer";

  /* Toast Notifications */
  function showToast(message, type = "success", duration = 4000) {
    const toast = document.createElement("div");
    toast.classList.add("toast", type);
    toast.innerHTML = message;
    toastContainer.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));

    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 400);
    }, duration);
  }

  /* Prevent "system" checkbox untoggle */
  const checkbox = document.querySelector(
    'input[name="sectionType"][value="system"]'
  );
  checkbox.addEventListener("click", (e) => e.preventDefault());

  /* Form Submit */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const promptText = document.getElementById("promptText").value.trim();
    const sectionTypes = Array.from(
      document.querySelectorAll('input[name="sectionType"]:checked')
    ).map((cb) => cb.value);

    if (!promptText) {
      showToast("<i class='fa-solid fa-triangle-exclamation'></i> Please enter a prompt!", "error");
      return;
    }
    if (sectionTypes.length === 0) {
      showToast("<i class='fa-solid fa-triangle-exclamation'></i> Select at least one section!", "error");
      return;
    }

    resultSection.classList.remove("hidden");
    loadingSpinner.classList.remove("hidden");
    resultOutput.innerHTML = "";
    copyBtn.classList.add("hidden");
    enhanceBtn.disabled = true;

    const startTime = Date.now();

    try {
      const response = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptText, types: sectionTypes }),
      });

      if (!response.ok) throw new Error(`API call failed (${response.status})`);
      const data = await response.json();
      const output = data[0].output;

      let enhancedHTML = "";
      if (output.role) enhancedHTML += `<div class="result-block"><h3>Role</h3><p>${output.role}</p></div>`;
      if (output.goal) enhancedHTML += `<div class="result-block"><h3>Goal</h3><p>${output.goal}</p></div>`;
      if (output.context) enhancedHTML += `<div class="result-block"><h3>Context</h3><p>${output.context}</p></div>`;
      if (output.examples?.length) {
        enhancedHTML += `<div class="result-block"><h3>Examples</h3>`;
        output.examples.forEach((example, exIdx) => {
          example.outputs.forEach((prompt, idx) => {
            enhancedHTML += `<div class="example"><p><em>Output ${exIdx + 1}.${idx + 1}:</em> ${prompt}</p></div>`;
          });
        });
        enhancedHTML += "</div>";
      }

      resultOutput.innerHTML = enhancedHTML || "<p>No enhanced data returned.</p>";
      copyBtn.classList.remove("hidden");
    } catch (error) {
      console.error("Error calling webhook:", error);
      showToast("<i class='fa-solid fa-circle-exclamation'></i> Something went wrong!", "error");
    } finally {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 400 - elapsed);
      setTimeout(() => {
        loadingSpinner.classList.add("hidden");
        enhanceBtn.disabled = false;
      }, remaining);
    }
  });

  /* Copy to Clipboard */
  copyBtn.addEventListener("click", () => {
    const text = resultOutput.innerText;
    navigator.clipboard.writeText(text)
      .then(() => {
        copyBtn.innerHTML = "<i class='fa-solid fa-check'></i> Copied!";
        showToast("<i class='fa-solid fa-circle-check'></i> Prompt copied!", "success");
        setTimeout(() => (copyBtn.innerHTML = "<i class='fa-regular fa-copy'></i> Copy"), 1500);
      })
      .catch(() => {
        showToast("<i class='fa-solid fa-circle-exclamation'></i> Unable to copy!", "error");
      });
  });

  /* Theme Toggle (Light/Dark) */
  if (localStorage.getItem("theme")) {
    body.setAttribute("data-theme", localStorage.getItem("theme"));
    themeToggle.innerHTML =
      body.getAttribute("data-theme") === "dark"
        ? "<i class='fa-solid fa-sun'></i> Light Mode"
        : "<i class='fa-solid fa-moon'></i> Dark Mode";
  }
  themeToggle.addEventListener("click", () => {
    const current = body.getAttribute("data-theme");
    const nextTheme = current === "dark" ? "light" : "dark";
    body.setAttribute("data-theme", nextTheme);
    localStorage.setItem("theme", nextTheme);
    themeToggle.innerHTML =
      nextTheme === "dark"
        ? "<i class='fa-solid fa-sun'></i> Light Mode"
        : "<i class='fa-solid fa-moon'></i> Dark Mode";
  });
});