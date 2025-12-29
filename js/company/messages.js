// ===== TrainUp - Company Messages JavaScript =====

let conversations = [];
let currentConversation = null;
let messages = [];
let messageCheckInterval = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!isLoggedIn()) {
        window.location.href = '../../pages/auth/login.html';
        return;
    }

    const userData = getUserData();
    if (userData.userType !== 'COMPANY') {
        window.location.href = '../../pages/auth/login.html';
        return;
    }

    loadUserInfo(userData);

    await loadConversations();

    // Auto-refresh messages every 10 seconds
    messageCheckInterval = setInterval(async () => {
        if (currentConversation) {
            await loadMessages(currentConversation.id, false);
        }
        // Also refresh conversations to update unread counts
        await loadConversations();
    }, 10000);

    // Clean up on page unload
    window.addEventListener('beforeunload', () => {
        if (messageCheckInterval) {
            clearInterval(messageCheckInterval);
        }
    });
});

function loadUserInfo(userData) {
    const profile = userData.profile;

    if (profile) {
        const companyName = profile.companyName || 'Company';
        const initials = companyName.substring(0, 2).toUpperCase();

        document.getElementById('companyName').textContent = companyName;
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
        // Handle both otherParty object and otherPartyId/otherPartyEmail
        const otherParty = conv.otherParty || {};
        let name = 'User';
        let initials = 'U';
        
        if (otherParty.firstName && otherParty.lastName) {
            name = `${otherParty.firstName} ${otherParty.lastName}`.trim();
            initials = getInitials(otherParty.firstName, otherParty.lastName);
        } else if (otherParty.companyName) {
            name = otherParty.companyName;
            initials = otherParty.companyName.substring(0, 2).toUpperCase();
        } else if (conv.otherPartyEmail) {
            // Fallback to email if no name available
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

    if (!currentConversation) return;

    displayConversations(); // Update active state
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

            // Mark as read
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
    const otherParty = currentConversation.otherParty || {};
    const name = otherParty.firstName && otherParty.lastName
        ? `${otherParty.firstName} ${otherParty.lastName}`.trim()
        : (otherParty.companyName || 'User');
    const initials = otherParty.firstName && otherParty.lastName
        ? getInitials(otherParty.firstName, otherParty.lastName)
        : (otherParty.companyName ? otherParty.companyName.substring(0, 2).toUpperCase() : 'U');
    const userData = getUserData();

    document.getElementById('chatArea').innerHTML = `
        <div class="chat-header">
            <div class="conversation-avatar">
                ${initials}
            </div>
            <div>
                <strong>${name}</strong>
                <div style="font-size: 0.875rem; color: var(--text-secondary);">
                    ${otherParty.email || ''}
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
                        : 'C')
                    : initials;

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

    // Scroll to bottom
    const chatMessages = document.getElementById('chatMessages');
    if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Auto-resize textarea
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

    if (!content || !currentConversation) return;

    try {
        const response = await apiRequest(API_ENDPOINTS.MESSAGES.SEND, {
            method: 'POST',
            body: JSON.stringify({
                recipientId: currentConversation.otherParty.id || currentConversation.otherPartyId,
                content: content
            })
        });

        if (response.success) {
            input.value = '';
            input.style.height = 'auto';

            // Reload messages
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

        // Update conversation list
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

function getInitials(firstName, lastName) {
    const first = firstName ? firstName.charAt(0).toUpperCase() : '';
    const last = lastName ? lastName.charAt(0).toUpperCase() : '';
    return (first + last) || 'U';
}

// Expose functions for inline handlers
window.selectConversation = selectConversation;
window.handleMessageKeyPress = handleMessageKeyPress;
window.sendMessage = sendMessage;

