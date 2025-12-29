// ===== TrainUp - Messages JavaScript =====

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
    loadUserInfo(userData);

    await loadConversations();

    // Check for query parameters to start conversation with supervisor
    const urlParams = new URLSearchParams(window.location.search);
    const supervisorId = urlParams.get('supervisorId');
    const supervisorName = urlParams.get('supervisorName');
    
    if (supervisorId) {
        // Find or create conversation with supervisor
        await startConversationWithSupervisor(supervisorId, supervisorName);
    }

    // Auto-refresh messages every 60 seconds (1 minute)
    messageCheckInterval = setInterval(async () => {
        if (currentConversation) {
            // Check if user is actively typing (input has focus)
            const messageInput = document.getElementById('messageInput');
            const isActivelyTyping = messageInput && document.activeElement === messageInput;
            
            // Only refresh if user is not actively typing (has focus)
            // The input value will be preserved by loadMessages function
            await loadMessages(currentConversation.id, false);
        }
        // Also refresh conversations to update unread counts
        await loadConversations();
    }, 60000);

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
        const fullName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
        const initials = getInitials(profile.firstName, profile.lastName);

        document.getElementById('userName').textContent = fullName || 'User';
        document.getElementById('userEmail').textContent = userData.email;
        document.getElementById('userAvatar').textContent = initials;
    }
}

async function loadConversations() {
    try {
        const response = await apiRequest('/messages/conversations', {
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
        let name = 'User';
        let initials = 'U';

        if (otherParty.firstName || otherParty.lastName) {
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
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-top: 0.25rem;">
                        <div class="conversation-preview" style="flex: 1; min-width: 0;">
                            ${(conv.lastMessageContent || conv.lastMessage) 
                                ? truncateText(conv.lastMessageContent || conv.lastMessage, 60) 
                                : '<span style="color: var(--text-light); font-style: italic;">No messages yet</span>'}
                        </div>
                        <div class="conversation-time" style="flex-shrink: 0;">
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
        // Save the current message input value before refreshing
        const messageInput = document.getElementById('messageInput');
        const savedInputValue = messageInput ? messageInput.value : '';

        if (showLoading) {
            document.getElementById('chatArea').innerHTML = `
                <div class="empty-chat">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Loading messages...</p>
                </div>
            `;
        }

        const response = await apiRequest(`/messages/conversations/${conversationId}`, {
            method: 'GET'
        });

        if (response.success) {
            messages = response.data || [];
            displayChat(savedInputValue);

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

function displayChat(savedInputValue = '') {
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
    const name = otherParty.firstName || otherParty.lastName
        ? `${otherParty.firstName || ''} ${otherParty.lastName || ''}`.trim()
        : (currentConversation.otherPartyEmail || 'User');
    const initials = getInitials(otherParty.firstName, otherParty.lastName) || name.substring(0, 2).toUpperCase();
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
                    ? getInitials(userData.profile?.firstName, userData.profile?.lastName)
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

    const chatMessages = document.getElementById('chatMessages');
    if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    const input = document.getElementById('messageInput');
    if (input) {
        // Always restore saved input value (even if empty) to preserve user's typing
        input.value = savedInputValue || '';
        
        // Adjust height based on content
        if (savedInputValue) {
            input.style.height = 'auto';
            input.style.height = Math.min(input.scrollHeight, 120) + 'px';
        }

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
        const response = await apiRequest('/messages', {
            method: 'POST',
            body: JSON.stringify({
                recipientId: (currentConversation.otherParty && currentConversation.otherParty.id) || currentConversation.otherPartyId,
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
        await apiRequest(`/messages/conversations/${conversationId}/read`, {
            method: 'PUT'
        });

        // Update conversation list
        await loadConversations();
        updateMessagesBadge(); // Update badge after marking as read

    } catch (error) {
        console.error('Error marking as read:', error);
    }
}

/**
 * Start conversation with supervisor
 */
async function startConversationWithSupervisor(supervisorId, supervisorName) {
    if (!supervisorId) return;

    try {
        // Check if conversation already exists
        const existingConversation = conversations.find(conv => 
            conv.otherPartyId === supervisorId || 
            (conv.otherParty && conv.otherParty.id === supervisorId)
        );

        if (existingConversation) {
            // Select existing conversation
            await selectConversation(existingConversation.id);
            return;
        }

        // Create new conversation by sending a message
        const welcomeMessage = `Hello, I would like to discuss my internship application.`;
        
        const response = await apiRequest('/messages', {
            method: 'POST',
            body: JSON.stringify({
                recipientId: supervisorId,
                content: welcomeMessage
            })
        });

        if (response.success) {
            // Reload conversations to get the new one
            await loadConversations();
            
            // Find and select the new conversation
            const newConversation = conversations.find(conv => 
                conv.otherPartyId === supervisorId || 
                (conv.otherParty && conv.otherParty.id === supervisorId)
            );

            if (newConversation) {
                await selectConversation(newConversation.id);
            }
        } else {
            showAlert('Failed to start conversation with supervisor', 'error');
        }
    } catch (error) {
        console.error('Error starting conversation with supervisor:', error);
        showAlert('Failed to start conversation. Please try again.', 'error');
    }
}

function truncateText(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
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


