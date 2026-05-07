const gameState = {
    currentUser: null,
    currentCat: null,
    isLoginMode: true
};

const screens = {
    entry: document.getElementById('entry-screen'),
    auth: document.getElementById('auth-screen'),
    adopt: document.getElementById('adopt-screen'),
    game: document.getElementById('game-screen'),
    write: document.getElementById('write-screen'),
    inbox: document.getElementById('inbox-screen'),
    records: document.getElementById('records-screen'),
    reply: document.getElementById('reply-screen'),
    shop: document.getElementById('shop-screen')
};

function init() {
    setupEventListeners();
    checkExistingSession();
}

function setupEventListeners() {
    screens.entry.addEventListener('click', () => showScreen('auth'));

    document.getElementById('login-btn').addEventListener('click', handleLogin);
    document.getElementById('register-btn').addEventListener('click', handleRegister);
    document.getElementById('auth-switch').addEventListener('click', toggleAuthMode);

    document.querySelectorAll('.gender-option').forEach(opt => {
        opt.addEventListener('click', () => selectGender(opt));
    });

    document.getElementById('start-btn').addEventListener('click', handleAdoptCat);

    document.getElementById('logout-btn').addEventListener('click', handleLogout);

    document.getElementById('nav-write').addEventListener('click', () => showScreen('write'));
    document.getElementById('nav-inbox').addEventListener('click', () => {
        renderInboxTab();
        showScreen('inbox');
    });
    document.getElementById('nav-records').addEventListener('click', () => {
        renderRecordsTab();
        showScreen('records');
    });
    document.getElementById('nav-reply').addEventListener('click', () => {
        renderReplyTab();
        showScreen('reply');
    });
    document.getElementById('nav-shop').addEventListener('click', () => {
        updateShopDisplay();
        showScreen('shop');
    });

    document.getElementById('send-letter-btn').addEventListener('click', handleSendLetter);
    document.getElementById('back-from-write').addEventListener('click', () => showScreen('game'));
    document.getElementById('back-from-inbox').addEventListener('click', () => showScreen('game'));
    document.getElementById('back-from-records').addEventListener('click', () => showScreen('game'));
    document.getElementById('back-from-reply').addEventListener('click', () => showScreen('game'));
    document.getElementById('back-from-shop').addEventListener('click', () => showScreen('game'));

    document.getElementById('buy-treats').addEventListener('click', () => buyItem('treats'));
    document.getElementById('buy-cattoy').addEventListener('click', () => buyItem('cattoy'));
    
    document.getElementById('cat-container').addEventListener('click', handleCatClick);
}

function toggleAuthMode() {
    gameState.isLoginMode = !gameState.isLoginMode;
    const title = document.querySelector('.auth-box h1');
    const loginBtn = document.getElementById('login-btn');
    const registerBtn = document.getElementById('register-btn');
    const switchText = document.getElementById('auth-switch');

    if (gameState.isLoginMode) {
        title.textContent = '🐱 小猫邮差 🐱';
        loginBtn.style.display = 'block';
        switchText.textContent = '还没有账号？点击注册';
    } else {
        title.textContent = '📝 注册新账号 📝';
        loginBtn.style.display = 'none';
        switchText.textContent = '已有账号？点击登录';
    }
}

async function checkExistingSession() {
    const currentUserId = localStorage.getItem('catmail_currentUser');
    if (currentUserId) {
        try {
            const result = await userAPI.getUser(parseInt(currentUserId));
            if (result.user) {
                gameState.currentUser = result.user;
                try {
                    const catResult = await catAPI.getCat(result.user.id);
                    if (catResult.cat) {
                        gameState.currentCat = catResult.cat;
                        initGameState();
                        showScreen('game');
                        return;
                    }
                } catch (e) {
                    showScreen('adopt');
                    return;
                }
            }
        } catch (e) {
            console.log('获取用户失败');
        }
    }
    showScreen('entry');
}

function showScreen(screenName) {
    Object.values(screens).forEach(screen => {
        screen.classList.add('hidden');
    });
    screens[screenName].classList.remove('hidden');

    if (screenName === 'game') {
        startGameLoop();
    }
}

