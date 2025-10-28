// Handle Date of Joining
const currentYear = new Date().getFullYear();
const firstDayOfYear = currentYear + '-01-01';
const lastDayOfYear = currentYear + '-12-31';

// validation fields
const form = document.querySelector('form');
let isSubmitting = false;

document.addEventListener('DOMContentLoaded', () => {

    // Dark mode and light mode
    const darkModeToggle = document.getElementById('darkModeToggle');
    const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');
    
    // Check for saved preference or system preference
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme === 'dark' || (!currentTheme && prefersDarkScheme.matches)) {
        document.body.classList.add('dark-mode');
        darkModeToggle.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
    }
    
    // Toggle dark mode
    darkModeToggle.addEventListener('click', function() {
        const isDark = document.body.classList.toggle('dark-mode');
        if (isDark) {
            localStorage.setItem('theme', 'dark');
            darkModeToggle.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
        } else {
            localStorage.setItem('theme', 'light');
            darkModeToggle.innerHTML = '<i class="fas fa-moon"></i> Dark Mode';
        }
    });
    
    // Watch for system preference changes
    prefersDarkScheme.addEventListener('change', e => {
        const newTheme = e.matches ? 'dark' : 'light';
        if (newTheme === 'dark') {
            document.body.classList.add('dark-mode');
            darkModeToggle.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
        } else {
            document.body.classList.remove('dark-mode');
            darkModeToggle.innerHTML = '<i class="fas fa-moon"></i> Dark Mode';
        }
        localStorage.setItem('theme', newTheme);
    });

    // Navbar
    document.addEventListener("click", function (event) {
        let navbar = document.getElementById("navbarContent");
        let toggler = document.querySelector(".navbar-toggler");

        // Check if click is outside the navbar and toggler
        if (navbar.classList.contains("show") && 
            !navbar.contains(event.target) && 
            !toggler.contains(event.target)) {
            new bootstrap.Collapse(navbar).hide();
        }
    });

    // Generate Employee ID
    // Intern
    generateEmployeeIDEvent(document.getElementById('addInternModal'), document.getElementById('intern_designation').value, document.getElementById('intern_employee_id'));
    // Trainee
    generateEmployeeIDEvent(document.getElementById('addTraineeModal'), document.getElementById('trainee_designation').value, document.getElementById('trainee_employee_id'));

    // Employee
    document.getElementById('employee_designation').addEventListener('input', async () => {
        await generateEmployeeID(document.getElementById('employee_designation').value, document.getElementById('employee_employee_id'));
    });

    // Date of Joining (allow to select date within current year)
    // Employee
    handleDateOfJoining(document.querySelector('#date_of_joining'));
    // Intern
    handleDateOfJoining(document.querySelector('#intern_date_of_joining'));
    // Trainee
    handleDateOfJoining(document.querySelector('#trainee_date_of_joining'));

    // Allow only letters not numbers
    // Employee
    allowOnlyLetters(document.querySelector('#bank_name'));
    allowOnlyLetters(document.querySelector('#bank_branch'));
    // Trainee
    allowOnlyLetters(document.querySelector('#trainee_bank_name'));
    allowOnlyLetters(document.querySelector('#trainee_bank_branch'));

    // Show Confirm password only if password field character exists length 8
    // Employee
    showPasswordField(document.getElementById('employee_password1'), document.getElementById('employee_password2'), 'password', 'confirm-password', 'employee')
    // Intern
    showPasswordField(document.getElementById('intern_password1'), document.getElementById('intern_password2'), 'intern-password', 'intern-confirm-password', 'intern')
    // Trainee
    showPasswordField(document.getElementById('trainee_password1'), document.getElementById('trainee_password2'), 'trainee-password', 'trainee-confirm-password', 'intern')

    // Create Group
    const createGroupForm = document.getElementById('create-group-form');
    
    if (createGroupForm) {
        createGroupForm.addEventListener('submit', function(event) {
            event.preventDefault();
            createGroup();
        });
    }

    // Create Project
    const createProjectForm = document.getElementById('create-project-form');
    
    if (createProjectForm) {
        createProjectForm.addEventListener('submit', function(event) {
            event.preventDefault();
            createProject();
        });
    }

    // Email
    // Employee
    emailValidation(document.getElementById('email'), 'email')
    // Intern
    emailValidation(document.getElementById('intern_email'), 'intern_email')
    // Trainee
    emailValidation(document.getElementById('trainee_email'), 'trainee_email')
    // Personal Email
    // Employee
    emailValidation(document.getElementById('personal_email'), 'personal_email')
    // Inter
    emailValidation(document.getElementById('intern_personal_email'), 'intern_personal_email')
    // Trainee
    emailValidation(document.getElementById('trainee_personal_email'), 'trainee_personal_email')

    // Phone
    // Employee
    phoneNumberValidation(document.getElementById('phone'), 'phone');
    // Intern
    phoneNumberValidation(document.getElementById('intern_phone'), 'intern_phone');
    // Trainee
    phoneNumberValidation(document.getElementById('trainee_phone'), 'trainee_phone');
    // Emergency Contact
    // Employee
    phoneNumberValidation(document.getElementById('emergency_contact'), 'emergency_contact');
    // Intern
    phoneNumberValidation(document.getElementById('intern_emergency_contact'), 'intern_emergency_contact');
    // Trainee
    phoneNumberValidation(document.getElementById('trainee_emergency_contact'), 'trainee_emergency_contact');

    // Form submission validation
    if (form) {
        form.addEventListener('submit', function (e) {
            isSubmitting = true;
            let hasError = false;

            // Fields to validate before submission
            const fieldsToValidate = [
                { id: 'email', validator: validateEmailFormat, isEmail: true },
                { id: 'personal_email', validator: validateEmailFormat, isEmail: true },
                { id: 'phone', validator: validateIndianPhone },
                { id: 'emergency_contact', validator: validateIndianPhone },
            ];

            fieldsToValidate.forEach(field => {
                const input = document.getElementById(field.id);
                if (!input) return;

                const value = input.value.trim();
                if (field.isEmail) {
                    const result = field.validator(value);
                    if (!result.isValid) {
                        showFieldError(field.id, result.message);
                        hasError = true;
                    }
                } else {
                    if (!field.validator(value)) {
                        showFieldError(
                            field.id,
                            'Please enter a valid 10-digit mobile number starting with 6,7,8,9'
                        );
                        hasError = true;
                    }
                }
            });

            if (hasError) {
                e.preventDefault();
                isSubmitting = false;
                return;
            }
        });
    }

    // Set maximum date to 18 years ago
    const today = new Date();
    const maxDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
    const maxDateString = maxDate.toISOString().split('T')[0];

    // Date of Birth validation (employee)
    document.getElementById('date_of_birth').setAttribute('max', maxDateString);

    // Date of Birth validation (intern)
    document.getElementById('intern_date_of_birth').setAttribute('max', maxDateString);

    // Date of Birth validation (trainee)
    document.getElementById('trainee_date_of_birth').setAttribute('max', maxDateString);

    document.querySelectorAll("form[action*='update-complaint-status']").forEach(function(form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();

            fetch(form.action, {
                method: "POST",
                body: new FormData(form),
                headers: { "X-Requested-With": "XMLHttpRequest" }
            })
            .then(response => response.json())
            .then(data => {
                var modal = new bootstrap.Modal(document.getElementById('successModal'));
                var modalBody = document.querySelector("#successModal .modal-body");
                var modalHeader = document.querySelector("#successModal .modal-header");

                modalBody.innerText = data.message;

                if (data.success) {
                    modalHeader.classList.remove('bg-danger');
                    modalHeader.classList.add('bg-success');

                    var row = form.closest('tr');
                    var badge = row.querySelector('td:nth-child(6) .badge');
                    badge.innerText = data.status;
                    badge.className = `badge bg-${data.status_color}`;
                } else {
                    modalHeader.classList.remove('bg-success');
                    modalHeader.classList.add('bg-danger');
                }

                modal.show();
            })
            .catch(err => {
                console.error(err);
                var modal = new bootstrap.Modal(document.getElementById('successModal'));
                document.querySelector("#successModal .modal-body").innerText = "Something went wrong!";
                var modalHeader = document.querySelector("#successModal .modal-header");
                modalHeader.classList.remove('bg-success');
                modalHeader.classList.add('bg-danger');
                modal.show();
            });
        });
    });

    // Add event listeners for approve and reject buttons
    document.querySelectorAll('.approve-leave').forEach(function(button) {
        button.addEventListener('click', function() {
            const leaveId = this.getAttribute('data-leave-id');
            updateLeaveStatus(leaveId, 'approve');
        });
    });

    document.querySelectorAll('.reject-leave').forEach(function(button) {
        button.addEventListener('click', function() {
            const leaveId = this.getAttribute('data-leave-id');
            updateLeaveStatus(leaveId, 'reject');
        });
    });

    // Update Leave Status
    function updateLeaveStatus(leaveId, action) {
        const url = action === 'approve' 
            ? `/approve-leave/${leaveId}/` 
            : `/reject-leave/${leaveId}/`;

        fetch(url, {
            method: "POST",
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "X-CSRFToken": getCookie('csrftoken')
            }
        })
        .then(response => response.json())
        .then(data => {
            const modal = new bootstrap.Modal(document.getElementById('messageModal'));
            const modalBody = document.getElementById('modalMessage');
            const modalHeader = document.querySelector("#messageModal .modal-header");

            modalBody.innerText = data.message;

            if (data.success) {
                modalHeader.classList.remove('bg-danger');
                modalHeader.classList.add('bg-success');
                
                // Update the row in the table
                const row = document.getElementById(`leave-row-${leaveId}`);
                if (row) {
                    // Update status badge
                    const statusCell = row.querySelector('td:nth-child(7)');
                    statusCell.innerHTML = `<span class="badge bg-${data.status_color}">${data.status}</span>`;
                    
                    // Remove action buttons
                    const actionsCell = row.querySelector('td:nth-child(8)');
                    actionsCell.innerHTML = '<em>Action completed</em>';
                }
            } else {
                modalHeader.classList.remove('bg-success');
                modalHeader.classList.add('bg-danger');
            }

            modal.show();
        })
        .catch(err => {
            console.error(err);
            const modal = new bootstrap.Modal(document.getElementById('messageModal'));
            document.getElementById('modalMessage').innerText = "Something went wrong!";
            const modalHeader = document.querySelector("#messageModal .modal-header");
            modalHeader.classList.remove('bg-success');
            modalHeader.classList.add('bg-danger');
            modal.show();
        });
    }

    // Show password when click eye icon
    // Employee
    // Password1
    showPasswordText(document.getElementById('employee_togglePassword1'), document.getElementById('employee_password1'));
    // Password2
    showPasswordText(document.getElementById('employee_togglePassword2'), document.getElementById('employee_password2'));
    // Intern
    // Password1
    showPasswordText(document.getElementById('intern_togglePassword1'), document.getElementById('intern_password1'));
    // Password2
    showPasswordText(document.getElementById('intern_togglePassword2'), document.getElementById('intern_password2'));
    // Trainee
    // Password1
    showPasswordText(document.getElementById('trainee_togglePassword1'), document.getElementById('trainee_password1'));
    // Password2
    showPasswordText(document.getElementById('trainee_togglePassword2'), document.getElementById('trainee_password2'));

    // Aadhaar validation
    // Employee
    aadhaarValidation(document.querySelector('#aadhaar_no'), 'aadhaar', 'employee')
    // Trainee
    aadhaarValidation(document.querySelector('#trainee_aadhaar_no'), 'trainee-aadhaar', 'trainee')
    // Intern
    aadhaarValidation(document.querySelector('#intern_aadhaar_no'), 'intern-aadhaar', 'intern') 

    // Pan Validation
    // Employee
    panValidation(document.querySelector('#pan_no'), 'pan', 'employee');
    // Trainee
    panValidation(document.querySelector('#trainee_pan_no'), 'trainee-pan', 'trainee');

    // Document size handler
    // Employee
    documentSizeHandler('addEmployeeForm', 'pan_document', 'aadhaar_document', 'additional_document', 'profile_picture');
    // Trainee
    documentSizeHandler('addTraineeForm', 'trainee_pan_document', 'trainee_aadhaar_document', 'trainee_additional_document', 'trainee_profile_picture');
    // Intern
    documentSizeHandler('addInternForm', '', 'intern_aadhaar_document', '', 'intern_profile_picture');

    // Set initial state (No PAN document selected)
    // Employee
    panToggle(document.getElementById('panDocumentToggle'), document.getElementById('panDocumentSection'), document.getElementById('additionalDocumentSection'), 'pan_document', 'additional_document')
    // Trainee
    panToggle(document.getElementById('traineepanDocumentToggle'), document.getElementById('traineepanDocumentSection'), document.getElementById('traineeadditionalDocumentSection'), 'trainee_pan_document', 'trainee_additional_document')
    
    // Handle other relation field
    // Employee
    relationSelect(document.getElementById('relation-select'), document.getElementById('other-relation-field'), 'other')
    // Intern
    relationSelect(document.getElementById('intern-relation-select'), document.getElementById('intern-other-relation-field'), 'intern-other')
    // Trainee
    relationSelect(document.getElementById('trainee-relation-select'), document.getElementById('trainee-other-relation-field'), 'trainee-other')

    // Check bank account number
    // Employee
    account_number_no(document.getElementById('bank_account_no'), 'bank-account');
    // Trainee
    account_number_no(document.getElementById('trainee_bank_account_no'), 'trainee-bank-account');

    // Check Bank IFSC
    // Employee
    bank_ifsc(document.getElementById('bank_ifsc'), 'bank-ifsc')
    // Trainee
    bank_ifsc(document.getElementById('trainee_bank_ifsc'), 'trainee-bank-ifsc')

    // Check email already exists
    // Employee
    check_email_or_phone_exists(document.getElementById('email'), document.getElementById('email-feedback'), '/check-email/', 'Email', 'email')
    // Intern
    check_email_or_phone_exists(document.getElementById('intern_email'), document.getElementById('intern_email-feedback'), '/check-email/', 'Email', 'email')
    // Trainee
    check_email_or_phone_exists(document.getElementById('trainee_email'), document.getElementById('trainee_email-feedback'), '/check-email/', 'Email', 'email')
    
    // Check Personal Email already exists
    // Employee
    check_email_or_phone_exists(document.getElementById('personal_email'), document.getElementById('personal_email-feedback'), '/check-personal-email/', 'Personal Email', 'personal_email')
    // Intern
    check_email_or_phone_exists(document.getElementById('intern_personal_email'), document.getElementById('intern_personal_email-feedback'), '/check-personal-email/', 'Personal Email', 'personal_email')
    // Trainee
    check_email_or_phone_exists(document.getElementById('trainee_personal_email'), document.getElementById('trainee_personal_email-feedback'), '/check-personal-email/', 'Personal Email', 'personal_email')

    // Check Phone number already exists
    // Employee
    check_email_or_phone_exists(document.getElementById('phone'), document.getElementById('phone-feedback'), '/check_phone/', 'Phone number', 'phone')
    // Intern
    check_email_or_phone_exists(document.getElementById('intern_phone'), document.getElementById('intern_phone-feedback'), '/check_phone/', 'Phone number', 'phone')
    // Trainee
    check_email_or_phone_exists(document.getElementById('trainee_phone'), document.getElementById('trainee_phone-feedback'), '/check_phone/', 'Phone number', 'phone')

    // Check Emergency Contact already exists
    // Employee
    check_email_or_phone_exists(document.getElementById('emergency_contact'), document.getElementById('emergency_contact-feedback'), '/check_emergency_contact/', 'Emergency Contact', 'emergency_contact')
    // Intern
    check_email_or_phone_exists(document.getElementById('intern_emergency_contact'), document.getElementById('intern_emergency_contact-feedback'), '/check_emergency_contact/', 'Emergency Contact', 'emergency_contact')
    // Trainee
    check_email_or_phone_exists(document.getElementById('trainee_emergency_contact'), document.getElementById('trainee_emergency_contact-feedback'), '/check_emergency_contact/', 'Emergency Contact', 'emergency_contact')

    // check phone and emergency contact are same
    // Employee
    check_phone_and_contact_are_same(document.getElementById('phone'), document.getElementById('emergency_contact'), document.getElementById('emergency_contact-feedback'));
    // Intern
    check_phone_and_contact_are_same(document.getElementById('intern_phone'), document.getElementById('intern_emergency_contact'), document.getElementById('intern_emergency_contact-feedback'));
    // Trainee
    check_phone_and_contact_are_same(document.getElementById('trainee_phone'), document.getElementById('trainee_emergency_contact'), document.getElementById('trainee_emergency_contact-feedback'));

    // Generic form handler for all employee/trainee/intern forms
    function setupFormHandler(formId, url, modalId, successMessage) {
        document.getElementById(formId).addEventListener('submit', async function(event) {
            event.preventDefault();
            const form = this;
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            const modal = bootstrap.Modal.getInstance(document.getElementById(modalId));

            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Adding...';
            submitBtn.disabled = true;

            try {
                const response = await fetch(url, {
                    method: "POST",
                    body: new FormData(form),
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value
                    }
                });
                
                // Check content type to handle both JSON and HTML errors
                const contentType = response.headers.get('content-type');
                let data;
                
                if (contentType && contentType.includes('application/json')) {
                    data = await response.json();
                } else {
                    // Server returned HTML (probably a 500 error page)
                    const errorText = await response.text();
                    console.error('Server returned HTML error:', errorText.substring(0, 500));
                    throw new Error(`Server error (${response.status}): Please check the server logs.`);
                }
                
                if (response.ok && data.success) {
                    // Success
                    if (modal) modal.hide();
                    showToast('Success', successMessage, 'success');
                    form.reset();
                    clearFormErrors(form);
                    
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                    
                } else {
                    // Validation errors or other errors
                    if (data.error) {
                        displayFormErrors(data.error);
                        showToast('Error', 'Please fix the form errors below.', 'error');
                    } else {
                        showToast('Error', 'An unexpected error occurred.', 'error');
                    }
                }
                
            } catch (error) {
                console.error('Fetch error:', error);
                showToast('Error', error.message || 'Network error occurred. Please try again.', 'error');
            } finally {
                submitBtn.innerHTML = originalBtnText;
                submitBtn.disabled = false;
            }
        });
    }

    // Initialize all forms
    setupFormHandler('addEmployeeForm', '/add-employee/', 'addEmployeeModal', 'Employee added successfully!');
    setupFormHandler('addTraineeForm', '/add-trainee/', 'addTraineeModal', 'Trainee added successfully!');
    setupFormHandler('addInternForm', '/add-intern/', 'addInternModal', 'Intern added successfully!');

    // Function to display form errors
    function displayFormErrors(errors) {
        
        // Clear previous errors
        document.querySelectorAll('.is-invalid').forEach(el => {
            el.classList.remove('is-invalid');
        });
        document.querySelectorAll('.invalid-feedback').forEach(el => {
            el.textContent = '';
        });

        // Display new errors
        for (const [field, messages] of Object.entries(errors)) {
            
            // Handle non-field errors (__all__) - show as toast only
            if (field === '__all__') {
                const messageText = Array.isArray(messages) ? messages.join(', ') : messages;
                showToast('Error', messageText, 'error');
                continue;
            }
            
            // Find the input element - try different field name patterns
            let input = document.querySelector(`[name="${field}"]`);
            if (!input) {
                // Try with intern_ prefix for intern form
                input = document.querySelector(`[name="intern_${field}"]`);
            }
            if (!input) {
                console.warn(`Could not find input field for: ${field}`);
                continue;
            }
            
            // Get or create error feedback element
            let errorDiv = input.nextElementSibling;
            if (!errorDiv || !errorDiv.classList.contains('invalid-feedback')) {
                // Look for existing error div or create one
                errorDiv = input.parentNode.querySelector('.invalid-feedback');
                if (!errorDiv) {
                    errorDiv = document.createElement('div');
                    errorDiv.className = 'invalid-feedback';
                    input.parentNode.appendChild(errorDiv);
                }
            }
            
            // Set error message
            const messageText = Array.isArray(messages) ? messages.join(', ') : messages;
            errorDiv.textContent = messageText;
            input.classList.add('is-invalid');
            
            // Scroll to the first error field
            if (Object.keys(errors)[0] === field) {
                input.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }

    // Function to clear form errors
    function clearFormErrors(form) {
        const inputs = form.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.classList.remove('is-invalid');
            const errorDiv = input.nextElementSibling;
            if (errorDiv && errorDiv.classList.contains('invalid-feedback')) {
                errorDiv.textContent = '';
            }
        });
    }

    // Toast notification function
    function showToast(title, message, type = 'info') {
        // Check if Toast function exists from Bootstrap
        if (typeof bootstrap !== 'undefined' && bootstrap.Toast) {
            const toastContainer = document.getElementById('toastContainer') || createToastContainer();
            
            const toastEl = document.createElement('div');
            toastEl.className = `toast align-items-center text-bg-${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'info'} border-0`;
            toastEl.setAttribute('role', 'alert');
            toastEl.setAttribute('aria-live', 'assertive');
            toastEl.setAttribute('aria-atomic', 'true');
            
            toastEl.innerHTML = `
                <div class="d-flex">
                    <div class="toast-body">
                        <strong>${title}</strong>: ${message}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
            `;
            
            toastContainer.appendChild(toastEl);
            const toast = new bootstrap.Toast(toastEl);
            toast.show();
            
            // Remove toast from DOM after it hides
            toastEl.addEventListener('hidden.bs.toast', () => {
                toastEl.remove();
            });
        } else {
            // Fallback to alert if Bootstrap Toast is not available
            alert(`${title}: ${message}`);
        }
    }

    // Create toast container if it doesn't exist
    function createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '9999';
        document.body.appendChild(container);
        return container;
    }

    // Blood Group Validation
    // Employee
    blood_group_validation(document.getElementById('blood_group'), document.getElementById('blood-group-feedback'));
    // Intern
    blood_group_validation(document.getElementById('intern_blood_group'), document.getElementById('intern-blood-group-feedback'));
    // Trainee
    blood_group_validation(document.getElementById('trainee_blood_group'), document.getElementById('trainee-blood-group-feedback'));

    document.getElementById('addHolidayForm').addEventListener('submit', function(e) {
        e.preventDefault();
        
        const holidayTitle = document.getElementById('holidayTitle').value;
        const holidayDate = document.getElementById('holidayDateModal').value;
        const reason = document.getElementById('reason').value;
        
        if (!holidayTitle || !holidayDate) {
            alert('Please fill in all fields');
            return;
        }
        
        const formData = {
            holidayTitle: holidayTitle,
            holidayDate: holidayDate,
            reason: reason,
        };
        
        fetch('/add-government-holiday/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify(formData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert('Holiday added successfully!');
                const modal = bootstrap.Modal.getInstance(document.getElementById('holidayModalshow'));
                modal.hide();
                document.getElementById('addHolidayForm').reset();
                
                location.reload();
            } else {
                alert('Error: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('An error occurred while adding the holiday');
        });
    });

});

