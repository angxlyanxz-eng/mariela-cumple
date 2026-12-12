const canvas = document.getElementById('canvas');
const ctx = canvas ? canvas.getContext('2d') : null;

// === CONFIGURACIÓN FÁCIL DE EDITAR ===
const CONFIG = {
    width: 1400,
    height: 600,
    nombreCartaAbajo: 'Mariela',
    subtexto: '🎄 Feliz Navidad & Feliz Cumpleaños 🎂',
    fechaInicio: '2023-09-01T00:00:00',
    beatSpeed: 0.0052,
    beatStrength: 0.11,
    particleCount: 160,
    boxColor: '#d62839',
    boxDark: '#9b1224',
    ribbonColor: '#ffd166',
    glowColor: 'rgba(255, 209, 102, 0.75)',
    rastroFondo: 'rgba(11, 13, 18, 0.32)'
};

let displayWidth = CONFIG.width;
let displayHeight = CONFIG.height;

function setupCanvas() {
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    displayWidth = rect.width > 0 ? rect.width : CONFIG.width;
    displayHeight = rect.height > 0 ? rect.height : CONFIG.height;

    canvas.width = Math.max(1, Math.round(displayWidth * dpr));
    canvas.height = Math.max(1, Math.round(displayHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

if (canvas && ctx) {
    setupCanvas();
    window.addEventListener('resize', setupCanvas);
}

function getPulseScale(timeMs) {
    const p = (timeMs * CONFIG.beatSpeed) % (Math.PI * 2);
    const pulse1 = Math.pow(Math.max(0, Math.sin(p)), 8);
    const pulse2 = Math.pow(Math.max(0, Math.sin(p - 0.7)), 12) * 0.65;
    return 1 + (pulse1 + pulse2) * CONFIG.beatStrength;
}

class SnowSparkle {
    constructor() {
        this.reset(true);
    }

    reset(initial = false) {
        this.x = Math.random() * displayWidth;
        this.y = initial ? Math.random() * displayHeight : -10;
        this.size = Math.random() * 2.8 + 0.8;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = Math.random() * 0.8 + 0.3;
        this.isGold = Math.random() > 0.45;
        this.alpha = Math.random() * 0.7 + 0.25;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.y > displayHeight + 10 || this.x < -10 || this.x > displayWidth + 10) {
            this.reset();
        }
    }

    draw() {
        if (!ctx) return;
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.isGold
            ? `rgba(255, 209, 102, ${this.alpha})`
            : `rgba(255, 255, 255, ${this.alpha})`;
        ctx.fill();
        ctx.restore();
    }
}

const sparkles = Array.from({ length: CONFIG.particleCount }, () => new SnowSparkle());

// === SONIDO DE CUMPLEAÑOS PARA LA CAJITA DE LA PRIMERA PÁGINA ===
let birthdayAudioCtx = null;

function ensureBirthdayAudio() {
    if (!birthdayAudioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        birthdayAudioCtx = new AudioContextClass();
    }
    if (birthdayAudioCtx.state === 'suspended') {
        birthdayAudioCtx.resume().catch(() => {});
    }
    return birthdayAudioCtx;
}

function playBirthdayBoxSound() {
    if (typeof musicMuted !== 'undefined' && musicMuted) return;
    const ctxAudio = ensureBirthdayAudio();
    if (!ctxAudio) return;

    const notes = [
        { freq: 392.00, offset: 0.00, dur: 0.22 },
        { freq: 392.00, offset: 0.24, dur: 0.22 },
        { freq: 440.00, offset: 0.50, dur: 0.42 },
        { freq: 392.00, offset: 0.96, dur: 0.42 },
        { freq: 523.25, offset: 1.42, dur: 0.42 },
        { freq: 493.88, offset: 1.88, dur: 0.75 }
    ];

    const startTime = ctxAudio.currentTime + 0.02;

    notes.forEach((n) => {
        const osc = ctxAudio.createOscillator();
        const gain = ctxAudio.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, startTime + n.offset);

        gain.gain.setValueAtTime(0.0001, startTime + n.offset);
        gain.gain.linearRampToValueAtTime(0.11, startTime + n.offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + n.offset + n.dur);

        osc.connect(gain);
        gain.connect(ctxAudio.destination);

        osc.start(startTime + n.offset);
        osc.stop(startTime + n.offset + n.dur + 0.03);
    });
}

// === EXPLOSIÓN DE CONFETI AL TOCAR EL REGALO ===
const burstParticles = [];
let giftBurstTextUntil = 0;

function triggerGiftBurst() {
    const cx = displayWidth / 2;
    const cy = displayHeight / 2;
    const palette = ['#ffd166', '#ff595e', '#8ac926', '#ffffff', '#ffca3a'];
    for (let i = 0; i < 45; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.8 + Math.random() * 5.2;
        burstParticles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 2.2,
            size: 3 + Math.random() * 4,
            color: palette[i % palette.length],
            alpha: 1,
            gravity: 0.11
        });
    }
    giftBurstTextUntil = performance.now() + 2200;
    playBirthdayBoxSound();
}