async function handleLogin() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!username || !password) {
        alert('请输入用户名和密码');
        return;
    }

    try {
        const result = await userAPI.login(username, password);
        gameState.currentUser = result.user;
        localStorage.setItem('catmail_currentUser', result.user.id);

        const catResult = await catAPI.getCat(result.user.id);
        if (catResult.cat) {
            gameState.currentCat = catResult.cat;
            initGameState();
            showScreen('game');
        } else {
            showScreen('adopt');
        }
    } catch (error) {
        alert(error.message || '登录失败');
    }
}

async function handleRegister() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!username || !password) {
        alert('请输入用户名和密码');
        return;
    }

    if (username.length < 3 || password.length < 3) {
        alert('用户名和密码至少需要3个字符');
        return;
    }

    try {
        const result = await userAPI.register(username, password);
        gameState.currentUser = result.user;
        localStorage.setItem('catmail_currentUser', result.user.id);

        alert('注册成功！欢迎来到小猫邮差的世界！');
        showScreen('adopt');
    } catch (error) {
        alert(error.message || '注册失败');
    }
}

function selectGender(element) {
    document.querySelectorAll('.gender-option').forEach(opt => opt.classList.remove('selected'));
    element.classList.add('selected');
}

async function handleAdoptCat() {
    const name = document.getElementById('cat-name').value.trim() || '小猫咪';
    const gender = document.querySelector('.gender-option.selected').dataset.gender;
    const birthDate = document.getElementById('birth-date').value || new Date().toISOString().split('T')[0];

    try {
        const result = await catAPI.create(gameState.currentUser.id, name, gender, birthDate);
        gameState.currentCat = result.cat;
        initGameState();
        showScreen('game');
    } catch (error) {
        alert('创建猫咪失败');
    }
}

function initGameState() {
    document.getElementById('welcome-text').textContent = `欢迎，${gameState.currentCat.name}的主人！`;
    updateStats();
}

let gameLoopInterval;

function startGameLoop() {
    if (gameLoopInterval) clearInterval(gameLoopInterval);

    gameLoopInterval = setInterval(async () => {
        if (!gameState.currentCat) return;

        gameState.currentCat.mood = Math.max(0, gameState.currentCat.mood - 0.3);

        try {
            await catAPI.updateCat(gameState.currentCat);
        } catch (e) {}
        updateStats();

        if (gameState.currentCat.mood <= 20) {
            showCatMessage('主人，我有点不开心...');
        }
    }, 2000);
}

function updateStats() {
    document.getElementById('mood-bar').style.width = `${gameState.currentCat.mood}%`;
}

function showCatMessage(message) {
    const msgEl = document.getElementById('cat-message');
    msgEl.textContent = message;
    msgEl.classList.add('show');
    setTimeout(() => msgEl.classList.remove('show'), 2500);
}

function playCatAnimation(animation) {
    const catContainer = document.getElementById('cat-container');
    catContainer.classList.remove('jump', 'shake', 'wave', 'purr');
    void catContainer.offsetWidth;
    catContainer.classList.add(animation);
    setTimeout(() => catContainer.classList.remove(animation), animation === 'wave' ? 2000 : 600);
}

async function handleCatClick() {
    if (!gameState.currentCat) return;

    gameState.currentCat.lastInteraction = Date.now();

    if (gameState.currentCat.mood < 30) {
        gameState.currentCat.mood = Math.min(100, gameState.currentCat.mood + 5);
        showCatMessage('谢谢主人摸摸我~');
        playCatAnimation('purr');
    } else {
        gameState.currentCat.mood = Math.min(100, gameState.currentCat.mood + 8);
        const messages = ['喵~', '好舒服~', '再摸摸我！', '呼噜呼噜~'];
        showCatMessage(messages[Math.floor(Math.random() * messages.length)]);
        playCatAnimation('jump');
    }

    try {
        await catAPI.updateCat(gameState.currentCat);
    } catch (e) {}
    updateStats();
}

async function handleLogout() {
    localStorage.removeItem('catmail_currentUser');
    gameState.currentUser = null;
    gameState.currentCat = null;
    if (gameLoopInterval) clearInterval(gameLoopInterval);
    showScreen('entry');
}

