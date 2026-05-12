/* ========== 全局变量 ========== */
// 对话历史（始终保留）
let messages = [];

// DOM
const chatBox = document.getElementById("chat");
const inputBox = document.getElementById("input");
const apiKeyInput = document.getElementById("apiKey");

/* ========== 发送请求 ========== */
async function send() {
  const apiKey = apiKeyInput.value.trim();
  const userInput = inputBox.value.trim();

  if (!apiKey) {
    alert("请先输入阿里云百炼 API Key");
    return;
  }

  if (!userInput) {
    alert("请输入你的课程笔记或修改建议");
    return;
  }

  // 显示用户消息
  appendMessage("user", userInput);
  inputBox.value = "";

  // 加载提示
  const loading = appendMessage("loading", "正在整理笔记，请稍候...");

  // 如果是第一次，先插入 system prompt
  if (messages.length === 0) {
    messages.push({
      role: "system",
      content: `
你是一个学习笔记整理助手。
请根据用户输入的课程笔记，完成以下任务：
1. 生成简洁摘要
2. 提取关键知识点
3. 给出 3–5 个复习问题

后续用户可能会提出修改建议，如：
- 更简短
- 更适合考试复习
- 改成表格
请基于已有内容继续优化。
      `.trim()
    });
  }

  // 添加用户输入
  messages.push({
    role: "user",
    content: userInput
  });

  try {
    const response = await fetch(
      "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + apiKey
        },
        body: JSON.stringify({
          model: "qwen3.6-plus",
          messages: messages
        })
      }
    );

    const data = await response.json();
    loading.remove();

    const reply =
      data.choices?.[0]?.message?.content || "（模型未返回内容）";

    // 保存模型回复
    messages.push({
      role: "assistant",
      content: reply
    });

    appendMessage("assistant", reply);

  } catch (err) {
    loading.remove();
    alert("请求失败：" + err.message);
  }
}

/* ========== 渲染消息 ========== */
function appendMessage(role, text) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;

  if (role === "user") {
    div.innerHTML = `<strong>你：</strong>${escapeHtml(text)}`;
  } else if (role === "assistant") {
    div.innerHTML = `<strong>整理结果：</strong><pre>${escapeHtml(text)}</pre>`;
  } else if (role === "loading") {
    div.innerText = text;
  }

  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
  return div;
}

/* ========== 清空对话 ========== */
function clearChat() {
  messages = [];
  chatBox.innerHTML = "";
}

/* ========== 安全转义 ========== */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML.replace(/\n/g, "<br>");
}