(() => {
  // ===== DOM Elements =====
  const chatArea = document.getElementById("chatArea");
  const chatForm = document.getElementById("chatForm");
  const messageInput = document.getElementById("messageInput");
  const sendBtn = document.getElementById("sendBtn");
  const resetBtn = document.getElementById("resetBtn");

  // ===== Session =====
  let sessionId = generateId();

  function generateId() {
    return "s_" + Math.random().toString(36).slice(2, 12);
  }

  // ===== Initialization =====
  addAgentMessage(
    "Welcome! I'm your **Training Plan Agent**. I'll help you create a structured job training plan.\n\n" +
      "**Describe the training scenario** you have in mind. For example:\n" +
      '- "Onboard new customer support agents for a SaaS product"\n' +
      '- "Train warehouse staff on new inventory management system"\n' +
      '- "Upskill junior developers in cloud architecture"\n\n' +
      "What training scenario would you like to plan?"
  );

  // ===== Event Listeners =====
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage();
  });

  messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Auto-resize textarea
  messageInput.addEventListener("input", () => {
    messageInput.style.height = "auto";
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + "px";
  });

  resetBtn.addEventListener("click", resetChat);

  // ===== Core Functions =====
  async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    addUserMessage(text);
    messageInput.value = "";
    messageInput.style.height = "auto";
    sendBtn.disabled = true;

    const typingEl = showTypingIndicator();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });

      const data = await res.json();
      removeTypingIndicator(typingEl);

      if (data.error) {
        addAgentMessage("Something went wrong. Please try again.");
      } else {
        addAgentMessage(data.reply);
      }
    } catch (err) {
      removeTypingIndicator(typingEl);
      addAgentMessage(
        "Could not reach the server. Make sure it's running and try again."
      );
    }

    sendBtn.disabled = false;
    messageInput.focus();
  }

  async function resetChat() {
    try {
      await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
    } catch (_) {
      /* ignore */
    }

    sessionId = generateId();
    chatArea.innerHTML = "";

    addAgentMessage(
      "Starting fresh! **Describe the training scenario** you'd like to plan."
    );
    messageInput.focus();
  }

  // ===== Rendering =====
  function addUserMessage(text) {
    const el = createMessageEl("user", escapeHtml(text));
    chatArea.appendChild(el);
    scrollToBottom();
  }

  function addAgentMessage(markdown) {
    const html = renderMarkdown(markdown);
    const el = createMessageEl("agent", html);
    chatArea.appendChild(el);

    // Attach copy buttons to code blocks
    el.querySelectorAll("pre").forEach((pre) => {
      const btn = document.createElement("button");
      btn.className = "copy-btn";
      btn.textContent = "Copy";
      btn.addEventListener("click", () => {
        const code = pre.querySelector("code")
          ? pre.querySelector("code").textContent
          : pre.textContent;
        navigator.clipboard.writeText(code).then(() => {
          btn.textContent = "Copied!";
          setTimeout(() => (btn.textContent = "Copy"), 1500);
        });
      });
      pre.style.position = "relative";
      pre.appendChild(btn);
    });

    scrollToBottom();
  }

  function createMessageEl(role, innerHTML) {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = role === "agent" ? "AI" : "U";

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = innerHTML;

    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
    return wrapper;
  }

  function showTypingIndicator() {
    const wrapper = document.createElement("div");
    wrapper.className = "message agent";
    wrapper.id = "typing";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = "AI";

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML =
      '<div class="typing-indicator"><span></span><span></span><span></span></div>';

    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
    chatArea.appendChild(wrapper);
    scrollToBottom();
    return wrapper;
  }

  function removeTypingIndicator(el) {
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      chatArea.scrollTop = chatArea.scrollHeight;
    });
  }

  // ===== Markdown Renderer (lightweight) =====
  function renderMarkdown(text) {
    let html = escapeHtml(text);

    // Code blocks: ```lang\n...\n```
    html = html.replace(
      /```(\w*)\n([\s\S]*?)```/g,
      (_, lang, code) => `<pre><code class="language-${lang}">${code.trim()}</code></pre>`
    );

    // Inline code
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

    // Bold
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

    // Italic
    html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

    // Tables
    html = renderTables(html);

    // Unordered lists
    html = html.replace(
      /((?:^|\n)- .+(?:\n- .+)*)/g,
      (match) => {
        const items = match
          .trim()
          .split("\n")
          .map((line) => `<li>${line.replace(/^- /, "")}</li>`)
          .join("");
        return `<ul>${items}</ul>`;
      }
    );

    // Paragraphs
    html = html
      .split(/\n\n+/)
      .map((block) => {
        block = block.trim();
        if (!block) return "";
        if (
          block.startsWith("<pre") ||
          block.startsWith("<ul") ||
          block.startsWith("<ol") ||
          block.startsWith("<table")
        )
          return block;
        return `<p>${block.replace(/\n/g, "<br>")}</p>`;
      })
      .join("");

    return html;
  }

  function renderTables(html) {
    // Match markdown tables
    const tableRegex =
      /((?:^|\n)\|.+\|(?:\n\|[-| :]+\|)(?:\n\|.+\|)+)/g;

    return html.replace(tableRegex, (match) => {
      const lines = match.trim().split("\n").filter(Boolean);
      if (lines.length < 3) return match;

      const parseRow = (line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((c) => c.trim());

      const headers = parseRow(lines[0]);
      // lines[1] is the separator
      const rows = lines.slice(2).map(parseRow);

      let table = "<table><thead><tr>";
      headers.forEach((h) => (table += `<th>${h}</th>`));
      table += "</tr></thead><tbody>";
      rows.forEach((row) => {
        table += "<tr>";
        row.forEach((cell) => (table += `<td>${cell}</td>`));
        table += "</tr>";
      });
      table += "</tbody></table>";
      return table;
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }
})();