canvas?.addEventListener('click', triggerGiftBurst);

function drawRoundedRectPath(x, y, w, h, r) {
    if (!ctx) return;
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

function drawGiftBox(pulseFactor, nowMs) {
    if (!ctx) return;
    const cx = displayWidth / 2;
    const scaleRatio = Math.min(displayWidth / 1200, displayHeight / 580, 1.05);
    const boxCenterY = displayHeight * 0.44;

    // Caja de regalo limpia (sin texto adentro)
    ctx.save();
    ctx.translate(cx, boxCenterY);
    ctx.scale(pulseFactor * scaleRatio, pulseFactor * scaleRatio);

    ctx.shadowColor = CONFIG.glowColor;
    ctx.shadowBlur = 28;

    const boxW = 210;
    const boxH = 168;
    const grad = ctx.createLinearGradient(-boxW / 2, -boxH / 2, boxW / 2, boxH / 2);
    grad.addColorStop(0, CONFIG.boxColor);
    grad.addColorStop(1, CONFIG.boxDark);

    ctx.fillStyle = grad;
    drawRoundedRectPath(-boxW / 2, -boxH / 2 + 14, boxW, boxH, 16);
    ctx.fill();

    const lidW = 234;
    const lidH = 40;
    ctx.fillStyle = '#e63946';
    drawRoundedRectPath(-lidW / 2, -boxH / 2 - 14, lidW, lidH, 12);
    ctx.fill();

    ctx.fillStyle = CONFIG.ribbonColor;
    ctx.fillRect(-17, -boxH / 2 - 14, 34, boxH + 28);
    ctx.fillRect(-boxW / 2, 8, boxW, 26);

    ctx.strokeStyle = CONFIG.ribbonColor;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(-32, -boxH / 2 - 34, 30, 17, -0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(32, -boxH / 2 - 34, 30, 17, 0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(0, -boxH / 2 - 24, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Subtítulo superior
    const subFontSize = Math.max(15, Math.round(displayWidth * 0.021));
    ctx.save();
    ctx.font = `600 ${subFontSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = 'rgba(214, 40, 57, 0.75)';
    ctx.shadowBlur = 12;
    ctx.fillText(CONFIG.subtexto, cx, Math.max(28, displayHeight * 0.095));
    ctx.restore();

    // Nombre abajo en letra de carta estética
    const letterSize = Math.max(28, Math.min(44, Math.round(displayWidth * 0.035 * scaleRatio)));
    const letterY = Math.min(displayHeight - 30, boxCenterY + 118 * scaleRatio);

    ctx.save();
    ctx.font = `italic ${letterSize}px "Brush Script MT", "Segoe Script", "Lucida Handwriting", Georgia, cursive`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff8e7';
    ctx.shadowColor = 'rgba(255, 209, 102, 0.8)';
    ctx.shadowBlur = 16;
    ctx.fillText(`✦  ${CONFIG.nombreCartaAbajo}  ✦`, cx, letterY);
    ctx.restore();

    // Mensaje al tocar el regalo
    if (nowMs < giftBurstTextUntil) {
        const msgSize = Math.max(14, Math.round(displayWidth * 0.017));
        ctx.save();
        ctx.font = `bold ${msgSize}px "Segoe UI", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffd166';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 8;
        ctx.fillText('🎉 ¡Feliz Cumpleaños, Mariela! 🎂🎁', cx, Math.max(20, letterY - letterSize * 0.95));
        ctx.restore();
    }
}

function updateAndDrawBurst() {
    if (!ctx) return;
    for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.alpha -= 0.015;

        if (p.alpha <= 0) {
            burstParticles.splice(i, 1);
            continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
    }
}

function animate(now) {
    if (!ctx) return;
    const t = now || 0;
    ctx.fillStyle = CONFIG.rastroFondo;
    ctx.fillRect(0, 0, displayWidth, displayHeight);

    sparkles.forEach((s) => {
        s.update();
        s.draw();
    });

    const pulseFactor = getPulseScale(t);
    drawGiftBox(pulseFactor, t);
    updateAndDrawBurst();

    requestAnimationFrame(animate);
}

if (canvas && ctx) {
    requestAnimationFrame(animate);
}

// === RESPALDO AUTOMÁTICO SI FALTA ALGUNA IMAGEN LOCAL ===
function createFallbackPhotoDataUrl(label) {
    const safeLabel = (label || 'Mariela').replace(/[<>&"]/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="0 0 500 500">
        <defs>
            <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#1b2232"/>
                <stop offset="100%" stop-color="#4a121d"/>
            </linearGradient>
        </defs>
        <rect width="500" height="500" fill="url(#bg)"/>
        <rect x="24" y="24" width="452" height="452" rx="18" fill="none" stroke="#ffd166" stroke-width="4" stroke-dasharray="10 8"/>
        <text x="250" y="210" font-size="68" text-anchor="middle" fill="#ffd166">🎄🎂</text>
        <text x="250" y="290" font-family="Segoe UI, sans-serif" font-size="26" font-weight="700" text-anchor="middle" fill="#fff8e7">${safeLabel}</text>
        <text x="250" y="334" font-family="Segoe UI, sans-serif" font-size="16" text-anchor="middle" fill="#ffd166">Agrega tu foto en esta carpeta</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

document.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = 'true';
        img.src = createFallbackPhotoDataUrl(img.alt || 'Recuerdo Especial');
    }, { once: true });
});

// === RASTRO MÁGICO Y RASTRO DE COPOS EN CURSOR / DEDO ===
let lastSparkTime = 0;
let lastSnowTrailTime = 0;
const trailSnowGlyphs = ['❄', '✦', '❅'];

function createMagicSpark(clientX, clientY) {
    const now = Date.now();
    if (now - lastSparkTime < 35) return;
    lastSparkTime = now;

    const spark = document.createElement('span');
    spark.className = 'magic-spark';
    spark.style.left = `${clientX}px`;
    spark.style.top = `${clientY}px`;
    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 550);
}

function createSnowTrail(clientX, clientY) {
    const now = Date.now();
    if (now - lastSnowTrailTime < 65) return;
    lastSnowTrailTime = now;

    const flake = document.createElement('span');
    flake.className = 'snow-trail-flake';
    flake.textContent = trailSnowGlyphs[Math.floor(Math.random() * trailSnowGlyphs.length)];
    flake.style.left = `${clientX}px`;
    flake.style.top = `${clientY}px`;
    flake.style.fontSize = `${12 + Math.random() * 9}px`;
    document.body.appendChild(flake);
    setTimeout(() => flake.remove(), 950);
}

window.addEventListener('mousemove', (e) => {
    createMagicSpark(e.clientX, e.clientY);
    createSnowTrail(e.clientX, e.clientY);
});

window.addEventListener('touchmove', (e) => {
    if (e.touches[0]) {
        createMagicSpark(e.touches[0].clientX, e.touches[0].clientY);
        createSnowTrail(e.touches[0].clientX, e.touches[0].clientY);
    }
}, { passive: true });

// === ANIMACIÓN AL BAJAR ===
const animatedBlocks = document.querySelectorAll('.memory-card, .timeline-item');
const blockObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, index) => {
        if (entry.isIntersecting) {
            setTimeout(() => {
                entry.target.classList.add('visible');
            }, index * 150);
        }
    });
}, { threshold: 0.18 });