// Generate Employee ID when select Designation
async function generateEmployeeID(designationValue, employeeIdInput) {
    if (!designationValue) {
        employeeIdInput.value = '';
        return;
    }

    try {
        employeeIdInput.value = 'Generating...';
        const response = await fetch(`/generate_employee_id/?designation=${encodeURIComponent(designationValue)}`);

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        if (data.employee_id) {
            employeeIdInput.value = data.employee_id;
        } else if (data.error) {
            console.error('Server Error: ', data.error);
            employeeIdInput.value = '';
            alert('Error generating Employee ID: ' + data.error);
        }

    } catch (error) {
        console.error('Error fetching Employee ID: ', error);
        employeeIdInput.value = '';
        alert('Failed to generate Employee ID. Try again.');
    }
}

// function to handle employee id automation
function generateEmployeeIDEvent(modal, value, id) {
    modal.addEventListener('shown.bs.modal', () => {
        generateEmployeeID(value, id)
    });
}

// Date of Joining
function handleDateOfJoining(input) {
    if (input) {
        input.setAttribute('min', firstDayOfYear);
        input.setAttribute('max', lastDayOfYear);

        input.addEventListener('input', function() {
            this.reportValidity();
        })
    }
}

// Allow only letters not numbers
function allowOnlyLetters(field) {
    if (field) {
        field.addEventListener('input', function() {
            this.value = this.value.replace(/[^A-Za-z\s\-\.'&]/g, '');
        })
    }
}

// Show Confirm password only if password field character exists length 8
function showPasswordField(password1, password2, feedbackfun, confeedbackfun, type) {
    if (password1 && password2) {
        password2.disabled = true;

        // Function to validate password strength
        function validatePasswordStrength(password) {
            let messages = [];

            // Password requirements
            if (password.length < 8) messages.push("At least 8 characters");
            if (!/[A-Z]/.test(password)) messages.push("At least one uppercase letter");
            if (!/[a-z]/.test(password)) messages.push("At least one lowercase letter");
            if (!/[0-9]/.test(password)) messages.push("At least one number");
            if (!/[^A-Za-z0-9]/.test(password)) messages.push("At least one special character");

            return messages;
        }

        function updateFeedback() {
            const password = password1.value;
            const confirmPassword = password2.value;
            const feedback = document.getElementById(`${feedbackfun}-feedback`) || document.createElement('div');
            const confeedback = document.getElementById(`${confeedbackfun}-feedback`) || document.createElement('div');
            feedback.id = `${feedbackfun}-feedback`;
            confeedback.id = `${confeedbackfun}-feedback`
            feedback.className = `${type}-form-text`;
            
            let messages = validatePasswordStrength(password);
            let isStrongPassword = messages.length === 0;

            // Enable/disable confirm password based on password strength
            password2.disabled = !isStrongPassword;

            if (!isStrongPassword) {
                feedback.innerHTML = "Password must contain:<br>" + messages.join("<br>");
                feedback.style.color = 'red';
            } else {
                // Check if passwords match (only if confirm password has value)
                if (confirmPassword && password !== confirmPassword) {
                    confeedback.innerHTML = "Passwords do not match!";
                    confeedback.style.color = 'orange';
                } else if (confirmPassword && password === confirmPassword) {
                    confeedback.innerHTML = "Passwords match!";
                    confeedback.style.color = 'green';
                } else {
                    feedback.innerHTML = "Password is strong!";
                    feedback.style.color = 'green';
                }
            }

            if (!password1.parentNode.getElementById(`${feedbackfun}-feedback`)) {
                password1.parentNode.appendChild(feedback);
            }
        }

        // Event listener for password input
        password1.addEventListener('input', updateFeedback);

        // Event listener for confirm password input
        password2.addEventListener('input', updateFeedback);
    }
}

// show message under the input field
function showFieldError(fieldId, message, isValidMessage = '✓ Looks good!') {
    const input = document.getElementById(fieldId);
    const errorDiv = document.getElementById(`${fieldId}-error`);
    const feedbackDiv = document.getElementById(`${fieldId}-feedback`);

    if (!input) return;

    // Clear old classes and messages
    input.classList.remove('is-valid', 'is-invalid');
    if (errorDiv) errorDiv.textContent = '';
    if (feedbackDiv) feedbackDiv.textContent = '';

    // Invalid
    if (message && message.trim() !== '') {
        input.classList.add('is-invalid');
        if (errorDiv) errorDiv.textContent = message;
    } 
    // Valid (non-empty)
    else if (input.value.trim() !== '') {
        input.classList.add('is-valid');
        if (feedbackDiv) {
            feedbackDiv.textContent = isValidMessage;
            feedbackDiv.style.color = 'green';
        }
    }
}

// Email Format validation
function validateEmailFormat(email) {
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
    const domainParts = email.split('@')[1]?.split('.');
    const tld = domainParts?.[domainParts.length - 1];

    if (!emailRegex.test(email)) {
        return { isValid: false, message: 'Please enter a valid email address format.' };
    }

    if (!tld || tld.length < 2 || tld.length > 6) {
        return { isValid: false, message: 'Please enter a valid email domain.' };
    }

    return { isValid: true, message: '✓ Valid email format' };
}

// Phone validation
function validateIndianPhone(phone) {
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const indianPhoneRegex = /^[6-9]\d{9}$/;
    return indianPhoneRegex.test(cleanPhone);
}

// Mail validation
function emailValidation(input, field) {
    if (input) {
        input.addEventListener('input', function () {
            if (isSubmitting) return;
            const email = this.value.trim();
            if (email === '') return showFieldError(`${field}`, '');
            const validation = validateEmailFormat(email);
            showFieldError(`${field}`, validation.isValid ? '' : validation.message);
        })
    }
}

// Phone field validation
function phoneNumberValidation(field, type) {
    if (field) {
        field.addEventListener('input', function () {
            this.value = this.value.replace(/[^\d+]/g, '');
            if (isSubmitting) return;
            
            let phone = this.value.trim();
            const phoneForValidation = phone.replace(/^\+/, '');

            if (phoneForValidation === '') return showFieldError(`${type}`, '');
            const isValid = validateIndianPhone(phoneForValidation);

            if (!isValid) {
                if (!/^[6-9]/.test(phoneForValidation))
                    showFieldError(`${type}`, 'Numbers must start with 6, 7, 8, or 9');
                else if (phoneForValidation.length !== 10)
                    showFieldError(`${type}`, 'Phone number must be exactly 10 digits');
                else
                    showFieldError(`${type}`, 'Please enter a valid phone number');
            } else {
                showFieldError(`${type}`, '');
            }

            this.value = phone;
        });
    }
}

// Function to get CSRF token
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// Show password when click eye icon
function showPasswordText(password, field) {
    password.addEventListener('click', function() {
        const type = field.getAttribute('type') === 'password' ? 'text' : 'password';
        field.setAttribute('type', type)
        this.classList.toggle('bi-eye');
        this.classList.toggle('bi-eye-slash')
    });
}

// Aadhaar validation
function aadhaarValidation(id, feedbackfun, type) {
    id.addEventListener('input', (e) => {
        const aadhaar = e.target.value;
        const feedback = document.getElementById(`${feedbackfun}-feedback`) || document.createElement('div');
        feedback.id = `${feedbackfun}-feedback`;
        feedback.className = `${type}-form-text`;
        
        if (aadhaar && !/^\d{12}$/.test(aadhaar)) {
            feedback.innerHTML = "Aadhaar must be 12 digits";
            feedback.style.color = 'red';
            e.target.classList.add('is-invalid');
        } else if (aadhaar) {
            feedback.innerHTML = "Valid Aadhaar format";
            feedback.style.color = 'green';
            e.target.classList.remove('is-invalid');
            
            // Check if Aadhaar exists in database
            fetch(`/check-aadhaar/?aadhaar_no=${aadhaar}`)
            .then(response => response.json())
            .then(data => {
                if (data.exists) {
                    feedback.innerHTML = "Aadhaar number already exists!";
                    feedback.style.color = 'red';
                    e.target.classList.add('is-invalid');
                }
            });
        }
        
        if (!e.target.parentNode.getElementById(`${feedbackfun}-feedback`)) {
            e.target.parentNode.appendChild(feedback);
        }
    });
}

// Pan Validation
function panValidation(id, feedbackfun, type) {
    id.addEventListener('input', (e) => {
        const pan = e.target.value;
        const feedback = document.getElementById(`${feedbackfun}-feedback`) || document.createElement('div');
        feedback.id = `${feedbackfun}-feedback`;
        feedback.className = `${type}-form-text`;
        
        if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) {
            feedback.innerHTML = "Invalid PAN format (e.g., AAAAA9999A)";
            feedback.style.color = 'red';
            e.target.classList.add('is-invalid');
        } else if (pan) {
            feedback.innerHTML = "Valid PAN format";
            feedback.style.color = 'green';
            e.target.classList.remove('is-invalid');
            
            // Check if PAN exists in database
            fetch(`/check-pan/?pan_no=${pan}`)
            .then(response => response.json())
            .then(data => {
                if (data.exists) {
                    feedback.innerHTML = "PAN number already exists!";
                    feedback.style.color = 'red';
                    e.target.classList.add('is-invalid');
                }
            });
        }
        
        if (!e.target.parentNode.getElementById(`${feedbackfun}-feedback`)) {
            e.target.parentNode.appendChild(feedback);
        }
    });
}

// Document size handler
function documentSizeHandler(formID, panID, aadhaarID, additionalID, profileID) {
    const form = document.getElementById(formID);
    if (!form) return;

    form.addEventListener('submit', function(e) {
        const maxSize = 1024 * 1024; // 1MB in bytes
        
        // Check PAN document (if provided)
        if (panID) {
            const panDoc = document.getElementById(panID);
            if (panDoc && panDoc.files[0] && panDoc.files[0].size > maxSize) {
                alert('PAN document must be less than 1MB');
                e.preventDefault();
                return;
            }
        }
        
        // Check Aadhaar document (if provided)
        if (aadhaarID) {
            const aadhaarDoc = document.getElementById(aadhaarID);
            if (aadhaarDoc && aadhaarDoc.files[0] && aadhaarDoc.files[0].size > maxSize) {
                alert('Aadhaar document must be less than 1MB');
                e.preventDefault();
                return;
            }
        }
        
        // Check Additional document (if provided)
        if (additionalID) {
            const additionalDoc = document.getElementById(additionalID);
            if (additionalDoc && additionalDoc.files[0] && additionalDoc.files[0].size > maxSize) {
                alert('Additional document must be less than 1MB');
                e.preventDefault();
                return;
            }
        }
        
        // Check Profile picture (if provided)
        if (profileID) {
            const profilePic = document.getElementById(profileID);
            if (profilePic && profilePic.files[0] && profilePic.files[0].size > maxSize) {
                alert('Profile picture must be less than 1MB');
                e.preventDefault();
                return;
            }
        }
    });
}

// Set initial state (No PAN document selected)
function panToggle(panToggleBtn, panfield, additional, panDoc, additionalDoc) {
    panToggleBtn.checked = false;
    panfield.style.display = 'none';
    additional.style.display = 'block';

    // Add event listener for toggle switch
    panToggleBtn.addEventListener('change', function() {
        if (this.checked) {
            // PAN document selected - show PAN field, hide additional document
            panfield.style.display = 'block';
            additional.style.display = 'none';
            
            // Make PAN document required
            document.getElementById(`${panDoc}`).required = true;
            
            // Make additional document not required
            document.getElementById(`${additionalDoc}`).required = false;
        } else {
            // No PAN document selected - hide PAN field, show additional document
            panfield.style.display = 'none';
            additional.style.display = 'block';
            
            // Make PAN document not required
            document.getElementById(`${panDoc}`).required = false;
            
            // Make additional document required
            document.getElementById(`${additionalDoc}`).required = true;
        }
    });
}

// Handle other relation field
function relationSelect(relation, other, input) {
    relation.addEventListener('change', function () {
        if (this.value === 'Other') {
            other.style.display = 'block';
        } else {
            other.style.display = 'none';
            document.getElementById(`${input}-relation-input`).value = '';
        }
    });
}

// Create Group
function createGroup() {
    const form = document.getElementById('create-group-form');
    const formData = new FormData(form);
    const createGroupBtn = document.getElementById('create-group-btn');
    const btnText = document.getElementById('btn-text');
    const btnSpinner = document.getElementById('btn-spinner');
    const messageDiv = document.getElementById('create-group-message');
    
    // Hide previous messages and errors
    messageDiv.style.display = 'none';
    messageDiv.className = 'mt-3';
    document.getElementById('group-name-error').style.display = 'none';
    
    // Show loading state
    createGroupBtn.disabled = true;
    btnText.textContent = 'Creating Group...';
    btnSpinner.style.display = 'inline-block';
    
    // Get CSRF token
    const csrftoken = document.querySelector('[name=csrfmiddlewaretoken]').value;
    
    fetch('/group/create/', {
        method: 'POST',
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': csrftoken,
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Show success message
            messageDiv.innerHTML = `<div class="alert alert-success">
                <i class="bi bi-check-circle-fill me-2"></i>${data.message}
            </div>`;
            messageDiv.style.display = 'block';
            
            form.reset();
            
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 5000);
            
        } else {
            messageDiv.innerHTML = `<div class="alert alert-danger">
                <i class="bi bi-exclamation-triangle-fill me-2"></i>${data.message}
            </div>`;
            messageDiv.style.display = 'block';
            
            if (data.errors) {
                if (data.errors.name) {
                    const nameError = document.getElementById('group-name-error');
                    nameError.textContent = data.errors.name[0];
                    nameError.style.display = 'block';
                }
            }
        }
    })
    .catch(error => {
        console.error('Error:', error);
        messageDiv.innerHTML = `<div class="alert alert-danger">
            <i class="bi bi-exclamation-triangle-fill me-2"></i>An error occurred while creating the group. Please try again.
        </div>`;
        messageDiv.style.display = 'block';
    })
    .finally(() => {
        createGroupBtn.disabled = false;
        btnText.textContent = 'Create Group';
        btnSpinner.style.display = 'none';
    });
}

