const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let started = false;
let animationFrameId = null;

const scoreElement = document.getElementById('score');
const comboElement = document.getElementById('combo');
const speedElement = document.getElementById('speed');
const questionCountElement = document.getElementById('questionCount');
const finalScoreElement = document.getElementById('finalScore');
const rewardMessageElement = document.getElementById('rewardMessage');
const couponSection = document.getElementById('couponSection');
const couponCodeDisplay = document.getElementById('couponCodeDisplay');
const copyButton = document.getElementById('copyButton');
const productLink = document.getElementById('productLink');

const startScreen = document.getElementById('start-screen');
const endScreen = document.getElementById('end-screen');
const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');

const leftButton = document.getElementById('leftButton');
const rightButton = document.getElementById('rightButton');
const downButton = document.getElementById('downButton');
const replaySoundButton = document.getElementById('replaySoundButton');

let audioCtx = null;
function ensureAudio() {
    if (!audioCtx) {
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            audioCtx = null;
        }
    }
}
function beep(type = 'ok') {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const now = audioCtx.currentTime;

    let freq = 240,
        vol = 0.2;
    if (type === 'ok') {
        freq = 720;
    } else if (type === 'combo') {
        freq = 1200;
        vol = 0.3;
    } else if (type === 'bad') {
        freq = 120;
    }

    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, now);
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    o.connect(g).connect(audioCtx.destination);
    o.start(now);
    o.stop(now + 0.16);
}

// --- Enhanced Korean Speech Synthesis ---
let koreanVoice = null;
function loadAndSetKoreanVoice() {
    // getVoices() is synchronous, but the list it returns is populated asynchronously.
    const voices = window.speechSynthesis.getVoices();
    // Prefer a local voice for performance and offline capability.
    koreanVoice = voices.find(voice => voice.lang === 'ko-KR' && voice.localService);
    if (!koreanVoice) {
        koreanVoice = voices.find(voice => voice.lang === 'ko-KR');
    }
    if (!koreanVoice) {
        koreanVoice = voices.find(voice => voice.lang.startsWith('ko'));
    }
}

// The 'voiceschanged' event fires when the list of voices is ready.
if ('speechSynthesis' in window && window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = loadAndSetKoreanVoice;
}
// Also call it once initially, in case the voices are already available.
loadAndSetKoreanVoice();


function speakKorean(text, times = 1) {
    if ('speechSynthesis' in window) {
        // If the voice wasn't found initially, try again. This can help on some browsers.
        if (!koreanVoice) {
            loadAndSetKoreanVoice();
        }

        // If still no voice, we cannot proceed.
        if (!koreanVoice) {
            console.error("A Korean TTS voice is not available on this browser/OS.");
            return;
        }

        // Stop any speech that is currently in the queue.
        window.speechSynthesis.cancel();

        // The loop is to repeat the sound for the user.
        for (let i = 0; i < times; i++) {
            // Using a timeout creates a small delay between repetitions.
            setTimeout(() => {
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.voice = koreanVoice; // Explicitly assign the found Korean voice.
                utterance.lang = 'ko-KR'; // Setting lang is still a good practice.
                utterance.rate = 0.9; // A slightly slower rate can help learners.
                window.speechSynthesis.speak(utterance);
            }, i * 600);
        }
    } else {
        console.log("SpeechSynthesis is not supported in this browser.");
    }
}