animatedBlocks.forEach((block) => blockObserver.observe(block));

// === CARTA NAVIDEÑA Y CUMPLEAÑERA ===
const festiveEnvelope = document.getElementById('festiveEnvelope');
festiveEnvelope?.addEventListener('click', () => {
    festiveEnvelope.classList.toggle('open');
    playCarolMusic();
});

// === LLUVIA SUAVE DE REGALITOS ===
const giftRain = document.getElementById('giftRain');
const rainSymbols = ['🎁', '🎄', '🎂', '✨', '🎁'];

function createGiftRain(count = 26) {
    if (!giftRain) return;
    for (let i = 0; i < count; i++) {
        const span = document.createElement('span');
        span.className = 'falling-item';
        span.textContent = rainSymbols[i % rainSymbols.length];
        span.style.left = `${Math.random() * 100}%`;
        span.style.fontSize = `${18 + Math.random() * 14}px`;
        span.style.animationDuration = `${6 + Math.random() * 6}s`;
        span.style.animationDelay = `${Math.random() * 6}s`;
        giftRain.appendChild(span);
    }
}
createGiftRain();

// === NIEVE SUAVE Y REGALITO ANIMADO EN EL COLLAGE NAVIDEÑO ===
const collageBoard = document.getElementById('collageBoard');
const collageGiftTrigger = document.getElementById('collageGiftTrigger');
const toggleCollageGiftBtn = document.getElementById('toggleCollageGiftBtn');
const collageSnow = document.getElementById('collageSnow');
const flakeIcons = ['❄', '✦', '❅'];
let collageGiftOpened = false;