// Create Project
function createProject() {
    const form = document.getElementById('create-project-form');
    const formData = new FormData(form);
    const createProjectBtn = document.getElementById('create-project-btn');
    const btnText = document.getElementById('btn-text');
    const btnSpinner = document.getElementById('btn-spinner');
    const messageDiv = document.getElementById('create-project-message');
    
    // Hide previous messages and errors
    messageDiv.style.display = 'none';
    messageDiv.className = 'mt-3';
    document.getElementById('project-name-error').style.display = 'none';
    
    // Show loading state
    createProjectBtn.disabled = true;
    btnText.textContent = 'Creating Project...';
    btnSpinner.style.display = 'inline-block';
    
    // Get CSRF token
    const csrftoken = document.querySelector('[name=csrfmiddlewaretoken]').value;
    
    fetch('/create_project/', {
        method: 'POST',
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': csrftoken,
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Show success message
            messageDiv.innerHTML = `<div class="alert alert-success">
                <i class="bi bi-check-circle-fill me-2"></i>${data.message}
            </div>`;
            messageDiv.style.display = 'block';
            
            form.reset();
            
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 5000);
            
        } else {
            messageDiv.innerHTML = `<div class="alert alert-danger">
                <i class="bi bi-exclamation-triangle-fill me-2"></i>${data.message}
            </div>`;
            messageDiv.style.display = 'block';
            
            if (data.errors) {
                if (data.errors.name) {
                    const nameError = document.getElementById('project-name-error');
                    nameError.textContent = data.errors.name[0];
                    nameError.style.display = 'block';
                }
            }
        }
    })
    .catch(error => {
        console.error('Error:', error);
        messageDiv.innerHTML = `<div class="alert alert-danger">
            <i class="bi bi-exclamation-triangle-fill me-2"></i>An error occurred while creating the project. Please try again.
        </div>`;
        messageDiv.style.display = 'block';
    })
    .finally(() => {
        createProjectBtn.disabled = false;
        btnText.textContent = 'Create Project';
        btnSpinner.style.display = 'none';
    });
}

