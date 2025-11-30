// 连接WebSocket
const socket = io();

// DOM元素
const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const messages = document.getElementById('messages');
const userList = document.getElementById('userList');
const userListBtn = document.getElementById('userListBtn');
const users = document.getElementById('users');
const userCount = document.getElementById('userCount');
const emojiBtn = document.getElementById('emojiBtn');
const emojiPicker = document.getElementById('emojiPicker');
const emojiGrid = document.getElementById('emojiGrid');

// 用户名（从HTML中获取）
const username = document.querySelector('.user-info h3').textContent;

// 常用emoji列表
const emojis = [
    '😊', '😂', '😍', '🤔', '👍', '👎', '❤️', '🎉',
    '🤣', '😢', '😡', '😱', '🤯', '🤩', '🥳', '😎',
    '🤗', '🤔', '🙏', '🔥', '✨', '🌟', '⭐', '💫',
    '💖', '💗', '💙', '💚', '💛', '🧡', '💜', '🖤',
    '🌈', '☀️', '🌙', '⭐', '🌟', '✨', '🔥', '💧',
    '🌸', '🌺', '🌹', '🌻', '🌷', '🍀', '🍁', '🍂',
    '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
    '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🙈'
];

// 生成emoji选择器
function generateEmojiPicker() {
    emojis.forEach(emoji => {
        const emojiItem = document.createElement('div');
        emojiItem.className = 'emoji-item';
        emojiItem.textContent = emoji;
        emojiItem.addEventListener('click', () => {
            insertEmoji(emoji);
        });
        emojiGrid.appendChild(emojiItem);
    });
}

// 插入emoji到输入框
function insertEmoji(emoji) {
    const start = messageInput.selectionStart;
    const end = messageInput.selectionEnd;
    const text = messageInput.value;
    messageInput.value = text.substring(0, start) + emoji + text.substring(end);
    messageInput.focus();
    messageInput.selectionStart = messageInput.selectionEnd = start + emoji.length;
}

// 切换用户列表显示
userListBtn.addEventListener('click', () => {
    userList.classList.toggle('show');
});

// 切换emoji选择器显示
emojiBtn.addEventListener('click', () => {
    emojiPicker.classList.toggle('show');
});

// 点击页面其他地方关闭emoji选择器
document.addEventListener('click', (e) => {
    if (!e.target.closest('#messageForm')) {
        emojiPicker.classList.remove('show');
    }
});

// 发送消息
messageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const message = messageInput.value.trim();
    if (message) {
        socket.emit('message', { message });
        messageInput.value = '';
    }
});

// 添加消息到消息列表
function addMessage(data, isOwn = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isOwn ? 'own' : ''}`;
    
    const avatar = data.username === '川小农' 
        ? 'https://ui-avatars.com/api/?name=AI&background=random' 
        : `https://ui-avatars.com/api/?name=${data.username}&background=random`;
    
    const now = new Date();
    const time = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    
    // 处理@提到的用户，添加高亮效果
    let formattedMessage = data.message;
    formattedMessage = formattedMessage.replace(/@(\w+)/g, '<span class="mention">@$1</span>');
    
    // 处理@电影URL，转换为iframe
    const movieUrlPattern = /@电影(https?:\/\/[^\s]+)/g;
    formattedMessage = formattedMessage.replace(movieUrlPattern, (match, url) => {
        // 解析URL，这里假设解析地址是固定的iframe嵌入地址
        // 实际应用中，解析地址可能需要根据不同平台进行调整
        const iframeSrc = `https://v.qq.com/iframe/player.html?vid=${extractVid(url)}&tiny=0&auto=0`;
        return `
            <div class="movie-container">
                <iframe 
                    class="movie-iframe" 
                    src="${iframeSrc}" 
                    allowfullscreen 
                    frameborder="0" 
                    width="100%" 
                    height="300px">
                </iframe>
            </div>
        `;
    });
    
    // 处理电影链接，添加视频播放器（保留原有功能）
    if (data.type === 'movie' && data.url) {
        formattedMessage = `
            <div class="movie-container">
                <p>${formattedMessage}</p>
                <video controls class="movie-player" src="${data.url}"></video>
            </div>
        `;
    }
    
    messageDiv.innerHTML = `
        <img src="${avatar}" alt="${data.username}" class="message-avatar">
        <div class="message-content">
            <div class="message-sender">${data.username}</div>
            <div class="message-text">${formattedMessage}</div>
            <div class="message-time">${time}</div>
        </div>
    `;
    
    messages.appendChild(messageDiv);
    messages.scrollTop = messages.scrollHeight;
}

// 提取视频ID的辅助函数
function extractVid(url) {
    // 示例：从腾讯视频URL提取vid
    const vidMatch = url.match(/vid=(\w+)/);
    if (vidMatch) {
        return vidMatch[1];
    }
    // 示例：从YouTube URL提取视频ID
    const youtubeMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
    if (youtubeMatch) {
        return youtubeMatch[1];
    }
    // 如果没有匹配到特定平台，返回原始URL的哈希值作为唯一标识
    return btoa(url).substring(0, 10);
}

// 更新用户列表
function updateUserList(userArray) {
    users.innerHTML = '';
    userCount.textContent = userArray.length;
    
    userArray.forEach(user => {
        const li = document.createElement('li');
        li.innerHTML = `
            <img src="https://ui-avatars.com/api/?name=${user}&background=random" alt="${user}" class="avatar">
            <span class="username">${user}</span>
        `;
        users.appendChild(li);
    });
}

// 监听新消息
socket.on('message', (data) => {
    const isOwn = data.username === username;
    addMessage(data, isOwn);
});

// 监听用户加入
socket.on('user_joined', (data) => {
    // 添加系统消息
    const systemMessage = document.createElement('div');
    systemMessage.className = 'message system';
    systemMessage.innerHTML = `
        <div class="message-content" style="text-align: center; background-color: #e8f5e8; color: #2e7d32;">
            <div class="message-text">${data.username} 加入了聊天室</div>
        </div>
    `;
    messages.appendChild(systemMessage);
    messages.scrollTop = messages.scrollHeight;
    
    // 更新用户列表
    updateUserList(data.users);
});

// 监听用户离开
socket.on('user_left', (data) => {
    // 添加系统消息
    const systemMessage = document.createElement('div');
    systemMessage.className = 'message system';
    systemMessage.innerHTML = `
        <div class="message-content" style="text-align: center; background-color: #ffebee; color: #c62828;">
            <div class="message-text">${data.username} 离开了聊天室</div>
        </div>
    `;
    messages.appendChild(systemMessage);
    messages.scrollTop = messages.scrollHeight;
    
    // 更新用户列表
    updateUserList(data.users);
});

// 页面加载完成后，触发连接事件
document.addEventListener('DOMContentLoaded', () => {
    // 生成emoji选择器
    generateEmojiPicker();
    // WebSocket连接由socket.io自动处理
    console.log('Chat room loaded');
});

// 键盘事件监听（可选：按Enter发送消息，按Ctrl+Enter换行）
messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.ctrlKey) {
        e.preventDefault();
        messageForm.dispatchEvent(new Event('submit'));
    }
});