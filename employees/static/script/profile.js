document.addEventListener('DOMContentLoaded', () => {
    // Navbar and sidebar
    const navbar = document.getElementById('navbar');
    const sidebar = document.getElementById('sidebar');
    const companyLogo = document.querySelector('.sidebar .navbar-brand img');
    const sidebarButton = document.getElementById('sidebar-button');
    const navbarToggler = document.getElementById('navbar-toggler');
    const navTitles = document.querySelectorAll('.nav-title');
    const navIcons = document.querySelectorAll('.nav-icon');
    const arrowIcon = document.querySelector('.arrow-nav-btn');

    // Function to update content margin based on sidebar state
    function updateContentMargin() {
        const content = document.querySelector('.content');
        
        if (window.innerWidth <= 992) {
            // Mobile view - no margin
            content.style.marginLeft = '0';
            content.style.width = '100%';
        } else {
            // Desktop view - adjust based on sidebar
            if (sidebar.classList.contains('sidebar-small')) {
                content.style.marginLeft = '70px';
                content.style.width = 'calc(100% - 70px)';
            } else {
                content.style.marginLeft = '220px';
                content.style.width = 'calc(100% - 220px)';
            }
        }
    }

    // Update content margin when sidebar changes
    function setupSidebarContentSync() {
        // Update on sidebar button click
        if (sidebarButton) {
            sidebarButton.addEventListener('click', () => {
                setTimeout(updateContentMargin, 50);
            });
        }
        
        // Update on navbar toggler click (mobile)
        if (navbarToggler) {
            navbarToggler.addEventListener('click', () => {
                setTimeout(updateContentMargin, 50);
            });
        }
        
        // Update on window resize
        window.addEventListener('resize', updateContentMargin);
        
        // Update on sidebar hover (desktop)
        sidebar.addEventListener('mouseenter', () => {
            if (window.innerWidth > 992) {
                setTimeout(updateContentMargin, 50);
            }
        });
        
        sidebar.addEventListener('mouseleave', () => {
            if (window.innerWidth > 992) {
                setTimeout(updateContentMargin, 50);
            }
        });
        
        // Initial setup
        updateContentMargin();
    }

    // SidebarButton visibility
    function updateButtonVisibility() {
        if (window.innerWidth > 992) {
            sidebarButton.style.display = 'inline-block';
            navbarToggler.style.display = 'none';
            document.body.classList.remove('sidebar-open');
            sidebar.classList.remove('show');
            // Reset transform for desktop
            sidebar.style.transform = '';
        } else {
            sidebarButton.style.display = 'none';
            navbarToggler.style.display = 'inline-block';
            sidebar.classList.remove('sidebar-large', 'manual-open');
            sidebar.classList.remove('show');
            sidebar.classList.add('sidebar-small');
            // Ensure sidebar is hidden on mobile by default
            sidebar.style.transform = 'translateX(-100%)';
        }
        updateContentMargin(); // Update content margin
    }

    updateButtonVisibility();
    window.addEventListener('resize', updateButtonVisibility);

    // Desktop hover functionality
    sidebar.addEventListener('mouseenter', () => {
        if (window.innerWidth > 992 && sidebar.classList.contains('sidebar-small') && !sidebar.classList.contains('manual-open')) {
            sidebar.classList.remove('sidebar-small');
            navbar.classList.remove('navbar-small');
            sidebar.classList.add('sidebar-large');
            navbar.classList.add('navbar-large');
            companyLogo.src = '/static/images/companylogo.png';
            arrowIcon.classList.replace('bi-arrow-right', 'bi-arrow-left');
            companyLogo.width = 180;
            navTitles.forEach(link => {
                link.style.opacity = 1
            });
            updateContentMargin();
        }
    });

    sidebar.addEventListener('mouseleave', () => {
        if (window.innerWidth > 992 && !sidebar.classList.contains('sidebar-small') && !sidebar.classList.contains('manual-open')) {
            sidebar.classList.remove('sidebar-large');
            navbar.classList.remove('navbar-large');
            sidebar.classList.add('sidebar-small');
            navbar.classList.add('navbar-small');
            companyLogo.src = '/static/images/logo.png';
            arrowIcon.classList.replace('bi-arrow-left', 'bi-arrow-right');
            companyLogo.width = 40;
            navTitles.forEach(link => {
                link.style.opacity = 0;
            });
            updateContentMargin();
        }
    });

    // Sidebar button toggle (desktop)
    if (sidebarButton) {
        sidebarButton.addEventListener('click', () => {
            const isSmall = sidebar.classList.contains('sidebar-small');
            const isManual = sidebar.classList.contains('manual-open');

            if (isSmall || !isManual) {
                sidebar.classList.remove('sidebar-small');
                navbar.classList.remove('navbar-small');
                sidebar.classList.add('sidebar-large', 'manual-open');
                navbar.classList.add('navbar-large');
                companyLogo.src = '/static/images/companylogo.png';
                arrowIcon.classList.replace('bi-arrow-right', 'bi-arrow-left');
                companyLogo.width = 180;
                navTitles.forEach(link => {
                    link.style.opacity = 1
                });
            } else {
                sidebar.classList.remove('sidebar-large', 'manual-open');
                navbar.classList.remove('navbar-large');
                sidebar.classList.add('sidebar-small');
                navbar.classList.add('navbar-small');
                companyLogo.src = '/static/images/logo.png';
                arrowIcon.classList.replace('bi-arrow-left', 'bi-arrow-right');
                companyLogo.width = 40;
                navTitles.forEach(link => {
                    link.style.opacity = 0
                });
            }
            updateContentMargin();
        });
    }

    // Sidebar toggle in small screen
    navbarToggler.addEventListener('click', () => {
        sidebar.classList.remove('open');
        sidebar.classList.toggle('show');
        
        if (sidebar.classList.contains('show')) {
            document.body.classList.add('sidebar-open');
            companyLogo.src = '/static/images/companylogo.png';
            companyLogo.width = 180;
        } else {
            document.body.classList.remove('sidebar-open');
            companyLogo.src = '/static/images/logo.png';
            companyLogo.width = 40;
        }
        updateContentMargin(); // Update content margin
    });

    // Close sidebar when clicking a link (mobile only)
    sidebar.querySelectorAll('.sidebar a.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 992) {
                sidebar.classList.remove('show', 'open');
                document.body.classList.remove('sidebar-open');
                updateContentMargin(); // Update content margin
            }
        });
    });

    // Close sidebar when clicking outside (mobile only)
    document.addEventListener('click', (event) => {
        if (window.innerWidth <= 992 && sidebar.classList.contains('show')) {
            const isClickInside = sidebar.contains(event.target);
            const isNavbarToggler = event.target.closest('#navbar-toggler');
            
            if (!isClickInside && !isNavbarToggler) {
                sidebar.classList.remove('show', 'open');
                document.body.classList.remove('sidebar-open');
                updateContentMargin(); // Update content margin
            }
        }
    });

    // Change .png to .gif for active tabs
    function updateActiveIcons() {
        navIcons.forEach(icon => {
            const navLink = icon.closest('.nav-link');
            
            if (navLink.classList.contains('active')) {
                // Change to GIF if it's currently PNG
                if (icon.src.includes('.png')) {
                    icon.src = icon.src.replace('.png', '.gif');
                }
            } else {
                // Change back to PNG if it's currently GIF
                if (icon.src.includes('.gif')) {
                    icon.src = icon.src.replace('.gif', '.png');
                }
            }
        });
    }

    // Setup tab icon updates
    function setupTabIconUpdates() {
        // Update icons when any tab is shown
        const tabLinks = document.querySelectorAll('[data-bs-toggle="pill"]');
        tabLinks.forEach(tab => {
            tab.addEventListener('shown.bs.tab', function() {
                setTimeout(updateActiveIcons, 50);
            });
        });
        
        // Also update when sidebar changes (for mobile view)
        if (navbarToggler) {
            navbarToggler.addEventListener('click', () => {
                setTimeout(updateActiveIcons, 100);
            });
        }
        
        // Update on window resize
        window.addEventListener('resize', () => {
            setTimeout(updateActiveIcons, 50);
        });
        
        // Initial update
        setTimeout(updateActiveIcons, 200);
    }

    // Initialize tab icon updates
    setupTabIconUpdates();

    // Dark Mode Toggle Functionality
    const darkModeToggle = document.getElementById('darkModeSwitch');
    const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');

    // Function to update icon based on theme
    function updateIcon(currentPAth, newPath, element) {
        if (element) {
            if (document.body.classList.contains('dark-mode')) {
                element.src = newPath;
            } else {
                element.src = currentPAth;
            }
        }
    }

    // Check for saved user preference or use system preference
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme === 'dark' || (!currentTheme && prefersDarkScheme.matches)) {
        document.body.classList.add('dark-mode');
        darkModeToggle.checked = true;
    }

    // Update icon initially
    updateIcon('/static/images/search light.gif', '/static/images/search dark.gif', document.querySelector('.search-wrapper img'));

    // Toggle dark mode
    darkModeToggle.addEventListener('change', function() {
        if (this.checked) {
            document.body.classList.add('dark-mode');
            localStorage.setItem('theme', 'dark');
        } else {
            document.body.classList.remove('dark-mode');
            localStorage.setItem('theme', 'light');
        }
        // Update icon when theme changes
        updateIcon('/static/images/search light.gif', '/static/images/search dark.gif', document.querySelector('.search-wrapper img'));
    });

    // General Info Modal Functionality - FIXED VERSION
    const generalInfoBtn = document.getElementById('newPostBtn');
    const generalInfoModal = document.getElementById('postModal');
    const closeBtn = document.querySelector('.close-btn');
    const postForm = document.getElementById('postForm');

    // Open modal
    if (generalInfoBtn) {
        generalInfoBtn.addEventListener('click', () => {
            generalInfoModal.style.display = 'block';
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        });
    }

    // Close modal when clicking X button
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            generalInfoModal.style.display = 'none';
            document.body.style.overflow = 'auto'; // Restore scrolling
            // Reset form validation
            if (postForm) {
                postForm.classList.remove('was-validated');
            }
        });
    }

    // Close modal when clicking outside the content
    if (generalInfoModal) {
        generalInfoModal.addEventListener('click', (e) => {
            if (e.target === generalInfoModal) {
                generalInfoModal.style.display = 'none';
                document.body.style.overflow = 'auto'; // Restore scrolling
                // Reset form validation
                if (postForm) {
                    postForm.classList.remove('was-validated');
                }
            }
        });
    }

    // Close modal with Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && generalInfoModal.style.display === 'block') {
            generalInfoModal.style.display = 'none';
            document.body.style.overflow = 'auto'; // Restore scrolling
            // Reset form validation
            if (postForm) {
                postForm.classList.remove('was-validated');
            }
        }
    });

    // Form validation for post form
    if (postForm) {
        postForm.addEventListener('submit', function(event) {
            if (!this.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            }
            this.classList.add('was-validated');
        }, false);
    }

        // Tab switching functionality
        const groupChat = document.querySelector('.group-chat-container');
        const chat = document.querySelector('.chat-container');
        const qa = document.querySelector('.qa-container');
        const navs = document.querySelectorAll('#profile-tab, #attendance-tab, #leave-tab, #chat-tab, #group-chat-tab, #complaint-tab, #general-tab, #payslip-tab, #calendar-tab, #qa-tab, #employee-dashboard-tab');

        // Get the chat tab element
        const chatTab = document.getElementById('chat-tab');

        if ((groupChat || chat) && navs.length) {
            navs.forEach(nav => {
                nav.addEventListener('click', () => {
                    if (nav.id === 'group-chat-tab') {
                        groupChat.classList.remove('d-none');
                        chat.classList.add('d-none');
                        qa.classList.add('d-none');
                    } else if (nav.id === 'chat-tab') {
                        chat.classList.remove('d-none');
                        groupChat.classList.add('d-none');
                        qa.classList.add('d-none');
                    } else if (nav.id === 'qa-tab') {
                        qa.classList.remove('d-none');
                        chat.classList.add('d-none');
                        groupChat.classList.add('d-none');
                    } else {
                        groupChat.classList.add('d-none');
                        chat.classList.add('d-none');
                        qa.classList.add('d-none');
                    }
                });
            });
        }

    // Leave Form validation
    const leaveForm = document.getElementById('leaveForm');
    if (leaveForm) {
        const submitButton = leaveForm.querySelector('button[type="submit"]');

        // Function to calculate days between two dates
        function calculateDaysBetween(startDate, endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            const timeDiff = end - start;
            return Math.ceil(timeDiff / (1000 * 60 * 60 * 24)) + 1; // include both days
        }

        // Function to check if all visible required fields are filled
        function validateForm() {
            let isValid = true;

            // Check leave type
            const leaveType = document.getElementById('id_leave_type').value;
            if (!leaveType) isValid = false;

            // Check leave category if visible
            const leaveCategoryField = document.getElementById('leave-category-field');
            if (leaveCategoryField.style.display !== 'none') {
                const leaveCategory = document.getElementById('id_leave_category').value;
                if (!leaveCategory) isValid = false;
            }

            // Check start date
            const startDate = document.getElementById('id_start_date').value;
            if (!startDate) isValid = false;

            // Check full-day fields if visible
            const fullDayFields = document.getElementById('full-day-fields');
            if (fullDayFields.style.display !== 'none') {
                const endDate = document.getElementById('id_end_date').value;
                if (!endDate) isValid = false;
            }

            // Check short-permission fields if visible
            const shortPermissionFields = document.getElementById('short-permission-fields');
            if (shortPermissionFields.style.display !== 'none') {
                const permissionStartTime = document.getElementById('id_permission_start_time').value;
                const permissionEndTime = document.getElementById('id_permission_end_time').value;
                if (!permissionStartTime || !permissionEndTime) isValid = false;
            }

            // Check reason
            const reason = document.getElementById('id_reason').value;
            if (!reason) isValid = false;

            return isValid;
        }

        // Function to validate short-permission duration
        function validatePermissionDuration() {
            const shortPermissionFields = document.getElementById('short-permission-fields');
            const durationError = document.getElementById('permission-duration-error');

            if (shortPermissionFields.style.display === 'none') {
                if(durationError) durationError.style.display = 'none';
                return true; // Not a short-permission leave
            }

            const startTimeInput = document.getElementById('id_permission_start_time').value;
            const endTimeInput = document.getElementById('id_permission_end_time').value;

            if (!startTimeInput || !endTimeInput) {
                if(durationError) durationError.style.display = 'none';
                return false; // Incomplete fields
            }

            const startTime = new Date(`1970-01-01T${startTimeInput}:00`);
            const endTime = new Date(`1970-01-01T${endTimeInput}:00`);
            const duration = (endTime - startTime) / (1000 * 60 * 60); // hours

            if (duration < 1) {
                durationError.style.display = 'block';
                durationError.textContent = 'Permission duration must be at least 1 hour.';
                return false;
            } else {
                durationError.style.display = 'none';
            }

            return true;
        }

        // Enable/disable submit button based on form validity
        function updateSubmitButton() {
            const formValid = validateForm();
            const permissionDurationValid = validatePermissionDuration();
            if (submitButton) {
                submitButton.disabled = !(formValid && permissionDurationValid);
            }
        }

        // Add event listeners to all form fields
        const formFields = leaveForm.querySelectorAll('select, input, textarea');
        formFields.forEach(field => {
            field.addEventListener('change', updateSubmitButton);
            field.addEventListener('input', updateSubmitButton);
        });

        // Field toggle code
        const leaveTypeSelect = document.getElementById('id_leave_type');
        const fullDayFields = document.getElementById('full-day-fields');
        const shortPermissionFields = document.getElementById('short-permission-fields');
        const leaveCategoryField = document.getElementById('leave-category-field');

        function toggleFields() {
            const leaveType = leaveTypeSelect.value;

            if (leaveType === 'Full-Day') {
                fullDayFields.style.display = 'block';
                shortPermissionFields.style.display = 'none';
                leaveCategoryField.style.display = 'block';
            } else if (leaveType === 'Short-Permission') {
                fullDayFields.style.display = 'none';
                shortPermissionFields.style.display = 'block';
                leaveCategoryField.style.display = 'none';
            }

            updateSubmitButton();
        }

        // Initialize fields
        toggleFields();
        leaveTypeSelect.addEventListener('change', toggleFields);

        // Function to allow past 7 days and future dates
        function configureDateRestrictions() {
            const startDateInput = document.getElementById('id_start_date');
            const endDateInput = document.getElementById('id_end_date');

            if (!startDateInput || !endDateInput) return;

            const today = new Date();
            const firstValidDate = new Date(today);
            firstValidDate.setDate(today.getDate() - 7);

            const formatDate = (date) => date.toISOString().split('T')[0];

            startDateInput.min = formatDate(firstValidDate);
            endDateInput.min = formatDate(firstValidDate);

            startDateInput.max = "";
            endDateInput.max = "";

            if (!startDateInput.value || new Date(startDateInput.value) < firstValidDate) {
                startDateInput.value = formatDate(today);
            }
            if (!endDateInput.value || new Date(endDateInput.value) < firstValidDate) {
                endDateInput.value = formatDate(today);
            }

            startDateInput.addEventListener('change', function() {
                const selectedDate = new Date(this.value);
                if (selectedDate < firstValidDate) {
                    alert("You can't select dates before the past 7 days.");
                    this.value = formatDate(today);
                }
                endDateInput.min = this.value;
            });

            endDateInput.addEventListener('change', function() {
                const selectedDate = new Date(this.value);
                if (selectedDate < firstValidDate) {
                    alert("You can't select dates before the past 7 days.");
                    this.value = formatDate(today);
                }
            });
        }

        configureDateRestrictions();

        // Function to validate leave balance
        function validateLeaveBalance() {
            const leaveType = document.getElementById('id_leave_type').value;
            const leaveCategory = document.getElementById('id_leave_category').value;
            const startDate = document.getElementById('id_start_date').value;
            const endDate = document.getElementById('id_end_date').value;

            if (leaveType === 'Full-Day' && (leaveCategory === 'Casual' || leaveCategory === 'Sick')) {
                const daysRequested = calculateDaysBetween(startDate, endDate);
                const balanceElement = leaveCategory === 'Casual' 
                    ? document.getElementById('casual-leave-count') 
                    : document.getElementById('sick-leave-count');

                if (balanceElement) {
                    const availableBalance = parseInt(balanceElement.textContent);

                    if (daysRequested > availableBalance) {
                        alert(`You only have ${availableBalance} ${leaveCategory} Leave days remaining. You cannot apply for ${daysRequested} days.`);
                        return false;
                    }
                }
            }

            return true;
        }

        // Form submission validation
        leaveForm.addEventListener('submit', function(event) {
            if (!validateForm() || !validatePermissionDuration()) {
                event.preventDefault();
                alert('Please fill all required fields correctly before submitting.');
                return;
            }

            if (!validateLeaveBalance()) {
                event.preventDefault();
                return;
            }

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
            }
        });

        updateSubmitButton();
    }

    // Complaint form Submit spinner
    const complaintForm = document.getElementById('complaint_form');
    if (complaintForm) {
        complaintForm.addEventListener('submit', () => {
            const submitBtn = document.querySelector('button[name="submit_complaint"]');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
            }
        });
    }

    // Chat functionality variables
    let employeesData = [];
    let allEmployeesData = [];
    let currentlyActiveEmployeeUUID = null;

    // Function to update chat tab badge
    function updateChatTabBadge(totalCount) {
        if (!chatTab) return;

        // Remove existing badge if any
        const existingBadge = chatTab.querySelector('.chat-tab-badge');
        if (existingBadge) {
            existingBadge.remove();
        }

        // Add new badge if there are unread messages
        if (totalCount > 0) {
            const badge = document.createElement('span');
            badge.className = 'chat-tab-badge badge rounded-circle bg-danger ms-auto';
            badge.textContent = totalCount > 99 ? '99+' : totalCount;
            badge.style.fontSize = '0.6rem';
            badge.style.padding = '.7em 1em';
            badge.style.minWidth = '1.5em';
            
            // Ensure the chat tab has relative positioning for the badge
            chatTab.classList.add('position-relative');
            
            chatTab.appendChild(badge);
        }
    }

    async function refreshUnreadCounts() {
        try {
            const response = await fetch('/chat/unread_counts/');
            if (!response.ok) throw new Error('Failed to fetch unread counts');
            const unreadData = await response.json();

            let totalUnread = 0;

            // Update unread counts in both data arrays
            Object.entries(unreadData).forEach(([uuid, count]) => {
                totalUnread += count;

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

            // Update the chat tab badge
            updateChatTabBadge(totalUnread);

        } catch (error) {
            console.error('Error fetching unread counts:', error);
        }
    }

    // Initialize chat functionality
    async function initializeChat() {
        try {
            // Fetch initial employee data
            const response = await fetch('/chat/');
            const data = await response.json();
            
            // currentEmployeeData = data.current_employee;
            employeesData = data.employees.filter(emp => emp.is_active);
            allEmployeesData = [...employeesData];

            // Start periodic unread count refresh
            setInterval(refreshUnreadCounts, 1000);
            
            // Initial refresh
            await refreshUnreadCounts();

        } catch (error) {
            console.error('Error initializing chat:', error);
        }
    }

    // Dummy functions for chat functionality
    function updateEmployeeElement(uuid) {
    }

    async function markMessagesAsRead(uuid) {
        try {
            const response = await fetch(`/chat/mark_read/${uuid}/`);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    }

    async function clearUnreadBadge(uuid) {
        try {
            // Update in allEmployeesData
            const allEmployeesIndex = allEmployeesData.findIndex(emp => emp.uuid === uuid);
            if (allEmployeesIndex !== -1) {
                allEmployeesData[allEmployeesIndex].unread_count = 0;
            }
            
            // Update in employeesData (filtered list)
            const filteredIndex = employeesData.findIndex(emp => emp.uuid === uuid);
            if (filteredIndex !== -1) {
                employeesData[filteredIndex].unread_count = 0;
            }
            
            // Update UI
            updateEmployeeElement(uuid);
            
            // Refresh unread counts to ensure consistency
            await refreshUnreadCounts();
            
        } catch (error) {
            console.error('Error clearing unread badge:', error);
        }
    }

    initializeChat();

    setupSidebarContentSync();
});