function setCollageGiftOpened(opened) {
    collageGiftOpened = Boolean(opened);
    collageBoard?.classList.toggle('gift-opened', collageGiftOpened);
    if (toggleCollageGiftBtn) {
        toggleCollageGiftBtn.textContent = collageGiftOpened
            ? '🎁 Guardar Fotos en el Regalito'
            : '🎁 Abrir Regalito de Fotos';
    }
    if (collageGiftOpened) {
        playCarolMusic();
    }
}

collageGiftTrigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    setCollageGiftOpened(true);
});

collageGiftTrigger?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setCollageGiftOpened(true);
    }
});

toggleCollageGiftBtn?.addEventListener('click', () => {
    setCollageGiftOpened(!collageGiftOpened);
});

function createCollageSnow(count = 24) {
    if (!collageSnow) return;
    for (let i = 0; i < count; i++) {
        const flake = document.createElement('span');
        flake.className = 'collage-flake';
        flake.textContent = flakeIcons[i % flakeIcons.length];
        flake.style.left = `${Math.random() * 100}%`;
        flake.style.fontSize = `${12 + Math.random() * 10}px`;
        flake.style.animationDuration = `${7 + Math.random() * 6}s`;
        flake.style.animationDelay = `${Math.random() * 6}s`;
        collageSnow.appendChild(flake);
    }
}
createCollageSnow();

// === MODAL POLAROID CON DEDICATORIA ===
const polaroidModal = document.getElementById('polaroidModal');
const modalPolaroidImg = document.getElementById('modalPolaroidImg');
const modalPolaroidNote = document.getElementById('modalPolaroidNote');
const closePolaroidModal = document.getElementById('closePolaroidModal');

document.querySelectorAll('.polaroid-photo, .memory-card .image-wrapper img').forEach((el) => {
    el.addEventListener('click', (e) => {
        e.stopPropagation();
        const img = el.tagName === 'IMG' ? el : el.querySelector('img');
        if (!img || !polaroidModal || !modalPolaroidImg || !modalPolaroidNote) return;
        const caption = el.querySelector?.('.polaroid-caption')?.textContent?.trim();
        modalPolaroidImg.src = img.src;
        modalPolaroidNote.textContent = img.dataset.note || caption || img.alt || 'Un recuerdo especial contigo, Mariela ❤️';
        polaroidModal.classList.add('active');
        polaroidModal.setAttribute('aria-hidden', 'false');
    });
});

function hidePolaroidModal() {
    polaroidModal?.classList.remove('active');
    polaroidModal?.setAttribute('aria-hidden', 'true');
}

closePolaroidModal?.addEventListener('click', hidePolaroidModal);
polaroidModal?.addEventListener('click', (e) => {
    if (e.target === polaroidModal) hidePolaroidModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && polaroidModal?.classList.contains('active')) {
        hidePolaroidModal();
    }
});

// === BOTÓN SORPRESA ===
const surpriseBtn = document.getElementById('surpriseBtn');
const surpriseMessage = document.getElementById('surpriseMessage');
const surprises = [
    '🎁 ¡Feliz Cumpleaños, Mariela! Este regalo incluye un abrazo gigante y tu postre favorito 🎂',
    '🎄 Mi deseo de Navidad este año ya se cumplió porque te tengo a ti ✨',
    '🌟 Que cada velita que soples se convierta en una alegría enorme para ti.',
    '🎅 Vale por una noche de luces navideñas, chocolate caliente y fotos juntos 🎁',
    '🎂 Gracias por hacer que cada día contigo se sienta como una celebración.'
];
let surpriseIndex = 0;

