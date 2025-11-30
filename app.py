from flask import Flask, render_template, request, redirect, url_for, session
from flask_socketio import SocketIO, join_room, leave_room, send, emit
import config

app = Flask(__name__)
app.config['SECRET_KEY'] = 'daiplabs_secret_key'
socketio = SocketIO(app, cors_allowed_origins="*")

# 存储在线用户信息
users = {}

@app.route('/')
def index():
    # 如果用户已经登录，直接跳转到聊天室
    if 'username' in session:
        return redirect(url_for('chat'))
    return render_template('login.html', servers=config.SERVERS)

@app.route('/login', methods=['POST'])
def login():
    username = request.form['username']
    server = request.form['server']
    
    # 检查昵称是否已存在
    if username in users:
        return render_template('login.html', servers=config.SERVERS, error='昵称已存在，请重新输入')
    
    session['username'] = username
    session['server'] = server
    return redirect(url_for('chat'))

@app.route('/chat')
def chat():
    if 'username' not in session:
        return redirect(url_for('index'))
    return render_template('chat.html', username=session['username'])

@app.route('/logout')
def logout():
    username = session.pop('username', None)
    if username in users:
        del users[username]
        # 通知所有用户该用户已退出
        socketio.emit('user_left', {'username': username, 'users': list(users.keys())}, room='chat_room')
    return redirect(url_for('index'))

@socketio.on('connect')
def handle_connect():
    if 'username' in session:
        username = session['username']
        # 添加用户到在线列表
        users[username] = request.sid
        # 加入聊天室
        join_room('chat_room')
        # 通知所有用户有新用户加入
        socketio.emit('user_joined', {'username': username, 'users': list(users.keys())}, room='chat_room')

@socketio.on('disconnect')
def handle_disconnect():
    if 'username' in session:
        username = session['username']
        if username in users:
            del users[username]
            # 通知所有用户该用户已退出
            socketio.emit('user_left', {'username': username, 'users': list(users.keys())}, room='chat_room')

@socketio.on('message')
def handle_message(data):
    username = session.get('username')
    if username:
        message = data['message']
        # 处理@命令
        if message.startswith('@'):
            # 简单的@命令处理，提取命令和内容
            parts = message.split(' ', 1)
            if len(parts) > 1:
                command, content = parts
            else:
                command, content = parts[0], ''
            
            # 处理不同的@命令
            if command == '@川小农':
                # 这里可以后续扩展AI对话功能
                response = {'type': 'ai', 'username': command[1:], 'message': 'AI功能开发中...'}
                socketio.emit('message', response, room='chat_room')
            elif command == '@电影':
                # 这里可以后续扩展电影播放功能
                response = {'type': 'movie', 'username': username, 'message': content, 'url': content}
                socketio.emit('message', response, room='chat_room')
            else:
                # 普通@消息
                response = {'type': 'mention', 'username': username, 'message': message}
                socketio.emit('message', response, room='chat_room')
        else:
            # 普通消息
            response = {'type': 'text', 'username': username, 'message': message}
            socketio.emit('message', response, room='chat_room')

if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)