const WORDS_COLLECTION = [
    { ko: "ㄱ", en: "g, k", name: "giyeok", conf: ["n", "d"] },
    { ko: "ㄴ", en: "n", name: "nieun", conf: ["g, k", "l, r"] },
    { ko: "ㄷ", en: "d, t", name: "digeut", conf: ["b, p", "s"] },
    { ko: "ㄹ", en: "l, r", name: "rieul", conf: ["n", "m"] },
    { ko: "ㅁ", en: "m", name: "mieum", conf: ["s", "ng"] },
    { ko: "ㅂ", en: "b, p", name: "bieup", conf: ["j", "ch"] },
    { ko: "ㅅ", en: "s", name: "siot", conf: ["ng", "h"] },
    { ko: "ㅇ", en: "ng, silent", name: "ieung", conf: ["s", "t"] },
    { ko: "ㅈ", en: "j", name: "jieut", conf: ["ch", "k"] },
    { ko: "ㅊ", en: "ch", name: "chieut", conf: ["j", "p"] },
    { ko: "ㅋ", en: "k", name: "kieuk", conf: ["t", "p"] },
    { ko: "ㅌ", en: "t", name: "tieut", conf: ["ch", "l, r"] },
    { ko: "ㅍ", en: "p", name: "pieup", conf: ["k", "d, t"] },
    { ko: "ㅎ", en: "h", name: "hieut", conf: ["m", "j"] },
    { ko: "ㄲ", en: "kk", name: "ssanggiyeok", conf: ["tt", "ss"] },
    { ko: "ㄸ", en: "tt", name: "ssangdigeut", conf: ["kk", "pp"] },
    { ko: "ㅃ", en: "pp", name: "ssangbieup", conf: ["tt", "jj"] },
    { ko: "ㅆ", en: "ss", name: "ssangsiot", conf: ["jj", "pp"] },
    { ko: "ㅉ", en: "jj", name: "ssangjieut", conf: ["kk", "tt"] },
    { ko: "ㅏ", en: "a", name: "a", conf: ["eo", "e"] },
    { ko: "ㅑ", en: "ya", name: "ya", conf: ["yeo", "o"] },
    { ko: "ㅓ", en: "eo", name: "eo", conf: ["a", "u"] },
    { ko: "ㅕ", en: "yeo", name: "yeo", conf: ["ya", "eu"] },
    { ko: "ㅗ", en: "o", name: "o", conf: ["yo", "i"] },
    { ko: "ㅛ", en: "yo", name: "yo", conf: ["o", "yu"] },
    { ko: "ㅜ", en: "u", name: "u", conf: ["eu", "i"] },
    { ko: "ㅠ", en: "yu", name: "yu", conf: ["yo", "o"] },
    { ko: "ㅡ", en: "eu", name: "eu", conf: ["u", "e"] },
    { ko: "ㅣ", en: "i", name: "i", conf: ["a", "o"] },
    { ko: "ㅐ", en: "ae, e", name: "ae", conf: ["e", "oe"] },
    { ko: "ㅔ", en: "e", name: "e", conf: ["ae, e", "ui"] },
    { ko: "ㅘ", en: "wa", name: "wa", conf: ["we", "wo"] },
    { ko: "ㅝ", en: "wo", name: "wo", conf: ["wa", "wi"] },
    { ko: "ㅙ", en: "wae", name: "wae", conf: ["wa", "we"] },
    { ko: "ㅞ", en: "we", name: "we", conf: ["wae", "wi"] },
    { ko: "ㅚ", en: "oe", name: "oe", conf: ["ui", "eu"] },
    { ko: "ㅟ", en: "wi", name: "wi", conf: ["wa", "wo"] },
    { ko: "ㅢ", en: "ui", name: "ui", conf: ["oe", "e"] }
];
const TOTAL_QUESTIONS = 20;
const couponThresholds = {
    tenPercent: 1200,
    fifteenPercent: 1500
};
let questions = [];
let questionIndex = 0;

const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
        const j = rand(0, i);
        [a[i], a[j]] = [a[j], a[i]]
    }
    return a;
}
function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
}

const pieceSize = { w: 100, h: 80 };
const state = {
    piece: null,
    slots: [],
    score: 0,
    combo: 0,
    speed: 1.0,
    over: false,
    mascot: { x: 0, y: 0, mood: 'idle', timer: 0, msg: '' },
    correctAnswerDisplay: null,
    correctAnswerTimer: 0,
    particles: [],
    shakeTimer: 0,
};
function layoutSlots() {
    const canvasWidth = canvas.width;
    const slotH = pieceSize.h + 10;
    const slotY = canvas.height - slotH - 10;
    const slotGap = 10;
    const totalGap = slotGap * 2;
    const slotW = (canvasWidth - 20 - totalGap) / 3;
    return Array.from({ length: 3 }, (_, i) => ({
        x: 10 + i * (slotW + slotGap),
        y: slotY,
        w: slotW,
        h: slotH,
        label: ''
    }));
}

