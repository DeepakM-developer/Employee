document.addEventListener('DOMContentLoaded', function () {
    const addEmployeeForm = document.getElementById('addEmployeeForm');

    addEmployeeForm.addEventListener('submit', function (e) {
        e.preventDefault();

        const form = this;
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn.innerHTML;

        // --- File size validation (max 1MB) ---
        const maxSize = 1024 * 1024;
        const fileInputs = [
            "pan_document",
            "aadhaar_document",
            "additional_document",
            "profile_picture"
        ];

        for (let field of fileInputs) {
            const input = form.querySelector(`[name="${field}"]`);
            if (input && input.files[0] && input.files[0].size > maxSize) {
                alert(`${field.replace("_", " ")} must be less than 1MB`);
                return;
            }
        }

        // --- Loading state ---
        submitBtn.innerHTML =
            '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Adding...';
        submitBtn.disabled = true;

        // --- Submit via AJAX ---
        fetch(form.action, {
            method: "POST",
            body: new FormData(form),
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "X-CSRFToken": document.querySelector("[name=csrfmiddlewaretoken]").value,
            },
        })
            .then((response) => response.json())
            .then((data) => {
                if (data.success) {
                    // Hide modal
                    const modalEl = document.getElementById("addEmployeeModal");
                    const modal = bootstrap.Modal.getInstance(modalEl);
                    if (modal) modal.hide();

                    // Show success toast
                    showToast("Success", "Employee added successfully!", "success");
                    clearFormErrors();

                    // Reset form
                    form.reset();

                    // Refresh employee table
                    if (typeof loadEmployeeTable === "function") {
                        loadEmployeeTable();
                    } else {
                        window.location.reload();
                    }
                } else {
                    showToast("Error", "Please fix the form errors", "danger");
                    if (typeof displayFormErrors === "function") {
                        displayFormErrors(data.error);
                    }
                }
            })
            .catch((error) => {
                console.error("Fetch failed:", error);
                showToast("Error", "An error occurred. Please try again.", "danger");
                 displayFormErrors(data.error);
            })
            .finally(() => {
                submitBtn.innerHTML = originalBtnText;
                submitBtn.disabled = false;
            });
    });
        function showToast(title, message, type = 'success') {
        const toastEl = document.getElementById('liveToast');
        const toastTitle = document.getElementById('toast-title');
        const toastMessage = document.getElementById('toast-message');
        
        // Set title and message
        toastTitle.textContent = title;
        toastMessage.textContent = message;
        
        // Set color based on type
        toastEl.classList.remove('text-bg-success', 'text-bg-danger', 'text-bg-warning');
        toastEl.classList.add(`text-bg-${type}`);
        
        // Show the toast
        const toast = new bootstrap.Toast(toastEl);
        toast.show();
    }
    function displayFormErrors(errors) {
    clearFormErrors();

    for (const [fieldName, messages] of Object.entries(errors)) {
        const input = document.querySelector(`[name="${fieldName}"]`);
        if (input) {
            const errorEl = document.createElement("div");
            errorEl.className = "error-message text-danger small";
            errorEl.innerText = messages.join(", ");
            input.insertAdjacentElement("afterend", errorEl);
        }
    }

    function clearFormErrors() {
    document.querySelectorAll(".error-message").forEach(el => el.remove());
}
}
});
