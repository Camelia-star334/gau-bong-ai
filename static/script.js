document.addEventListener("DOMContentLoaded", () => {
    const chatMessages = document.getElementById("chatMessages");
    const chatForm = document.getElementById("chatForm");
    const userInput = document.getElementById("userInput");
    const sendBtn = document.getElementById("sendBtn");
    const welcomeCard = document.getElementById("welcomeCard");

    const mascotStage = document.getElementById("mascotStage");
    const mascotStatusText = document.getElementById("mascotStatusText");

    const fileInput = document.getElementById("fileInput");
    const uploadBox = document.getElementById("uploadBox");
    const docList = document.getElementById("docList");
    const docCount = document.getElementById("docCount");

    const clearChatBtn = document.getElementById("clearChatBtn");
    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = document.getElementById("themeIcon");
    const themeLabel = document.getElementById("themeLabel");

    const sidebar = document.getElementById("sidebar");
    const sidebarOverlay = document.getElementById("sidebarOverlay");
    const openSidebarBtn = document.getElementById("openSidebarBtn");
    const closeSidebarBtn = document.getElementById("closeSidebarBtn");
    const toastContainer = document.getElementById("toastContainer");

    let conversationHistory = [];
    let isLoading = false;

    /* ================= 1. QUẢN LÝ TRẠNG THÁI LINH VẬT ================= */
    function setMascotState(state, message) {
        mascotStage.classList.remove("state-idle", "state-thinking", "state-happy");
        mascotStage.classList.add(`state-${state}`);
        mascotStatusText.textContent = message;
    }

    // Chạm vào Gấu Bông để tương tác vui
    mascotStage.addEventListener("click", () => {
        if (isLoading) return;
        const greetings = [
            "Bạn đang cố gắng rất tốt rồi đó! 💛",
            "Nhớ uống đủ nước và nghỉ ngơi nhé!",
            "Gấu Bông luôn ở đây lắng nghe nè 🧸",
            "Hít thở sâu một chút nhé, mọi chuyện sẽ ổn thôi!"
        ];
        const randomMsg = greetings[Math.floor(Math.random() * greetings.length)];
        setMascotState("happy", randomMsg);
        setTimeout(() => {
            if (!isLoading) setMascotState("idle", "Sẵn sàng lắng nghe bạn");
        }, 2800);
    });

    /* ================= 2. CHẾ ĐỘ SÁNG/TỐI (THEME MODE) ================= */
    function applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("gaubong_theme", theme);
        if (theme === "dark") {
            themeIcon.textContent = "☀️";
            themeLabel.textContent = "Chế độ sáng";
        } else {
            themeIcon.textContent = "🌙";
            themeLabel.textContent = "Chế độ đêm";
        }
    }

    const savedTheme = localStorage.getItem("gaubong_theme") || "light";
    applyTheme(savedTheme);

    themeToggle.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        applyTheme(current === "dark" ? "light" : "dark");
    });

    /* ================= 3. SIDEBAR TRÊN ĐIỆN THOẠI ================= */
    function toggleSidebar(open) {
        sidebar.classList.toggle("open", open);
        sidebarOverlay.classList.toggle("active", open);
    }

    openSidebarBtn.addEventListener("click", () => toggleSidebar(true));
    closeSidebarBtn.addEventListener("click", () => toggleSidebar(false));
    sidebarOverlay.addEventListener("click", () => toggleSidebar(false));

    /* ================= 4. THÔNG BÁO NỔI (TOAST) ================= */
    function showToast(text) {
        const toast = document.createElement("div");
        toast.className = "toast";
        toast.textContent = text;
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform = "translateY(8px)";
            toast.style.transition = "all 0.25s ease";
            setTimeout(() => toast.remove(), 260);
        }, 3000);
    }

    /* ================= 5. QUẢN LÝ KHO TÀI LIỆU ================= */
    async function fetchDocuments() {
        try {
            const res = await fetch("/api/documents");
            const data = await res.json();
            renderDocumentList(data.documents || []);
            if (!data.api_ready) {
                showToast("⚠️ Chưa phát hiện API Key trong file .env");
            }
        } catch (err) {
            console.error("Không tải được danh sách tài liệu:", err);
        }
    }

    function renderDocumentList(docs) {
        docCount.textContent = `${docs.length} file`;
        docList.innerHTML = "";

        if (!docs.length) {
            docList.innerHTML = `<li class="doc-empty">Chưa có tài liệu nào. Hãy tải lên hoặc đặt vào thư mục documents/.</li>`;
            return;
        }

        docs.forEach((doc) => {
            const li = document.createElement("li");
            li.className = "doc-item";
            const kb = Math.max(1, Math.round(doc.chars / 1000));
            li.innerHTML = `
                <span class="doc-name" title="${escapeHtml(doc.name)}">📘 ${escapeHtml(doc.name)}</span>
                <span class="doc-meta">~${kb}k ký tự</span>
            `;
            docList.appendChild(li);
        });
    }

    async function handleFileUpload(file) {
        if (!file) return;
        const formData = new FormData();
        formData.append("file", file);

        setMascotState("thinking", "Gấu Bông đang đọc tài liệu mới...");
        try {
            const res = await fetch("/api/upload", {
                method: "POST",
                body: formData,
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Lỗi tải tài liệu.");

            renderDocumentList(data.documents || []);
            setMascotState("happy", "Đã cập nhật tài liệu mới!");
            showToast(`✅ ${data.message}`);
            setTimeout(() => setMascotState("idle", "Sẵn sàng lắng nghe ba mẹ"), 2400);
        } catch (err) {
            setMascotState("idle", "Sẵn sàng lắng nghe ba mẹ");
            showToast(`❌ ${err.message}`);
        } finally {
            fileInput.value = "";
        }
    }

    fileInput.addEventListener("change", (e) => handleFileUpload(e.target.files[0]));

    // Kéo thả file vào ô upload
    uploadBox.addEventListener("dragover", (e) => {
        e.preventDefault();
        uploadBox.classList.add("drag-over");
    });
    uploadBox.addEventListener("dragleave", () => uploadBox.classList.remove("drag-over"));
    uploadBox.addEventListener("drop", (e) => {
        e.preventDefault();
        uploadBox.classList.remove("drag-over");
        if (e.dataTransfer.files.length) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    });

    /* ================= 6. ĐỊNH DẠNG MARKDOWN AN TOÀN (CHỐNG XSS) ================= */
    function escapeHtml(str) {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function formatMarkdown(text) {
        let html = escapeHtml(text);

        // In đậm & in nghiêng
        html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
        html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

        // Chuyển các dòng gạch đầu dòng thành danh sách
        const lines = html.split("\n");
        let output = [];
        let inList = false;

        for (const line of lines) {
            const trimmed = line.trim();
            const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
            const numMatch = trimmed.match(/^\d+\.\s+(.*)$/);

            if (bulletMatch || numMatch) {
                if (!inList) {
                    output.push("<ul>");
                    inList = true;
                }
                output.push(`<li>${bulletMatch ? bulletMatch[1] : numMatch[1]}</li>`);
            } else {
                if (inList) {
                    output.push("</ul>");
                    inList = false;
                }
                if (trimmed) {
                    output.push(`<p>${trimmed}</p>`);
                }
            }
        }
        if (inList) output.push("</ul>");
        return output.join("");
    }

    /* ================= 7. GỬI & HIỂN THỊ TIN NHẮN ================= */
    function scrollToBottom() {
        chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: "smooth" });
    }

    function appendMessage(role, text, sources = []) {
        if (welcomeCard && welcomeCard.parentElement) {
            welcomeCard.remove();
        }

        const row = document.createElement("div");
        row.className = `message-row ${role}`;

        const avatar = document.createElement("div");
        avatar.className = "avatar";
        avatar.textContent = role === "user" ? "💛" : "🧸";

        const group = document.createElement("div");
        group.className = "bubble-group";

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        bubble.innerHTML = role === "bot" ? formatMarkdown(text) : `<p>${escapeHtml(text).replace(/\n/g, "<br>")}</p>`;

        group.appendChild(bubble);

        if (role === "bot") {
            const footer = document.createElement("div");
            footer.className = "bubble-footer";

            sources.forEach((src) => {
                const tag = document.createElement("span");
                tag.className = "source-tag";
                tag.textContent = `Nguồn: ${src}`;
                footer.appendChild(tag);
            });

            const copyBtn = document.createElement("button");
            copyBtn.className = "copy-btn";
            copyBtn.textContent = "📋 Sao chép";
            copyBtn.addEventListener("click", () => {
                navigator.clipboard.writeText(text);
                copyBtn.textContent = "✓ Đã chép";
                setTimeout(() => (copyBtn.textContent = "📋 Sao chép"), 1800);
            });
            footer.appendChild(copyBtn);
            group.appendChild(footer);
        }

        row.appendChild(avatar);
        row.appendChild(group);
        chatMessages.appendChild(row);
        scrollToBottom();
    }

    function showTypingIndicator() {
        const row = document.createElement("div");
        row.className = "message-row bot";
        row.id = "typingRow";
        row.innerHTML = `
            <div class="avatar">🧸</div>
            <div class="bubble-group">
                <div class="message-bubble">
                    <div class="typing-indicator" aria-label="Gấu Bông đang trả lời">
                        <span></span><span></span><span></span>
                    </div>
                </div>
            </div>
        `;
        chatMessages.appendChild(row);
        scrollToBottom();
    }

    function removeTypingIndicator() {
        const el = document.getElementById("typingRow");
        if (el) el.remove();
    }

    async function sendMessage(text) {
        const message = text.trim();
        if (!message || isLoading) return;

        isLoading = true;
        sendBtn.disabled = true;
        userInput.value = "";
        userInput.style.height = "auto";

        appendMessage("user", message);
        setMascotState("thinking", "Gấu Bông đang tra cứu tài liệu...");
        showTypingIndicator();

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message,
                    history: conversationHistory,
                }),
            });

            const data = await res.json();
            removeTypingIndicator();

            if (!res.ok) {
                throw new Error(data.error || "Đã xảy ra lỗi kết nối.");
            }

            appendMessage("bot", data.reply, data.sources || []);
            conversationHistory.push({ role: "user", text: message });
            conversationHistory.push({ role: "model", text: data.reply });

            setMascotState("happy", "Gấu Bông đã trả lời xong rồi nè!");
            setTimeout(() => {
                if (!isLoading) setMascotState("idle", "Sẵn sàng lắng nghe ba mẹ");
            }, 2600);
        } catch (err) {
            removeTypingIndicator();
            appendMessage("bot", `Ôi, có chút trục trặc nhỏ: **${err.message}**`);
            setMascotState("idle", "Bạn thử lại sau giây lát nhé");
        } finally {
            isLoading = false;
            sendBtn.disabled = false;
            userInput.focus();
        }
    }

    /* ================= 8. SỰ KIỆN NHẬP LIỆU & NÚT GỢI Ý ================= */
    chatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        sendMessage(userInput.value);
    });

    // Tự động giãn chiều cao ô nhập & gửi bằng phím Enter
    userInput.addEventListener("input", () => {
        userInput.style.height = "auto";
        userInput.style.height = `${Math.min(userInput.scrollHeight, 140)}px`;
    });

    userInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage(userInput.value);
        }
    });

    // Gợi ý câu hỏi nhanh
    document.querySelectorAll(".prompt-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
            sendMessage(chip.dataset.prompt);
        });
    });

    // Bắt đầu cuộc trò chuyện mới
    clearChatBtn.addEventListener("click", () => {
        conversationHistory = [];
        chatMessages.innerHTML = "";
        chatMessages.appendChild(welcomeCard);
        setMascotState("happy", "Bắt đầu cuộc trò chuyện mới nhé!");
        toggleSidebar(false);
        setTimeout(() => setMascotState("idle", "Sẵn sàng lắng nghe ba mẹ"), 2000);
    });

    // Tải danh sách tài liệu ban đầu
    fetchDocuments();
});