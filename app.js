const CONFIG = {
    validCards: [
        { username: '2269727192', password: '455427' },
        { username: 'admin', password: '12345' },
        { username: '1234567890', password: '123456' },
        { username: '9876543210', password: '654321' }
    ],
    sessionDuration: 8 * 3600
};

let cameraActive = false;
let scanRunning = false;

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        document.getElementById('loadingScreen').classList.add('hidden');
        document.querySelector('.main-wrapper').style.opacity = '1';
    }, 600);
});

function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!username || !password) {
        showAlert('يرجى ملء جميع الحقول', 'error');
        return;
    }

    validateLogin(username, password);
}

function validateLogin(username, password) {
    const valid = CONFIG.validCards.find(c => c.username === username && c.password === password);

    if (valid) {
        showAlert('✓ دخول ناجح!', 'success');
        setTimeout(() => showSuccess(), 800);
    } else {
        showAlert('✗ الأرقام غير صحيحة', 'error');
        triggerShake();
        document.getElementById('password').value = '';
    }
}

function openSmartCamera() {
    document.getElementById('cameraPopup').classList.remove('hidden');
    startCamera();
}

function closeSmartCamera() {
    stopCamera();
    document.getElementById('cameraPopup').classList.add('hidden');
}

async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        });

        const video = document.getElementById('cameraVideo');
        video.srcObject = stream;
        cameraActive = true;
        scanRunning = true;

        performScan();
    } catch (err) {
        showAlert('لا يمكن الوصول للكاميرا', 'error');
        closeSmartCamera();
    }
}

function stopCamera() {
    cameraActive = false;
    scanRunning = false;

    const video = document.getElementById('cameraVideo');
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
        video.srcObject = null;
    }
}

async function performScan() {
    if (!scanRunning || !cameraActive) return;

    const video = document.getElementById('cameraVideo');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        try {
            if (typeof Tesseract !== 'undefined') {
                const result = await Tesseract.recognize(canvas, 'eng+ara', { logger: () => {} });
                const text = result.data.text || '';
                const numbers = text.match(/\d+/g) || [];

                if (numbers.length >= 2) {
                    const username = numbers[0];
                    const password = numbers[1];

                    document.getElementById('username').value = username;
                    document.getElementById('password').value = password;

                    const status = document.getElementById('cameraStatus');
                    status.classList.add('show');

                    const valid = CONFIG.validCards.find(c => c.username === username && c.password === password);

                    if (valid) {
                        status.textContent = '✓ صحيح!';
                        status.style.background = 'rgba(76, 175, 80, 0.3)';
                        status.style.borderColor = '#4CAF50';
                        status.style.color = '#4CAF50';

                        stopCamera();
                        closeSmartCamera();

                        playSuccessSound();
                        triggerVibrate();

                        showAlert('✓ تم التعرف بنجاح!', 'success');
                        setTimeout(() => showSuccess(), 800);
                        return;
                    } else {
                        status.textContent = '✗ غير صحيح';
                        status.style.background = 'rgba(255, 82, 82, 0.3)';
                        status.style.borderColor = '#FF5252';
                        status.style.color = '#FF5252';

                        playErrorSound();
                        triggerVibrate([100, 50, 100]);

                        setTimeout(() => {
                            status.classList.remove('show');
                            document.getElementById('username').value = '';
                            document.getElementById('password').value = '';
                        }, 1500);
                    }
                } else {
                    document.getElementById('cameraStatus').classList.remove('show');
                }
            }
        } catch (err) {
            console.log('scanning...');
        }
    }

    if (scanRunning) {
        setTimeout(performScan, 800);
    }
}

function showSuccess() {
    document.querySelector('.main-wrapper').style.display = 'none';
    document.getElementById('successPage').classList.remove('hidden');

    updateTimer();
}

function updateTimer() {
    let timeLeft = CONFIG.sessionDuration;

    const update = () => {
        const h = Math.floor(timeLeft / 3600);
        const m = Math.floor((timeLeft % 3600) / 60);
        const s = timeLeft % 60;

        const display = String(h).padStart(2, '0') + ':' +
                       String(m).padStart(2, '0') + ':' +
                       String(s).padStart(2, '0');

        document.getElementById('timer').textContent = display;

        if (timeLeft > 0) {
            timeLeft--;
            setTimeout(update, 1000);
        }
    };

    update();
}

function handleLogout() {
    if (confirm('هل تريد قطع الاتصال؟')) {
        window.location.reload();
    }
}

function openWhatsApp() {
    window.open('https://wa.me/+966501234567', '_blank');
}

function openSales() {
    document.getElementById('salesModal').classList.remove('hidden');
}

function closeSales() {
    document.getElementById('salesModal').classList.add('hidden');
}

function showAlert(msg, type) {
    const box = document.getElementById('alertBox');
    box.textContent = msg;
    box.className = 'alert ' + type;

    if (type !== 'warning') {
        setTimeout(() => { box.className = 'alert hidden'; }, 3500);
    }
}

function triggerShake() {
    const card = document.querySelector('.login-card');
    card.style.animation = 'none';
    setTimeout(() => {
        card.style.animation = 'shake 0.5s ease';
    }, 10);
}

function triggerVibrate(pattern = [100]) {
    if (navigator.vibrate) {
        navigator.vibrate(pattern);
    }
}

function playSuccessSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.frequency.value = 800;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.3, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

    osc.start();
    osc.stop(audioContext.currentTime + 0.2);
}

function playErrorSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.frequency.value = 300;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.3, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

    osc.start();
    osc.stop(audioContext.currentTime + 0.3);
}

const style = document.createElement('style');
style.textContent = `
@keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-5px); }
    75% { transform: translateX(5px); }
}
`;
document.head.appendChild(style);

console.log('%c ORANGE NET - Smart Camera Ready!', 'color: #FF6600; font-size: 16px; font-weight: bold;');
