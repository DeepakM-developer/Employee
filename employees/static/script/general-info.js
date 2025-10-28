document.addEventListener('DOMContentLoaded', function() {
    const newPostBtn = document.getElementById('newPostBtn');
    const postModal = document.getElementById('postModal');
    const closeBtn = document.querySelector('.close-btn');
    const overlay = document.getElementById('general-overlay');
    const postForm = document.getElementById('postForm');
    const initialPostsContainer = document.getElementById('initial-posts');

    // Store current post IDs to track what's already loaded
    let currentPostIds = new Set();
    let isFirstLoad = true;

    // Function to open modal
    function openModal() {
        if (postModal) {
            postModal.classList.add('show');
            postModal.style.display = 'block';
        }
        if (overlay) {
            overlay.classList.add('show');
            overlay.style.display = 'block';
        }
        document.body.style.overflow = 'hidden';
    }

    // Function to close modal
    function closeModal() {
        if (postModal) {
            postModal.classList.remove('show');
            postModal.style.display = 'none';
        }
        if (overlay) {
            overlay.classList.remove('show');
            overlay.style.display = 'none';
        }
        document.body.style.overflow = 'auto';
        
        // Reset form validation
        if (postForm) {
            postForm.classList.remove('was-validated');
            postForm.reset();
        }
    }

    // Event listeners for modal
    if (newPostBtn) {
        newPostBtn.addEventListener('click', openModal);
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    if (overlay) {
        overlay.addEventListener('click', closeModal);
    }

    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && postModal && postModal.style.display === 'block') {
            closeModal();
        }
    });

    // Form submission handling with AJAX
    if (postForm) {
        postForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            if (!this.checkValidity()) {
                e.stopPropagation();
                this.classList.add('was-validated');
                return;
            }

            const formData = new FormData(this);
            const submitBtn = this.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;

            // Show loading state
            submitBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Posting...';
            submitBtn.disabled = true;

            fetch('/general_post_data/', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRFToken': getCSRFToken()
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Add new post to the top
                    prependPost(data.post);
                    // Add to current IDs
                    currentPostIds.add(data.post.id);
                    // Close modal and reset form
                    closeModal();
                    showNotification('Post created successfully!', 'success');
                } else {
                    let errorMessage = 'Error creating post';
                    if (data.errors) {
                        errorMessage += ': ' + Object.values(data.errors).flat().join(', ');
                    }
                    showNotification(errorMessage, 'error');
                }
            })
            .catch(error => {
                console.error('Error creating post:', error);
                showNotification('Network error: Failed to create post', 'error');
            })
            .finally(() => {
                // Restore button state
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            });
        });
    }

    // Load initial posts
    loadPosts();

    // Function to load posts
    function loadPosts() {
        if (!initialPostsContainer) return;
        
        if (isFirstLoad) {
            showLoading(true);
        }
        
        fetch('/general_post_data/')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    if (isFirstLoad) {
                        renderPosts(data.posts);
                        isFirstLoad = false;
                    } else {
                        updatePosts(data.posts);
                    }
                } else {
                    if (isFirstLoad) {
                        showNotification('Error loading posts', 'error');
                        initialPostsContainer.innerHTML = `
                            <div class="alert alert-danger text-center">
                                <i class="bi bi-exclamation-triangle"></i>
                                Failed to load posts. Please refresh the page.
                            </div>
                        `;
                        isFirstLoad = false;
                    }
                }
            })
            .catch(error => {
                console.error('Error loading posts:', error);
                if (isFirstLoad) {
                    showNotification('Failed to load posts', 'error');
                    initialPostsContainer.innerHTML = `
                        <div class="alert alert-danger text-center">
                            <i class="bi bi-exclamation-triangle"></i>
                            Failed to load posts. Please refresh the page.
                        </div>
                    `;
                    isFirstLoad = false;
                }
            })
            .finally(() => {
                showLoading(false);
            });
    }

    // Function to render posts on first load
    function renderPosts(posts) {
        if (!initialPostsContainer) return;
        
        initialPostsContainer.innerHTML = '';
        currentPostIds.clear();
        
        if (posts.length === 0) {
            initialPostsContainer.innerHTML = `
                <div class="text-center text-muted py-5">
                    <i class="bi bi-inbox display-4 d-block mb-3"></i>
                    <h5>No posts yet</h5>
                    <p>Be the first to share something with the team!</p>
                    <button class="btn btn-primary mt-2" onclick="document.getElementById('newPostBtn').click()">
                        <i class="bi bi-plus-circle"></i> Create First Post
                    </button>
                </div>
            `;
            return;
        }
        
        posts.forEach(post => {
            const postElement = createPostElement(post);
            initialPostsContainer.appendChild(postElement);
            currentPostIds.add(post.id);
        });

        // Attach event listeners after rendering
        attachPostEventListeners();
    }

    // Function to update posts without disturbing existing ones
    function updatePosts(posts) {
        if (!initialPostsContainer || posts.length === 0) return;

        const newPostIds = new Set(posts.map(post => post.id));
        
        // Check for new posts (posts that are in the API response but not in our current set)
        const newPosts = posts.filter(post => !currentPostIds.has(post.id));
        
        if (newPosts.length > 0) {
            // Add new posts to the top
            newPosts.forEach(post => {
                const postElement = createPostElement(post);
                
                // Remove "no posts" message if exists
                const noPostsMessage = initialPostsContainer.querySelector('.text-center');
                if (noPostsMessage) {
                    noPostsMessage.remove();
                }
                
                // Insert at the top
                initialPostsContainer.insertBefore(postElement, initialPostsContainer.firstChild);
                currentPostIds.add(post.id);
                
                // Add animation for new posts
                postElement.style.opacity = '0';
                postElement.style.transform = 'translateY(-20px)';
                setTimeout(() => {
                    postElement.style.transition = 'all 0.5s ease';
                    postElement.style.opacity = '1';
                    postElement.style.transform = 'translateY(0)';
                }, 10);
            });

            // Attach event listeners to new posts only
            attachPostEventListeners();
            
            // Show notification for new posts
            if (newPosts.length === 1) {
                showNotification('1 new post available', 'info');
            } else {
                showNotification(`${newPosts.length} new posts available`, 'info');
            }
        }

        // Update existing posts (likes, comments counts) without re-rendering
        updateExistingPosts(posts);
    }

    // Function to update existing posts without re-rendering
    function updateExistingPosts(posts) {
        posts.forEach(updatedPost => {
            if (currentPostIds.has(updatedPost.id)) {
                const existingPostElement = document.querySelector(`[data-post-id="${updatedPost.id}"]`);
                if (existingPostElement) {
                    // Update like count if different - with null checks
                    const likeCountElement = existingPostElement.querySelector('.like-count');
                    if (likeCountElement) {
                        const currentLikeCount = parseInt(likeCountElement.textContent.replace(/[()]/g, '')) || 0;
                        
                        if (currentLikeCount !== updatedPost.likes_count) {
                            likeCountElement.textContent = `(${updatedPost.likes_count})`;
                        }
                    }

                    // Update comment count on button if different - with null checks
                    const commentBtn = existingPostElement.querySelector('.comment-toggle-btn');
                    if (commentBtn) {
                        const currentCommentText = commentBtn.innerHTML;
                        const commentCountMatch = currentCommentText.match(/Comments\s*\((\d+)\)/);
                        const currentCommentCount = commentCountMatch ? parseInt(commentCountMatch[1]) : 0;
                        
                        if (currentCommentCount !== updatedPost.comments.length) {
                            commentBtn.innerHTML = `<i class="bi bi-chat"></i> Comments (${updatedPost.comments.length})`;
                        }
                    }

                    // Update comments section header if visible - with null checks
                    const commentsSection = existingPostElement.querySelector('.comments-section');
                    if (commentsSection) {
                        const commentsHeader = commentsSection.querySelector('h6');
                        if (commentsHeader) {
                            commentsHeader.textContent = `Comments (${updatedPost.comments.length})`;
                        }
                    }
                }
            }
        });
    }

    // Function to create post element
    function createPostElement(post) {
        const postDiv = document.createElement('div');
        postDiv.className = 'post-card';
        postDiv.setAttribute('data-post-id', post.id);
        
        const postDate = new Date(post.created_at).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        // Determine initial like state
        const isLiked = post.is_liked || false;
        const likeIconClass = isLiked ? 'bi bi-hand-thumbs-up-fill' : 'bi bi-hand-thumbs-up';
        const likeText = isLiked ? 'Liked' : 'Like';
        const likeButtonClass = isLiked ? 'post-action-btn like-btn liked' : 'post-action-btn like-btn';

        // Create comments HTML
        let commentsHTML = '';
        if (post.comments && post.comments.length > 0) {
            commentsHTML = `
                <div class="comments-section mt-3">
                    <h6 class="mb-2">Comments (${post.comments.length})</h6>
                    ${post.comments.map(comment => `
                        <div class="comment-item mb-2 p-2 bg-light rounded">
                            <div class="d-flex justify-content-between mb-1">
                                <div class="comment-emp d-flex align-items-center">
                                    <img src="${comment.profile_picture}" 
                                        alt="Profile Photo" 
                                        width="40" 
                                        height="40" 
                                        class="rounded-circle me-2"
                                        onerror="this.src='/static/images/default_user.png'">
                                    <div class="flex-grow-1">
                                        <strong class="d-block">${escapeHtml(comment.employee)}</strong>
                                        <p class="mb-0 mt-1">${escapeHtml(comment.text)}</p>
                                    </div>
                                </div>
                                <small class="text-muted ms-2 align-self-start">${new Date(comment.created_at).toLocaleString('en-US', {year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</small>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        postDiv.innerHTML = `
            <div class="post-header">
                <div class="post-avatar">
                    <img src="${post.profile_picture || '/static/images/default_user.png'}" 
                        alt="${post.employee}" 
                        class="rounded-circle"
                        width="52"
                        height="52"
                        onerror="this.src='/static/images/default_user.png'">
                </div>
                <div class="post-info">
                    <div class="post-author">${post.employee}</div>
                    <div class="post-time">
                        <i class="bi bi-clock"></i>${postDate}
                    </div>
                </div>
            </div>
            <div class="post-content">
                ${escapeHtml(post.text)}
            </div>
            ${post.file ? `
                <div class="post-attachment">
                    <i class="bi bi-paperclip"></i>
                    <a href="${post.file}" target="_blank" download>Download attached file</a>
                </div>
            ` : ''}
            ${post.image ? `
                <div class="post-image mt-3">
                    <img src="${post.image}" alt="Post image" class="img-fluid rounded" style="max-height: 300px; object-fit: cover;">
                </div>
            ` : ''}
            <div class="post-actions">
                <button class="${likeButtonClass}" data-post-id="${post.id}">
                    <i class="${likeIconClass}"></i>
                    <span class="like-text">${likeText}</span> 
                    <span class="like-count">(${post.likes_count || 0})</span>
                </button>
                <button class="post-action-btn comment-toggle-btn" data-post-id="${post.id}">
                    <i class="bi bi-chat"></i>
                    Comment (${post.comments ? post.comments.length : 0})
                </button>
            </div>
            <div class="comment-section mt-3" style="display: none;">
                ${commentsHTML}
                <form class="comment-form mt-3" data-post-id="${post.id}">
                    <div class="input-group">
                        <input type="text" class="form-control comment-input" placeholder="Write a comment..." required>
                        <button type="submit" class="btn comment-send-btn">
                            <i class="bi bi-send"></i>
                        </button>
                    </div>
                </form>
            </div>
        `;
        
        return postDiv;
    }

    // Function to prepend new post
    function prependPost(post) {
        if (!initialPostsContainer) return;
        
        const postElement = createPostElement(post);
        
        // Remove "no posts" message if exists
        const noPostsMessage = initialPostsContainer.querySelector('.text-center');
        if (noPostsMessage) {
            noPostsMessage.remove();
        }
        
        initialPostsContainer.insertBefore(postElement, initialPostsContainer.firstChild);
        
        // Attach event listeners to the new post
        attachEventListenersToPost(postElement);
        
        // Add animation
        postElement.style.opacity = '0';
        postElement.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            postElement.style.transition = 'all 0.5s ease';
            postElement.style.opacity = '1';
            postElement.style.transform = 'translateY(0)';
        }, 10);
    }

    // Function to attach event listeners to all posts
    function attachPostEventListeners() {
        const likeButtons = document.querySelectorAll('.like-btn:not([data-listener-attached])');
        const commentToggleButtons = document.querySelectorAll('.comment-toggle-btn:not([data-listener-attached])');
        const commentForms = document.querySelectorAll('.comment-form:not([data-listener-attached])');
        
        likeButtons.forEach(btn => {
            btn.setAttribute('data-listener-attached', 'true');
            btn.addEventListener('click', handleLike);
        });
        
        commentToggleButtons.forEach(btn => {
            btn.setAttribute('data-listener-attached', 'true');
            btn.addEventListener('click', toggleComments);
        });
        
        commentForms.forEach(form => {
            form.setAttribute('data-listener-attached', 'true');
            form.addEventListener('submit', handleComment);
        });
    }

    // Function to attach event listeners to a single post
    function attachEventListenersToPost(postElement) {
        const likeBtn = postElement.querySelector('.like-btn');
        const commentToggleBtn = postElement.querySelector('.comment-toggle-btn');
        const commentForm = postElement.querySelector('.comment-form');
        
        if (likeBtn && !likeBtn.hasAttribute('data-listener-attached')) {
            likeBtn.setAttribute('data-listener-attached', 'true');
            likeBtn.addEventListener('click', handleLike);
        }
        if (commentToggleBtn && !commentToggleBtn.hasAttribute('data-listener-attached')) {
            commentToggleBtn.setAttribute('data-listener-attached', 'true');
            commentToggleBtn.addEventListener('click', toggleComments);
        }
        if (commentForm && !commentForm.hasAttribute('data-listener-attached')) {
            commentForm.setAttribute('data-listener-attached', 'true');
            commentForm.addEventListener('submit', handleComment);
        }
    }

    // Handle like functionality
    async function handleLike(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const postId = this.getAttribute('data-post-id');
        const likeCountSpan = this.querySelector('.like-count');
        const likeIcon = this.querySelector('i');
        const likeText = this.querySelector('.like-text');
        
        // Get current state
        const currentlyLiked = this.classList.contains('liked');
        
        // Visual feedback - show optimistic update
        this.disabled = true;
        
        // Optimistic update - immediately show the new state
        if (currentlyLiked) {
            // Currently liked, so we're unliking
            this.classList.remove('liked');
            if (likeIcon) likeIcon.className = 'bi bi-hand-thumbs-up';
            if (likeText) likeText.textContent = 'Like';
            if (likeCountSpan) {
                const currentCount = parseInt(likeCountSpan.textContent.replace(/[()]/g, '')) || 0;
                likeCountSpan.textContent = `(${Math.max(0, currentCount - 1)})`;
            }
        } else {
            // Currently not liked, so we're liking
            this.classList.add('liked');
            if (likeIcon) likeIcon.className = 'bi bi-hand-thumbs-up-fill';
            if (likeText) likeText.textContent = 'Liked';
            if (likeCountSpan) {
                const currentCount = parseInt(likeCountSpan.textContent.replace(/[()]/g, '')) || 0;
                likeCountSpan.textContent = `(${currentCount + 1})`;
            }
        }
        
        try {
            const response = await fetch('/like_post/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken()
                },
                body: JSON.stringify({ 
                    post_id: postId 
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Update with actual server data (in case of race conditions)
                if (likeCountSpan) {
                    likeCountSpan.textContent = `(${data.likes_count})`;
                }
                
                // Ensure the state matches the server response
                if (data.liked && !this.classList.contains('liked')) {
                    this.classList.add('liked');
                    if (likeIcon) likeIcon.className = 'bi bi-hand-thumbs-up-fill';
                    if (likeText) likeText.textContent = 'Liked';
                } else if (!data.liked && this.classList.contains('liked')) {
                    this.classList.remove('liked');
                    if (likeIcon) likeIcon.className = 'bi bi-hand-thumbs-up';
                    if (likeText) likeText.textContent = 'Like';
                }
            } else {
                // Revert optimistic update on error
                if (currentlyLiked) {
                    this.classList.add('liked');
                    if (likeIcon) likeIcon.className = 'bi bi-hand-thumbs-up-fill';
                    if (likeText) likeText.textContent = 'Liked';
                } else {
                    this.classList.remove('liked');
                    if (likeIcon) likeIcon.className = 'bi bi-hand-thumbs-up';
                    if (likeText) likeText.textContent = 'Like';
                }
                
                // Restore original count
                if (likeCountSpan) {
                    const currentCount = parseInt(likeCountSpan.textContent.replace(/[()]/g, '')) || 0;
                    if (currentlyLiked) {
                        likeCountSpan.textContent = `(${currentCount + 1})`;
                    } else {
                        likeCountSpan.textContent = `(${Math.max(0, currentCount - 1)})`;
                    }
                }
                
                showNotification('Error liking post: ' + (data.error || 'Unknown error'), 'error');
            }
        } catch(error) {
            console.error('Error liking post:', error);
            
            // Revert optimistic update on network error
            if (currentlyLiked) {
                this.classList.add('liked');
                if (likeIcon) likeIcon.className = 'bi bi-hand-thumbs-up-fill';
                if (likeText) likeText.textContent = 'Liked';
            } else {
                this.classList.remove('liked');
                if (likeIcon) likeIcon.className = 'bi bi-hand-thumbs-up';
                if (likeText) likeText.textContent = 'Like';
            }
            
            // Restore original count
            if (likeCountSpan) {
                const currentCount = parseInt(likeCountSpan.textContent.replace(/[()]/g, '')) || 0;
                if (currentlyLiked) {
                    likeCountSpan.textContent = `(${currentCount + 1})`;
                } else {
                    likeCountSpan.textContent = `(${Math.max(0, currentCount - 1)})`;
                }
            }
            
            showNotification('Network error: Failed to like post', 'error');
        } finally {
            this.disabled = false;
        }
    }

    // Toggle comments section
    function toggleComments(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const postId = this.getAttribute('data-post-id');
        const postElement = document.querySelector(`[data-post-id="${postId}"]`);
        
        if (!postElement) {
            console.error('Post element not found for post ID:', postId);
            return;
        }
        
        const commentSection = postElement.querySelector('.comment-section');
        
        if (!commentSection) {
            console.error('Comment section not found for post ID:', postId);
            return;
        }
        
        if (commentSection.style.display === 'none' || !commentSection.style.display) {
            commentSection.style.display = 'block';
            this.innerHTML = '<i class="bi bi-chat"></i> Hide Comments';
            
            // Focus on comment input when opening
            const commentInput = commentSection.querySelector('.comment-input');
            if (commentInput) {
                setTimeout(() => {
                    commentInput.focus();
                }, 100);
            }
        } else {
            commentSection.style.display = 'none';
            this.innerHTML = '<i class="bi bi-chat"></i> Comment';
        }
    }

    // Handle comment submission
    async function handleComment(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const postId = this.getAttribute('data-post-id');
        const commentInput = this.querySelector('.comment-input');
        const commentText = commentInput.value.trim();
        
        if (!commentText) {
            showNotification('Please write a comment', 'warning');
            return;
        }
        
        const submitBtn = this.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        const originalHTML = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="bi bi-arrow-repeat spinner-border spinner-border-sm"></i>';
        
        try {
            const response = await fetch('/add_comment/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken()
                },
                body: JSON.stringify({
                    post_id: postId,
                    text: commentText
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                addCommentToPost(postId, data.comment);
                commentInput.value = '';
                showNotification('Comment added successfully!', 'success');
            } else {
                showNotification('Error adding comment: ' + data.error, 'error');
            }
        } catch(error) {
            console.error('Error adding comment:', error);
            showNotification('Network error: Failed to add comment', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalHTML;
        }
    }

    function addCommentToPost(postId, comment) {
        const postElement = document.querySelector(`[data-post-id="${postId}"]`);
        
        if (!postElement) {
            console.error('Post element not found for adding comment');
            return;
        }
        
        let commentsSection = postElement.querySelector('.comments-section');
        const commentForm = postElement.querySelector('.comment-form');
        
        // Create comments section if it doesn't exist
        if (!commentsSection) {
            const commentSectionContainer = postElement.querySelector('.comment-section');
            commentsSection = document.createElement('div');
            commentsSection.className = 'comments-section mt-3';
            commentsSection.innerHTML = '<h6 class="mb-2">Comments (1)</h6>';
            commentSectionContainer.insertBefore(commentsSection, commentForm);
        }
        
        const commentDate = new Date(comment.created_at).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        const commentHTML = `
        <div class="comment-item mb-2 p-2 bg-light rounded">
            <div class="d-flex justify-content-between mb-1">
                <div class="comment-emp d-flex align-items-center">
                    <img src="${comment.profile_picture}" 
                        alt="Profile Photo" 
                        width="40" 
                        height="40" 
                        class="rounded-circle me-2"
                        onerror="this.src='/static/images/default_user.png'">
                    <div class="flex-grow-1">
                        <strong class="d-block">${escapeHtml(comment.employee)}</strong>
                        <p class="mb-0 mt-1">${escapeHtml(comment.text)}</p>
                    </div>
                </div>
                <small class="text-muted ms-2 align-self-start">${commentDate}</small>
            </div>
        </div>
        `;
        
        // Add new comment
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = commentHTML;
        const newComment = tempDiv.firstElementChild;
        
        // Add to the top of comments section
        const commentsList = commentsSection.querySelector('.comment-item') 
            ? commentsSection 
            : commentsSection.querySelector('h6').nextSibling;
        
        if (commentsSection.querySelector('.comment-item')) {
            commentsSection.insertBefore(newComment, commentsSection.querySelector('.comment-item'));
        } else {
            commentsSection.appendChild(newComment);
        }
        
        // Update comment count
        const commentCount = commentsSection.querySelectorAll('.comment-item').length;
        commentsSection.querySelector('h6').textContent = `Comments (${commentCount})`;
        
        // Update comment button text
        const commentBtn = postElement.querySelector('.comment-toggle-btn');
        if (commentBtn) {
            commentBtn.innerHTML = `<i class="bi bi-chat"></i> Comments (${commentCount})`;
        }
        
        // Add animation
        newComment.style.opacity = '0';
        newComment.style.transform = 'translateY(-10px)';
        setTimeout(() => {
            newComment.style.transition = 'all 0.3s ease';
            newComment.style.opacity = '1';
            newComment.style.transform = 'translateY(0)';
        }, 10);
    }

    // Function to show/hide loading
    function showLoading(show) {
        const loadingSpinner = document.getElementById('general-loadingSpinner');
        if (loadingSpinner) {
            loadingSpinner.style.display = show ? 'block' : 'none';
        }
        if (initialPostsContainer) {
            initialPostsContainer.style.display = show ? 'none' : 'block';
        }
    }

    // Utility function to escape HTML
    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Utility function to get CSRF token
    function getCSRFToken() {
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('csrftoken='))
            ?.split('=')[1];
        return cookieValue || '';
    }

    // Notification function
    function showNotification(message, type = 'info') {
        // Use your existing toast system or create a simple one
        const toast = document.getElementById('general-notificationToast');
        if (toast) {
            const toastTitle = document.getElementById('toastTitle');
            const toastMessage = document.getElementById('toastMessage');
            
            toastTitle.textContent = type.charAt(0).toUpperCase() + type.slice(1);
            toastMessage.textContent = message;
            
            // Set background color based on type
            const bgColors = {
                'success': 'bg-success',
                'error': 'bg-danger',
                'warning': 'bg-warning',
                'info': 'bg-info'
            };
            
            toast.className = `toast position-fixed top-100 end-0 m-3 text-white ${bgColors[type] || 'bg-info'}`;
            toast.style.display = 'block';
            
            // Auto hide after 3 seconds
            setTimeout(() => {
                toast.style.display = 'none';
            }, 3000);
        } else {
            // Fallback to alert
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Event delegation as fallback
    document.addEventListener('click', function(e) {
        // Handle like button clicks
        if (e.target.closest('.like-btn')) {
            const likeBtn = e.target.closest('.like-btn');
            if (!likeBtn.disabled) {
                handleLike.call(likeBtn, e);
            }
        }
        
        // Handle comment toggle button clicks
        if (e.target.closest('.comment-toggle-btn')) {
            const commentBtn = e.target.closest('.comment-toggle-btn');
            toggleComments.call(commentBtn, e);
        }
    });

    document.addEventListener('submit', function(e) {
        if (e.target.closest('.comment-form')) {
            e.preventDefault();
            handleComment.call(e.target, e);
        }
    });

    function startAutoRefresh() {
        setInterval(() => {
            if (!document.querySelector('.post-modal.show')) { // Don't refresh if modal is open
                loadPosts();
            }
        }, 10000); // Refresh every 10 seconds
    }

    // Start auto-refresh
    startAutoRefresh();
});