surpriseBtn?.addEventListener('click', () => {
    if (!surpriseMessage) return;
    surpriseMessage.textContent = surprises[surpriseIndex % surprises.length];
    surpriseIndex++;
    surpriseMessage.classList.remove('pop');
    void surpriseMessage.offsetWidth;
    surpriseMessage.classList.add('pop');
    playCarolMusic();
});

// === CUPONERA INTERACTIVA PERSISTENTE ===
const COUPON_STORAGE_KEY = 'mariela_coupons_redeemed_v1';

function getRedeemedCoupons() {
    try {
        return JSON.parse(localStorage.getItem(COUPON_STORAGE_KEY) || '{}');
    } catch {
        return {};
    }
}

function saveRedeemedCoupons(data) {
    try {
        localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(data));
    } catch {
        // Ignorar si localStorage no está disponible
    }
}

function renderCouponState(card, isRedeemed) {
    const badge = card.querySelector('.coupon-status');
    if (isRedeemed) {
        card.classList.add('redeemed');
        if (badge) badge.textContent = 'Canjeado ✓ ¡Listo para disfrutar!';
    } else {
        card.classList.remove('redeemed');
        if (badge) badge.textContent = 'Disponible • Toca para canjear';
    }
}

function toggleCoupon(card) {
    if (!card) return;
    const cards = Array.from(document.querySelectorAll('.coupon-card'));
    const index = cards.indexOf(card);
    const id = card.dataset.couponId || `coupon-${index}`;
    const current = getRedeemedCoupons();
    const nextState = !current[id];
    current[id] = nextState;
    saveRedeemedCoupons(current);
    renderCouponState(card, nextState);
}

const redeemedMap = getRedeemedCoupons();
document.querySelectorAll('.coupon-card').forEach((card, index) => {
    const id = card.dataset.couponId || `coupon-${index}`;
    renderCouponState(card, Boolean(redeemedMap[id]));
    card.addEventListener('click', () => toggleCoupon(card));
});

// === RASPA Y GANA EN CANVAS ===
const scratchCanvas = document.getElementById('scratchCanvas');
const resetScratchBtn = document.getElementById('resetScratchBtn');

function paintScratchCover() {
    if (!scratchCanvas) return;
    const sCtx = scratchCanvas.getContext('2d');
    if (!sCtx) return;
    sCtx.globalCompositeOperation = 'source-over';
    const grad = sCtx.createLinearGradient(0, 0, scratchCanvas.width, scratchCanvas.height);
    grad.addColorStop(0, '#ffd166');
    grad.addColorStop(1, '#e0a938');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, scratchCanvas.width, scratchCanvas.height);

    sCtx.fillStyle = '#1b1220';
    sCtx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('✨ RASPA AQUÍ ✨', scratchCanvas.width / 2, scratchCanvas.height / 2);
}

