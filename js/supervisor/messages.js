// ===== TrainUp - Supervisor Messages JavaScript =====

let conversations = [];
let currentConversation = null;
let messages = [];
let messageCheckInterval = null;
let pendingParticipant = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!isLoggedIn()) {
        window.location.href = '../../pages/auth/login.html';
        return;
    }

    const userData = getUserData();
    if (userData.userType !== 'SUPERVISOR') {
        window.location.href = '../../pages/auth/login.html';
        return;
    }

    loadUserInfo(userData);

    await loadConversations();

    const urlParams = new URLSearchParams(window.location.search);
    const studentId = urlParams.get('studentId');
    const studentName = urlParams.get('studentName');
    const companyId = urlParams.get('companyId');
    const companyName = urlParams.get('companyName');

    if (studentId) {
        await openOrCreateConversationWithStudent(studentId, studentName ? decodeURIComponent(studentName) : 'Student');
        window.history.replaceState({}, document.title, window.location.pathname);
    } else if (companyId) {
        await openOrCreateConversationWithCompany(companyId, companyName ? decodeURIComponent(companyName) : 'Company');
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    // Auto-refresh messages every 10 seconds
    messageCheckInterval = setInterval(async () => {
        if (currentConversation) {
            await loadMessages(currentConversation.id, false);
        }
        // Also refresh conversations to update unread counts
        await loadConversations();
    }, 10000);

    window.addEventListener('beforeunload', () => {
        if (messageCheckInterval) {
            clearInterval(messageCheckInterval);
        }
    });
});

function loadUserInfo(userData) {
    const profile = userData.profile;

    if (profile) {
        const fullName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Supervisor';
        const initials = getInitials(profile.firstName, profile.lastName);

        document.getElementById('supervisorName').textContent = fullName;
        document.getElementById('userEmail').textContent = userData.email;
        document.getElementById('userAvatar').textContent = initials;
    }
}

async function loadConversations() {
    try {
        const response = await apiRequest(API_ENDPOINTS.MESSAGES.CONVERSATIONS, {
            method: 'GET'
        });

        if (response.success) {
            conversations = response.data || [];
            displayConversations();
            updateMessagesBadge(); // Update badge after loading conversations
        } else {
            throw new Error('Failed to load conversations');
        }

    } catch (error) {
        console.error('Error loading conversations:', error);
        document.getElementById('conversationsList').innerHTML = `
            <div class="empty-state" style="padding: 2rem;">
                <i class="fas fa-inbox"></i>
                <h3>No Conversations</h3>
                <p>You don't have any messages yet</p>
            </div>
        `;
    }
}

