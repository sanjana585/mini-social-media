// script.js
const API_URL = 'http://localhost:3000/api';

// --- Auth Utilities ---
function getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

function requireAuth() {
    if (!getCurrentUser()) {
        window.location.href = 'login.html';
    }
}

function requireNotAuth() {
    if (getCurrentUser()) {
        window.location.href = 'dashboard.html';
    }
}

function logout() {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

// Check logged in user and update nav
document.addEventListener('DOMContentLoaded', () => {
    const navLinks = document.querySelector('.nav-links');
    if (navLinks) {
        const user = getCurrentUser();
        if (user) {
            navLinks.innerHTML = `
                <a href="dashboard.html">Dashboard</a>
                <a href="profile.html?id=${user.id}">Profile</a>
                <a href="#" onclick="logout()">Logout</a>
            `;
        } else {
            navLinks.innerHTML = `
                <a href="login.html">Login</a>
                <a href="register.html">Register</a>
            `;
        }
    }
});

// --- API Calls ---

// Register
async function registerUser(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();
        
        if (res.ok) {
            alert('Registration successful! Please login.');
            window.location.href = 'login.html';
        } else {
            alert(data.error || 'Registration failed');
        }
    } catch (err) {
        console.error(err);
        alert('Server error');
    }
}

// Login
async function loginUser(event) {
    event.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        
        if (res.ok) {
            localStorage.setItem('user', JSON.stringify(data.user));
            window.location.href = 'dashboard.html';
        } else {
            alert(data.error || 'Login failed');
        }
    } catch (err) {
        console.error(err);
        alert('Server error');
    }
}

// Load Posts (Feed)
async function loadPosts() {
    try {
        const res = await fetch(`${API_URL}/posts`);
        const posts = await res.json();
        const postsContainer = document.getElementById('postsContainer');
        const currentUser = getCurrentUser();
        
        postsContainer.innerHTML = posts.length === 0 ? '<p>No posts yet. Be the first to post!</p>' : '';
        
        for (const post of posts) {
            let isLiked = false;
            if (currentUser) {
                const likeRes = await fetch(`${API_URL}/likes/check/${post.id}/${currentUser.id}`);
                const likeData = await likeRes.json();
                isLiked = likeData.liked;
            }

            const postEl = document.createElement('div');
            postEl.className = 'post-card';
            postEl.innerHTML = `
                <div class="post-header">
                    <strong onclick="window.location.href='profile.html?id=${post.user_id}'">@${post.username}</strong>
                    <span>${new Date(post.created_at).toLocaleString()}</span>
                </div>
                <div class="post-content">${post.content}</div>
                <div class="post-actions">
                    <button class="action-btn" onclick="toggleLike(${post.id})" style="color: ${isLiked ? 'var(--danger-color)' : 'var(--primary-color)'}">
                        ${isLiked ? 'Unlike' : 'Like'} (${post.likes_count})
                    </button>
                    <button class="action-btn" onclick="toggleComments(${post.id})">Comments</button>
                    ${currentUser && currentUser.id === post.user_id ? `<button class="action-btn" style="color: var(--danger-color)" onclick="deletePost(${post.id}); event.stopPropagation();">Delete</button>` : ''}
                </div>
                <div class="comments-section" id="comments-${post.id}">
                    <div id="comment-list-${post.id}"></div>
                    <div class="comment-form">
                        <input type="text" id="comment-input-${post.id}" placeholder="Write a comment...">
                        <button class="btn" onclick="addComment(${post.id})">Post</button>
                    </div>
                </div>
            `;
            postsContainer.appendChild(postEl);
        }
    } catch (err) {
        console.error(err);
    }
}

// Create Post
async function createPost() {
    const content = document.getElementById('postContent').value;
    if (!content.trim()) return;
    
    const user = getCurrentUser();
    try {
        const res = await fetch(`${API_URL}/posts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id, content })
        });
        if (res.ok) {
            document.getElementById('postContent').value = '';
            loadPosts();
        }
    } catch (err) {
        console.error(err);
    }
}

// Delete Post
async function deletePost(postId) {
    if (!confirm('Delete this post?')) return;
    try {
        const res = await fetch(`${API_URL}/posts/${postId}`, { method: 'DELETE' });
        if (res.ok) {
             if (window.location.pathname.includes('dashboard.html')) {
                 loadPosts();
             } else {
                 location.reload();
             }
        }
    } catch (err) {
        console.error(err);
    }
}

// Toggle Like
async function toggleLike(postId) {
    const user = getCurrentUser();
    if (!user) return alert('Please login to like posts');

    try {
        const res = await fetch(`${API_URL}/likes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id, post_id: postId })
        });
        if (res.ok) {
            if (window.location.pathname.includes('dashboard.html')) {
                loadPosts(); // refresh dashboard
            } else {
                location.reload(); // refresh profile
            }
        }
    } catch (err) {
        console.error(err);
    }
}

// Toggle Comments
async function toggleComments(postId) {
    const commentsDiv = document.getElementById(`comments-${postId}`);
    if (commentsDiv.style.display === 'block') {
        commentsDiv.style.display = 'none';
    } else {
        commentsDiv.style.display = 'block';
        loadComments(postId);
    }
}