// Account Number Validation
function account_number_no(id, feedbackfun) {
        id.addEventListener('input', (e) => {
        const bank_account_no = e.target.value;
        const feedback = document.getElementById(`${feedbackfun}-feedback`) || document.createElement('div');
        feedback.id = `${feedbackfun}-feedback`;
        feedback.className = `form-text`;
          
        // Check if Bank Account Number exists in database
        fetch(`/check-bank-account/?bank_account_no=${bank_account_no}`)
        .then(response => response.json())
        .then(data => {
            if (data.exists) {
                feedback.innerHTML = "Account number already exists!";
                feedback.style.color = 'red';
                e.target.classList.add('is-invalid');
            } else {
                feedback.innerHTML = ""
                e.target.classList.remove('is-invalid');
            }
        });
        
        if (!e.target.parentNode.getElementById(`${feedbackfun}-feedback`)) {
            e.target.parentNode.appendChild(feedback);
        }
    });
}

// Bank IFSC Validation
function bank_ifsc(id, feedbackfun) {
        id.addEventListener('input', (e) => {
        const bank_ifsc = e.target.value;
        const feedback = document.getElementById(`${feedbackfun}-feedback`) || document.createElement('div');
        feedback.id = `${feedbackfun}-feedback`;
        feedback.className = `form-text`;
          
        // Check if Bank Account Number exists in database
        fetch(`/check_banck_ifsc/?bank_ifsc=${bank_ifsc}`)
        .then(response => response.json())
        .then(data => {
            if (data.exists) {
                feedback.innerHTML = "IFSC already exists!";
                feedback.style.color = 'red';
                e.target.classList.add('is-invalid');
            } else {
                feedback.innerHTML = ""
                e.target.classList.remove('is-invalid');
            }
        });
        
        if (!e.target.parentNode.getElementById(`${feedbackfun}-feedback`)) {
            e.target.parentNode.appendChild(feedback);
        }
    });
}

