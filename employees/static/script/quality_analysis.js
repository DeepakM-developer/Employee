document.addEventListener('DOMContentLoaded', () => {
    const project_list = document.querySelector('.project_members_list');
    const projectWindow = document.querySelector('.project-window');
    let clickedProjectID = null;
    let currentlyEditing = null;
    let originalCardState = null;
    let canEdit = false;

    // Add custom styles for display
    const additionalStyles = `
        .display-images-grid {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin: 10px 0;
        }

        .display-image-item {
            border: 1px solid #dee2e6;
            border-radius: 4px;
            padding: 4px;
            background: white;
            transition: transform 0.2s;
        }

        .display-image-item:hover {
            transform: translateY(-2px);
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        }

        .display-image {
            transition: transform 0.2s;
            border-radius: 3px;
        }

        .display-image:hover {
            transform: scale(1.05);
        }

        .display-checklist-item {
            display: flex;
            align-items: flex-start;
            margin-bottom: 6px;
            padding: 4px 0;
            font-size: 14px;
        }

        .display-checklist-item i {
            margin-top: 2px;
            min-width: 16px;
        }

        .message-content {
            line-height: 1;
            height: 150px;
            overflow-y: auto;
            padding: 12px;
            background: #f8f9fa;
            border-radius: 4px;
            border: 1px solid #e9ecef;
        }

        .card {
            transition: all 0.3s ease;
            height: fit-content;
        }

        .card:hover {
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            cursor: pointer;
        }

        .card-title {
            font-weight: 600;
            color: #2c3e50;
            border-bottom: 2px solid #3498db;
            padding-bottom: 8px;
            margin-bottom: 12px;
        }

        .no-content-placeholder {
            color: #6c757d;
            font-style: italic;
            text-align: center;
            padding: 50px;
        }

        .images-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
            gap: 10px;
            margin: 10px 0;
        }

        .image-item {
            position: relative;
            border: 1px solid #dee2e6;
            border-radius: 6px;
            padding: 8px;
            background: white;
        }

        .image-container {
            position: relative;
            display: inline-block;
        }

        .clickable-image {
            max-width: 100%;
            max-height: 120px;
            object-fit: contain;
            border-radius: 4px;
            cursor: pointer;
        }

        .delete-image {
            position: absolute;
            top: 5px;
            right: 5px;
            background: #dc3545;
            color: white;
            border: none;
            border-radius: 50%;
            width: 24px;
            height: 24px;
            font-size: 14px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .image-drop-zone {
            border: 2px dashed #dee2e6;
            border-radius: 8px;
            padding: 30px;
            text-align: center;
            color: #6c757d;
            background: #f8f9fa;
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .image-drop-zone:hover, .image-drop-zone.drag-over {
            border-color: #007bff;
            background: #e7f3ff;
            color: #007bff;
        }

        .checklist-container {
            margin: 10px 0;
        }

        .checklist-item {
            display: flex;
            align-items: center;
            margin-bottom: 8px;
            padding: 8px;
            border-radius: 4px;
            background: #f8f9fa;
            color: black;
        }

        .checklist-checkbox {
            margin-right: 12px;
            transform: scale(1.2);
        }

        .checklist-text {
            flex: 1;
            min-height: 20px;
            border: none;
            background: transparent;
            outline: none;
        }

        .checklist-delete-btn {
            background: none;
            border: none;
            color: #dc3545;
            cursor: pointer;
            font-size: 18px;
            margin-left: auto;
            padding: 0 8px;
        }

        .add-checklist-item {
            cursor: pointer;
            color: #6c757d;
            font-style: italic;
        }

        .checklist-plus {
            margin-right: 12px;
            font-size: 18px;
            color: #007bff;
        }

        .text-input-container {
            margin: 15px 0;
        }

        .text-input-area {
            width: 100%;
            min-height: 100px;
            border: 1px solid #ced4da;
            border-radius: 4px;
            padding: 10px;
            font-family: inherit;
            resize: vertical;
        }

        .notes-section {
            margin: 15px 0;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            border-left: 4px solid #007bff;
        }

        .notes-section h6 {
            color: #007bff;
            margin-bottom: 10px;
            font-weight: 600;
        }

        .notes-content {
            background: white;
            padding: 12px;
            border-radius: 4px;
            border: 1px solid #e9ecef;
            white-space: pre-wrap;
            line-height: 1.5;
        }

        .full-width-card {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 90%;
            max-width: 800px;
            max-height: 90vh;
            z-index: 1050;
            background: white;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            border-radius: 8px;
            overflow-y: auto;
        }

        .card-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            z-index: 1040;
        }

        .image-modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
            cursor: zoom-out;
        }

        .image-modal-content {
            max-width: 90%;
            max-height: 90%;
            position: relative;
        }

        .empty-card {
            min-height: 200px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
    `;

    // Inject styles
    const styleSheet = document.createElement('style');
    styleSheet.textContent = additionalStyles;
    document.head.appendChild(styleSheet);

    async function projectList() {
        try {
            const response = await fetch('/project/');
            const data = await response.json();

            let projectHTML = '';
            data.projects.forEach(proj => {
                projectHTML += `
                    <div class="project_name" data-project-id="${proj.id}" data-project-name="${proj.name}">
                        <div class="project_avatar">${proj.name.charAt(0)}</div>
                        <div class="project_info">
                            <div class="project-name">${proj.name}</div>
                            <div class="project-members">${proj.members} members</div>
                        </div>
                    </div>
                `;
            });
            project_list.innerHTML = projectHTML;

            document.querySelectorAll('.project_name').forEach(link => {
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    document.querySelectorAll('.project_name').forEach(g => g.classList.remove('active'));
                    this.classList.add('active');
                    clickedProjectID = this.getAttribute('data-project-id');
                    clickedProjectName = this.getAttribute('data-project-name');

                    fetchProjectMessage(clickedProjectID);
                });
            });
        } catch (e) {
            console.error('Error Fetching Project List: ', e);
        }
    }
    projectList();

    async function fetchProjectMessage(clickedProjectID) {
        try {
            const response = await fetch(`/project_messages/${clickedProjectID}/`);
            
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                throw new Error(`Server returned HTML instead of JSON. Status: ${response.status}`);
            }
            
            const data = await response.json();
            currentEmployeeDesignation = data.designation;
            canEdit = data.can_edit;
            
            if (!response.ok) {
                throw new Error(data.message || `HTTP error! status: ${response.status}`);
            }

            let messagesHTML = '';

            messagesHTML += `
                <div class="d-flex justify-content-between align-items-center mt-3 mb-3">
                    <button class="back-button3 btn btn-outline-secondary">← Back</button>
                </div>
            `;

            // Always show the cards, even if no messages exist
            if (data.project_messages && data.project_messages.length > 0) {
                data.project_messages.forEach((msg, index) => {
                    messagesHTML += createMessageRow(msg, index);
                });
            } else {
                // Show empty cards when no messages exist
                messagesHTML += createEmptyMessageRow();
            }

            projectWindow.innerHTML = messagesHTML;

            if (window.innerWidth <= 768) {
                const sidebar = document.querySelector('.project-chat-sidebar');
                const chatWindow = document.querySelector('.project-chat-window');
                
                if (sidebar) {
                    sidebar.classList.add('hidden');
                }
                if (chatWindow) {
                    chatWindow.classList.add('active');
                }
            }

            setTimeout(() => {
                const backButton = document.querySelector('.back-button3');
                if (backButton) {
                    backButton.replaceWith(backButton.cloneNode(true));
                    const newBackButton = document.querySelector('.back-button3');
                    newBackButton.addEventListener('click', handleBackButton);
                }
            }, 0);

            setupCardEventListeners();
            setupDisplayImageClickHandlers();

        } catch (error) {
            console.error('Error Fetching ProjectMessages: ', error);
            projectWindow.innerHTML = `<div class="alert alert-danger">Error loading messages: ${error.message}</div>`;
        }
    }

    function createMessageRow(msg, index) {
        return `
        <div class="row message-row mx-2" data-index="${index}" data-message-id="${msg.id}">
            <div class="col-12 col-md-6">
                <div class="card bg-light text-dark">
                    <div class="card-body">
                        <div class="card-title">P1</div>
                        <div class="card-content">
                            <div class="message-content">
                                ${formatDisplayContent(msg.p1)}
                            </div>
                            <div class="images-section mb-3" style="display: none;"></div>
                            <div class="checklist-section mb-3" style="display: none;"></div>
                            <div class="text-input-section mb-3" style="display: none;"></div>
                            <div class="card-message" style="display: none;"></div>
                        </div>
                        <div class="action-buttons" style="display: none;">
                            <button class="btn btn-primary save-btn">Save</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-12 col-md-6">
                <div class="card bg-light text-dark">
                    <div class="card-body">
                        <div class="card-title">P2</div>
                        <div class="card-content">
                            <div class="message-content">
                                ${formatDisplayContent(msg.p2)}
                            </div>
                            <div class="images-section mb-3" style="display: none;"></div>
                            <div class="checklist-section mb-3" style="display: none;"></div>
                            <div class="text-input-section mb-3" style="display: none;"></div>
                            <div class="card-message" style="display: none;"></div>
                        </div>
                        <div class="action-buttons" style="display: none;">
                            <button class="btn btn-primary save-btn">Save</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-12 col-md-6">
                <div class="card bg-light text-dark">
                    <div class="card-body">
                        <div class="card-title">P3</div>
                        <div class="card-content">
                            <div class="message-content">
                                ${formatDisplayContent(msg.p3)}
                            </div>
                            <div class="images-section mb-3" style="display: none;"></div>
                            <div class="checklist-section mb-3" style="display: none;"></div>
                            <div class="text-input-section mb-3" style="display: none;"></div>
                            <div class="card-message" style="display: none;"></div>
                        </div>
                        <div class="action-buttons" style="display: none;">
                            <button class="btn btn-primary save-btn">Save</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-12 col-md-6">
                <div class="card bg-light text-dark">
                    <div class="card-body">
                        <div class="card-title">P4</div>
                        <div class="card-content">
                            <div class="message-content">
                                ${formatDisplayContent(msg.p4)}
                            </div>
                            <div class="images-section mb-3" style="display: none;"></div>
                            <div class="checklist-section mb-3" style="display: none;"></div>
                            <div class="text-input-section mb-3" style="display: none;"></div>
                            <div class="card-message" style="display: none;"></div>
                        </div>
                        <div class="action-buttons" style="display: none;">
                            <button class="btn btn-primary save-btn">Save</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        `;
    }

    function createEmptyMessageRow() {
        return `
        <div class="row message-row mx-2" data-index="0" data-message-id="new">
            <div class="col-12 col-md-6">
                <div class="card bg-light text-dark empty-card">
                    <div class="card-body">
                        <div class="card-title">P1</div>
                        <div class="card-content">
                            <div class="message-content">
                                <div class="no-content-placeholder">Click to add content</div>
                            </div>
                            <div class="images-section mb-3" style="display: none;"></div>
                            <div class="checklist-section mb-3" style="display: none;"></div>
                            <div class="text-input-section mb-3" style="display: none;"></div>
                            <div class="card-message" style="display: none;"></div>
                        </div>
                        <div class="action-buttons" style="display: none;">
                            <button class="btn btn-primary save-btn">Save</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-12 col-md-6">
                <div class="card bg-light text-dark empty-card">
                    <div class="card-body">
                        <div class="card-title">P2</div>
                        <div class="card-content">
                            <div class="message-content">
                                <div class="no-content-placeholder">Click to add content</div>
                            </div>
                            <div class="images-section mb-3" style="display: none;"></div>
                            <div class="checklist-section mb-3" style="display: none;"></div>
                            <div class="text-input-section mb-3" style="display: none;"></div>
                            <div class="card-message" style="display: none;"></div>
                        </div>
                        <div class="action-buttons" style="display: none;">
                            <button class="btn btn-primary save-btn">Save</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-12 col-md-6">
                <div class="card bg-light text-dark empty-card">
                    <div class="card-body">
                        <div class="card-title">P3</div>
                        <div class="card-content">
                            <div class="message-content">
                                <div class="no-content-placeholder">Click to add content</div>
                            </div>
                            <div class="images-section mb-3" style="display: none;"></div>
                            <div class="checklist-section mb-3" style="display: none;"></div>
                            <div class="text-input-section mb-3" style="display: none;"></div>
                            <div class="card-message" style="display: none;"></div>
                        </div>
                        <div class="action-buttons" style="display: none;">
                            <button class="btn btn-primary save-btn">Save</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-12 col-md-6">
                <div class="card bg-light text-dark empty-card">
                    <div class="card-body">
                        <div class="card-title">P4</div>
                        <div class="card-content">
                            <div class="message-content">
                                <div class="no-content-placeholder">Click to add content</div>
                            </div>
                            <div class="images-section mb-3" style="display: none;"></div>
                            <div class="checklist-section mb-3" style="display: none;"></div>
                            <div class="text-input-section mb-3" style="display: none;"></div>
                            <div class="card-message" style="display: none;"></div>
                        </div>
                        <div class="action-buttons" style="display: none;">
                            <button class="btn btn-primary save-btn">Save</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        `;
    }

    function formatDisplayContent(content) {
        if (!content || content.trim() === '') {
            return '<div class="no-content-placeholder">Click to add content</div>';
        }
        
        let displayContent = content;
        
        // Extract and render images
        const images = extractImagesFromContent(content);
        if (images.length > 0) {
            let imagesHTML = '<div class="display-images-grid">';
            images.forEach(img => {
                imagesHTML += `
                    <div class="display-image-item">
                        <img src="${img.src}" alt="${img.alt}" class="display-image clickable-image">
                    </div>
                `;
            });
            imagesHTML += '</div>';
            displayContent = displayContent.replace(/\[IMAGES_START\][\s\S]*?\[IMAGES_END\]/g, imagesHTML);
        }
        
        // Extract and render notes section for editors only
        const notesContent = extractNotesFromContent(content);
        if (canEdit && notesContent) {
            displayContent += `
                <div class="notes-section">
                    <h6>Notes (Editors Only)</h6>
                    <div class="notes-content">${notesContent}</div>
                </div>
            `;
        }
        
        // Format checklist items for display
        displayContent = displayContent
            .replace(/\[ \] (.*)/g, '<div class="display-checklist-item"><i class="far fa-square text-muted me-2"></i><span>$1</span></div>')
            .replace(/\[x\] (.*)/gi, '<div class="display-checklist-item"><i class="far fa-check-square text-success me-2"></i><span style="text-decoration: line-through; opacity: 0.7;">$1</span></div>')
            .replace(/\n/g, '<br>')
            // Remove any remaining image markers and notes markers
            .replace(/\[IMAGES_START\]|\[IMAGES_END\]|\[IMAGE:[^\]]+\]|\[NOTES_START\]|\[NOTES_END\]/g, '');
        
        // Clean up extra line breaks
        displayContent = displayContent.replace(/(<br>\s*){3,}/g, '<br><br>');
        
        return displayContent || '<div class="no-content-placeholder">Click to add content</div>';
    }

    function extractNotesFromContent(content) {
        const lines = content.split('\n');
        let inNotesSection = false;
        let notesContent = '';
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (trimmedLine === '[NOTES_START]') {
                inNotesSection = true;
                continue;
            }
            
            if (trimmedLine === '[NOTES_END]') {
                inNotesSection = false;
                continue;
            }
            
            if (inNotesSection) {
                notesContent += line + '\n';
            }
        }
        
        return notesContent.trim();
    }

    function extractImagesFromContent(content) {
        const images = [];
        const lines = content.split('\n');
        let inImagesSection = false;
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (trimmedLine === '[IMAGES_START]') {
                inImagesSection = true;
                continue;
            }
            
            if (trimmedLine === '[IMAGES_END]') {
                inImagesSection = false;
                continue;
            }
            
            if (inImagesSection && trimmedLine.startsWith('[IMAGE:')) {
                const imageSrc = trimmedLine.substring(7, trimmedLine.length - 1);
                images.push({
                    src: imageSrc,
                    alt: 'Project image'
                });
            }
        }
        
        return images;
    }

    function setupDisplayImageClickHandlers() {
        document.removeEventListener('click', handleDisplayImageClick);
        document.addEventListener('click', handleDisplayImageClick);
    }

    function handleDisplayImageClick(e) {
        if (e.target.classList.contains('clickable-image') && !e.target.closest('.image-item')) {
            e.stopPropagation();
            showImageInBigView(e.target.src, e.target.alt);
        }
    }

    function handleBackButton() {
        if (window.innerWidth <= 768) {
            const sidebar = document.querySelector('.project-chat-sidebar');
            const chatWindow = document.querySelector('.project-chat-window');
            
            if (sidebar) {
                sidebar.classList.remove('hidden');
            }
            
            if (chatWindow) {
                chatWindow.classList.remove('active');
            }
        }
    }

    function setupCardEventListeners() {
        document.querySelectorAll('.card').forEach(card => {
            card.addEventListener('click', function(e) {
                if (e.target.classList.contains('checklist-checkbox') || 
                    e.target.classList.contains('checklist-text') ||
                    e.target.classList.contains('text-input-area') ||
                    e.target.closest('.checklist-item') ||
                    e.target.closest('.text-input-container') ||
                    e.target.classList.contains('clickable-image')) {
                    return;
                }
                
                if (currentlyEditing && currentlyEditing !== this) {
                    saveCard(currentlyEditing);
                }
                
                if (e.target.classList.contains('save-btn') || 
                    e.target.classList.contains('image-item') ||
                    e.target.classList.contains('delete-image') ||
                    e.target.classList.contains('add-checklist-item') ||
                    e.target.classList.contains('card-close-btn') ||
                    e.target.closest('.image-item')) {
                    return;
                }
                
                toggleEditMode(this);
            });
        });

        document.querySelectorAll('.save-btn').forEach(button => {
            button.addEventListener('click', function(e) {
                e.stopPropagation();
                const card = this.closest('.card');
                saveCard(card);
            });
        });

        document.addEventListener('keydown', function(e) {
            if (!currentlyEditing) return;
            
            if (e.key === 'Enter' && e.ctrlKey) {
                e.preventDefault();
                saveCard(currentlyEditing);
            } else if (e.key === 'Escape') {
                cancelEdit(currentlyEditing);
            }
        });
    }

    function canAddItems() {
        return canEdit;
    }

    function toggleEditMode(card) {
        const actionButtons = card.querySelector('.action-buttons');
        const imagesSection = card.querySelector('.images-section');
        const checklistSection = card.querySelector('.checklist-section');
        const textInputSection = card.querySelector('.text-input-section');
        const messageContent = card.querySelector('.message-content');
        
        if (card.classList.contains('editing')) {
            return;
        } else {
            expandCardToFullWidth(card);
            card.classList.add('editing');
            actionButtons.style.display = 'flex';
            imagesSection.style.display = 'block';
            checklistSection.style.display = 'block';
            
            if (messageContent) {
                messageContent.style.display = 'none';
            }
            
            if (canAddItems()) {
                textInputSection.style.display = 'block';
                // initializeTextInputSection(textInputSection);
            } else {
                textInputSection.style.display = 'none';
            }
            
            currentlyEditing = card;
            
            loadExistingData(card);
            
            if (canAddItems()) {
                enableImageHandling(card);
            }
            
            if (canAddItems()) {
                enableChecklistHandling(card);
            }
        }
    }

    // function initializeTextInputSection(textInputSection) {
    //     textInputSection.innerHTML = `
    //         <div class="text-input-container">
    //             <label class="form-label">Add Notes (Editors Only):</label>
    //             <textarea class="form-control text-input-area" rows="4" placeholder="Enter notes visible only to editors..."></textarea>
    //         </div>
    //     `;
    // }

    function loadExistingData(card) {
        const row = card.closest('.message-row');
        const rowIndex = parseInt(row.getAttribute('data-index'));
        const cardTitle = card.querySelector('.card-title').textContent;
        
        // For new empty cards, initialize with empty data
        if (row.getAttribute('data-message-id') === 'new') {
            const checklistSection = card.querySelector('.checklist-section');
            const imagesSection = card.querySelector('.images-section');
            const textInputSection = card.querySelector('.text-input-section');
            
            renderChecklist(checklistSection, []);
            renderImages(imagesSection, []);
            
            if (canAddItems()) {
                renderTextInput(textInputSection, '');
            }
            return;
        }
        
        fetch(`/project_messages/${clickedProjectID}/`)
            .then(response => response.json())
            .then(data => {
                if (data.project_messages && data.project_messages[rowIndex]) {
                    const existingContent = data.project_messages[rowIndex][cardTitle.toLowerCase()] || '';
                    
                    const checklistData = parseChecklistFromContent(existingContent);
                    const checklistSection = card.querySelector('.checklist-section');
                    renderChecklist(checklistSection, checklistData);
                    
                    const imagesData = parseImagesFromContent(existingContent);
                    const imagesSection = card.querySelector('.images-section');
                    renderImages(imagesSection, imagesData);
                    
                    if (canAddItems()) {
                        const notesData = parseNotesFromContent(existingContent);
                        const textInputSection = card.querySelector('.text-input-section');
                        renderTextInput(textInputSection, notesData);
                    }
                }
            })
            .catch(error => {
                console.error('Error loading existing data:', error);
            });
    }

    function parseNotesFromContent(content) {
        const lines = content.split('\n');
        let inNotesSection = false;
        let notesContent = '';
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (trimmedLine === '[NOTES_START]') {
                inNotesSection = true;
                continue;
            }
            
            if (trimmedLine === '[NOTES_END]') {
                inNotesSection = false;
                continue;
            }
            
            if (inNotesSection) {
                notesContent += line + '\n';
            }
        }
        
        return notesContent.trim();
    }

    function renderTextInput(textInputSection, notesData) {
        const textarea = textInputSection.querySelector('.text-input-area');
        if (textarea) {
            textarea.value = notesData || '';
        }
    }

    function parseChecklistFromContent(content) {
        const checklistData = [];
        const lines = content.split('\n');
        let inImagesSection = false;
        let inNotesSection = false;
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (trimmedLine === '[IMAGES_START]') {
                inImagesSection = true;
                continue;
            }
            
            if (trimmedLine === '[IMAGES_END]') {
                inImagesSection = false;
                continue;
            }
            
            if (trimmedLine === '[NOTES_START]') {
                inNotesSection = true;
                continue;
            }
            
            if (trimmedLine === '[NOTES_END]') {
                inNotesSection = false;
                continue;
            }
            
            if (inImagesSection || inNotesSection) {
                continue;
            }
            
            if (trimmedLine.startsWith('[ ] ')) {
                checklistData.push({
                    text: trimmedLine.substring(4),
                    checked: false,
                    type: 'checklist'
                });
            } else if (trimmedLine.startsWith('[x] ') || trimmedLine.startsWith('[X] ')) {
                checklistData.push({
                    text: trimmedLine.substring(4),
                    checked: true,
                    type: 'checklist'
                });
            } else if (trimmedLine && !trimmedLine.startsWith('[')) {
                checklistData.push({
                    text: trimmedLine,
                    checked: false,
                    type: 'checklist'
                });
            }
        }
        
        return checklistData;
    }

    function parseImagesFromContent(content) {
        const imagesData = [];
        const lines = content.split('\n');
        let inImagesSection = false;
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (trimmedLine === '[IMAGES_START]') {
                inImagesSection = true;
                continue;
            }
            
            if (trimmedLine === '[IMAGES_END]') {
                inImagesSection = false;
                continue;
            }
            
            if (inImagesSection && trimmedLine.startsWith('[IMAGE:')) {
                const imageSrc = trimmedLine.substring(7, trimmedLine.length - 1);
                imagesData.push({
                    src: imageSrc,
                    alt: 'Saved image'
                });
            }
        }
        
        return imagesData;
    }

    function renderImages(imagesSection, imagesData) {
        imagesSection.innerHTML = `
            <div class="image-drop-zone">
                ${canEdit ? 'Paste images here or click to select' : 'Images will display here'}
            </div>
            <div class="mt-2">
                ${canEdit ? '<input type="file" class="form-control file-input" multiple accept="image/*">' : ''}
            </div>`;
        
        if (imagesData.length > 0) {
            const dropZone = imagesSection.querySelector('.image-drop-zone');
            dropZone.textContent = '';
            dropZone.classList.remove('image-drop-zone');
            dropZone.classList.add('images-grid');
            
            imagesData.forEach(image => {
                const imageItem = document.createElement('div');
                imageItem.className = 'image-item';
                imageItem.innerHTML = `
                    <div class="image-container">
                        <img src="${image.src}" alt="${image.alt}" class="clickable-image">
                        ${canAddItems() ? '<button class="delete-image" title="Remove image">&times;</button>' : ''}
                    </div>
                    <div class="image-filename">${image.alt}</div>
                `;
                
                if (canAddItems()) {
                    const deleteBtn = imageItem.querySelector('.delete-image');
                    deleteBtn.addEventListener('click', function(e) {
                        e.stopPropagation();
                        imageItem.remove();
                        updateDropZoneVisibility(imagesSection);
                    });
                }
                
                const imgElement = imageItem.querySelector('.clickable-image');
                imgElement.addEventListener('click', function(e) {
                    e.stopPropagation();
                    showImageInBigView(this.src, this.alt);
                });
                
                dropZone.appendChild(imageItem);
            });
        }
        
        // Add event listener for file input
        if (canAddItems()) {
            const fileInput = imagesSection.querySelector('.file-input');
            if (fileInput) {
                fileInput.addEventListener('change', function(e) {
                    handleFileInput(e, imagesSection);
                });
            }
            
            // Also make the drop zone clickable to trigger file input
            const dropZone = imagesSection.querySelector('.image-drop-zone');
            if (dropZone) {
                dropZone.addEventListener('click', function(e) {
                    if (fileInput && !e.target.classList.contains('clickable-image')) {
                        fileInput.click();
                    }
                });
            }
        }
    }

    function enableImageHandling(card) {
        const imagesSection = card.querySelector('.images-section');
        
        // Handle paste
        card.addEventListener('paste', function(e) {
            handleImagePaste(e, imagesSection);
        });
        
        const dropZone = imagesSection.querySelector('.image-drop-zone');
        if (dropZone) {
            // Handle drag and drop
            dropZone.addEventListener('dragover', function(e) {
                e.preventDefault();
                dropZone.classList.add('drag-over');
            });
            
            dropZone.addEventListener('dragleave', function(e) {
                e.preventDefault();
                dropZone.classList.remove('drag-over');
            });
            
            dropZone.addEventListener('drop', function(e) {
                e.preventDefault();
                dropZone.classList.remove('drag-over');
                handleImageDrop(e, imagesSection);
            });
            
            // Handle click on drop zone to trigger file input
            if (canAddItems()) {
                const fileInput = imagesSection.querySelector('.file-input');
                dropZone.addEventListener('click', function(e) {
                    if (fileInput && !e.target.classList.contains('clickable-image')) {
                        fileInput.click();
                    }
                });
            }
        }
        
        // Handle file input change
        const fileInput = imagesSection.querySelector('.file-input');
        if (fileInput && canAddItems()) {
            fileInput.addEventListener('change', function(e) {
                handleFileInput(e, imagesSection);
            });
        }
    }

    function enableChecklistHandling(card) {
        // Checklist functionality for QA and Admin only
    }

    function handleFileInput(e, imagesSection) {
        if (!canAddItems()) return;
        
        const files = e.target.files;
        
        for (let file of files) {
            if (file.type.indexOf('image') !== -1) {
                const reader = new FileReader();
                
                reader.onload = function(e) {
                    addImageToSection(imagesSection, e.target.result, file.name);
                    // Clear the input to allow selecting the same file again
                    e.target.closest('.images-section').querySelector('.file-input').value = '';
                };
                
                reader.onerror = function() {
                    console.error('Error reading file:', file.name);
                };
                
                reader.readAsDataURL(file);
            }
        }
    }
    
    function renderChecklist(checklistSection, checklistData) {
        checklistSection.innerHTML = '';
        
        if (checklistData.length === 0) {
            if (canAddItems()) {
                const addButton = document.createElement('button');
                addButton.className = 'btn btn-outline-primary btn-sm add-checklist-btn';
                addButton.innerHTML = '+ Add Checklist';
                addButton.addEventListener('click', function(e) {
                    e.stopPropagation();
                    addChecklistItem(checklistSection);
                });
                checklistSection.appendChild(addButton);
            } else {
                const noChecklistMsg = document.createElement('div');
                noChecklistMsg.className = 'text-muted';
                noChecklistMsg.textContent = 'No checklist items available';
                checklistSection.appendChild(noChecklistMsg);
            }
            return;
        }
        
        const checklistContainer = document.createElement('div');
        checklistContainer.className = 'checklist-container';
        
        checklistData.forEach((item, index) => {
            const checklistItem = createChecklistItem(item.text, item.checked);
            checklistContainer.appendChild(checklistItem);
        });
        
        if (canAddItems()) {
            const addItemButton = document.createElement('div');
            addItemButton.className = 'checklist-item add-checklist-item';
            addItemButton.innerHTML = `
                <span class="checklist-plus">+</span>
                <span class="checklist-text" contenteditable="false">Add item</span>
            `;
            addItemButton.addEventListener('click', function(e) {
                e.stopPropagation();
                const newItem = createChecklistItem('', false);
                checklistContainer.insertBefore(newItem, addItemButton);
                const newInput = newItem.querySelector('.checklist-text');
                newInput.focus();
            });
            
            checklistContainer.appendChild(addItemButton);
        }
        
        checklistSection.appendChild(checklistContainer);
    }

    function createChecklistItem(text = '', checked = false) {
        const checklistItem = document.createElement('div');
        checklistItem.className = 'checklist-item';
        checklistItem.style.cssText = `
            display: flex;
            align-items: center;
            margin-bottom: 8px;
            padding: 8px;
            border-radius: 4px;
            background: #f8f9fa;
            color: black;
        `;
        
        const deleteButtonHtml = canAddItems() ? 
            `<button class="checklist-delete-btn" style="
                background: none;
                border: none;
                color: #dc3545;
                cursor: pointer;
                font-size: 18px;
                margin-left: auto;
                padding: 0 8px;
            ">&times;</button>` : '';
        
        checklistItem.innerHTML = `
            <input type="checkbox" class="checklist-checkbox" ${checked ? 'checked' : ''} style="
                margin-right: 12px;
                transform: scale(1.2);
            " ${!canAddItems() ? 'onclick="this.disabled = false;"' : ''}>
            <span class="checklist-text" contenteditable="${canAddItems()}" style="
                flex: 1;
                ${checked ? 'text-decoration: line-through; opacity: 0.7;' : ''}
                ${!canAddItems() ? 'cursor: default;' : 'min-height: 20px;'}
                border: none;
                background: transparent;
                outline: none;
            ">${text}</span>
            ${deleteButtonHtml}
        `;
        
        const checkbox = checklistItem.querySelector('.checklist-checkbox');
        const textElement = checklistItem.querySelector('.checklist-text');
        const deleteBtn = checklistItem.querySelector('.checklist-delete-btn');
        
        checkbox.addEventListener('change', function(e) {
            e.stopPropagation();
            if (this.checked) {
                textElement.style.textDecoration = 'line-through';
                textElement.style.opacity = '0.7';
            } else {
                textElement.style.textDecoration = 'none';
                textElement.style.opacity = '1';
            }
            
            if (!canAddItems() && currentlyEditing) {
                const card = currentlyEditing;
                setTimeout(() => {
                    saveCardSilently(card);
                }, 500);
            }
        });
        
        if (checked) {
            textElement.style.textDecoration = 'line-through';
            textElement.style.opacity = '0.7';
        }
        
        if (canAddItems()) {
            textElement.addEventListener('focus', function(e) {
                e.stopPropagation();
                if (this.textContent === 'Add item') {
                    this.textContent = '';
                }
            });
            
            textElement.addEventListener('blur', function(e) {
                e.stopPropagation();
                if (!this.textContent.trim()) {
                    this.textContent = 'Add item';
                }
            });
            
            textElement.addEventListener('keydown', function(e) {
                e.stopPropagation();
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const parentContainer = checklistItem.parentElement;
                    const newItem = createChecklistItem('', false);
                    parentContainer.insertBefore(newItem, checklistItem.nextElementSibling);
                    const newInput = newItem.querySelector('.checklist-text');
                    newInput.focus();
                } else if (e.key === 'Backspace' && !this.textContent) {
                    e.preventDefault();
                    const parentContainer = checklistItem.parentElement;
                    if (parentContainer.children.length > 2) {
                        checklistItem.remove();
                        const prevItem = parentContainer.querySelector('.checklist-item:not(.add-checklist-item)');
                        if (prevItem) {
                            prevItem.querySelector('.checklist-text').focus();
                        }
                    }
                }
            });
            
            if (deleteBtn) {
                deleteBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    checklistItem.remove();
                });
            }
        } else {
            textElement.style.cursor = 'default';
            textElement.addEventListener('click', function(e) {
                e.stopPropagation();
            });
        }
        
        return checklistItem;
    }

    function addChecklistItem(checklistSection) {
        if (!canAddItems()) return;
        
        let checklistContainer = checklistSection.querySelector('.checklist-container');
        
        if (!checklistContainer) {
            checklistContainer = document.createElement('div');
            checklistContainer.className = 'checklist-container';
            checklistSection.innerHTML = '';
            checklistSection.appendChild(checklistContainer);
            
            const addButton = checklistSection.querySelector('.add-checklist-btn');
            if (addButton) {
                addButton.remove();
            }
        }
        
        const addItemButton = checklistContainer.querySelector('.add-checklist-item');
        const newItem = createChecklistItem('', false);
        
        if (addItemButton) {
            checklistContainer.insertBefore(newItem, addItemButton);
        } else {
            checklistContainer.appendChild(newItem);
            const newAddItemButton = document.createElement('div');
            newAddItemButton.className = 'checklist-item add-checklist-item';
            newAddItemButton.style.cssText = `
                display: flex;
                align-items: center;
                margin-bottom: 8px;
                padding: 8px;
                border-radius: 4px;
                background: #f8f9fa;
                cursor: pointer;
            `;
            newAddItemButton.innerHTML = `
                <span class="checklist-plus" style="margin-right: 12px; font-size: 18px; color: #007bff;">+</span>
                <span class="checklist-text" contenteditable="false" style="color: #6c757d; font-style: italic;">Add item</span>
            `;
            newAddItemButton.addEventListener('click', function(e) {
                e.stopPropagation();
                const newItem = createChecklistItem('', false);
                checklistContainer.insertBefore(newItem, newAddItemButton);
                const newInput = newItem.querySelector('.checklist-text');
                newInput.focus();
            });
            checklistContainer.appendChild(newAddItemButton);
        }
        
        const newInput = newItem.querySelector('.checklist-text');
        newInput.focus();
    }

    function handleImagePaste(e, imagesSection) {
        if (!canAddItems()) return;
        
        const items = (e.clipboardData || e.originalEvent.clipboardData).items;
        
        for (let item of items) {
            if (item.type.indexOf('image') !== -1) {
                e.preventDefault();
                
                const file = item.getAsFile();
                const reader = new FileReader();
                
                reader.onload = function(e) {
                    addImageToSection(imagesSection, e.target.result, file.name);
                };
                
                reader.readAsDataURL(file);
            }
        }
    }

    function handleImageDrop(e, imagesSection) {
        if (!canAddItems()) return;
        
        const files = e.dataTransfer.files;
        
        for (let file of files) {
            if (file.type.indexOf('image') !== -1) {
                const reader = new FileReader();
                
                reader.onload = function(e) {
                    addImageToSection(imagesSection, e.target.result, file.name);
                };
                
                reader.readAsDataURL(file);
            }
        }
    }

    function addImageToSection(imagesSection, dataUrl, filename) {
        if (!canAddItems()) return;
        
        let dropZone = imagesSection.querySelector('.image-drop-zone');
        let imagesGrid = imagesSection.querySelector('.images-grid');
        
        if (!imagesGrid) {
            if (dropZone) {
                dropZone.textContent = '';
                dropZone.classList.remove('image-drop-zone');
                dropZone.classList.add('images-grid');
                imagesGrid = dropZone;
            } else {
                imagesGrid = document.createElement('div');
                imagesGrid.className = 'images-grid';
                imagesSection.appendChild(imagesGrid);
            }
        }
        
        const imageItem = document.createElement('div');
        imageItem.className = 'image-item';
        imageItem.innerHTML = `
            <div class="image-container">
                <img src="${dataUrl}" alt="${filename}" class="clickable-image">
                <button class="delete-image" title="Remove image">&times;</button>
            </div>
            <div class="image-filename">${filename}</div>
        `;
        
        const deleteBtn = imageItem.querySelector('.delete-image');
        deleteBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            imageItem.remove();
            updateDropZoneVisibility(imagesSection);
        });
        
        const imgElement = imageItem.querySelector('.clickable-image');
        imgElement.addEventListener('click', function(e) {
            e.stopPropagation();
            showImageInBigView(this.src, this.alt);
        });
        
        imagesGrid.appendChild(imageItem);
    }

    function updateDropZoneVisibility(imagesSection) {
        const imagesGrid = imagesSection.querySelector('.images-grid');
        if (imagesGrid && imagesGrid.children.length === 0) {
            imagesGrid.remove();
            imagesSection.innerHTML = `
                <div class="image-drop-zone">
                    ${canEdit ? 'Paste images here or click to select' : 'Images will display here'}
                </div>
                <div class="mt-2">
                    ${canEdit ? '<input type="file" class="form-control file-input" multiple accept="image/*">' : ''}
                </div>`;
            
            const dropZone = imagesSection.querySelector('.image-drop-zone');
            const fileInput = imagesSection.querySelector('.file-input');
            
            // Re-attach event listeners
            if (canAddItems()) {
                dropZone.addEventListener('dragover', function(e) {
                    e.preventDefault();
                    dropZone.classList.add('drag-over');
                });
                
                dropZone.addEventListener('dragleave', function(e) {
                    e.preventDefault();
                    dropZone.classList.remove('drag-over');
                });
                
                dropZone.addEventListener('drop', function(e) {
                    e.preventDefault();
                    dropZone.classList.remove('drag-over');
                    handleImageDrop(e, imagesSection);
                });
                
                dropZone.addEventListener('click', function(e) {
                    if (fileInput && !e.target.classList.contains('clickable-image')) {
                        fileInput.click();
                    }
                });
                
                fileInput.addEventListener('change', function(e) {
                    handleFileInput(e, imagesSection);
                });
            }
        }
    }

    function showImageInBigView(src, alt) {
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'image-modal-overlay';
        modalOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
            cursor: zoom-out;
        `;
        
        const modalContent = document.createElement('div');
        modalContent.className = 'image-modal-content';
        modalContent.style.cssText = `
            max-width: 90%;
            max-height: 90%;
            position: relative;
        `;
        
        const bigImage = document.createElement('img');
        bigImage.src = src;
        bigImage.alt = alt;
        bigImage.style.cssText = `
            max-width: 100%;
            max-height: 90vh;
            object-fit: contain;
            border-radius: 8px;
            cursor: default;
        `;
        
        const closeButton = document.createElement('button');
        closeButton.innerHTML = '&times;';
        closeButton.style.cssText = `
            position: absolute;
            top: -40px;
            right: 0;
            background: none;
            border: none;
            color: white;
            font-size: 30px;
            cursor: pointer;
            padding: 5px 10px;
        `;
        
        const downloadButton = document.createElement('button');
        downloadButton.innerHTML = '⤓';
        downloadButton.title = 'Download image';
        downloadButton.style.cssText = `
            position: absolute;
            top: -40px;
            right: 40px;
            background: none;
            border: none;
            color: white;
            font-size: 24px;
            cursor: pointer;
            padding: 5px 10px;
        `;
        
        const imageInfo = document.createElement('div');
        imageInfo.textContent = alt;
        imageInfo.style.cssText = `
            position: absolute;
            bottom: -40px;
            left: 0;
            color: white;
            font-size: 14px;
            background: rgba(0, 0, 0, 0.7);
            padding: 5px 10px;
            border-radius: 4px;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        `;
        
        modalContent.appendChild(bigImage);
        modalContent.appendChild(closeButton);
        modalContent.appendChild(downloadButton);
        modalContent.appendChild(imageInfo);
        modalOverlay.appendChild(modalContent);
        
        document.body.appendChild(modalOverlay);
        document.body.style.overflow = 'hidden';
        
        closeButton.addEventListener('click', closeModal);
        downloadButton.addEventListener('click', function() {
            downloadImage(src, alt);
        });
        modalOverlay.addEventListener('click', function(e) {
            if (e.target === modalOverlay) {
                closeModal();
            }
        });
        
        document.addEventListener('keydown', handleKeyDown);
        
        function closeModal() {
            document.body.removeChild(modalOverlay);
            document.body.style.overflow = '';
            document.removeEventListener('keydown', handleKeyDown);
        }
        
        function handleKeyDown(e) {
            if (e.key === 'Escape') {
                closeModal();
            }
        }
        
        function downloadImage(src, filename) {
            const link = document.createElement('a');
            link.href = src;
            link.download = filename || 'image';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }

    function expandCardToFullWidth(card) {
        originalCardState = {
            card: card,
            parentRow: card.closest('.row'),
            originalClasses: card.className,
            originalParentClasses: card.closest('.row').className,
            siblingCards: Array.from(card.closest('.row').querySelectorAll('.card')).filter(c => c !== card)
        };

        card.classList.remove('col-12', 'col-md-6');
        card.classList.add('col-12', 'full-width-card');

        originalCardState.siblingCards.forEach(siblingCard => {
            siblingCard.style.display = 'none';
        });

        addOverlay();
        addCloseButton(card);
        document.body.classList.add('card-expanded');
    }

    function collapseCardToOriginal(card) {
        if (!originalCardState) return;

        card.className = originalCardState.originalClasses;
        
        originalCardState.siblingCards.forEach(siblingCard => {
            siblingCard.style.display = 'block';
        });

        removeOverlay();
        removeCloseButton(card);
        document.body.classList.remove('card-expanded');
        
        originalCardState = null;
    }

    function addOverlay() {
        const overlay = document.createElement('div');
        overlay.className = 'card-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            z-index: 1040;
        `;
        document.body.appendChild(overlay);
    }

    function removeOverlay() {
        const overlay = document.querySelector('.card-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    function addCloseButton(card) {
        const closeBtn = document.createElement('button');
        closeBtn.className = 'card-close-btn';
        closeBtn.innerHTML = '&times;';
        closeBtn.style.cssText = `
            position: absolute;
            top: 10px;
            right: 10px;
            z-index: 1000;
            background: rgba(255, 255, 255, 0.9);
            border: none;
            border-radius: 50%;
            width: 30px;
            height: 30px;
            font-size: 18px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        `;
        
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (currentlyEditing) {
                saveCard(currentlyEditing);
            }
        });
        
        card.style.position = 'relative';
        const cardBody = card.querySelector('.card-body');
        cardBody.style.position = 'relative';
        cardBody.appendChild(closeBtn);
    }

    function removeCloseButton(card) {
        const closeBtn = card.querySelector('.card-close-btn');
        if (closeBtn) {
            closeBtn.remove();
        }
    }

    async function saveCardSilently(card) {
        const imagesSection = card.querySelector('.images-section');
        const checklistSection = card.querySelector('.checklist-section');
        const textInputSection = card.querySelector('.text-input-section');
        
        const images = Array.from(imagesSection.querySelectorAll('.image-item img')).map(img => ({
            src: img.src,
            alt: img.alt
        }));
        
        const checklistItems = Array.from(checklistSection.querySelectorAll('.checklist-item:not(.add-checklist-item)')).map(item => {
            const checkbox = item.querySelector('.checklist-checkbox');
            const text = item.querySelector('.checklist-text').textContent;
            return {
                checked: checkbox.checked,
                text: text
            };
        }).filter(item => item.text && item.text !== 'Add item');
        
        let notesContent = '';
        if (canAddItems()) {
            const textarea = textInputSection.querySelector('.text-input-area');
            if (textarea) {
                notesContent = textarea.value.trim();
            }
        }
        
        let finalContent = '';
        
        // Add checklist items
        if (checklistItems.length > 0) {
            checklistItems.forEach(item => {
                finalContent += `[${item.checked ? 'x' : ' '}] ${item.text}\n`;
            });
            if (images.length > 0 || notesContent) {
                finalContent += '\n';
            }
        }
        
        // Add images
        if (images.length > 0) {
            finalContent += '[IMAGES_START]\n';
            images.forEach(img => {
                finalContent += `[IMAGE:${img.src}]\n`;
            });
            finalContent += '[IMAGES_END]';
            if (notesContent) {
                finalContent += '\n\n';
            }
        }
        
        // Add notes section (only for editors)
        if (canAddItems() && notesContent) {
            finalContent += '[NOTES_START]\n';
            finalContent += notesContent + '\n';
            finalContent += '[NOTES_END]';
        }
        
        const row = card.closest('.message-row');
        const rowIndex = parseInt(row.getAttribute('data-index'));
        const cardTitle = card.querySelector('.card-title').textContent;
        
        try {
            const response = await fetch(`/update_project_message/${clickedProjectID}/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCsrfToken(),
                },
                body: JSON.stringify({
                    index: rowIndex,
                    field: cardTitle.toLowerCase(),
                    value: finalContent
                })
            });
            
            if (response.ok) {
                console.log(`Auto-saved ${cardTitle.toLowerCase()} in row ${rowIndex}`);
            } else {
                console.error('Auto-save failed:', response.status);
            }
        } catch (error) {
            console.error('Error auto-saving message:', error);
        }
    }

    async function saveCard(card) {
        const actionButtons = card.querySelector('.action-buttons');
        const imagesSection = card.querySelector('.images-section');
        const checklistSection = card.querySelector('.checklist-section');
        const textInputSection = card.querySelector('.text-input-section');
        const messageContent = card.querySelector('.message-content');
        
        card.classList.remove('editing');
        actionButtons.style.display = 'none';
        imagesSection.style.display = 'none';
        checklistSection.style.display = 'none';
        textInputSection.style.display = 'none';
        
        if (messageContent) {
            messageContent.style.display = 'block';
        }
        
        const images = Array.from(imagesSection.querySelectorAll('.image-item img')).map(img => ({
            src: img.src,
            alt: img.alt
        }));
        
        const checklistItems = Array.from(checklistSection.querySelectorAll('.checklist-item:not(.add-checklist-item)')).map(item => {
            const checkbox = item.querySelector('.checklist-checkbox');
            const text = item.querySelector('.checklist-text').textContent;
            return {
                checked: checkbox.checked,
                text: text
            };
        }).filter(item => item.text && item.text !== 'Add item');
        
        let notesContent = '';
        if (canAddItems()) {
            const textarea = textInputSection.querySelector('.text-input-area');
            if (textarea) {
                notesContent = textarea.value.trim();
            }
        }
        
        let finalContent = '';
        
        // Add checklist items
        if (checklistItems.length > 0) {
            checklistItems.forEach(item => {
                finalContent += `[${item.checked ? 'x' : ' '}] ${item.text}\n`;
            });
            if (images.length > 0 || notesContent) {
                finalContent += '\n';
            }
        }
        
        // Add images
        if (images.length > 0) {
            finalContent += '[IMAGES_START]\n';
            images.forEach(img => {
                finalContent += `[IMAGE:${img.src}]\n`;
            });
            finalContent += '[IMAGES_END]';
            if (notesContent) {
                finalContent += '\n\n';
            }
        }
        
        // Add notes section (only for editors)
        if (canAddItems() && notesContent) {
            finalContent += '[NOTES_START]\n';
            finalContent += notesContent + '\n';
            finalContent += '[NOTES_END]';
        }
        
        collapseCardToOriginal(card);
        
        const row = card.closest('.message-row');
        const rowIndex = parseInt(row.getAttribute('data-index'));
        const cardTitle = card.querySelector('.card-title').textContent;
        
        try {
            const response = await fetch(`/update_project_message/${clickedProjectID}/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCsrfToken(),
                },
                body: JSON.stringify({
                    index: rowIndex,
                    field: cardTitle.toLowerCase(),
                    value: finalContent
                })
            });
            
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Non-JSON response:', text.substring(0, 200));
                throw new Error(`Server returned ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            
            if (response.ok) {
                const saveButton = card.querySelector('.save-btn');
                const originalText = saveButton.textContent;
                saveButton.textContent = 'Saved!';
                saveButton.classList.remove('btn-primary');
                saveButton.classList.add('btn-success');
                setTimeout(() => {
                    saveButton.textContent = originalText;
                    saveButton.classList.remove('btn-success');
                    saveButton.classList.add('btn-primary');
                }, 1000);
                
                fetchProjectMessage(clickedProjectID);
            } else {
                throw new Error(result.message || `Failed to save changes: ${response.status}`);
            }
        } catch (error) {
            console.error('Error saving message:', error);
            alert(`Error saving changes: ${error.message}`);
            cancelEdit(card);
        }
        
        currentlyEditing = null;
    }

    function getCsrfToken() {
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('csrftoken='))
            ?.split('=')[1];
        return cookieValue || '';
    }

    function cancelEdit(card) {
        const actionButtons = card.querySelector('.action-buttons');
        const imagesSection = card.querySelector('.images-section');
        const checklistSection = card.querySelector('.checklist-section');
        const textInputSection = card.querySelector('.text-input-section');
        const messageContent = card.querySelector('.message-content');
        
        card.classList.remove('editing');
        actionButtons.style.display = 'none';
        imagesSection.style.display = 'none';
        checklistSection.style.display = 'none';
        textInputSection.style.display = 'none';
        
        if (messageContent) {
            messageContent.style.display = 'block';
        }
        
        collapseCardToOriginal(card);
        fetchProjectMessage(clickedProjectID);
        
        currentlyEditing = null;
    }

    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            const sidebar = document.querySelector('.project-chat-sidebar');
            const chatWindow = document.querySelector('.project-chat-window');
            
            if (sidebar) sidebar.classList.remove('hidden');
            if (chatWindow) chatWindow.classList.remove('active');
        }
    });
});