function spawn() {
    if (questionIndex >= TOTAL_QUESTIONS) {
        state.over = true;
        return;
    }
    const canvasWidth = canvas.width;
    const item = questions[questionIndex];

    const distract = shuffle([...item.conf]).slice(0, 2);
    const labels = shuffle([item.en, ...distract]);

    state.slots = layoutSlots();
    state.slots.forEach((slot, i) => slot.label = labels[i]);

    state.piece = {
        x: canvasWidth / 2 - pieceSize.w / 2,
        y: 30,
        vx: 0,
        vy: 0.9 * state.speed,
        label: item.ko,
        answer: item.en,
        name: item.name
    };
    if (item.ko) {
        speakKorean(item.ko, 3);
    }
}
function overlappedSlot(px) {
    for (const s of state.slots) if (px > s.x && px < s.x + s.w) return s;
    return null;
}

let keys = {};
let holdDown = false;
window.addEventListener('keydown', e => {
    keys[e.key] = true;
    if (e.key === 'ArrowDown') {
        holdDown = true;
        e.preventDefault();
    }
}, { passive: false });
window.addEventListener('keyup', e => {
    keys[e.key] = false;
    if (e.key === 'ArrowDown') holdDown = false;
});
leftButton.addEventListener('click', () => {
    keys['ArrowLeft'] = true;
    setTimeout(() => keys['ArrowLeft'] = false, 100);
});
rightButton.addEventListener('click', () => {
    keys['ArrowRight'] = true;
    setTimeout(() => keys['ArrowRight'] = false, 100);
});
downButton.addEventListener('mousedown', (e) => {
    e.preventDefault();
    holdDown = true;
});
downButton.addEventListener('mouseup', () => holdDown = false);
downButton.addEventListener('mouseleave', () => holdDown = false);
replaySoundButton.addEventListener('click', () => {
    if (state.piece && state.piece.label) speakKorean(state.piece.label, 1);
});
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (!started || state.over) return;
    const touchX = e.touches[0].clientX;
    const rect = canvas.getBoundingClientRect();
    const canvasX = (touchX - rect.left) / rect.width * canvas.width;
    if (canvasX < canvas.width / 3)
        keys['ArrowLeft'] = true;
    else if (canvasX > canvas.width * 2 / 3) keys['ArrowRight'] = true;
    else holdDown = true;
}, { passive: false });
canvas.addEventListener('touchend', () => {
    if (!started || state.over) return;
    keys['ArrowLeft'] = false;
    keys['ArrowRight'] = false;
    holdDown = false;
});
function handleStartGame(e) {
    e.preventDefault();
    startGame();
}

startButton.addEventListener('click', handleStartGame);
startButton.addEventListener('touchstart', handleStartGame, { passive: false });
restartButton.addEventListener('click', () => startGame());
window.addEventListener('resize', () => {
    if (started && !state.over) state.slots = layoutSlots();
});
function saveGameState() {
    localStorage.setItem('koreanGame', JSON.stringify({
        score: state.score,
        couponCode: couponCodeDisplay.textContent,
        rewardMessage: rewardMessageElement.textContent
    }));
}

function loadGameState() {
    const savedData = localStorage.getItem('koreanGame');
    if (savedData) {
        const data = JSON.parse(savedData);
        state.score = data.score;
        finalScoreElement.textContent = data.score;
        rewardMessageElement.textContent = data.rewardMessage;
        couponCodeDisplay.textContent = data.couponCode;
        couponSection.style.display = 'block';
        startScreen.style.display = 'none';
        endScreen.style.display = 'flex';
        return true;
    }
    return false;
}

function startGame() {
    if (started) return;
    started = true;

    // --- TTS Warm-up ---
    // On many browsers, especially on mobile, speech synthesis must be 
    // initiated by a user action. This dummy call inside the start button's 
    // event handler helps ensure the audio context is "unlocked".
    if ('speechSynthesis' in window) {
        const dummyUtterance = new SpeechSynthesisUtterance(' ');
        dummyUtterance.volume = 0; // Make it silent
        window.speechSynthesis.speak(dummyUtterance);
    }
    // --- End TTS Warm-up ---

    localStorage.removeItem('koreanGame');
    state.score = 0;
    state.combo = 0;
    state.speed = 1.0;
    state.over = false;
    questionIndex = 0;
    questions = shuffle([...WORDS_COLLECTION]).slice(0, TOTAL_QUESTIONS);
    scoreElement.textContent = state.score;
    comboElement.textContent = state.combo;
    speedElement.textContent = state.speed.toFixed(1) + 'x';
    questionCountElement.textContent = `${questionIndex}/${TOTAL_QUESTIONS}`;
    startScreen.style.display = 'none';
    endScreen.style.display = 'none';
    ensureAudio();
    state.slots = layoutSlots();
    spawn();
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    loop();
}