async function handleSendLetter() {
    const content = document.getElementById('letter-content').value.trim();

    if (!content) {
        alert('请写下你想说的话');
        return;
    }

    if (content.length < 10) {
        alert('信件内容至少需要10个字符');
        return;
    }

    await showTransition(`${gameState.currentCat.name}正在将信件投递到邮筒...`);

    try {
        await letterAPI.sendToMailbox(
            gameState.currentUser.id,
            gameState.currentCat.name,
            content
        );
        alert(`信件已交给${gameState.currentCat.name}投递到邮筒！`);
        document.getElementById('letter-content').value = '';
        showScreen('game');
    } catch (error) {
        alert('发送失败');
        showScreen('game');
    }
}

// 渲染发出的信 - 显示我发出的信和我回复的信
async function renderRecordsTab() {
    const recordsList = document.getElementById('records-list');
    
    try {
        const sentResult = await letterAPI.getUserLetters(gameState.currentUser.id);
        const sentLetters = sentResult.letters.filter(l => 
            l.fromUserId === gameState.currentUser.id && 
            l.toUserId !== 'mailbox'
        );
        
        if (sentLetters.length === 0) {
            recordsList.innerHTML = '<div class="empty-mail">📤 还没有发出的信件记录<br>去写一封信吧！</div>';
            return;
        }
        
        recordsList.innerHTML = sentLetters.map(letter => {
            const date = new Date(letter.timestamp);
            const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
            const preview = letter.content.substring(0, 30) + (letter.content.length > 30 ? '...' : '');
            const status = letter.replyToId ? '已回复' : '待回复';
            const type = letter.replyToId ? '📨 回复' : '📤 发出';
            
            return `
                <div class="mail-item" data-letter-id="${letter.id}">
                    <h4>${type} 发给 ${letter.toUsername || '未知'}</h4>
                    <p>${preview}</p>
                    <small>${dateStr} | ${status}</small>
                    <div style="margin-top: 10px;">
                        <button class="view-btn" style="width: 100%; padding: 8px; font-size: 0.9rem;" onclick="viewSentLetter('${letter.id}')">查看</button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        recordsList.innerHTML = '<div class="empty-mail">📤 加载失败<br>请检查网络连接</div>';
    }
}

async function viewSentLetter(letterId) {
    const recordsList = document.getElementById('records-list');
    
    try {
        const result = await letterAPI.getUserLetters(gameState.currentUser.id);
        const letter = result.letters.find(l => l.id == letterId);
        
        if (!letter) return;
        
        const date = new Date(letter.timestamp);
        const dateStr = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
        
        recordsList.innerHTML = `
            <div class="letter-content">
                <p style="color: #8b4513; margin-bottom: 10px;">💌 发给 ${letter.toUsername || '未知'}</p>
                <p>${letter.content.replace(/\n/g, '<br>')}</p>
                <small style="color: #999; display: block; margin-top: 15px;">${dateStr}</small>
            </div>
            <button class="back-btn" id="back-to-records" style="width: 100%; padding: 12px; margin-top: 15px; background: #ccc; border: none; border-radius: 8px;">返回</button>
        `;
        
        document.getElementById('back-to-records').addEventListener('click', renderRecordsTab);
    } catch (error) {
        console.error('加载失败', error);
    }
}

// 渲染收到的信
async function renderInboxTab() {
    const lettersList = document.getElementById('letters-list');
    
    try {
        const result = await letterAPI.getUserLetters(gameState.currentUser.id);
        const receivedReplies = result.letters.filter(l => 
            l.replyToId !== null
        );
        
        if (receivedReplies.length === 0) {
            lettersList.innerHTML = '<div class="empty-mail">📭 还没有收到任何回信<br>继续写信吧！</div>';
            return;
        }
        
        lettersList.innerHTML = receivedReplies.map(letter => {
            const date = new Date(letter.timestamp);
            const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
            const preview = letter.content.substring(0, 30) + (letter.content.length > 30 ? '...' : '');
            
            return `
                <div class="mail-item" data-letter-id="${letter.id}">
                    <h4>📥 ${letter.fromCatName} 的回信</h4>
                    <p>${preview}</p>
                    <small>${dateStr}</small>
                    <div style="margin-top: 10px;">
                        <button class="view-btn" style="width: 100%; padding: 8px; font-size: 0.9rem;" onclick="viewReceivedLetter('${letter.id}')">查看</button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        lettersList.innerHTML = '<div class="empty-mail">📭 加载失败<br>请检查网络连接</div>';
    }
}

async function viewReceivedLetter(letterId) {
    const lettersList = document.getElementById('letters-list');
    
    try {
        const result = await letterAPI.getUserLetters(gameState.currentUser.id);
        const letter = result.letters.find(l => l.id == letterId);
        
        if (!letter) return;
        
        const date = new Date(letter.timestamp);
        const dateStr = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
        
        lettersList.innerHTML = `
            <div class="letter-content">
                <p style="color: #8b4513; margin-bottom: 10px;">💌 来自 ${letter.fromCatName} 的回信</p>
                <p>${letter.content.replace(/\n/g, '<br>')}</p>
                <small style="color: #999; display: block; margin-top: 15px;">${dateStr}</small>
            </div>
            <button class="back-btn" id="back-to-inbox" style="width: 100%; padding: 12px; margin-top: 15px; background: #ccc; border: none; border-radius: 8px;">返回</button>
        `;
        
        document.getElementById('back-to-inbox').addEventListener('click', renderInboxTab);
    } catch (error) {
        console.error('加载失败', error);
    }
}

// 渲染回信tab - 在邮筒随机挑一封信回复
async function renderReplyTab() {
    const replyList = document.getElementById('reply-list');
    
    try {
        const result = await letterAPI.getMailbox(gameState.currentUser.id);
        const mailboxLetters = result.letters;
        
        if (mailboxLetters.length === 0) {
            replyList.innerHTML = '<div class="empty-mail">📮 邮筒里没有可以回复的信<br>快去写信吧！</div>';
            return;
        }
        
        const randomIndex = Math.floor(Math.random() * mailboxLetters.length);
        const selectedLetter = mailboxLetters[randomIndex];
        
        const date = new Date(selectedLetter.timestamp);
        const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
        
        replyList.innerHTML = `
            <div class="mail-item" style="border: 2px solid #e67e22;">
                <p style="color: #ff6600; font-size: 0.9rem;">🎲 小猫邮差随机挑了一封信给你！</p>
                <hr style="margin: 10px 0; border: none; border-top: 1px dashed #ccc;">
                <h4>📧 来自 ${selectedLetter.fromCatName} 的信</h4>
                <p style="margin-top: 10px;">${selectedLetter.content.replace(/\n/g, '<br>')}</p>
                <small style="color: #999;">${dateStr}</small>
            </div>
            <div class="reply-section" style="margin-top: 15px;">
                <textarea id="random-reply-content" placeholder="写下你的回信..."></textarea>
                <button class="reply-btn" id="send-random-reply-btn" style="width: 100%; padding: 12px; margin-top: 10px;">回信</button>
            </div>
        `;
        
        document.getElementById('send-random-reply-btn').addEventListener('click', () => handleRandomReply(selectedLetter));
    } catch (error) {
        replyList.innerHTML = '<div class="empty-mail">📮 加载失败<br>请检查网络连接</div>';
    }
}

async function handleRandomReply(originalLetter) {
    const content = document.getElementById('random-reply-content').value.trim();
    
    if (!content) {
        alert('请写下你的回信');
        return;
    }
    
    if (content.length < 10) {
        alert('回信内容至少需要10个字符');
        return;
    }

    await showTransition(`${gameState.currentCat.name}正在投递回信...`);
    
    try {
        const result = await letterAPI.reply(
            gameState.currentUser.id,
            gameState.currentCat.name,
            originalLetter.fromUserId,
            content,
            originalLetter.id
        );
        
        gameState.currentUser = result.user;

        alert('回信已投递！🐱 获得奖励：猫条 x2，逗猫棒 x1');
        showScreen('game');
    } catch (error) {
        alert('回复失败');
        showScreen('game');
    }
}

function updateShopDisplay() {
    const user = gameState.currentUser;
    document.getElementById('treats-count').textContent = user.treats || 0;
    document.getElementById('cattoy-count').textContent = user.cattoy || 0;
}

async function buyItem(item) {
    const user = gameState.currentUser;

    if (item === 'treats') {
        if ((user.treats || 0) < 1) {
            alert('猫条不足！需要先通过回信获得~');
            return;
        }
        
        await showTransition(`${gameState.currentCat.name}正在吃猫条...`);
        
        user.treats--;
        user.feedCount = (user.feedCount || 0) + 1;
        gameState.currentCat.mood = Math.min(100, gameState.currentCat.mood + 25);
        showCatMessage('喵~ 猫条好好吃！');
        playCatAnimation('purr');
        
        checkCatMailReward(user);
    } else if (item === 'cattoy') {
        if ((user.cattoy || 0) < 1) {
            alert('逗猫棒不足！需要先通过回信获得~');
            return;
        }
        
        await showTransition(`${gameState.currentCat.name}正在玩逗猫棒...`);
        
        user.cattoy--;
        user.toyCount = (user.toyCount || 0) + 1;
        gameState.currentCat.mood = Math.min(100, gameState.currentCat.mood + 30);
        showCatMessage('喵~ 用逗猫棒好开心！');
        playCatAnimation('jump');
        
        checkCatMailReward(user);
    }

    try {
        await userAPI.updateUser(user);
    } catch (e) {}

    try {
        await catAPI.updateCat(gameState.currentCat);
    } catch (e) {}

    updateStats();
    updateShopDisplay();
}

async function checkCatMailReward(user) {
    try {
        const result = await letterAPI.getUserLetters(user.id);
        const hasPendingCatMail = result.letters.some(l => 
            l.fromUserId === 'catmail_system' && 
            l.toUserId === user.id
        );
        
        if ((user.feedCount >= 10 || user.toyCount >= 5) && !hasPendingCatMail) {
            const catMailContent = generateCatMailLetter();
            
            await letterAPI.sendCatMail(user.id, catMailContent);
            
            user.feedCount = 0;
            user.toyCount = 0;
            
            await userAPI.updateUser(user);
            
            alert('🎉 恭喜！你的小猫给你写了一封信！快去收件箱看看吧！');
        }
    } catch (e) {}
}

function generateCatMailLetter() {
    const catMailMessages = [
        '亲爱的主人，今天我在送信的路上看到了一只漂亮的蝴蝶，心情特别好！希望你今天也像蝴蝶一样轻盈快乐~',
        '亲爱的主人，今天送信的时候下雨了，我躲在屋檐下等待天晴。希望你的心情每天都阳光明媚！',
        '亲爱的主人，我今天帮助了一只迷路的小鸟找到了家。你也是一个充满爱心的人呢！',
        '亲爱的主人，今天收件箱里有一封特别温暖的信，让我想起了你照顾我的日子。谢谢你！',
        '亲爱的主人，今天天气很好，我在送信的路上打了个盹。梦见我们一起在花园里玩耍~',
        '亲爱的主人，今天我送信的时候遇到了一只友善的大狗狗，它对我很友好。希望你也能遇到更多友善的人！',
        '亲爱的主人，我今天学会了用爪子画爱心送给你。希望你每天都被爱包围！',
        '亲爱的主人，今天送信的途中我看到了一片漂亮的云朵，形状像一条小鱼。想到你我就忍不住开心！',
        '亲爱的主人，今天有个小主人给我吃了猫条，我很想和你分享这份美味。谢谢你一直照顾我！',
        '亲爱的主人，你知道吗？每次你抚摸我的时候，我都觉得特别幸福。我也想让你幸福！',
        '亲爱的主人，今天我在送信的路上遇到了一朵小花开得很漂亮。我想把它送给你，让你也有好心情！',
        '亲爱的主人，今天送信的途中我遇到了一只小老鼠，但我没有抓它，因为我是个好小猫邮差~'
    ];
    
    return catMailMessages[Math.floor(Math.random() * catMailMessages.length)];
}

function showTransition(message, duration = 2000) {
    const overlay = document.getElementById('transition-overlay');
    const textEl = document.getElementById('transition-text');
    
    textEl.textContent = message;
    overlay.classList.add('show');
    
    return new Promise((resolve) => {
        setTimeout(() => {
            overlay.classList.remove('show');
            setTimeout(resolve, 500);
        }, duration);
    });
}

document.addEventListener('DOMContentLoaded', init);