// Check Email exists
function check_email_or_phone_exists(id, field, url, text, type) {
    const checkEmailOrPhone = async () => {
        const email = id.value.trim();
        
        if (!email) {
            if (field) {
                field.innerHTML = '';
            }
            id.classList.remove('is-invalid', 'is-valid');
            return;
        }
        
        try {
            const response = await fetch(`${url}?${type}=${encodeURIComponent(email)}`);
            const data = await response.json();

            if (data.exists) {
                field.innerHTML = `${text} already exists.`;
                field.style.color = 'red';
                id.classList.remove('is-valid');
                id.classList.add('is-invalid');
            }
        } catch (e) {
            console.error('Error Checking Mail or Phone: ', e);
            field.innerHTML = 'Error checking availability';
            field.style.color = 'orange';
            id.classList.remove('is-invalid', 'is-valid');
        }
    };

    id.addEventListener('input', checkEmailOrPhone);
    
    if (id.value.trim()) {
        checkEmailOrPhone();
    }
}

// check phone and emergency contact are same
function check_phone_and_contact_are_same(phoneInput, emergency_contactInput, field) {
    emergency_contactInput.addEventListener('input', () => {
        const phone = phoneInput.value.trim();
        const emergency_contact = emergency_contactInput.value.trim();
        if (phone === emergency_contact) {
            field.innerHTML = 'Emergency contact cannot be same as phone number.';
            field.style.color = 'red';

            emergency_contactInput.classList.remove('is-valid');
            emergency_contactInput.classList.add('is-invalid');
        }
    });
}

// Blood Group validation
function blood_group_validation(input, feedback) {
    input.addEventListener('input', () => {
        if (input.value.length > 3) {
            feedback.innerHTML = 'Please Enter a valid blood group';
            feedback.style.color = 'red';
            feedback.classList.add('is-invalide');
        } else {
            feedback.innerHTML = "";
            feedback.classList.remove('is-invalide');
        }
    });
}