if (scratchCanvas) {
    paintScratchCover();
    const sCtx = scratchCanvas.getContext('2d');
    let isScratching = false;

    const scratchPoint = (clientX, clientY) => {
        if (!sCtx) return;
        const rect = scratchCanvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = ((clientX - rect.left) / rect.width) * scratchCanvas.width;
        const y = ((clientY - rect.top) / rect.height) * scratchCanvas.height;
        sCtx.globalCompositeOperation = 'destination-out';
        sCtx.beginPath();
        sCtx.arc(x, y, 18, 0, Math.PI * 2);
        sCtx.fill();
    };

    scratchCanvas.addEventListener('mousedown', (e) => {
        isScratching = true;
        scratchPoint(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', () => { isScratching = false; });
    scratchCanvas.addEventListener('mousemove', (e) => {
        if (isScratching) scratchPoint(e.clientX, e.clientY);
    });
    scratchCanvas.addEventListener('touchstart', (e) => {
        isScratching = true;
        if (e.touches[0]) scratchPoint(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    scratchCanvas.addEventListener('touchmove', (e) => {
        if (isScratching && e.touches[0]) scratchPoint(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchend', () => { isScratching = false; });

    resetScratchBtn?.addEventListener('click', paintScratchCover);
}

// === FRASCO DE LOS DESEOS PERSISTENTE ===
const wishInput = document.getElementById('wishInput');
const addWishBtn = document.getElementById('addWishBtn');
const wishJarList = document.getElementById('wishJarList');
const WISH_STORAGE_KEY = 'mariela_wishes_jar_v1';

function getWishes() {
    try {
        return JSON.parse(localStorage.getItem(WISH_STORAGE_KEY) || '[]');
    } catch {
        return [];
    }
}

function renderWishes() {
    if (!wishJarList) return;
    const wishes = getWishes();
    wishJarList.innerHTML = '';
    if (wishes.length === 0) {
        const emptyMsg = document.createElement('span');
        emptyMsg.className = 'wish-tag';
        emptyMsg.textContent = 'Aún no hay estrellas en el frasco ✨';
        wishJarList.appendChild(emptyMsg);
        return;
    }
    wishes.forEach((wish) => {
        const tag = document.createElement('span');
        tag.className = 'wish-tag';
        tag.textContent = `⭐ ${wish}`;
        wishJarList.appendChild(tag);
    });
}
renderWishes();

function addWishFromInput() {
    if (!wishInput) return;
    const text = wishInput.value.trim();
    if (!text) return;
    const wishes = getWishes();
    wishes.push(text);
    try {
        localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(wishes));
    } catch {
        // Ignorar si no está disponible
    }
    wishInput.value = '';
    renderWishes();
}

addWishBtn?.addEventListener('click', addWishFromInput);
wishInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addWishFromInput();
});

// === PASTEL DE CUMPLEAÑOS INTERACTIVO + MODO CELEBRACIÓN + MICRÓFONO ===
const cakeSectionEl = document.querySelector('.cake-section');
const cakeStage = document.getElementById('cakeStage');
const blowCandlesBtn = document.getElementById('blowCandlesBtn');
const micBlowBtn = document.getElementById('micBlowBtn');
const wishMessage = document.getElementById('wishMessage');
let candlesBlown = false;

function launchCelebrationBurst() {
    if (!cakeSectionEl) return;
    const burstEmojis = ['🎉', '🎂', '🎄', '✨', '🎁', '🥳'];
    for (let i = 0; i < 28; i++) {
        const piece = document.createElement('span');
        piece.className = 'celebration-burst-item';
        piece.textContent = burstEmojis[i % burstEmojis.length];
        piece.style.left = `${15 + Math.random() * 70}%`;
        piece.style.fontSize = `${18 + Math.random() * 14}px`;
        piece.style.setProperty('--tx', `${(Math.random() - 0.5) * 260}px`);
        piece.style.setProperty('--ty', `${90 + Math.random() * 220}px`);
        cakeSectionEl.appendChild(piece);
        setTimeout(() => piece.remove(), 1800);
    }
}

function setCandlesState(blown) {
    candlesBlown = Boolean(blown);
    cakeStage?.classList.toggle('blown', candlesBlown);
    cakeSectionEl?.classList.toggle('celebrating', candlesBlown);

    if (blowCandlesBtn) {
        blowCandlesBtn.textContent = candlesBlown ? '🔥 Encender Velas de Nuevo' : '🕯️ Soplar las Velas';
    }
    if (wishMessage) {
        wishMessage.textContent = candlesBlown
            ? '🎉 ¡Deseo pedido! ¡Feliz Cumpleaños y Feliz Navidad, Mariela! 🎂🎄'
            : 'Las velitas están encendidas esperando tu deseo...';
    }
    if (candlesBlown) {
        launchCelebrationBurst();
        playCarolMusic();
    }
}

blowCandlesBtn?.addEventListener('click', () => {
    setCandlesState(!candlesBlown);
});

micBlowBtn?.addEventListener('click', async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
        if (wishMessage) {
            wishMessage.textContent = 'Tu navegador no soporta micrófono aquí, usa el botón de soplar velas 🕯️';
        }
        return;
    }

    let stream = null;
    let micCtx = null;
    let listening = true;

    const cleanupMic = () => {
        listening = false;
        stream?.getTracks().forEach((t) => t.stop());
        if (micCtx && micCtx.state !== 'closed') {
            micCtx.close().catch(() => {});
        }
        if (micBlowBtn) {
            micBlowBtn.textContent = '🎤 Soplar con Micrófono';
        }
    };

    try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const MicAudioCtx = window.AudioContext || window.webkitAudioContext;
        micCtx = new MicAudioCtx();
        const source = micCtx.createMediaStreamSource(stream);
        const analyser = micCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        if (micBlowBtn) micBlowBtn.textContent = '💨 ¡Sopla ahora...!';
        if (wishMessage) wishMessage.textContent = 'Escuchando tu soplido... 🌬️';

        const timeoutId = setTimeout(() => {
            if (!listening) return;
            cleanupMic();
            if (wishMessage) {
                wishMessage.textContent = 'No detecté soplido esta vez; inténtalo de nuevo o usa el botón 🕯️';
            }
        }, 8000);

        function checkBlowVolume() {
            if (!listening) return;
            analyser.getByteFrequencyData(dataArray);
            const avgVolume = dataArray.reduce((sum, v) => sum + v, 0) / dataArray.length;

            if (avgVolume > 65) {
                clearTimeout(timeoutId);
                cleanupMic();
                setCandlesState(true);
                return;
            }
            requestAnimationFrame(checkBlowVolume);
        }

        checkBlowVolume();
    } catch {
        cleanupMic();
        if (wishMessage) {
            wishMessage.textContent = 'No se pudo acceder al micrófono; puedes soplar las velas con el botón 🕯️';
        }
    }
});

// === GALERÍA DE RAZONES CON TRANSICIÓN SUAVE ===
const reasonsList = [
    {
        emoji: '🎄',
        title: 'Tu alegría iluminando todo',
        text: 'Haces que cualquier día normal se sienta más cálido, divertido y lleno de luz.'
    },
    {
        emoji: '🎂',
        title: 'Tu forma de disfrutar los momentos',
        text: 'Celebrar tu cumpleaños y estas fechas contigo hace que cada detalle valga el doble.'
    },
    {
        emoji: '✨',
        title: 'Las risas y complicidad',
        text: 'Siempre hay un chiste, una charla o un recuerdo que nos saca una sonrisa.'
    },
    {
        emoji: '🎁',
        title: 'Tu corazón y tu cariño',
        text: 'Eres una persona especial que deja huella bonita en quienes te rodean.'
    },
    {
        emoji: '🌟',
        title: 'Todo lo bueno que viene',
        text: 'Que este nuevo año te traiga salud, paz, metas cumplidas y más momentos juntos.'
    }
];

let reasonIndex = 0;
let reasonTransitionTimer = null;
const reasonShowcase = document.getElementById('reasonShowcase');
const reasonContent = document.getElementById('reasonContent');
const reasonCounter = document.getElementById('reasonCounter');
const reasonEmoji = document.getElementById('reasonEmoji');
const reasonHeading = document.getElementById('reasonHeading');
const reasonText = document.getElementById('reasonText');
const prevReasonBtn = document.getElementById('prevReasonBtn');
const nextReasonBtn = document.getElementById('nextReasonBtn');

function applyReasonData() {
    if (!reasonCounter || !reasonEmoji || !reasonHeading || !reasonText) return;
    const item = reasonsList[reasonIndex];
    reasonCounter.textContent = `Razón ${reasonIndex + 1} de ${reasonsList.length}`;
    reasonEmoji.textContent = item.emoji;
    reasonHeading.textContent = item.title;
    reasonText.textContent = item.text;
}

function goToReason(nextIdx) {
    reasonIndex = (nextIdx + reasonsList.length) % reasonsList.length;
    if (!reasonContent) {
        applyReasonData();
        return;
    }
    if (reasonTransitionTimer !== null) {
        clearTimeout(reasonTransitionTimer);
    }
    reasonContent.classList.add('is-transitioning');
    reasonTransitionTimer = setTimeout(() => {
        applyReasonData();
        reasonContent.classList.remove('is-transitioning');
        reasonTransitionTimer = null;
    }, 180);
}

applyReasonData();

nextReasonBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    goToReason(reasonIndex + 1);
});

prevReasonBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    goToReason(reasonIndex - 1);
});