// Load Comments
async function loadComments(postId) {
    try {
        const res = await fetch(`${API_URL}/comments/${postId}`);
        const comments = await res.json();
        const commentList = document.getElementById(`comment-list-${postId}`);
        commentList.innerHTML = '';
        
        if (comments.length === 0) {
            commentList.innerHTML = '<div class="comment">No comments yet.</div>';
        }
        
        comments.forEach(c => {
            const cEl = document.createElement('div');
            cEl.className = 'comment';
            cEl.innerHTML = `<strong>@${c.username}</strong>: ${c.comment}`;
            commentList.appendChild(cEl);
        });
    } catch (err) {
        console.error(err);
    }
}

// Add Comment
async function addComment(postId) {
    const user = getCurrentUser();
    if (!user) return alert('Please login to comment');

    const input = document.getElementById(`comment-input-${postId}`);
    const comment = input.value;
    if (!comment.trim()) return;

    try {
        const res = await fetch(`${API_URL}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id, post_id: postId, comment })
        });
        if (res.ok) {
            input.value = '';
            loadComments(postId); // Refresh comments inline
        }
    } catch (err) {
        console.error(err);
    }
}

// Load Profile
async function loadProfile() {
    const urlParams = new URLSearchParams(window.location.search);
    const profileId = urlParams.get('id');
    const currentUser = getCurrentUser();

    if (!profileId) {
        document.getElementById('profileHeader').innerHTML = "<h2>Profile ID not provided</h2>";
        return;
    }

    try {
        // Load User profile
        const res = await fetch(`${API_URL}/users/${profileId}`);
        if (!res.ok) throw new Error('User not found');
        const profileUser = await res.json();

        document.getElementById('profileUsername').innerText = `@${profileUser.username}`;
        document.getElementById('profileEmail').innerText = profileUser.email;
        document.getElementById('followersCount').innerText = profileUser.followers_count;
        document.getElementById('followingCount').innerText = profileUser.following_count;

        // Render follow button (hide if self)
        const btnContainer = document.getElementById('followBtnContainer');
        if (currentUser && currentUser.id != profileId) {
            const followRes = await fetch(`${API_URL}/follow/check/${currentUser.id}/${profileId}`);
            const followData = await followRes.json();
            const btnText = followData.following ? 'Unfollow' : 'Follow';
            const btnClass = followData.following ? 'btn btn-danger' : 'btn';
            btnContainer.innerHTML = `<button class="${btnClass}" onclick="toggleFollow(${profileUser.id})" style="margin-top: 1rem; width: 200px;">${btnText}</button>`;
        } else {
            btnContainer.innerHTML = '';
        }

        // Load specific user posts
        const postsRes = await fetch(`${API_URL}/posts`);
        const allPosts = await postsRes.json();
        const userPosts = allPosts.filter(p => p.user_id == profileId);
        
        const postsContainer = document.getElementById('profilePosts');
        postsContainer.innerHTML = userPosts.length === 0 ? '<p>No posts yet.</p>' : '';
        
        for (const post of userPosts) {
            let isLiked = false;
            if (currentUser) {
                const likeRes = await fetch(`${API_URL}/likes/check/${post.id}/${currentUser.id}`);
                const likeData = await likeRes.json();
                isLiked = likeData.liked;
            }

            const postEl = document.createElement('div');
            postEl.className = 'post-card';
            postEl.innerHTML = `
                <div class="post-header">
                    <strong>@${post.username}</strong>
                    <span>${new Date(post.created_at).toLocaleString()}</span>
                </div>
                <div class="post-content">${post.content}</div>
                <div class="post-actions">
                    <button class="action-btn" onclick="toggleLike(${post.id})" style="color: ${isLiked ? 'var(--danger-color)' : 'var(--primary-color)'}">
                        ${isLiked ? 'Unlike' : 'Like'} (${post.likes_count})
                    </button>
                    <button class="action-btn" onclick="toggleComments(${post.id})">Comments</button>
                    ${currentUser && currentUser.id === post.user_id ? `<button class="action-btn" style="color: var(--danger-color)" onclick="deletePost(${post.id})">Delete</button>` : ''}
                </div>
                <div class="comments-section" id="comments-${post.id}">
                    <div id="comment-list-${post.id}"></div>
                    <div class="comment-form">
                        <input type="text" id="comment-input-${post.id}" placeholder="Write a comment...">
                        <button class="btn" onclick="addComment(${post.id})">Post</button>
                    </div>
                </div>
            `;
            postsContainer.appendChild(postEl);
        }

    } catch (err) {
        console.error(err);
        document.getElementById('profileHeader').innerHTML = "<h2>User not found</h2>";
    }
}

// Toggle Follow
async function toggleFollow(profileId) {
    const user = getCurrentUser();
    if (!user) return alert('Please login to follow users');

    try {
        const res = await fetch(`${API_URL}/follow`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ follower_id: user.id, following_id: profileId })
        });
        if (res.ok) {
            location.reload(); // Refresh profile page
        }
    } catch (err) {
        console.error(err);
    }
}
