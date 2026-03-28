// ==========================
// CAESAR CIPHER FUNCTIONS
// ==========================

function caesarEncrypt(text, shift) {
    let result = "";

    for (let i = 0; i < text.length; i++) {
        let char = text[i];

        if (char >= 'A' && char <= 'Z') {
            result += String.fromCharCode(((char.charCodeAt(0) - 65 + shift) % 26) + 65);
        } else if (char >= 'a' && char <= 'z') {
            result += String.fromCharCode(((char.charCodeAt(0) - 97 + shift) % 26) + 97);
        } else {
            result += char;
        }
    }

    return result;
}

function caesarDecrypt(text, shift) {
    return caesarEncrypt(text, 26 - shift);
}

// ==========================
// USER REGISTRATION
// ==========================

function registerUser() {
    const username = document.getElementById("username").value.trim();
    const statusBox = document.getElementById("registerStatus");

    if (!username) {
        statusBox.innerText = "Please enter a username.";
        return;
    }

    localStorage.setItem("currentUser", username);

    fetch("/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ username: username })
    })
    .then(response => response.json())
    .then(data => {
        statusBox.innerText = data.message || `Registered successfully as ${username}`;
    })
    .catch(error => {
        statusBox.innerText = "Registration error: " + error.message;
    });
}

// ==========================
// CHAT PAGE SETUP
// ==========================

function initChatPage() {
    const currentUser = localStorage.getItem("currentUser");
    const label = document.getElementById("currentUserLabel");

    if (label) {
        label.innerText = currentUser || "Not set";
    }

    loadUsers();
    fetchMessages();
}

// ==========================
// LOAD USERS
// ==========================

async function loadUsers() {
    const userList = document.getElementById("userList");
    if (!userList) return;

    const currentUser = localStorage.getItem("currentUser");

    try {
        const response = await fetch("/users");
        const users = await response.json();

        userList.innerHTML = "";

        users.forEach(user => {
            if (user !== currentUser) {
                const div = document.createElement("div");
                div.className = "user-item";
                div.innerText = user;

                div.onclick = () => {
                    document.getElementById("receiver").value = user;
                };

                userList.appendChild(div);
            }
        });

        if (userList.innerHTML.trim() === "") {
            userList.innerHTML = "<div class='user-item'>No other registered users yet.</div>";
        }
    } catch (error) {
        userList.innerHTML = "<div class='user-item'>Error loading users.</div>";
    }
}

// ==========================
// SEND MESSAGE
// ==========================

async function sendMessage() {
    const sender = localStorage.getItem("currentUser");
    const receiver = document.getElementById("receiver").value.trim();
    const message = document.getElementById("messageInput").value.trim();
    const keyInput = document.getElementById("sendKey");
    const sendStatus = document.getElementById("sendStatus");

    if (!sender || !receiver || !message) {
        sendStatus.innerText = "Please fill all fields.";
        return;
    }

    if (!keyInput || keyInput.value.trim() === "") {
        sendStatus.innerText = "Please enter the sender key.";
        return;
    }

    let shift = parseInt(keyInput.value.trim(), 10);

    if (isNaN(shift) || shift < 1 || shift > 25) {
        sendStatus.innerText = "Key must be a number between 1 and 25.";
        return;
    }

    const encryptedMessage = caesarEncrypt(message, shift);

    try {
        const response = await fetch("/send", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                sender: sender,
                receiver: receiver,
                encrypted_message: encryptedMessage
            })
        });

        const data = await response.json();

        if (!response.ok) {
            sendStatus.innerText = data.message || "Failed to send message.";
            return;
        }

        sendStatus.innerText = "Message sent successfully.";
        document.getElementById("messageInput").value = "";
    } catch (error) {
        sendStatus.innerText = "Send error: " + error.message;
    }
}

// ==========================
// FETCH MESSAGES
// ==========================

async function fetchMessages() {
    const currentUser = localStorage.getItem("currentUser");
    const messagesBox = document.getElementById("messagesBox");
    const keyInput = document.getElementById("receiveKey");

    if (!messagesBox) return;

    if (!currentUser) {
        messagesBox.innerHTML = "<div class='message'>No logged in user found. Please register first.</div>";
        return;
    }

    if (!keyInput || keyInput.value.trim() === "") {
        messagesBox.innerHTML = "<div class='message'>Please enter the receiver key first.</div>";
        return;
    }

    let shift = parseInt(keyInput.value.trim(), 10);

    if (isNaN(shift) || shift < 1 || shift > 25) {
        messagesBox.innerHTML = "<div class='message'>Key must be a number between 1 and 25.</div>";
        return;
    }

    try {
        const response = await fetch(`/messages/${currentUser}`);
        const data = await response.json();

        if (!data.messages || data.messages.length === 0) {
            messagesBox.innerHTML = "<div class='message'>No messages yet.</div>";
            return;
        }

        messagesBox.innerHTML = "";

        for (const msg of data.messages) {
            const decryptedText = caesarDecrypt(msg.encrypted_message, shift);
            const encryptedId = "enc_" + Math.random().toString(36).substring(2, 8);

            const div = document.createElement("div");
            div.className = "message";
            div.innerHTML = `
                <div class="meta">From: ${msg.sender}</div>
                <div>${decryptedText}</div>
                <button type="button" onclick="toggleEncryptedMessage('${encryptedId}', this)">
                    Show Encrypted Message
                </button>
                <div id="${encryptedId}" style="display:none; margin-top:10px; word-break:break-all; color:#fca5a5;">
                    ${msg.encrypted_message}
                </div>
            `;

            messagesBox.appendChild(div);
        }
    } catch (error) {
        messagesBox.innerHTML = `<div class='message'>Error: ${error.message}</div>`;
    }
}

// ==========================
// SHOW / HIDE ENCRYPTED TEXT
// ==========================

function toggleEncryptedMessage(elementId, button) {
    const encryptedDiv = document.getElementById(elementId);

    if (encryptedDiv.style.display === "none") {
        encryptedDiv.style.display = "block";
        button.innerText = "Hide Encrypted Message";
    } else {
        encryptedDiv.style.display = "none";
        button.innerText = "Show Encrypted Message";
    }
}