reasonShowcase?.addEventListener('click', () => {
    goToReason(reasonIndex + 1);
});

// === CANCIÓN NAVIDEÑA CLÁSICA INSTRUMENTAL SIN LETRA ("Noche de Paz") ===
const letterSection = document.getElementById('carta');
const musicToggleBtn = document.getElementById('musicToggleBtn');
let musicStarted = false;
let musicMuted = false;
let audioCtx = null;
let carolTimerId = null;

const silentNightMelody = [
    { freq: 392.00, dur: 0.75 },
    { freq: 440.00, dur: 0.35 },
    { freq: 392.00, dur: 0.85 },
    { freq: 329.63, dur: 1.10 },

    { freq: 392.00, dur: 0.75 },
    { freq: 440.00, dur: 0.35 },
    { freq: 392.00, dur: 0.85 },
    { freq: 329.63, dur: 1.10 },

    { freq: 587.33, dur: 0.90 },
    { freq: 587.33, dur: 0.85 },
    { freq: 493.88, dur: 1.10 },

    { freq: 523.25, dur: 0.90 },
    { freq: 523.25, dur: 0.85 },
    { freq: 392.00, dur: 1.10 },

    { freq: 440.00, dur: 0.90 },
    { freq: 440.00, dur: 0.85 },
    { freq: 523.25, dur: 0.75 },
    { freq: 493.88, dur: 0.35 },
    { freq: 440.00, dur: 0.95 },

    { freq: 392.00, dur: 0.75 },
    { freq: 440.00, dur: 0.35 },
    { freq: 392.00, dur: 0.85 },
    { freq: 329.63, dur: 1.25 }
];
let stepIndex = 0;