function displayConversations() {
    const container = document.getElementById('conversationsList');

    if (conversations.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 2rem;">
                <i class="fas fa-inbox"></i>
                <h3>No Conversations</h3>
                <p>You don't have any messages yet</p>
            </div>
        `;
        return;
    }

    container.innerHTML = conversations.map(conv => {
        const otherParty = conv.otherParty || {};
        const isCompany = !!otherParty.companyName;
        let name = 'User';
        let initials = 'U';

        if (isCompany) {
            name = otherParty.companyName || 'Company';
            initials = name.substring(0, 2).toUpperCase();
        } else if (otherParty.firstName || otherParty.lastName) {
            name = `${otherParty.firstName || ''} ${otherParty.lastName || ''}`.trim() || 'User';
            initials = getInitials(otherParty.firstName, otherParty.lastName);
        } else if (conv.otherPartyEmail) {
            name = conv.otherPartyEmail.split('@')[0];
            initials = name.substring(0, 2).toUpperCase();
        }

        const email = otherParty.email || conv.otherPartyEmail || '';
        
        return `
            <div class="conversation-item ${currentConversation?.id === conv.id ? 'active' : ''}"
                 onclick="selectConversation('${conv.id}')">
                <div class="conversation-avatar">
                    ${initials}
                </div>
                <div class="conversation-info">
                    <div class="conversation-name">
                        <strong>${name}</strong>
                        ${conv.unreadCount > 0 ? `
                            <span class="unread-badge">${conv.unreadCount}</span>
                        ` : ''}
                    </div>
                    ${email ? `
                        <div style="color: var(--text-secondary); font-size: 0.875rem; margin-top: 0.25rem;">
                            ${email}
                        </div>
                    ` : ''}
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div class="conversation-preview">
                            ${conv.lastMessageContent || conv.lastMessage || 'No messages yet'}
                        </div>
                        <div class="conversation-time">
                            ${conv.lastMessageAt ? formatTimeAgo(conv.lastMessageAt) : (conv.lastMessageTime ? formatTimeAgo(conv.lastMessageTime) : '')}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function selectConversation(conversationId) {
    currentConversation = conversations.find(c => c.id === conversationId);
    pendingParticipant = null;

    if (!currentConversation) return;

    displayConversations();
    await loadMessages(conversationId);
    updateMessagesBadge(); // Update badge after selecting conversation
}

async function loadMessages(conversationId, showLoading = true) {
    try {
        if (showLoading) {
            document.getElementById('chatArea').innerHTML = `
                <div class="empty-chat">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Loading messages...</p>
                </div>
            `;
        }

        const response = await apiRequest(API_ENDPOINTS.MESSAGES.CONVERSATION(conversationId), {
            method: 'GET'
        });

        if (response.success) {
            messages = response.data || [];
            displayChat();

            await markAsRead(conversationId);
        } else {
            throw new Error('Failed to load messages');
        }

    } catch (error) {
        console.error('Error loading messages:', error);
        if (showLoading) {
            document.getElementById('chatArea').innerHTML = `
                <div class="empty-chat">
                    <i class="fas fa-exclamation-circle"></i>
                    <h3>Error Loading Messages</h3>
                    <p>Please try again</p>
                </div>
            `;
        }
    }
}

function displayChat() {
    if (pendingParticipant && !currentConversation) {
        const participantName = pendingParticipant.name || 'Participant';
        const names = participantName.split(' ');
        const badgeInitials = getInitials(names[0] || participantName, names.slice(1).join(' ')) || 'P';

        document.getElementById('chatArea').innerHTML = `
            <div class="chat-header">
                <div class="conversation-avatar">
                    ${badgeInitials}
                </div>
                <div>
                    <strong>${participantName}</strong>
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">
                        New Conversation
                    </div>
                </div>
            </div>

            <div class="chat-messages" id="chatMessages">
                <div class="empty-chat">
                    <i class="fas fa-comments"></i>
                    <p>Start the conversation by sending a message!</p>
                </div>
            </div>

            <div class="chat-input-area">
                <div class="chat-input-container">
                    <textarea
                        id="messageInput"
                        class="chat-input"
                        placeholder="Type your message..."
                        rows="1"
                        onkeypress="handleMessageKeyPress(event)"
                    ></textarea>
                    <button class="send-btn" onclick="sendMessage()">
                        <i class="fas fa-paper-plane"></i>
                        Send
                    </button>
                </div>
            </div>
        `;

        const input = document.getElementById('messageInput');
        if (input) {
            input.addEventListener('input', function() {
                this.style.height = 'auto';
                this.style.height = Math.min(this.scrollHeight, 120) + 'px';
            });
            input.focus();
        }
        return;
    }

    if (!currentConversation) {
        document.getElementById('chatArea').innerHTML = `
            <div class="empty-chat">
                <i class="fas fa-comments"></i>
                <h3>No Conversation Selected</h3>
                <p>Select a conversation to start messaging</p>
            </div>
        `;
        return;
    }

    const otherParty = currentConversation.otherParty || {};
    const isCompany = !!otherParty.companyName;
    const name = isCompany
        ? otherParty.companyName || (currentConversation.otherPartyEmail || 'Company')
        : (otherParty.firstName || otherParty.lastName
            ? `${otherParty.firstName || ''} ${otherParty.lastName || ''}`.trim()
            : (currentConversation.otherPartyEmail || 'User'));
    const initials = isCompany
        ? name.substring(0, 2).toUpperCase()
        : (getInitials(otherParty.firstName, otherParty.lastName) || name.substring(0, 2).toUpperCase());
    const userData = getUserData();

    document.getElementById('chatArea').innerHTML = `
        <div class="chat-header">
            <div class="conversation-avatar">
                ${initials}
            </div>
            <div>
                <strong>${name}</strong>
                <div style="font-size: 0.875rem; color: var(--text-secondary);">
                    ${otherParty.email || currentConversation.otherPartyEmail || ''}
                </div>
            </div>
        </div>

        <div class="chat-messages" id="chatMessages">
            ${messages.length === 0 ? `
                <div class="empty-chat">
                    <i class="fas fa-comments"></i>
                    <p>No messages yet. Start the conversation!</p>
                </div>
            ` : messages.map(msg => {
                const isSent = msg.senderId === userData.id;
                const senderInitials = isSent
                    ? (userData.profile?.companyName
                        ? userData.profile.companyName.substring(0, 2).toUpperCase()
                        : getInitials(userData.profile?.firstName, userData.profile?.lastName))
                    : (isCompany
                        ? (otherParty.companyName ? otherParty.companyName.substring(0, 2).toUpperCase() : 'C')
                        : initials);

                return `
                    <div class="message ${isSent ? 'sent' : 'received'}">
                        <div class="message-avatar">
                            ${senderInitials}
                        </div>
                        <div class="message-content">
                            <div class="message-text">${msg.content}</div>
                            <div class="message-time">${formatTimeAgo(msg.createdAt)}</div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>

        <div class="chat-input-area">
            <div class="chat-input-container">
                <textarea
                    id="messageInput"
                    class="chat-input"
                    placeholder="Type your message..."
                    rows="1"
                    onkeypress="handleMessageKeyPress(event)"
                ></textarea>
                <button class="send-btn" onclick="sendMessage()">
                    <i class="fas fa-paper-plane"></i>
                    Send
                </button>
            </div>
        </div>
    `;

    const chatMessages = document.getElementById('chatMessages');
    if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    const input = document.getElementById('messageInput');
    if (input) {
        input.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        });
    }
}

function handleMessageKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

async function sendMessage() {
    const input = document.getElementById('messageInput');
    const content = input.value.trim();

    if (pendingParticipant && !currentConversation) {
        if (!content) return;

        try {
            const response = await apiRequest(API_ENDPOINTS.MESSAGES.SEND, {
                method: 'POST',
                body: JSON.stringify({
                    recipientId: pendingParticipant.id,
                    content: content
                })
            });

            if (response.success) {
                input.value = '';
                input.style.height = 'auto';

                const pendingId = pendingParticipant.id;
                pendingParticipant = null;

                await loadConversations();

                const newConv = conversations.find(conv =>
                    conv.otherPartyId === pendingId ||
                    (conv.otherParty && conv.otherParty.id === pendingId)
                );

                if (newConv) {
                    await selectConversation(newConv.id);
                } else {
                    setTimeout(async () => {
                        await loadConversations();
                        const retryConv = conversations.find(conv =>
                            conv.otherPartyId === pendingId ||
                            (conv.otherParty && conv.otherParty.id === pendingId)
                        );
                        if (retryConv) {
                            await selectConversation(retryConv.id);
                        }
                    }, 500);
                }
            } else {
                showAlert(response.message || 'Failed to send message', 'error');
            }
        } catch (error) {
            console.error('Error sending message:', error);
            showAlert('Failed to send message. Please try again.', 'error');
        }
        return;
    }

    if (!content || !currentConversation) return;

    try {
        const response = await apiRequest(API_ENDPOINTS.MESSAGES.SEND, {
            method: 'POST',
            body: JSON.stringify({
                recipientId: (currentConversation.otherParty && currentConversation.otherParty.id) || currentConversation.otherPartyId,
                content: content
            })
        });

        if (response.success) {
            input.value = '';
            input.style.height = 'auto';

            await loadMessages(currentConversation.id, false);
            await loadConversations();
        } else {
            showAlert(response.message || 'Failed to send message', 'error');
        }

    } catch (error) {
        console.error('Error sending message:', error);
        showAlert('Failed to send message. Please try again.', 'error');
    }
}

async function markAsRead(conversationId) {
    try {
        await apiRequest(API_ENDPOINTS.MESSAGES.MARK_READ(conversationId), {
            method: 'PUT'
        });

        await loadConversations();
        updateMessagesBadge(); // Update badge after marking as read

    } catch (error) {
        console.error('Error marking as read:', error);
    }
}

function formatTimeAgo(dateString) {
    if (!dateString) return '';

    const now = new Date();
    const date = new Date(dateString);
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

    return date.toLocaleDateString();
}

/**
 * Update messages badge in sidebar
 */
function updateMessagesBadge() {
    // Calculate total unread messages from all conversations
    const totalUnread = conversations.reduce((sum, conv) => {
        return sum + (conv.unreadCount || 0);
    }, 0);

    // Find the Messages link in sidebar
    const messagesLink = document.querySelector('a[href*="messages.html"]');

    if (messagesLink) {
        let badge = messagesLink.querySelector('.message-badge');

        if (!badge && totalUnread > 0) {
            badge = document.createElement('span');
            badge.className = 'message-badge';
            badge.style.cssText = `
                position: absolute;
                top: 50%;
                right: 1rem;
                transform: translateY(-50%);
                background: var(--danger-color, #ef4444);
                color: white;
                font-size: 0.75rem;
                font-weight: 700;
                padding: 0.125rem 0.5rem;
                border-radius: 999px;
                min-width: 20px;
                text-align: center;
                animation: pulse 2s infinite;
            `;
            messagesLink.style.position = 'relative';
            messagesLink.appendChild(badge);
        }

        if (badge) {
            if (totalUnread > 0) {
                badge.textContent = totalUnread > 99 ? '99+' : totalUnread;
                badge.style.display = 'block';
                badge.style.animation = 'pulse 2s infinite';
            } else {
                badge.style.display = 'none';
            }
        }
    }
}

async function openOrCreateConversationWithStudent(studentId, studentName) {
    await openOrCreateConversationWithParticipant(studentId, studentName || 'Student');
}

async function openOrCreateConversationWithCompany(companyId, companyName) {
    await openOrCreateConversationWithParticipant(companyId, companyName || 'Company');
}

async function openOrCreateConversationWithParticipant(participantId, participantName) {
    try {
        const existingConv = conversations.find(conv =>
            conv.otherPartyId === participantId ||
            (conv.otherParty && conv.otherParty.id === participantId)
        );

        if (existingConv) {
            await selectConversation(existingConv.id);
            return;
        }

        pendingParticipant = {
            id: participantId,
            name: participantName
        };
        displayChat();
    } catch (error) {
        console.error('Error opening conversation:', error);
        showAlert('Failed to open conversation. Please try again.', 'error');
    }
}

function getInitials(firstName = '', lastName = '') {
    const first = firstName ? firstName.charAt(0).toUpperCase() : '';
    const last = lastName ? lastName.charAt(0).toUpperCase() : '';
    return (first + last) || 'U';
}

// Expose functions for inline handlers
window.selectConversation = selectConversation;
window.openOrCreateConversationWithCompany = openOrCreateConversationWithCompany;