function generateCouponCode(prefix) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = Array.from({ length: 5 }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
    return prefix + code;
}

function endGame() {
    started = false;
    finalScoreElement.textContent = state.score;
    couponSection.style.display = 'none';
    let rewardMessage = "Try to get a higher score to earn a coupon!";
    let couponCode = '';

    if (state.score >= couponThresholds.fifteenPercent) {
        rewardMessage = "🎉 Congratulations! You earned a 15% discount coupon!";
        couponCode = generateCouponCode("GAME15-");
    } else if (state.score >= couponThresholds.tenPercent) {
        rewardMessage = "🌟 Great job! You earned a 10% discount coupon!";
        couponCode = generateCouponCode("GAME10-");
    }
    if (couponCode) {
        couponCodeDisplay.textContent = couponCode;
        couponSection.style.display = 'block';
    }
    rewardMessageElement.textContent = rewardMessage;
    endScreen.style.display = 'flex';
    saveGameState();
}

copyButton.addEventListener('click', () => {
    const codeToCopy = couponCodeDisplay.textContent;
    if (navigator.clipboard && codeToCopy && codeToCopy !== '????') {
        navigator.clipboard.writeText(codeToCopy).then(() => {
            const originalHTML = copyButton.innerHTML;
            copyButton.innerHTML = 'Copied! ✅';
            setTimeout(() => {
                copyButton.innerHTML = originalHTML;
            }, 2000);
        });
    }
});
productLink.addEventListener('click', saveGameState);

function handleInput() {
    if (!started || !state.piece) return;
    const p = state.piece;
    const speed = 10;
    if (keys['ArrowLeft']) p.x -= speed;
    if (keys['ArrowRight']) p.x += speed;
    if (holdDown) p.y += 6;
    p.x = clamp(p.x, 10, canvas.width - 10 - pieceSize.w);
}

function spawnParticles(x, y) {
    for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1;
        state.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 30,
            color: ['#ff7b7b', '#ffd700', '#77dd77', '#5b92e5'][rand(0, 3)]
        });
    }
}

function update() {
    if (state.over) {
        endGame();
        return;
    }
    handleInput();
    const p = state.piece;
    if (!p) return;

    if (state.correctAnswerTimer > 0) state.correctAnswerTimer--;
    else state.correctAnswerDisplay = null;

    if (state.shakeTimer > 0) state.shakeTimer--;
    state.particles.forEach((pt, i) => {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.1;
        pt.life--;
        if (pt.life <= 0) state.particles.splice(i, 1);
    });
    p.y += p.vy;

    if (p.y + pieceSize.h >= layoutSlots()[0].y) {
        const slot = overlappedSlot(p.x + pieceSize.w / 2);
        questionIndex++;
        if (slot && slot.label === p.answer) {
            state.combo++;
            state.score += 100 + (state.combo * 10);
            state.speed = Math.min(2.5, state.speed + 0.05);
            state.mascot.mood = 'ok';
            state.mascot.timer = 22;
            spawnParticles(slot.x + slot.w / 2, slot.y);
            if (state.combo > 1 && state.combo % 5 === 0) {
                state.mascot.msg = "Awesome!";
                beep('combo');
            } else {
                state.mascot.msg = "Correct!";
                beep('ok');
            }
        } else {
            state.combo = 0;
            state.score = Math.max(0, state.score - 50);
            state.speed = Math.max(1.0, state.speed - 0.06);
            state.correctAnswerDisplay = `Answer: ${p.answer}`;
            state.correctAnswerTimer = 90;
            state.mascot.mood = 'bad';
            state.mascot.timer = 22;
            state.mascot.msg = "Oops!";
            state.shakeTimer = 15;
            beep('bad');
        }
        scoreElement.textContent = state.score;
        comboElement.textContent = state.combo;
        speedElement.textContent = state.speed.toFixed(1) + 'x';
        questionCountElement.textContent = `${questionIndex}/${TOTAL_QUESTIONS}`;
        state.piece = null;
        setTimeout(spawn, 500);
    }
}