function clearCarolTimer() {
    if (carolTimerId !== null) {
        clearTimeout(carolTimerId);
        carolTimerId = null;
    }
}

function scheduleNextCarolNote() {
    clearCarolTimer();
    if (!audioCtx || audioCtx.state !== 'running' || musicMuted) return;

    const note = silentNightMelody[stepIndex % silentNightMelody.length];
    stepIndex++;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(note.freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + note.dur);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + note.dur + 0.03);

    carolTimerId = setTimeout(scheduleNextCarolNote, note.dur * 1000);
}

async function playCarolMusic() {
    if (musicMuted) return;
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
    }
    if (audioCtx.state === 'running' && (!musicStarted || carolTimerId === null)) {
        musicStarted = true;
        scheduleNextCarolNote();
    }
}

musicToggleBtn?.addEventListener('click', async () => {
    musicMuted = !musicMuted;
    musicToggleBtn.textContent = musicMuted ? '🔇' : '🔊';
    if (musicMuted) {
        clearCarolTimer();
        if (audioCtx && audioCtx.state === 'running') {
            await audioCtx.suspend();
        }
        if (birthdayAudioCtx && birthdayAudioCtx.state === 'running') {
            await birthdayAudioCtx.suspend();
        }
    } else {
        if (birthdayAudioCtx && birthdayAudioCtx.state === 'suspended') {
            await birthdayAudioCtx.resume();
        }
        await playCarolMusic();
    }
});

if (letterSection) {
    const letterObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                playCarolMusic();
            }
        });
    }, { threshold: 0.35 });

    letterObserver.observe(letterSection);

    document.addEventListener('pointerdown', () => {
        const rect = letterSection.getBoundingClientRect();
        if (!musicStarted && rect.top < window.innerHeight && rect.bottom > 0) {
            playCarolMusic();
        }
    });
}

// === CONTADOR DESDE EL 01/09/2023 ===
function updateCounter() {
    const startDate = new Date(CONFIG.fechaInicio);
    const now = new Date();

    if (now < startDate) return;

    let totalMonths = (now.getFullYear() - startDate.getFullYear()) * 12 + (now.getMonth() - startDate.getMonth());
    let anchor = new Date(startDate);
    anchor.setMonth(startDate.getMonth() + totalMonths);

    if (anchor > now) {
        totalMonths--;
        anchor = new Date(startDate);
        anchor.setMonth(startDate.getMonth() + totalMonths);
    }

    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;

    const diffMs = now - anchor;
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
    const seconds = Math.floor((diffMs / 1000) % 60);

    const totalDays = Math.floor((now - startDate) / (1000 * 60 * 60 * 24));

    const elYears = document.getElementById('countYears');
    const elMonths = document.getElementById('countMonths');
    const elDays = document.getElementById('countDays');
    const elHours = document.getElementById('countHours');
    const elMinutes = document.getElementById('countMinutes');
    const elSeconds = document.getElementById('countSeconds');
    const elTotalDays = document.getElementById('totalDaysText');

    if (elYears) elYears.textContent = years;
    if (elMonths) elMonths.textContent = months;
    if (elDays) elDays.textContent = days;
    if (elHours) elHours.textContent = String(hours).padStart(2, '0');
    if (elMinutes) elMinutes.textContent = String(minutes).padStart(2, '0');
    if (elSeconds) elSeconds.textContent = String(seconds).padStart(2, '0');
    if (elTotalDays) elTotalDays.textContent = `En total han pasado ${totalDays} días desde aquel 01 de septiembre de 2023 🎄`;
}

updateCounter();
setInterval(updateCounter, 1000);