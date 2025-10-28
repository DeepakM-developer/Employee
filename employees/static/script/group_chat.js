document.addEventListener('DOMContentLoaded', () => {
    const groupChatList = document.querySelector('.chat_group_list');
    const groupChatWindow = document.querySelector('.group-chat-window');
    let clickedGroupID = null;
    let clickedGroupName = null;
    let currentGroupSocket = null;
    let currentSenderId = null;
    let currentGroupId = null;
    let heartbeatInterval;
    let heartbeatTimeout;
    let groupsData = [];
    let currentlyActiveGroupId = null;

    let reconnectInterval = 2000;
    let maxReconnectInterval = 30000;
    let reconnectAttempts = 0;

    async function fetchGroupChatList() {
        try {
            const response = await fetch('/group/');
            const data = await response.json();
            
            groupsData = data.groups;
            renderGroupList();
            
            // Fetch initial unread counts
            await refreshGroupUnreadCounts();

        } catch(e) {
            console.error('Error Fetching in GroupChatList: ', e)
        }
    }

    function renderGroupList() {
        let groupsHTML = '';
        
        if (groupsData.length === 0) {
            groupsHTML = `
                <div class="no-results">
                    <div class="no-results-icon">🔍</div>
                    <div class="no-results-text">No groups found</div>
                </div>
            `;
        } else {
            groupsData.forEach(grp => {
                // Show unread badge if there are unread messages
                const unreadBadge = grp.unread_count > 0 
                    ? `<span class="unread-badge-container d-inline-block position-absolute top-0 start-100 translate-middle p-2">
                        <span class="unread-badge badge rounded-pill bg-danger">
                            ${grp.unread_count}
                        </span>
                    </span>`
                    : '';

                const isActive = grp.id === currentlyActiveGroupId ? 'active' : '';

                groupsHTML += `
                    <div class="group ${isActive}" data-group-id="${grp.id}" data-group-name="${grp.name}">
                        <div class="group-avatar position-relative">
                            ${grp.name.charAt(0)}
                            ${unreadBadge}
                        </div>
                        <div class="group-info">
                            <div class="group-name">${grp.name}</div>
                            <div class="group-members">${grp.members} members</div>
                        </div>
                    </div>
                `;
            });
        }
        
        groupChatList.innerHTML = groupsHTML;

        if (groupsData.length > 0) {
            document.querySelectorAll('.group').forEach(link => {
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    document.querySelectorAll('.group').forEach(g => g.classList.remove('active'));
                    this.classList.add('active');
                    clickedGroupID = this.getAttribute('data-group-id');
                    clickedGroupName = this.getAttribute('data-group-name');
                    currentlyActiveGroupId = parseInt(clickedGroupID);
                    
                    // Close existing WebSocket connection
                    if (currentGroupSocket) {
                        currentGroupSocket.close();
                    }
                    
                    // Clear unread badge when clicking on group
                    clearGroupUnreadBadge(clickedGroupID);
                    
                    fetchGroupChatMessage(clickedGroupID, clickedGroupName);
                });
            });
        }
    }

    async function refreshGroupUnreadCounts() {
        try {
            const response = await fetch('/group/unread_counts/');
            if (!response.ok) throw new Error('Failed to fetch group unread counts');
            const unreadData = await response.json();

            let totalUnread = 0;

            // Update unread counts in groupsData
            Object.entries(unreadData).forEach(([groupId, count]) => {
                totalUnread += count;
                const groupIndex = groupsData.findIndex(grp => grp.id == groupId);
                if (groupIndex !== -1) {
                    groupsData[groupIndex].unread_count = count;
                }
            });

            // Update UI for all groups while preserving active states
            groupsData.forEach(grp => {
                updateGroupElement(grp.id);
            });

            // Update group chat tab badge if exists
            updateGroupChatTabBadge(totalUnread);

        } catch (error) {
            console.error('Error fetching group unread counts:', error);
        }
    }

    function updateGroupElement(groupId) {
        const groupElement = document.querySelector(`.group[data-group-id="${groupId}"]`);
        if (!groupElement) return;

        const groupData = groupsData.find(grp => grp.id == groupId);
        if (!groupData) return;

        const unreadBadge = groupData.unread_count > 0 
            ? `<span class="unread-badge-container d-inline-block position-absolute top-0 start-100 translate-middle p-2">
                <span class="unread-badge badge rounded-pill bg-danger">
                    ${groupData.unread_count}
                </span>
            </span>`
            : '';

        // Always check if this group should be active based on currentlyActiveGroupId
        const isActive = groupId === currentlyActiveGroupId ? 'active' : '';

        groupElement.outerHTML = `
            <div class="group ${isActive}" data-group-id="${groupData.id}" data-group-name="${groupData.name}">
                <div class="group-avatar position-relative">
                    ${groupData.name.charAt(0)}
                    ${unreadBadge}
                </div>
                <div class="group-info">
                    <div class="group-name">${groupData.name}</div>
                    <div class="group-members">${groupData.members} members</div>
                </div>
            </div>
        `;

        // Re-add click event listener
        const newGroupElement = document.querySelector(`.group[data-group-id="${groupId}"]`);
        if (newGroupElement) {
            newGroupElement.addEventListener('click', function(e) {
                e.preventDefault();
                document.querySelectorAll('.group').forEach(g => g.classList.remove('active'));
                this.classList.add('active');
                clickedGroupID = this.getAttribute('data-group-id');
                clickedGroupName = this.getAttribute('data-group-name');
                currentlyActiveGroupId = parseInt(clickedGroupID);
                
                if (currentGroupSocket) {
                    currentGroupSocket.close();
                }
                
                clearGroupUnreadBadge(clickedGroupID);
                fetchGroupChatMessage(clickedGroupID, clickedGroupName);
            });
        }
    }

    async function clearGroupUnreadBadge(groupId) {
        try {
            // Mark group messages as read
            const response = await fetch(`/group/mark_read/${groupId}/`);
            const data = await response.json();
            
            // Update local data
            const groupIndex = groupsData.findIndex(grp => grp.id == groupId);
            if (groupIndex !== -1) {
                groupsData[groupIndex].unread_count = 0;
            }
            
            // Update UI while preserving active state
            updateGroupElement(groupId);
            
            // Refresh counts to ensure consistency
            await refreshGroupUnreadCounts();
            
        } catch (error) {
            console.error('Error clearing group unread badge:', error);
        }
    }

    function updateGroupChatTabBadge(totalCount) {
        const groupChatTab = document.getElementById('group-chat-tab');
        if (!groupChatTab) return;

        // Remove existing badge if any
        const existingBadge = groupChatTab.querySelector('.group-chat-tab-badge');
        if (existingBadge) {
            existingBadge.remove();
        }

        // Add new badge if there are unread messages
        if (totalCount > 0) {
            const badge = document.createElement('span');
            badge.className = 'group-chat-tab-badge badge rounded-circle bg-danger ms-auto';
            badge.textContent = totalCount > 99 ? '99+' : totalCount;
            badge.style.fontSize = '0.6rem';
            badge.style.padding = '.7em 1em';
            badge.style.minWidth = '1.5em';
            
            // Ensure the group chat tab has relative positioning for the badge
            groupChatTab.classList.add('position-relative');
            
            groupChatTab.appendChild(badge);
        }
    }

    async function fetchGroupChatMessage(clickedGroupID, clickedGroupName) {
        try {
            const response = await fetch(`/group/${clickedGroupID}`);
            const data = await response.json();

            let messageHTML = ``;

            if (data.group) {
                messageHTML = `
                    <div class="chat-header">
                        <button class="back-button1">←</button>
                        <div class="chat-header-info me-auto me-lg-0">
                            <div class="chat-header-avatar">${clickedGroupName.charAt(0)}</div>
                            <div>
                                <h3>${clickedGroupName}</h3>
                            </div>
                        </div>
                    </div>
                    <div class="group-messages" id="group-messages">
                `;

                // Show chat window on mobile
                if (window.innerWidth <= 768) {
                    document.querySelector('.group-chat-sidebar').classList.add('hidden');
                    document.querySelector('.group-chat-window').classList.add('active');
                }

                if (data.group_messages && data.group_messages.length > 0) {
                    data.group_messages.forEach(msg => {
                        const isSelf = msg.sender_id === data.current_employee.id;
                        const senderName = msg.sender === 'admin' ? "Admin" : msg.sender;

                        messageHTML += `
                            <div class="message ${isSelf ? "self" : "other"}">
                                <div class="message-sender">
                                    <img class="chat-profile_pic" src="${msg.profile}" width="20" height="20" style="border-radius: 50%">
                                    ${senderName}
                                </div>
                                <div class="bubble">
                                    <div class="chat-content">${msg.content}</div>
                                </div>
                                <div class="message-time">${new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                            </div>
                        `;
                    });
                } else {
                    messageHTML += `<div class="empty-state">
                        <div class="empty-state-icon">💬</div>
                        <div class="empty-state-text">No messages yet. Start the conversation!</div>
                    </div>`;
                }

                messageHTML += `
                    </div>
                    <div class="chat-input">
                        <div class="input-group">
                            <textarea id="group-message-input" placeholder="Type your message..." rows="1"></textarea>
                            <button id="group-message-submit" type="button"><img src="/static/images/send.gif" alt="" width="30"</button>
                        </div>
                    </div>
                `;

                groupChatWindow.innerHTML = messageHTML;

                // Scroll to bottom
                const groupMessages = document.getElementById("group-messages");
                if (groupMessages) {
                    groupMessages.scrollTop = groupMessages.scrollHeight;
                }

                // Store current IDs for WebSocket
                currentSenderId = data.current_employee.id;
                currentGroupId = clickedGroupID;

                // Back button functionality
                setTimeout(() => {
                    const backButton = document.querySelector('.back-button1');
                    if (backButton) {
                        backButton.replaceWith(backButton.cloneNode(true));
                        const newBackButton = document.querySelector('.back-button1');
                        newBackButton.addEventListener('click', handleBackButton);
                    }
                }, 0);

                // Initialize WebSocket and input handlers
                initWebSocket(currentGroupId, currentSenderId);
                initInputHandlers();
            } else {
                groupChatWindow.innerHTML = `<p class="text-center text-light m-5">Select group to start chatting.</p>`;
            }
        } catch (e) {
            console.error('Error Fetching in GroupChatMessage: ', e);
        }
    }

    function handleBackButton() {
        if (window.innerWidth <= 768) {
            const sidebar = document.querySelector('.group-chat-sidebar');
            const chatWindow = document.querySelector('.group-chat-window');
            
            if (sidebar) {
                sidebar.classList.remove('hidden');
            }
            
            if (chatWindow) {
                chatWindow.classList.remove('active');
            }
            
            // Close WebSocket connection when going back
            if (currentGroupSocket) {
                currentGroupSocket.close();
                currentGroupSocket = null;
            }
        }
    }

    function initInputHandlers() {
        const textarea = document.getElementById('group-message-input');
        const sendButton = document.getElementById('group-message-submit');
        
        if (!textarea || !sendButton) {
            console.error('Input elements not found!');
            return;
        }
        
        // Textarea auto-resize
        textarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        });
        
        // Send message on button click
        sendButton.addEventListener('click', sendMessage);
        
        // Send message on Enter key (but allow Shift+Enter for new line)
        textarea.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        
        function sendMessage() {
            const textarea = document.getElementById('group-message-input');
            const message = textarea.value.trim();
            
            if (message === "") {
                return;
            }
            
            if (currentGroupSocket && currentGroupSocket.readyState === WebSocket.OPEN) {
                try {
                    const messageData = {
                        "message": message
                    };
                    
                    currentGroupSocket.send(JSON.stringify(messageData));
                    textarea.value = "";
                    textarea.style.height = 'auto';
                    textarea.focus();
                } catch (error) {
                    console.error('Error sending message:', error);
                    initWebSocket(currentGroupId, currentSenderId);
                }
            } else {
                console.warn('WebSocket not connected. Current state:', currentGroupSocket ? currentGroupSocket.readyState : 'No socket');
                initWebSocket(currentGroupId, currentSenderId);
                
                setTimeout(() => {
                    if (currentGroupSocket && currentGroupSocket.readyState === WebSocket.OPEN) {
                        sendMessage();
                    } else {
                        console.error('Still not connected after retry');
                    }
                }, 1000);
            }
        }
    }

    function initWebSocket(groupId, senderId) {
        // Close existing connection if any
        if (currentGroupSocket && currentGroupSocket.readyState === WebSocket.OPEN) {
            currentGroupSocket.close();
        }

        // Clear any existing intervals
        if (heartbeatInterval) clearInterval(heartbeatInterval);
        if (heartbeatTimeout) clearTimeout(heartbeatTimeout);

        const wsUrl = (window.location.protocol === "https:" ? "wss://" : "ws://") + 
                     window.location.host + '/ws/group/' + groupId + '/';
        
        currentGroupSocket = new WebSocket(wsUrl);

        currentGroupSocket.onopen = function(event) {
            reconnectInterval = 2000;
            reconnectAttempts = 0;
            
            // Start heartbeat
            startHeartbeat();
        };

        currentGroupSocket.onmessage = function(event) {
            try {
                const data = JSON.parse(event.data);
                
                resetHeartbeat();
                
                if (data.type === "connection_established") {
                    return;
                }
                
                if (data.type === "heartbeat") {
                    return;
                }
                
                handleGroupMessage(data, groupId, senderId);
                
            } catch (error) {
                console.error('Error parsing WebSocket message:', error);
            }
        };

        currentGroupSocket.onerror = function(error) {
            console.error('Group WebSocket error:', error);
        };

        currentGroupSocket.onclose = function(event) {
            console.warn(`Group WebSocket closed. Code: ${event.code}, Reason: ${event.reason}`);
            
            // Clear heartbeat
            if (heartbeatInterval) clearInterval(heartbeatInterval);
            if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
            
            // Don't reconnect if closed normally (code 1000)
            if (event.code === 1000) {
                return;
            }
            
            reconnectAttempts += 1;
            let timeout = Math.min(reconnectInterval * reconnectAttempts, maxReconnectInterval);
            
            setTimeout(() => {
                initWebSocket(groupId, senderId);
            }, timeout);
        };

        function startHeartbeat() {
            heartbeatInterval = setInterval(() => {
                if (currentGroupSocket && currentGroupSocket.readyState === WebSocket.OPEN) {
                    try {
                        currentGroupSocket.send(JSON.stringify({
                            "type": "heartbeat"
                        }));
                        
                        // Set timeout for heartbeat response
                        heartbeatTimeout = setTimeout(() => {
                            currentGroupSocket.close();
                        }, 5000);
                    } catch (error) {
                        console.error('Error sending heartbeat:', error);
                    }
                }
            }, 30000); // Send heartbeat every 30 seconds
        }

        function resetHeartbeat() {
            if (heartbeatTimeout) {
                clearTimeout(heartbeatTimeout);
            }
        }
    }

    function handleGroupMessage(data, groupId, senderId) {
        const groupMessages = document.getElementById("group-messages");
        if (!groupMessages) {
            console.error('Group messages container not found');
            return;
        }

        // Remove empty state if it exists
        const emptyState = groupMessages.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }

        const msgDiv = document.createElement("div");
        const isSelf = data.sender_id == senderId;
        const senderName = data.is_superuser ? 'Admin' : data.sender_name;

        msgDiv.classList.add("message");
        msgDiv.classList.add(isSelf ? "self" : "other");
        
        msgDiv.innerHTML = `
            <div class="message-sender">
                <img class="chat-profile-pic" src="${data.profile}" width="20" height="20" style="border-radius: 50%">
                ${senderName}
            </div>
            <div class="bubble">
                <div class="chat-content">${data.content}</div>
            </div>
            <div class="message-time">${data.timestamp}</div>
        `;

        groupMessages.appendChild(msgDiv);
        groupMessages.scrollTop = groupMessages.scrollHeight;

        // CRITICAL FIX: Only update unread counts for messages from other users
        // AND only if the group is not currently active
        if (!isSelf && parseInt(groupId) !== currentlyActiveGroupId) {
            refreshGroupUnreadCounts();
        }
        
        // Always update the group element to show latest message, but unread count
        // will only be updated for messages from others in non-active groups
        const groupIndex = groupsData.findIndex(grp => grp.id == groupId);
        if (groupIndex !== -1) {
            updateGroupElement(groupId);
        }
    }

    // Resize event listener
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            const sidebar = document.querySelector('.group-chat-sidebar');
            const chatWindow = document.querySelector('.group-chat-window');
            
            if (sidebar) sidebar.classList.remove('hidden');
            if (chatWindow) chatWindow.classList.remove('active');
        }
    });

    // Initialize group chat
    fetchGroupChatList();
    
    // Refresh group unread counts every 3 seconds
    setInterval(refreshGroupUnreadCounts, 3000);
});