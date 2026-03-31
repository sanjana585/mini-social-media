const express = require('express');
const cors = require('cors');
const db = require('./db');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json()); // To parse JSON bodies
app.use(express.static(path.join(__dirname, '../frontend'))); // Serve static files

// ---------- AUTHENTICATION ----------
// Register
app.post('/api/register', (req, res) => {
    try {
        const { username, email, password } = req.body;
        const dbData = db.readData();
        
        if (dbData.users.find(u => u.username === username || u.email === email)) {
            return res.status(400).json({ error: 'Username or email already exists' });
        }
        
        const newUser = {
            id: dbData._counters.users++,
            username,
            email,
            password,
            created_at: new Date().toISOString()
        };
        dbData.users.push(newUser);
        db.writeData(dbData);
        res.status(201).json({ message: 'User registered successfully', userId: newUser.id });
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// Login
app.post('/api/login', (req, res) => {
    try {
        const { email, password } = req.body;
        const dbData = db.readData();
        
        const user = dbData.users.find(u => u.email === email && u.password === password);
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        
        // Exclude password from response
        const { password: _, ...userSafe } = user;
        res.status(200).json({ message: 'Login successful', user: userSafe });
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// ---------- USER PROFILE ----------
// Get user details
app.get('/api/users/:id', (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const dbData = db.readData();
        
        const user = dbData.users.find(u => u.id === userId);
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        const followers_count = dbData.followers.filter(f => f.following_id === userId).length;
        const following_count = dbData.followers.filter(f => f.follower_id === userId).length;
        
        const { password, ...userSafe } = user;
        userSafe.followers_count = followers_count;
        userSafe.following_count = following_count;
        
        res.status(200).json(userSafe);
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// ---------- POSTS ----------
// Create Post
app.post('/api/posts', (req, res) => {
    try {
        let { user_id, content } = req.body;
        user_id = parseInt(user_id);
        const dbData = db.readData();
        
        const newPost = {
            id: dbData._counters.posts++,
            user_id,
            content,
            created_at: new Date().toISOString()
        };
        dbData.posts.push(newPost);
        db.writeData(dbData);
        res.status(201).json({ message: 'Post created', postId: newPost.id });
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// Get all Posts (Feed)
app.get('/api/posts', (req, res) => {
    try {
        const dbData = db.readData();
        
        // Join users and count likes
        const posts = dbData.posts.map(post => {
            const user = dbData.users.find(u => u.id === post.user_id) || {};
            const likes_count = dbData.likes.filter(l => l.post_id === post.id).length;
            
            return {
                id: post.id,
                content: post.content,
                created_at: post.created_at,
                user_id: post.user_id,
                username: user.username || 'Unknown',
                likes_count
            };
        });
        
        // Sort by newest first
        posts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        res.status(200).json(posts);
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// Delete Post
app.delete('/api/posts/:id', (req, res) => {
    try {
        const postId = parseInt(req.params.id);
        const dbData = db.readData();
        
        dbData.posts = dbData.posts.filter(p => p.id !== postId);
        // Cascade delete likes and comments
        dbData.likes = dbData.likes.filter(l => l.post_id !== postId);
        dbData.comments = dbData.comments.filter(c => c.post_id !== postId);
        
        db.writeData(dbData);
        res.status(200).json({ message: 'Post deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// ---------- COMMENTS ----------
// Add Comment
app.post('/api/comments', (req, res) => {
    try {
        let { user_id, post_id, comment } = req.body;
        user_id = parseInt(user_id);
        post_id = parseInt(post_id);
        const dbData = db.readData();
        
        const newComment = {
            id: dbData._counters.comments++,
            user_id,
            post_id,
            comment,
            created_at: new Date().toISOString()
        };
        dbData.comments.push(newComment);
        db.writeData(dbData);
        res.status(201).json({ message: 'Comment added', commentId: newComment.id });
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// Get Comments for a Post
app.get('/api/comments/:postId', (req, res) => {
    try {
        const postId = parseInt(req.params.postId);
        const dbData = db.readData();
        
        const postComments = dbData.comments
            .filter(c => c.post_id === postId)
            .map(c => {
                const user = dbData.users.find(u => u.id === c.user_id) || {};
                return {
                    id: c.id,
                    comment: c.comment,
                    created_at: c.created_at,
                    username: user.username || 'Unknown'
                };
            });
            
        postComments.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        res.status(200).json(postComments);
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// ---------- LIKES ----------
// Like / Unlike a Post
app.post('/api/likes', (req, res) => {
    try {
        let { user_id, post_id } = req.body;
        user_id = parseInt(user_id);
        post_id = parseInt(post_id);
        const dbData = db.readData();
        
        const existingIndex = dbData.likes.findIndex(l => l.user_id === user_id && l.post_id === post_id);
        
        if (existingIndex !== -1) {
            // Unlike
            dbData.likes.splice(existingIndex, 1);
            db.writeData(dbData);
            res.status(200).json({ message: 'Post unliked', liked: false });
        } else {
            // Like
            dbData.likes.push({
                id: dbData._counters.likes++,
                user_id,
                post_id,
                created_at: new Date().toISOString()
            });
            db.writeData(dbData);
            res.status(201).json({ message: 'Post liked', liked: true });
        }
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// Get user like status for a post
app.get('/api/likes/check/:postId/:userId', (req, res) => {
    try {
        const postId = parseInt(req.params.postId);
        const userId = parseInt(req.params.userId);
        const dbData = db.readData();
        
        const exists = dbData.likes.some(l => l.user_id === userId && l.post_id === postId);
        res.status(200).json({ liked: exists });
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// ---------- FOLLOW SYSTEM ----------
// Follow / Unfollow User
app.post('/api/follow', (req, res) => {
    try {
        let { follower_id, following_id } = req.body;
        follower_id = parseInt(follower_id);
        following_id = parseInt(following_id);
        
        if (follower_id === following_id) {
            return res.status(400).json({ error: 'Cannot follow yourself' });
        }
        
        const dbData = db.readData();
        const existingIndex = dbData.followers.findIndex(f => f.follower_id === follower_id && f.following_id === following_id);
        
        if (existingIndex !== -1) {
            // Unfollow
            dbData.followers.splice(existingIndex, 1);
            db.writeData(dbData);
            res.status(200).json({ message: 'Unfollowed user', following: false });
        } else {
            // Follow
            dbData.followers.push({
                id: dbData._counters.followers++,
                follower_id,
                following_id,
                created_at: new Date().toISOString()
            });
            db.writeData(dbData);
            res.status(201).json({ message: 'Followed user', following: true });
        }
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// Get Follow Status
app.get('/api/follow/check/:followerId/:followingId', (req, res) => {
    try {
        const followerId = parseInt(req.params.followerId);
        const followingId = parseInt(req.params.followingId);
        const dbData = db.readData();
        
        const exists = dbData.followers.some(f => f.follower_id === followerId && f.following_id === followingId);
        res.status(200).json({ following: exists });
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} (Using JSON File DB)`);
});