function drawRoundRect(ctx, x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    return ctx;
}

function drawMascot() { // Hangeul Bear
    const { x, y } = state.mascot;
    const mascotSize = 40;
    state.mascot.x = canvas.width - mascotSize - 10;
    state.mascot.y = mascotSize + 10;
    ctx.save();
    ctx.translate(state.mascot.x, state.mascot.y);
    // Ears
    ctx.fillStyle = '#D2B48C';
    // Tan
    ctx.beginPath();
    ctx.arc(-15, -18, 8, 0, Math.PI * 2);
    ctx.arc(15, -18, 8, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#D2B48C';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    if (state.mascot.mood === 'ok') {
        ctx.arc(-7, -3, 2.5, 0, Math.PI * 2);
        // Left eye
        ctx.arc(7, -3, 2.5, 0, Math.PI * 2);
        // Right eye
    } else {
        ctx.fillRect(-9, -4, 4, 2);
        // Left eye
        ctx.fillRect(5, -4, 4, 2);
        // Right eye
    }
    ctx.fill();
    // Mouth
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (state.mascot.mood === 'ok') {
        ctx.arc(0, 5, 5, 0, Math.PI, false);
        // Smile
    } else if (state.mascot.mood === 'bad') {
        ctx.arc(0, 8, 5, Math.PI, 0, false);
        // Frown
    } else {
        ctx.moveTo(-4, 6);
        ctx.lineTo(4, 6); // Neutral
    }
    ctx.stroke();
    ctx.restore();

    if (state.mascot.timer > 0) {
        drawSpeechBubble(state.mascot.msg, state.mascot.x - 30, state.mascot.y - 35);
        state.mascot.timer--;
        if (state.mascot.timer === 0) state.mascot.mood = 'idle';
    }
}

function drawSpeechBubble(text, x, y) {
    ctx.font = 'bold 14px "Noto Sans KR"';
    const textWidth = ctx.measureText(text).width;
    ctx.fillStyle = '#fff';
    drawRoundRect(ctx, x - textWidth / 2 - 10, y - 25, textWidth + 20, 30, 8).fill();
    ctx.fillStyle = '#333';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 10);
}

function drawCorrectAnswerDisplay() {
    if (state.correctAnswerDisplay) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.font = 'bold 24px "Noto Sans KR"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(state.correctAnswerDisplay, canvas.width / 2, canvas.height / 2);
    }
}
function drawBG() {
    ctx.fillStyle = '#f0f8ff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}
function drawSlots() {
    state.slots.forEach(slot => {
        ctx.fillStyle = '#e0f0ff';
        drawRoundRect(ctx, slot.x, slot.y, slot.w, slot.h, 12).fill();
        ctx.fillStyle = '#5b92e5';
        ctx.font = 'bold 22px "Noto Sans KR"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.label, slot.x + slot.w / 2, slot.y + slot.h / 2);
    });
}
function drawPiece() {
    const p = state.piece;
    if (!p) return;
    ctx.save();
    ctx.fillStyle = '#5b92e5';
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    drawRoundRect(ctx, p.x, p.y, pieceSize.w, pieceSize.h, 15).fill();
    ctx.restore();

    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 28px "Noto Sans KR"';
    ctx.fillText(p.label, p.x + pieceSize.w / 2, p.y + 30);
    ctx.font = '20px "Noto Sans KR"';
    ctx.fillText(p.name, p.x + pieceSize.w / 2, p.y + 60);
}
function drawParticles() {
    state.particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 30;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

function draw() {
    ctx.save();
    if (state.shakeTimer > 0) {
        const shakeX = Math.sin(state.shakeTimer * 2) * 5;
        ctx.translate(shakeX, 0);
    }
    drawBG();
    if (!state.over) {
        drawSlots();
        drawPiece();
        drawParticles();
        drawMascot();
        drawCorrectAnswerDisplay();
    }
    ctx.restore();
}

function loop() {
    try {
        update();
        draw();
    } catch (e) {
        console.error("Game loop error:", e);
        started = false;
        return;
    }
    if (started) animationFrameId = requestAnimationFrame(loop);
}

function init() {
    if (!loadGameState()) draw();
}
init();