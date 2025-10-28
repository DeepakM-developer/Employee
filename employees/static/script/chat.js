document.addEventListener('DOMContentLoaded', () => {
    const employeeList = document.querySelector('.chat_employee_list');
    const chatWindow = document.querySelector('.chat-window');
    const searchInput = document.getElementById('chat-employee-list');
    let clickedEmployeeUUID = null;
    let clickedEmployeeName = null;
    let currentChatSocket = null;
    let currentSenderUUID = null;
    let currentChatID = null;
    let chatHeartbeatInterval;
    let chatHeartbeatTimeout;
    let employeesData = [];
    let allEmployeesData = [];
    let chatMessagesCache = new Map();
    let currentEmployeeData = null;
    let isSendingMessage = false;
    let currentlyActiveEmployeeUUID = null;

    // WebSocket reconnection variables
    let chatReconnectInterval = 2000;
    let chatMaxReconnectInterval = 30000;
    let chatReconnectAttempts = 0;

    async function fetchEmployeeList(params = '') {
        try {
            const response = await fetch(`/chat/${params}`);
            const data = await response.json();

            currentEmployeeData = data.current_employee;
            employeesData = data.employees.filter(emp => emp.is_active);
            allEmployeesData = [...employeesData];

            renderEmployeeList();
            initSearchHandler();
            
            // Fetch initial unread counts
            await refreshUnreadCounts();

        } catch (e) {
            console.error('Error Fetching in EmployeeList: ', e);
        }
    }

    function initSearchHandler() {
        if (!searchInput) return;

        searchInput.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase().trim();
            filterEmployeeList(searchTerm);
        });

        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                this.value = '';
                filterEmployeeList('');
            }
        });
    }

    function filterEmployeeList(searchTerm) {
        if (!searchTerm) {
            employeesData = [...allEmployeesData];
        } else {
            employeesData = allEmployeesData.filter(emp => 
                emp.username.toLowerCase().includes(searchTerm)
            );
        }
        
        renderEmployeeList();
    }

    function renderEmployeeList() {
        let employeesHTML = '';
        
        if (employeesData.length === 0) {
            employeesHTML = `
                <div class="no-results">
                    <div class="no-results-icon">🔍</div>
                    <div class="no-results-text">No employees found</div>
                </div>
            `;
        } else {
            employeesData.forEach(emp => {
                const lastMsg = emp.last_message ? emp.last_message : '🤝 Start Conversation';
                const lastTime = formatLastMessageTime(emp.last_message_time);
                
                // FIX: Use the actual online status from employee data
                const isOnline = emp.is_online === true;
                const statusText = isOnline ? 'Online' : 'Offline';
                const statusClass = isOnline ? 'status-online' : 'status-offline';

                // Show unread badge if there are unread messages
                const unreadBadge = emp.unread_count > 0 
                    ? `<span class="unread-badge-container d-inline-block position-absolute top-0 start-100 translate-middle">
                        <span class="unread-badge badge rounded-circle bg-danger">
                            ${emp.unread_count}
                        </span>
                    </span>`
                    : '';

                const isActive = emp.uuid === currentlyActiveEmployeeUUID ? 'active' : '';

                employeesHTML += `
                    <div class="employee ${isActive}" data-employee-uuid="${emp.uuid}" data-employee-name="${emp.username}">
                        <div class="employee-avatar position-relative">
                            <img src="${emp.profile_picture}" width="48" height="48" style="border-radius: 12px; object-fit: cover;">
                            ${unreadBadge}
                        </div>
                        <div class="employee-info flex-grow-1">
                            <div class="employee-name">
                                ${emp.username}
                            </div>
                            <div class="employee-last-message small">${lastMsg}</div>
                        </div>
                        <div class="employee-status">
                            <div class="status-indicator ${statusClass} small px-3 mb-2 py-1">${statusText}</div>
                            <div class="employee-time small">${lastTime}</div>
                        </div>
                    </div>
                `;
            });
        }

        employeeList.innerHTML = employeesHTML;

        if (employeesData.length > 0) {
            document.querySelectorAll('.employee').forEach(link => {
                link.addEventListener('click', async function(e) {
                    e.preventDefault();
                    document.querySelectorAll('.employee').forEach(em => em.classList.remove('active'));
                    this.classList.add('active');

                    const clickedEmployeeUUID = this.getAttribute('data-employee-uuid');
                    const clickedEmployeeName = this.getAttribute('data-employee-name');

                    currentlyActiveEmployeeUUID = clickedEmployeeUUID;
                    showLoadingState(clickedEmployeeName);

                    // Mark messages as read and clear badge when clicking on employee
                    await markMessagesAsRead(clickedEmployeeUUID);
                    await clearUnreadBadge(clickedEmployeeUUID);

                    fetchChatMessage(clickedEmployeeUUID, clickedEmployeeName);
                });
            });
        }
    }

    function formatLastMessageTime(timestamp) {
        if (!timestamp) return '';
        
        try {
            const date = new Date(timestamp);
            if (isNaN(date.getTime())) {
                return '';
            }
            
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
            
            if (messageDate.getTime() === today.getTime()) {
                // Today - show time only
                return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            } else {
                // Another day - show date
                return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
            }
        } catch (error) {
            console.error('Error formatting time:', error, timestamp);
            return '';
        }
    }

    async function markMessagesAsRead(employeeUUID) {
        try {
            const response = await fetch(`/chat/mark_read/${employeeUUID}/`);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    }

    async function clearUnreadBadge(employeeUUID) {
        try {
            // Update in allEmployeesData
            const allEmployeesIndex = allEmployeesData.findIndex(emp => emp.uuid === employeeUUID);
            if (allEmployeesIndex !== -1) {
                allEmployeesData[allEmployeesIndex].unread_count = 0;
            }
            
            // Update in employeesData (filtered list)
            const filteredIndex = employeesData.findIndex(emp => emp.uuid === employeeUUID);
            if (filteredIndex !== -1) {
                employeesData[filteredIndex].unread_count = 0;
            }
            
            // Update UI
            updateEmployeeElement(employeeUUID);
            
            // Refresh unread counts to ensure consistency
            await refreshUnreadCounts();
            
        } catch (error) {
            console.error('Error clearing unread badge:', error);
        }
    }

    function updateEmployeeElement(employeeUUID) {
        const employeeElement = document.querySelector(`.employee[data-employee-uuid="${employeeUUID}"]`);
        if (!employeeElement) {
            return;
        }

        const employeeData = employeesData.find(emp => emp.uuid === employeeUUID) || 
                           allEmployeesData.find(emp => emp.uuid === employeeUUID);
        
        if (!employeeData) {
            console.warn(`Employee data with UUID ${employeeUUID} not found`);
            return;
        }

        const lastMsg = employeeData.last_message ? employeeData.last_message : '🤝 Start Conversation';
        const lastTime = formatLastMessageTime(employeeData.last_message_time);
        
        // FIX: Use actual online status from employee data
        const isOnline = employeeData.is_online === true;
        const statusText = isOnline ? 'Online' : 'Offline';
        const statusClass = isOnline ? 'status-online' : 'status-offline';

        const unreadBadge = employeeData.unread_count > 0 
            ? `<span class="unread-badge-container d-inline-block position-absolute top-0 start-100 translate-middle">
                    <span class="unread-badge badge rounded-circle bg-danger">
                    ${employeeData.unread_count}
                </span>
            </span>`
            : '';

        const isActive = employeeUUID === currentlyActiveEmployeeUUID ? 'active' : '';

        employeeElement.outerHTML = `
            <div class="employee ${isActive}" data-employee-uuid="${employeeUUID}" data-employee-name="${employeeData.username}">
                <div class="employee-avatar position-relative">
                    <img src="${employeeData.profile_picture}" width="48" height="48" style="border-radius: 12px; object-fit: cover;">
                    ${unreadBadge}
                </div>
                <div class="employee-info flex-grow-1">
                    <div class="employee-name">
                        ${employeeData.username}
                    </div>
                    <div class="employee-last-message small">${lastMsg}</div>
                </div>
                <div class="employee-status">
                    <div class="status-indicator ${statusClass} small px-3 mb-2 py-1">${statusText}</div>
                    <div class="employee-time small">${lastTime}</div>
                </div>
            </div>
        `;

        // Re-add click event listener
        const newEmployeeElement = document.querySelector(`.employee[data-employee-uuid="${employeeUUID}"]`);
        if (newEmployeeElement) {
            newEmployeeElement.addEventListener('click', async function(e) {
                e.preventDefault();
                document.querySelectorAll('.employee').forEach(em => em.classList.remove('active'));
                this.classList.add('active');

                const clickedEmployeeUUID = this.getAttribute('data-employee-uuid');
                const clickedEmployeeName = this.getAttribute('data-employee-name');

                currentlyActiveEmployeeUUID = clickedEmployeeUUID;
                showLoadingState(clickedEmployeeName);

                await markMessagesAsRead(clickedEmployeeUUID);
                await clearUnreadBadge(clickedEmployeeUUID);

                fetchChatMessage(clickedEmployeeUUID, clickedEmployeeName);
            });
        }
    }

    async function refreshUnreadCounts() {
        try {
            const response = await fetch('/chat/unread_counts/');
            if (!response.ok) throw new Error('Failed to fetch unread counts');
            const unreadData = await response.json();

            // Update unread counts in both data arrays
            Object.entries(unreadData).forEach(([uuid, count]) => {
                // Update allEmployeesData
                const allEmployeesIndex = allEmployeesData.findIndex(emp => emp.uuid === uuid);
                if (allEmployeesIndex !== -1) {
                    allEmployeesData[allEmployeesIndex].unread_count = count;
                }

                // Update employeesData (filtered list)
                const filteredIndex = employeesData.findIndex(emp => emp.uuid === uuid);
                if (filteredIndex !== -1) {
                    employeesData[filteredIndex].unread_count = count;
                }

                // Update UI if not currently active
                if (uuid !== currentlyActiveEmployeeUUID) {
                    updateEmployeeElement(uuid);
                } else {
                    // Mark message as read when employee in active
                    if (count > 0) {
                        markMessagesAsRead(uuid);
                        clearUnreadBadge(uuid);
                    }
                }
            });

        } catch (error) {
            console.error('Error fetching unread counts:', error);
        }
    }

    // Add this new function to update online status
    async function refreshOnlineStatuses() {
        try {
            const response = await fetch('/chat/');
            const data = await response.json();
            
            // Update online status in both data arrays
            data.employees.forEach(updatedEmp => {
                // Update allEmployeesData
                const allEmployeesIndex = allEmployeesData.findIndex(emp => emp.uuid === updatedEmp.uuid);
                if (allEmployeesIndex !== -1) {
                    allEmployeesData[allEmployeesIndex].is_online = updatedEmp.is_online;
                }

                // Update employeesData (filtered list)
                const filteredIndex = employeesData.findIndex(emp => emp.uuid === updatedEmp.uuid);
                if (filteredIndex !== -1) {
                    employeesData[filteredIndex].is_online = updatedEmp.is_online;
                    updateEmployeeElement(updatedEmp.uuid);
                }
            });
        } catch (error) {
            console.error('Error refreshing online statuses:', error);
        }
    }

    function updateEmployeeData(employeeUUID, newLastMessage, newLastTime) {
        // Update in allEmployeesData
        const allEmployeesIndex = allEmployeesData.findIndex(emp => emp.uuid === employeeUUID);
        if (allEmployeesIndex !== -1) {
            allEmployeesData[allEmployeesIndex].last_message = newLastMessage;
            allEmployeesData[allEmployeesIndex].last_message_time = newLastTime;
        }
        
        // Update in employeesData (filtered list)
        const filteredIndex = employeesData.findIndex(emp => emp.uuid === employeeUUID);
        if (filteredIndex !== -1) {
            employeesData[filteredIndex].last_message = newLastMessage;
            employeesData[filteredIndex].last_message_time = newLastTime;
            
            updateEmployeeElement(employeeUUID);
        }
    }

    function updateEmployeeOrder(employeeUUID, newLastMessage, newLastTime) {
        // Update in allEmployeesData
        const allEmployeesIndex = allEmployeesData.findIndex(emp => emp.uuid === employeeUUID);
        if (allEmployeesIndex !== -1) {
            allEmployeesData[allEmployeesIndex].last_message = newLastMessage;
            allEmployeesData[allEmployeesIndex].last_message_time = newLastTime;
            
            // Move to top in allEmployeesData
            const employee = allEmployeesData.splice(allEmployeesIndex, 1)[0];
            allEmployeesData.unshift(employee);
        }
        
        // Update in employeesData (filtered list)
        const filteredIndex = employeesData.findIndex(emp => emp.uuid === employeeUUID);
        if (filteredIndex !== -1) {
            employeesData[filteredIndex].last_message = newLastMessage;
            employeesData[filteredIndex].last_message_time = newLastTime;
            
            // Move to top in filtered list
            const employee = employeesData.splice(filteredIndex, 1)[0];
            employeesData.unshift(employee);
            
            // Re-render the list
            renderEmployeeList();
        } else {
            // If employee is not in filtered list (due to search), still update the data
            console.error(`Employee with UUID ${employeeUUID} not found in filtered list for reordering`);
        }
    }

    function showLoadingState(employeeName) {
        const loadingHTML = `
            <div class="chat-header">
                <button class="back-button2">←</button>
                <div class="chat-header-info me-auto me-lg-0">
                    <div class="chat-header-avatar">${employeeName.charAt(0).toUpperCase()}</div>
                    <div class="my-auto">
                        <h3>${employeeName}</h3>
                    </div>
                </div>
            </div>
            <div class="chat-messages" id="chat-messages">
                <div class="loading-state">
                    <div class="loading-spinner"></div>
                    <div class="loading-text">Loading messages...</div>
                </div>
            </div>
            <div class="chat-input">
                <div class="input-group">
                    <textarea id="chat-message-input" placeholder="Type your message..." rows="1" disabled></textarea>
                    <button id="chat-message-submit" type="button" disabled><img src="/static/images/send.gif" alt="" width="30"></button>
                </div>
            </div>
        `;
        chatWindow.innerHTML = loadingHTML;

        if (window.innerWidth <= 768) {
            document.querySelector('.chat-sidebar').classList.add('hidden');
            document.querySelector('.chat-window').classList.add('active');
        }

        const backButton = document.querySelector('.back-button2');
        if (backButton) {
            backButton.addEventListener('click', handleBackButton);
        }
    }

    async function fetchChatMessage(clickedEmployeeUUID, clickedEmployeeName) {
        try {
            const response = await fetch(`/chat/${clickedEmployeeUUID}`);
            const data = await response.json();

            chatMessagesCache.set(clickedEmployeeUUID, data);
            
            // When we fetch messages for the active chat, mark them as read
            if (clickedEmployeeUUID === currentlyActiveEmployeeUUID) {
                await markMessagesAsRead(clickedEmployeeUUID);
                await clearUnreadBadge(clickedEmployeeUUID);
            }
            
            renderChatMessages(data, clickedEmployeeUUID, clickedEmployeeName);

        } catch (e) {
            console.error('Error Fetching in ChatMessage: ', e);
            showErrorState(clickedEmployeeName);
        }
    }

    function renderChatMessages(data, clickedEmployeeUUID, clickedEmployeeName) {
        let messageHTML = '';

        if (data.chat_with) {
            messageHTML = `
                <div class="chat-header">
                    <button class="back-button2">←</button>
                    <div class="chat-header-info me-auto me-lg-0">
                        <div class="chat-header-avatar">${clickedEmployeeName.charAt(0).toUpperCase()}</div>
                        <div class="my-auto">
                            <h3>${clickedEmployeeName}</h3>
                        </div>
                    </div>
                </div>
                <div class="chat-messages" id="chat-messages">
            `;

            if (data.messages && data.messages.length > 0) {
                const uniqueMessages = removeDuplicateMessages(data.messages);
                
                uniqueMessages.forEach(msg => {
                    const isSelf = msg.sender === currentEmployeeData.uuid;
                    const senderName = msg.sender_username === 'admin' ? 'Admin' : msg.sender_username;

                    messageHTML += `
                        <div class="message ${isSelf ? "self" : "other"}">
                            <div class="message-sender">
                                <img class="chat-profile_pic" src="${msg.profile}" width="20" height="20" style="border-radius:50%">
                                ${senderName}
                            </div>
                            <div class="bubble">
                                <div class="chat-content">${msg.content}</div>
                            </div>
                            <div class="message-time">
                                ${new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                            </div>
                        </div>
                    `;
                });
            } else {
                messageHTML += `
                    <div class="empty-state">
                        <div class="empty-state-icon">💬</div>
                        <div class="empty-state-text">No messages yet. Start the conversation!</div>
                    </div>
                `;
            }

            messageHTML += `
                </div>
                <div class="chat-input">
                    <div class="input-group">
                        <textarea id="chat-message-input" placeholder="Type your message..." rows="1"></textarea>
                        <button id="chat-message-submit" type="button"><img src="/static/images/send.gif" alt="" width="30"></button>
                    </div>
                </div>
            `;
            chatWindow.innerHTML = messageHTML;
            
            const chatMessages = document.getElementById("chat-messages");
            if (chatMessages) {
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
            
            currentSenderUUID = currentEmployeeData.uuid;
            currentChatID = clickedEmployeeUUID;

            const backButton = document.querySelector('.back-button2');
            if (backButton) {
                backButton.addEventListener('click', handleBackButton);
            }
            
            initChatWebsocket(currentChatID, currentSenderUUID);
            initChatInputHandlers();
            
            // After rendering messages, ensure they are marked as read
            if (clickedEmployeeUUID === currentlyActiveEmployeeUUID) {
                markMessagesAsRead(clickedEmployeeUUID);
                clearUnreadBadge(clickedEmployeeUUID);
            }
        } else {
            chatWindow.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">👥</div>
                    <div class="empty-state-text">Select an employee to start chatting</div>
                </div>
            `;
        }
    }

    function removeDuplicateMessages(messages) {
        const seen = new Set();
        return messages.filter(message => {
            const identifier = `${message.timestamp}-${message.content}-${message.sender}`;
            if (seen.has(identifier)) {
                return false;
            }
            seen.add(identifier);
            return true;
        });
    }

    function showErrorState(employeeName) {
        const errorHTML = `
            <div class="chat-header">
                <button class="back-button2">←</button>
                <div class="chat-header-info me-auto me-lg-0">
                    <div class="chat-header-avatar">${employeeName.charAt(0).toUpperCase()}</div>
                    <div class="my-auto">
                        <h3>${employeeName}</h3>
                    </div>
                </div>
            </div>
            <div class="chat-messages" id="chat-messages">
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <div class="error-text">Failed to load messages. Please try again.</div>
                    <button class="retry-btn">Retry</button>
                </div>
            </div>
            <div class="chat-input">
                <div class="input-group">
                    <textarea id="chat-message-input" placeholder="Type your message..." rows="1" disabled></textarea>
                    <button id="chat-message-submit" type="button" disabled><img src="/static/images/send.gif" alt="" width="30"></button>
                </div>
            </div>
        `;
        chatWindow.innerHTML = errorHTML;

        const backButton = document.querySelector('.back-button2');
        if (backButton) {
            backButton.addEventListener('click', handleBackButton);
        }

        const retryBtn = document.querySelector('.retry-btn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                const activeEmployee = document.querySelector('.employee.active');
                if (activeEmployee) {
                    const uuid = activeEmployee.getAttribute('data-employee-uuid');
                    const name = activeEmployee.getAttribute('data-employee-name');
                    fetchChatMessage(uuid, name);
                }
            });
        }
    }

    function handleBackButton() {
        if (window.innerWidth <= 768) {
            document.querySelector('.chat-sidebar').classList.remove('hidden');
            document.querySelector('.chat-window').classList.remove('active');
        }
    }

    function initChatInputHandlers() {
        const textarea = document.getElementById("chat-message-input");
        const sendButton = document.getElementById('chat-message-submit');

        if (!textarea || !sendButton) return;

        textarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        });

        sendButton.addEventListener('click', sendChatMessage);

        textarea.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendChatMessage();
            }
        });

        function sendChatMessage() {
            if (isSendingMessage) return;
            
            const textarea = document.getElementById("chat-message-input");
            const message = textarea.value.trim();
            
            if (message === "") return;
            
            if (currentChatSocket && currentChatSocket.readyState === WebSocket.OPEN) {
                try {
                    isSendingMessage = true;
                    
                    currentChatSocket.send(JSON.stringify({
                        "message": message,
                        "sender_uuid": currentSenderUUID,
                        "receiver_uuid": currentChatID
                    }));
                    
                    textarea.value = "";
                    textarea.style.height = 'auto';
                    textarea.focus();
                    
                    updateEmployeeData(currentChatID, message, new Date().toISOString());
                    updateEmployeeOrder(currentChatID, message, new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}));
                    
                    setTimeout(() => {
                        isSendingMessage = false;
                    }, 1000);
                    
                } catch (error) {
                    console.error('Error sending chat message:', error);
                    isSendingMessage = false;
                    initChatWebsocket(currentChatID, currentSenderUUID);
                }
            } else {
                console.warn('Chat WebSocket not connected. Attempting to reconnect...');
                initChatWebsocket(currentChatID, currentSenderUUID);
                
                setTimeout(() => {
                    if (currentChatSocket && currentChatSocket.readyState === WebSocket.OPEN) {
                        sendChatMessage();
                    }
                }, 1000);
            }
        }
    }

    function initChatWebsocket(roomId, senderId) {
        const protocol = window.location.protocol === "https:" ? "wss://" : "ws://";
        const socketUrl = protocol + window.location.host + "/ws/chat/" + roomId + "/";

        if (currentChatSocket && currentChatSocket.readyState === WebSocket.OPEN) {
            currentChatSocket.close();
        }

        if (chatHeartbeatInterval) clearInterval(chatHeartbeatInterval);
        if (chatHeartbeatTimeout) clearTimeout(chatHeartbeatTimeout);

        currentChatSocket = new WebSocket(socketUrl);

        currentChatSocket.onopen = function() {
            chatReconnectInterval = 2000;
            chatReconnectAttempts = 0;
            startChatHeartbeat();
        };

        currentChatSocket.onmessage = function(e) {
            try {
                const data = JSON.parse(e.data);
                
                resetChatHeartbeat();
                
                if (data.type === "connection_established" || data.type === "heartbeat") {
                    return;
                }
                
                const chatMessages = document.getElementById("chat-messages");
                if (!chatMessages) return;

                const emptyState = chatMessages.querySelector('.empty-state');
                if (emptyState) emptyState.remove();

                const msgDiv = document.createElement("div");
                const isSelf = data.sender === senderId;
                const senderName = data.username === 'admin' ? 'Admin' : data.username;

                msgDiv.classList.add("message");
                msgDiv.classList.add(isSelf ? "self" : "other");

                msgDiv.innerHTML = `
                    <div class="message-sender">
                        <img class="chat-profile_pic" src="${data.profile || ''}" width="20" height="20" style="border-radius:50%">
                        ${senderName}
                    </div>
                    <div class="bubble">
                        <div class="chat-content">${data.content}</div>
                    </div>
                    <div class="message-time">
                        ${new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                    </div>
                `;

                chatMessages.appendChild(msgDiv);
                chatMessages.scrollTop = chatMessages.scrollHeight;

                const currentTime = new Date().toISOString();
                const currentDisplayTime = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
                
                // Get the correct employee UUID - this is the key fix
                const messageSenderUUID = data.sender_uuid || roomId;
                
                // Update employee data with proper timestamp
                updateEmployeeData(messageSenderUUID, data.content, currentTime);
                
                // ALWAYS reorder when a new message arrives, whether sent or received
                updateEmployeeOrder(messageSenderUUID, data.content, currentDisplayTime);

                // If this is a message from another user in the active chat, mark it as read immediately
                if (!isSelf && roomId === currentlyActiveEmployeeUUID) {
                    markMessagesAsRead(roomId);
                    clearUnreadBadge(roomId);
                } else if (!isSelf) {
                    // If message is from another user but not in active chat, refresh unread counts
                    refreshUnreadCounts();
                }

                chatMessagesCache.delete(roomId);

            } catch (error) {
                console.error('Error processing WebSocket message:', error);
            }
        };

        currentChatSocket.onerror = function(error) {
            console.error('Chat WebSocket error:', error);
        };

        currentChatSocket.onclose = function(e) {
            console.warn(`Chat WebSocket closed. Code: ${e.code}, Reason: ${e.reason}`);
            
            if (chatHeartbeatInterval) clearInterval(chatHeartbeatInterval);
            if (chatHeartbeatTimeout) clearTimeout(chatHeartbeatTimeout);
            
            if (e.code === 1000) return;
            
            chatReconnectAttempts += 1;
            let timeout = Math.min(chatReconnectInterval * chatReconnectAttempts, chatMaxReconnectInterval);
            
            setTimeout(() => {
                initChatWebsocket(roomId, senderId);
            }, timeout);
        };

        function startChatHeartbeat() {
            chatHeartbeatInterval = setInterval(() => {
                if (currentChatSocket && currentChatSocket.readyState === WebSocket.OPEN) {
                    try {
                        currentChatSocket.send(JSON.stringify({
                            "type": "heartbeat"
                        }));
                        
                        chatHeartbeatTimeout = setTimeout(() => {
                            console.warn('Chat heartbeat timeout, closing connection');
                            currentChatSocket.close();
                        }, 5000);
                    } catch (error) {
                        console.error('Error sending chat heartbeat:', error);
                    }
                }
            }, 30000);
        }

        function resetChatHeartbeat() {
            if (chatHeartbeatTimeout) clearTimeout(chatHeartbeatTimeout);
        }
    }

    // UI Event Handlers
    const chatBtn = document.querySelector('.chat-btn');
    const meetingBtn = document.querySelector('.meeting-btn');
    const chat_employee_list = document.querySelector('.chat_employee_list');
    const meeting = document.querySelector('.meeting');

    if (meetingBtn) {
        meetingBtn.addEventListener('click', () => {
            meeting.classList.remove('d-none');
            chat_employee_list.classList.add('d-none');
        });
    }

    if (chatBtn) {
        chatBtn.addEventListener('click', () => {
            chat_employee_list.classList.remove('d-none');
            meeting.classList.add('d-none');
        });
    }

    const btnClose1 = document.querySelector('.close1');
    const btnJoin = document.querySelector('.btn-join');

    if (btnJoin) {
        btnJoin.addEventListener('click', () => {
            document.querySelector('.join-parent').classList.remove('d-none');
        })
    }

    if (btnClose1) {
        btnClose1.addEventListener('click', () => {
            document.querySelector('.join-parent').classList.add('d-none');
        });
    }

    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            document.querySelector('.chat-sidebar').classList.remove('hidden');
            document.querySelector('.chat-window').classList.remove('active');
        }
    });

    // Initialize
    fetchEmployeeList();

    // Refresh unread counts every second
    setInterval(refreshUnreadCounts, 1000);
    
    // Refresh online statuses every 5 seconds
    setInterval(refreshOnlineStatuses, 5000);
});