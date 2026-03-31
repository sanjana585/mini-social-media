const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'database.json');

// Initialize with dummy data if not exists
if (!fs.existsSync(dbPath)) {
    const initialData = {
        users: [
            { id: 1, username: 'john_doe', email: 'john@example.com', password: 'password123', created_at: new Date().toISOString() },
            { id: 2, username: 'jane_smith', email: 'jane@example.com', password: 'password123', created_at: new Date().toISOString() },
            { id: 3, username: 'tech_guru', email: 'tech@example.com', password: 'password123', created_at: new Date().toISOString() }
        ],
        posts: [
            { id: 1, user_id: 1, content: 'Hello world! This is my first post on this mini social media app.', created_at: new Date().toISOString() },
            { id: 2, user_id: 2, content: 'Just joined this awesome platform!', created_at: new Date().toISOString() },
            { id: 3, user_id: 3, content: 'Learning Node.js and Express is really fun.', created_at: new Date().toISOString() }
        ],
        comments: [
            { id: 1, user_id: 2, post_id: 1, comment: 'Welcome, John!', created_at: new Date().toISOString() },
            { id: 2, user_id: 1, post_id: 2, comment: 'Glad to have you here Jane.', created_at: new Date().toISOString() },
            { id: 3, user_id: 2, post_id: 3, comment: 'I agree! Backend logic is interesting.', created_at: new Date().toISOString() }
        ],
        likes: [
            { id: 1, user_id: 2, post_id: 1, created_at: new Date().toISOString() },
            { id: 2, user_id: 3, post_id: 1, created_at: new Date().toISOString() },
            { id: 3, user_id: 1, post_id: 2, created_at: new Date().toISOString() }
        ],
        followers: [
            { id: 1, follower_id: 2, following_id: 1, created_at: new Date().toISOString() },
            { id: 2, follower_id: 3, following_id: 1, created_at: new Date().toISOString() },
            { id: 3, follower_id: 1, following_id: 2, created_at: new Date().toISOString() }
        ],
        _counters: {
            users: 4, posts: 4, comments: 4, likes: 4, followers: 4
        }
    };
    fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2));
}

function readData() {
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
}

function writeData(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

module.exports = {
    readData,
    writeData
};
