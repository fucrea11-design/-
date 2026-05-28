// Chronos Windows Alarm Clock Application - Main JavaScript Code

// ==========================================
// 1. LOCALIZATION & TRANSLATIONS (I18N)
// ==========================================
const I18N = {
    ko: {
        "tab-alarm": "알람",
        "tab-timer": "타이머",
        "tab-stopwatch": "스톱워치",
        "tab-settings": "설정",
        "next-alarm-title": "가장 가까운 알람",
        "no-active-alarms": "설정된 활성 알람이 없습니다.",
        "alarm-list-header": "내 알람 목록",
        "empty-alarms": "저장된 알람이 없습니다. 우측 폼에서 추가해 보세요.",
        "label-hour": "시간 (시)",
        "label-minute": "분",
        "label-repeat": "반복 요일",
        "day-sun": "일",
        "day-mon": "월",
        "day-tue": "화",
        "day-wed": "수",
        "day-thu": "목",
        "day-fri": "금",
        "day-sat": "토",
        "label-name": "알람 이름",
        "label-sound": "벨소리",
        "sound-classic": "클래식 전자음",
        "sound-chime": "부드러운 벨소리",
        "sound-siren": "사이렌 경고음",
        "sound-digital": "디지털 신호음",
        "btn-add-alarm": "알람 추가하기",
        "timer-preset-sub": "타이머",
        "btn-start": "시작",
        "btn-pause": "일시정지",
        "btn-reset": "초기화",
        "btn-lap": "랩 타임",
        "settings-general": "일반 설정",
        "settings-lang": "기본 언어",
        "settings-volume": "경보 알림 음량",
        "btn-test-sound": "벨소리 테스트",
        "settings-theme": "테마 설정",
        "settings-version": "버전 정보",
        "settings-audio-engine": "오디오 합성 엔진",
        "theme-deep": "딥 스페이스",
        "theme-midnight": "미드나잇 그린",
        "theme-aurora": "오로라 보레알리스",
        "theme-sunset": "선셋 글로우",
        "btn-snooze": "5분 다시 알림",
        "btn-dismiss": "알람 해제",
        "default-alarm-name": "알람",
        "active-timer-label": "타이머 완료!",
        "remaining-format": "{hour}시간 {minute}분 뒤 시작",
        "remaining-soon": "1분 미만 뒤 시작",
        "day-everyday": "매일",
        "day-weekdays": "평일",
        "day-weekends": "주말",
        "day-once": "1회성",
        "notif-title": "Chronos 알람",
        "notif-body": "알람이 울리고 있습니다: {label}"
    },
    en: {
        "tab-alarm": "Alarm",
        "tab-timer": "Timer",
        "tab-stopwatch": "Stopwatch",
        "tab-settings": "Settings",
        "next-alarm-title": "Next Alarm",
        "no-active-alarms": "No active alarms configured.",
        "alarm-list-header": "Alarms List",
        "empty-alarms": "No alarms saved. Add one using the form on the right.",
        "label-hour": "Hour",
        "label-minute": "Minute",
        "label-repeat": "Repeat Days",
        "day-sun": "Su",
        "day-mon": "Mo",
        "day-tue": "Tu",
        "day-wed": "We",
        "day-thu": "Th",
        "day-fri": "Fr",
        "day-sat": "Sa",
        "label-name": "Alarm Label",
        "label-sound": "Ringtone",
        "sound-classic": "Classic Beep",
        "sound-chime": "Gentle Chime",
        "sound-siren": "Siren Alarm",
        "sound-digital": "Digital Alert",
        "btn-add-alarm": "Add Alarm",
        "timer-preset-sub": "Timer Preset",
        "btn-start": "Start",
        "btn-pause": "Pause",
        "btn-reset": "Reset",
        "btn-lap": "Lap",
        "settings-general": "General Settings",
        "settings-lang": "Language",
        "settings-volume": "Alarm Volume",
        "btn-test-sound": "Test Ringtone",
        "settings-theme": "Theme Settings",
        "settings-version": "Version",
        "settings-audio-engine": "Audio Engine",
        "theme-deep": "Deep Space",
        "theme-midnight": "Midnight Green",
        "theme-aurora": "Aurora Borealis",
        "theme-sunset": "Sunset Glow",
        "btn-snooze": "Snooze 5 Min",
        "btn-dismiss": "Dismiss",
        "default-alarm-name": "Alarm",
        "active-timer-label": "Timer Finished!",
        "remaining-format": "In {hour}h {minute}m",
        "remaining-soon": "In less than 1 min",
        "day-everyday": "Every day",
        "day-weekdays": "Weekdays",
        "day-weekends": "Weekends",
        "day-once": "Once",
        "notif-title": "Chronos Alarm",
        "notif-body": "Alarm is ringing: {label}"
    }
};

let currentLang = 'ko';

function applyLanguage(lang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    
    // Update text elements with data-key attributes
    document.querySelectorAll('[data-key]').forEach(elem => {
        const key = elem.getAttribute('data-key');
        if (I18N[lang] && I18N[lang][key]) {
            // Preserve child icons if any
            const icon = elem.querySelector('i');
            if (icon) {
                elem.innerHTML = '';
                elem.appendChild(icon);
                elem.innerHTML += ' ' + I18N[lang][key];
            } else {
                elem.textContent = I18N[lang][key];
            }
        }
    });

    // Update input placeholders
    const nameInput = document.getElementById('form-label');
    if (nameInput) {
        nameInput.placeholder = lang === 'ko' ? '기상 알람' : 'Wakeup Alarm';
    }

    // Refresh dynamically rendered lists
    renderAlarms();
    updateNextAlarmInfo();
}

function translate(key, replacements = {}) {
    let text = (I18N[currentLang] && I18N[currentLang][key]) || key;
    for (const [placeholder, value] of Object.entries(replacements)) {
        text = text.replace(`{${placeholder}}`, value);
    }
    return text;
}


// ==========================================
// 2. SOUND SYNTHESIS ENGINE (Web Audio API)
// ==========================================
let audioCtx = null;
let audioVolume = 0.8;
let synthTimer = null;
let synthOscillators = [];
let isTestingSound = false;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// Synth alarm patterns
function startSynthSound(type) {
    initAudio();
    stopSynthSound();
    
    const playTick = () => {
        const now = audioCtx.currentTime;
        const volumeNode = audioCtx.createGain();
        volumeNode.gain.setValueAtTime(audioVolume, now);
        volumeNode.connect(audioCtx.destination);

        if (type === 'classic') {
            // Retro triple beep pattern
            const freq = 980;
            const playBeep = (delay) => {
                const osc = audioCtx.createOscillator();
                osc.type = 'square';
                osc.frequency.setValueAtTime(freq, now + delay);
                
                const gain = audioCtx.createGain();
                gain.gain.setValueAtTime(0, now + delay);
                gain.gain.linearRampToValueAtTime(1, now + delay + 0.01);
                gain.gain.setValueAtTime(1, now + delay + 0.12);
                gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.15);
                
                osc.connect(gain);
                gain.connect(volumeNode);
                osc.start(now + delay);
                osc.stop(now + delay + 0.16);
                synthOscillators.push(osc);
            };
            playBeep(0.0);
            playBeep(0.2);
            playBeep(0.4);

        } else if (type === 'chime') {
            // Cozy synthetic chime bell with release tail
            const freqs = [523.25, 659.25, 783.99, 987.77]; // C5, E5, G5, B5 chord
            freqs.forEach((freq, index) => {
                const osc = audioCtx.createOscillator();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now);
                
                const gain = audioCtx.createGain();
                gain.gain.setValueAtTime(0, now);
                gain.gain.linearRampToValueAtTime(0.25, now + 0.05 + (index * 0.05));
                gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
                
                osc.connect(gain);
                gain.connect(volumeNode);
                osc.start(now);
                osc.stop(now + 2.0);
                synthOscillators.push(osc);
            });

        } else if (type === 'siren') {
            // Modulation frequency sweep warning
            const osc = audioCtx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(500, now);
            osc.frequency.linearRampToValueAtTime(1200, now + 0.4);
            osc.frequency.linearRampToValueAtTime(500, now + 0.8);
            
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(1, now + 0.05);
            gain.gain.setValueAtTime(1, now + 0.7);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

            osc.connect(gain);
            gain.connect(volumeNode);
            osc.start(now);
            osc.stop(now + 0.8);
            synthOscillators.push(osc);

        } else if (type === 'digital') {
            // Tri-tone high speed pattern
            const freqs = [880, 1100, 1320];
            freqs.forEach((f, i) => {
                const osc = audioCtx.createOscillator();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(f, now + (i * 0.15));
                
                const gain = audioCtx.createGain();
                gain.gain.setValueAtTime(0, now + (i * 0.15));
                gain.gain.linearRampToValueAtTime(1, now + (i * 0.15) + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, now + (i * 0.15) + 0.14);
                
                osc.connect(gain);
                gain.connect(volumeNode);
                osc.start(now + (i * 0.15));
                osc.stop(now + (i * 0.15) + 0.15);
                synthOscillators.push(osc);
            });
        }
    };

    // Cycle intervals matching pattern lengths
    const intervalMs = type === 'chime' ? 2000 : (type === 'siren' ? 900 : 1000);
    playTick();
    synthTimer = setInterval(playTick, intervalMs);
}

function stopSynthSound() {
    if (synthTimer) {
        clearInterval(synthTimer);
        synthTimer = null;
    }
    synthOscillators.forEach(osc => {
        try {
            osc.stop();
        } catch(e) {}
    });
    synthOscillators = [];
}


// ==========================================
// 3. TAB CONTROLLER & THEMES
// ==========================================
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        
        btn.classList.add('active');
        const targetPanel = btn.getAttribute('data-tab');
        document.getElementById(targetPanel).classList.add('active');
        
        initAudio(); // Initialize audio context on first navigation
    });
});

// Theme switcher logic
document.querySelectorAll('.theme-option-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.theme-option-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const selectedTheme = btn.getAttribute('data-theme-val');
        document.body.setAttribute('data-theme', selectedTheme);
        localStorage.setItem('chrono-theme', selectedTheme);
    });
});


// ==========================================
// 4. MAIN CLOCK TICKER (High Precision)
// ==========================================
const clockSecondsRing = document.getElementById('clock-seconds-ring');

function tickClock() {
    const now = new Date();
    
    // Formatting variables
    let hrs = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, '0');
    const secs = String(now.getSeconds()).padStart(2, '0');
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    
    hrs = hrs % 12;
    hrs = hrs ? hrs : 12; // 0 should be 12
    const hrsStr = String(hrs).padStart(2, '0');
    
    // Update digital clock text
    document.getElementById('clock-time').textContent = `${hrsStr}:${mins}:${secs}`;
    document.getElementById('clock-ampm').textContent = ampm;
    
    // Date string formatting (Localized)
    const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
    const locale = currentLang === 'ko' ? 'ko-KR' : 'en-US';
    document.getElementById('clock-date').textContent = now.toLocaleDateString(locale, options);
    
    // Smooth SVG Seconds progress bar
    const ms = now.getMilliseconds();
    const progressSeconds = now.getSeconds() + (ms / 1000);
    // stroke-dasharray is 754 (2 * PI * r)
    const offset = 754 - (754 * progressSeconds / 60);
    clockSecondsRing.style.strokeDashoffset = offset;

    // Check active alarms every second
    if (ms < 50) { // trigger once around the zero millisecond boundary
        checkAlarms(now);
    }
    
    requestAnimationFrame(tickClock);
}


// ==========================================
// 5. ALARM SYSTEM LOGIC & CRUD
// ==========================================
let alarms = [];
let ringingAlarm = null;

// Day abbreviation helper
const dayKeys = ['day-sun', 'day-mon', 'day-tue', 'day-wed', 'day-thu', 'day-fri', 'day-sat'];

// Initial load from storage
function loadAlarms() {
    const stored = localStorage.getItem('chrono-alarms');
    if (stored) {
        alarms = JSON.parse(stored);
    } else {
        // Sample Alarm: 08:30 on Weekdays
        alarms = [
            { id: 'sample-1', hour: 8, minute: 30, days: [1, 2, 3, 4, 5], label: '기상 알람 / Wakeup', sound: 'chime', active: true }
        ];
        saveAlarms();
    }
    renderAlarms();
    updateNextAlarmInfo();
}

function saveAlarms() {
    localStorage.setItem('chrono-alarms', JSON.stringify(alarms));
}

// Render list dynamically
function renderAlarms() {
    const container = document.getElementById('alarm-list');
    container.innerHTML = '';
    
    if (alarms.length === 0) {
        container.innerHTML = `
            <div class="empty-alarm-state">
                <i class="fa-solid fa-bell-slash"></i>
                <span>${translate('empty-alarms')}</span>
            </div>`;
        return;
    }

    // Sort alarms by hour and minute
    const sorted = [...alarms].sort((a, b) => {
        if (a.hour !== b.hour) return a.hour - b.hour;
        return a.minute - b.minute;
    });

    sorted.forEach(alarm => {
        const card = document.createElement('div');
        card.className = `alarm-card ${alarm.active ? '' : 'inactive'}`;
        
        // Format AM/PM display
        const displayHr = alarm.hour % 12 || 12;
        const displayAmPm = alarm.hour >= 12 ? 'PM' : 'AM';
        const displayMin = String(alarm.minute).padStart(2, '0');
        
        // Resolve repeat day badges
        let dayLabels = '';
        if (alarm.days.length === 7) {
            dayLabels = translate('day-everyday');
        } else if (alarm.days.length === 5 && !alarm.days.includes(0) && !alarm.days.includes(6)) {
            dayLabels = translate('day-weekdays');
        } else if (alarm.days.length === 2 && alarm.days.includes(0) && alarm.days.includes(6)) {
            dayLabels = translate('day-weekends');
        } else if (alarm.days.length === 0) {
            dayLabels = translate('day-once');
        } else {
            dayLabels = alarm.days.map(d => translate(dayKeys[d])).join(', ');
        }

        const alarmLabelText = alarm.label || translate('default-alarm-name');

        card.innerHTML = `
            <div class="alarm-card-left">
                <div class="alarm-card-time">${String(displayHr).padStart(2, '0')}:${displayMin} <span style="font-size: 14px; color: var(--accent-color); font-weight:700;">${displayAmPm}</span></div>
                <div class="alarm-card-details">
                    <span class="alarm-card-days">${dayLabels}</span>
                    <span class="alarm-card-label">${escapeHtml(alarmLabelText)}</span>
                </div>
            </div>
            <div class="alarm-card-right">
                <label class="switch">
                    <input type="checkbox" class="alarm-toggle-input" data-id="${alarm.id}" ${alarm.active ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
                <button class="delete-alarm-btn" data-id="${alarm.id}">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        `;

        // Switch toggle action
        card.querySelector('.alarm-toggle-input').addEventListener('change', (e) => {
            toggleAlarm(alarm.id, e.target.checked);
        });

        // Delete action
        card.querySelector('.delete-alarm-btn').addEventListener('click', () => {
            deleteAlarm(alarm.id);
        });

        container.appendChild(card);
    });
}

// Toggle active status
function toggleAlarm(id, active) {
    const alarm = alarms.find(a => a.id === id);
    if (alarm) {
        alarm.active = active;
        saveAlarms();
        renderAlarms();
        updateNextAlarmInfo();
    }
}

// Delete alarm
function deleteAlarm(id) {
    alarms = alarms.filter(a => a.id !== id);
    saveAlarms();
    renderAlarms();
    updateNextAlarmInfo();
}

// Add alarm handler
document.getElementById('add-alarm-btn').addEventListener('click', () => {
    const hrVal = parseInt(document.getElementById('form-hour').value);
    const minVal = parseInt(document.getElementById('form-minute').value);
    const labelVal = document.getElementById('form-label').value.trim();
    const soundVal = document.getElementById('form-sound').value;
    
    if (isNaN(hrVal) || hrVal < 0 || hrVal > 23 || isNaN(minVal) || minVal < 0 || minVal > 59) {
        alert(currentLang === 'ko' ? '올바른 시간을 입력해 주세요 (0-23시, 0-59분).' : 'Please enter valid hours (0-23) and minutes (0-59).');
        return;
    }

    // Collect repeat days
    const selectedDays = [];
    document.querySelectorAll('.day-checkbox').forEach(box => {
        if (box.checked) selectedDays.push(parseInt(box.value));
    });

    const newAlarm = {
        id: 'alarm-' + Date.now(),
        hour: hrVal,
        minute: minVal,
        days: selectedDays,
        label: labelVal,
        sound: soundVal,
        active: true
    };

    alarms.push(newAlarm);
    saveAlarms();
    renderAlarms();
    updateNextAlarmInfo();

    // Reset Form inputs
    document.getElementById('form-hour').value = '';
    document.getElementById('form-minute').value = '';
    document.getElementById('form-label').value = '';
    document.querySelectorAll('.day-checkbox').forEach(box => box.checked = false);
});

// Calculate closest alarm trigger and update countdown panel
function updateNextAlarmInfo() {
    const nextTimeSpan = document.getElementById('next-alarm-time');
    const countdownSpan = document.getElementById('next-alarm-countdown');
    
    const activeAlarms = alarms.filter(a => a.active);
    if (activeAlarms.length === 0) {
        nextTimeSpan.textContent = "- - : - -";
        countdownSpan.textContent = translate('no-active-alarms');
        return;
    }

    const now = new Date();
    let minTimeDiff = Infinity;
    let nextAlarm = null;

    activeAlarms.forEach(alarm => {
        const diff = getMsToNextAlarm(alarm, now);
        if (diff < minTimeDiff) {
            minTimeDiff = diff;
            nextAlarm = alarm;
        }
    });

    if (nextAlarm) {
        const ampmStr = nextAlarm.hour >= 12 ? 'PM' : 'AM';
        const displayHr = nextAlarm.hour % 12 || 12;
        const displayMin = String(nextAlarm.minute).padStart(2, '0');
        nextTimeSpan.textContent = `${String(displayHr).padStart(2, '0')}:${displayMin} ${ampmStr}`;
        
        // Format countdown string
        const totalMinutes = Math.ceil(minTimeDiff / 60000);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        
        if (hours === 0 && minutes === 0) {
            countdownSpan.textContent = translate('remaining-soon');
        } else {
            countdownSpan.textContent = translate('remaining-format', { hour: hours, minute: minutes });
        }
    }
}

// Helper to find how many milliseconds until the next occurrence of an alarm
function getMsToNextAlarm(alarm, now) {
    const currentDay = now.getDay();
    const targetTime = new Date(now);
    targetTime.setHours(alarm.hour, alarm.minute, 0, 0);

    // If repeat is empty (one-off alarm)
    if (alarm.days.length === 0) {
        if (targetTime <= now) {
            targetTime.setDate(targetTime.getDate() + 1); // trigger tomorrow
        }
        return targetTime.getTime() - now.getTime();
    }

    // Repeated alarm - check days ahead
    let daysAhead = 0;
    while (daysAhead < 8) {
        const checkDay = (currentDay + daysAhead) % 7;
        if (alarm.days.includes(checkDay)) {
            const checkTime = new Date(now);
            checkTime.setDate(checkTime.getDate() + daysAhead);
            checkTime.setHours(alarm.hour, alarm.minute, 0, 0);
            
            if (checkTime > now) {
                return checkTime.getTime() - now.getTime();
            }
        }
        daysAhead++;
    }
    return Infinity;
}

// Alarm verification hook called on the second boundary
function checkAlarms(now) {
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const currentDay = now.getDay();
    
    alarms.forEach(alarm => {
        if (!alarm.active) return;
        
        // Check time matching
        if (alarm.hour === currentHour && alarm.minute === currentMin) {
            // Check day matching
            if (alarm.days.length === 0 || alarm.days.includes(currentDay)) {
                // Prevent duplicate triggering in same minute
                if (ringingAlarm && ringingAlarm.id === alarm.id) return;
                triggerAlarm(alarm);
            }
        }
    });
}

// Trigger overlay modal
function triggerAlarm(alarmOrTimer, isTimer = false) {
    ringingAlarm = alarmOrTimer;
    
    const overlay = document.getElementById('trigger-overlay');
    const timeDisplay = document.getElementById('trigger-time');
    const labelDisplay = document.getElementById('trigger-label');
    const snoozeBtn = document.getElementById('trigger-snooze-btn');

    if (isTimer) {
        timeDisplay.textContent = "00:00";
        labelDisplay.textContent = translate('active-timer-label');
        snoozeBtn.style.display = 'none'; // No snooze for timers
    } else {
        const displayHr = alarmOrTimer.hour % 12 || 12;
        const displayAmPm = alarmOrTimer.hour >= 12 ? 'PM' : 'AM';
        const displayMin = String(alarmOrTimer.minute).padStart(2, '0');
        
        timeDisplay.textContent = `${String(displayHr).padStart(2, '0')}:${displayMin} ${displayAmPm}`;
        labelDisplay.textContent = alarmOrTimer.label || translate('default-alarm-name');
        snoozeBtn.style.display = 'block';

        // Auto disable if it is a 1-time alarm
        if (alarmOrTimer.days.length === 0) {
            alarmOrTimer.active = false;
            saveAlarms();
            renderAlarms();
            updateNextAlarmInfo();
        }
    }

    // Play synthesized sound
    const soundType = isTimer ? 'digital' : (alarmOrTimer.sound || 'classic');
    startSynthSound(soundType);
    overlay.classList.add('active');

    // Trigger Notification
    triggerNotification(isTimer ? translate('active-timer-label') : (alarmOrTimer.label || translate('default-alarm-name')));
}

// Snooze functionality
document.getElementById('trigger-snooze-btn').addEventListener('click', () => {
    if (!ringingAlarm) return;
    
    // Dismiss active alarm overlay
    dismissRinging();

    // Schedule a snooze alarm 5 minutes from now
    const now = new Date();
    const snoozeTime = new Date(now.getTime() + 5 * 60000);
    
    const snoozedAlarm = {
        id: 'snooze-' + Date.now(),
        hour: snoozeTime.getHours(),
        minute: snoozeTime.getMinutes(),
        days: [], // Trigger once
        label: `${ringingAlarm.label || translate('default-alarm-name')} (Snooze)`,
        sound: ringingAlarm.sound,
        active: true
    };
    
    alarms.push(snoozedAlarm);
    saveAlarms();
    renderAlarms();
    updateNextAlarmInfo();
});

// Dismiss functionality
document.getElementById('trigger-dismiss-btn').addEventListener('click', () => {
    dismissRinging();
});

function dismissRinging() {
    stopSynthSound();
    document.getElementById('trigger-overlay').classList.remove('active');
    ringingAlarm = null;
    updateNextAlarmInfo();
}


// ==========================================
// 6. TIMER LOGIC
// ==========================================
let timerInterval = null;
let timerDuration = 0; // total duration set in seconds
let timerTimeLeft = 0; // seconds left
let timerIsRunning = false;

const timerRunDisplay = document.getElementById('timer-run-display');
const timerSetupSelector = document.getElementById('timer-setup-selector');
const timerStartBtn = document.getElementById('timer-start-btn');
const timerResetBtn = document.getElementById('timer-reset-btn');
const timerRingProgress = document.getElementById('timer-seconds-ring');

function initTimerSetupUI() {
    timerRunDisplay.style.display = 'none';
    timerSetupSelector.style.display = 'flex';
    timerRingProgress.style.strokeDashoffset = 754;
    timerStartBtn.classList.remove('pause');
    timerStartBtn.classList.add('start');
    timerStartBtn.querySelector('span').setAttribute('data-key', 'btn-start');
    timerStartBtn.querySelector('i').className = 'fa-solid fa-play';
    applyLanguage(currentLang);
}

function updateTimerDisplay() {
    const h = Math.floor(timerTimeLeft / 3600);
    const m = Math.floor((timerTimeLeft % 3600) / 60);
    const s = timerTimeLeft % 60;
    
    timerRunDisplay.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    
    // Progress bar calculations
    if (timerDuration > 0) {
        const offset = 754 - (754 * timerTimeLeft / timerDuration);
        timerRingProgress.style.strokeDashoffset = offset;
    }
}

// Preset button handlers
document.querySelectorAll('#timer-presets .preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const seconds = parseInt(btn.getAttribute('data-sec'));
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        
        document.getElementById('timer-hour-input').value = String(h).padStart(2, '0');
        document.getElementById('timer-minute-input').value = String(m).padStart(2, '0');
        document.getElementById('timer-second-input').value = String(s).padStart(2, '0');
    });
});

timerStartBtn.addEventListener('click', () => {
    initAudio();
    if (timerIsRunning) {
        // Pause timer
        clearInterval(timerInterval);
        timerIsRunning = false;
        timerStartBtn.classList.remove('pause');
        timerStartBtn.classList.add('start');
        timerStartBtn.querySelector('span').setAttribute('data-key', 'btn-start');
        timerStartBtn.querySelector('i').className = 'fa-solid fa-play';
        applyLanguage(currentLang);
    } else {
        // Start timer
        if (timerTimeLeft === 0) {
            const h = parseInt(document.getElementById('timer-hour-input').value) || 0;
            const m = parseInt(document.getElementById('timer-minute-input').value) || 0;
            const s = parseInt(document.getElementById('timer-second-input').value) || 0;
            
            timerDuration = (h * 3600) + (m * 60) + s;
            timerTimeLeft = timerDuration;
            
            if (timerDuration <= 0) return;
        }

        timerSetupSelector.style.display = 'none';
        timerRunDisplay.style.display = 'block';
        updateTimerDisplay();

        timerIsRunning = true;
        timerStartBtn.classList.remove('start');
        timerStartBtn.classList.add('pause');
        timerStartBtn.querySelector('span').setAttribute('data-key', 'btn-pause');
        timerStartBtn.querySelector('i').className = 'fa-solid fa-pause';
        applyLanguage(currentLang);

        timerInterval = setInterval(() => {
            timerTimeLeft--;
            updateTimerDisplay();
            
            if (timerTimeLeft <= 0) {
                clearInterval(timerInterval);
                timerIsRunning = false;
                timerTimeLeft = 0;
                initTimerSetupUI();
                triggerAlarm(null, true); // Play alarm
            }
        }, 1000);
    }
});

timerResetBtn.addEventListener('click', () => {
    clearInterval(timerInterval);
    timerIsRunning = false;
    timerDuration = 0;
    timerTimeLeft = 0;
    initTimerSetupUI();
});


// ==========================================
// 7. STOPWATCH LOGIC
// ==========================================
let swIsRunning = false;
let swStartTime = 0;
let swElapsedTime = 0;
let swInterval = null;
let swLaps = [];

const swDisplay = document.getElementById('stopwatch-display');
const swStartBtn = document.getElementById('stopwatch-start-btn');
const swLapBtn = document.getElementById('stopwatch-lap-btn');
const swResetBtn = document.getElementById('stopwatch-reset-btn');
const swLapList = document.getElementById('stopwatch-lap-list');

function formatStopwatchTime(ms) {
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const hundredths = Math.floor((ms % 1000) / 10);
    
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}<span>.${String(hundredths).padStart(2, '0')}</span>`;
}

function updateStopwatchDisplay() {
    swDisplay.innerHTML = formatStopwatchTime(swElapsedTime);
}

swStartBtn.addEventListener('click', () => {
    initAudio();
    if (swIsRunning) {
        // Pause stopwatch
        clearInterval(swInterval);
        swElapsedTime += Date.now() - swStartTime;
        swIsRunning = false;
        
        swStartBtn.classList.remove('pause');
        swStartBtn.classList.add('start');
        swStartBtn.querySelector('span').setAttribute('data-key', 'btn-start');
        swStartBtn.querySelector('i').className = 'fa-solid fa-play';
        swLapBtn.disabled = true;
        applyLanguage(currentLang);
    } else {
        // Start stopwatch
        swStartTime = Date.now();
        swIsRunning = true;
        
        swStartBtn.classList.remove('start');
        swStartBtn.classList.add('pause');
        swStartBtn.querySelector('span').setAttribute('data-key', 'btn-pause');
        swStartBtn.querySelector('i').className = 'fa-solid fa-pause';
        swLapBtn.disabled = false;
        applyLanguage(currentLang);

        swInterval = setInterval(() => {
            const timeDiff = Date.now() - swStartTime;
            swDisplay.innerHTML = formatStopwatchTime(swElapsedTime + timeDiff);
        }, 10);
    }
});

swLapBtn.addEventListener('click', () => {
    if (!swIsRunning) return;
    
    const currentTotalTime = swElapsedTime + (Date.now() - swStartTime);
    
    let lapTime = currentTotalTime;
    if (swLaps.length > 0) {
        lapTime = currentTotalTime - swLaps[0].totalTime;
    }

    const lapObj = {
        number: swLaps.length + 1,
        lapTime: lapTime,
        totalTime: currentTotalTime
    };

    swLaps.unshift(lapObj); // add to front
    renderLaps();
});

swResetBtn.addEventListener('click', () => {
    clearInterval(swInterval);
    swIsRunning = false;
    swElapsedTime = 0;
    swStartTime = 0;
    swLaps = [];
    swLapBtn.disabled = true;
    
    swStartBtn.classList.remove('pause');
    swStartBtn.classList.add('start');
    swStartBtn.querySelector('span').setAttribute('data-key', 'btn-start');
    swStartBtn.querySelector('i').className = 'fa-solid fa-play';
    applyLanguage(currentLang);
    
    updateStopwatchDisplay();
    swLapList.innerHTML = '';
});

function renderLaps() {
    swLapList.innerHTML = '';
    swLaps.forEach(lap => {
        const item = document.createElement('div');
        item.className = 'lap-item';
        
        const hTime = formatStopwatchTime(lap.lapTime).replace('<span>', '').replace('</span>', '');
        const hTotal = formatStopwatchTime(lap.totalTime).replace('<span>', '').replace('</span>', '');
        
        item.innerHTML = `
            <span class="lap-number">Lap ${lap.number}</span>
            <span class="lap-time">${hTime} (${hTotal})</span>
        `;
        swLapList.appendChild(item);
    });
}


// ==========================================
// 8. SETTINGS LOGIC & STATE PERSISTENCE
// ==========================================
const settingLanguage = document.getElementById('setting-language');
const settingVolume = document.getElementById('setting-volume');
const volumeValue = document.getElementById('volume-value');
const volumeIcon = document.getElementById('volume-icon');
const testAudioBtn = document.getElementById('test-audio-btn');

// Language change handler
settingLanguage.addEventListener('change', (e) => {
    const lang = e.target.value;
    applyLanguage(lang);
    localStorage.setItem('chrono-lang', lang);
});

// Volume adjustment handler
settingVolume.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    audioVolume = val / 100;
    volumeValue.textContent = `${val}%`;
    
    // Change speaker icon depending on volume level
    if (val === 0) {
        volumeIcon.className = "fa-solid fa-volume-xmark";
    } else if (val < 40) {
        volumeIcon.className = "fa-solid fa-volume-low";
    } else {
        volumeIcon.className = "fa-solid fa-volume-high";
    }
    
    localStorage.setItem('chrono-volume', val);
});

// Volume Test Ringtone Button
testAudioBtn.addEventListener('click', () => {
    initAudio();
    if (isTestingSound) {
        stopSynthSound();
        isTestingSound = false;
        testAudioBtn.querySelector('span').setAttribute('data-key', 'btn-test-sound');
        testAudioBtn.querySelector('i').className = 'fa-solid fa-music';
        applyLanguage(currentLang);
    } else {
        const testSoundVal = document.getElementById('form-sound').value;
        startSynthSound(testSoundVal);
        isTestingSound = true;
        
        testAudioBtn.querySelector('span').textContent = currentLang === 'ko' ? '벨소리 중지' : 'Stop Test';
        testAudioBtn.querySelector('i').className = 'fa-solid fa-square';
    }
});


// ==========================================
// 9. GENERAL INITIALIZATION
// ==========================================

// HTML Escape helper
function escapeHtml(str) {
    return str.replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")
              .replace(/"/g, "&quot;")
              .replace(/'/g, "&#039;");
}

// Request notification permission on startup
function requestNotificationPermission() {
    if ("Notification" in window) {
        if (Notification.permission !== "granted" && Notification.permission !== "denied") {
            Notification.requestPermission();
        }
    }
}

function triggerNotification(label) {
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification(translate('notif-title'), {
            body: translate('notif-body', { label: label }),
            icon: "https://cdn-icons-png.flaticon.com/512/1827/1827379.png"
        });
    }
}

// On startup initialization
document.addEventListener('DOMContentLoaded', () => {
    // 1. Language Loading
    const storedLang = localStorage.getItem('chrono-lang') || 'ko';
    settingLanguage.value = storedLang;
    applyLanguage(storedLang);

    // 2. Theme Loading
    const storedTheme = localStorage.getItem('chrono-theme') || 'deep-space';
    document.body.setAttribute('data-theme', storedTheme);
    document.querySelectorAll('.theme-option-btn').forEach(btn => {
        if (btn.getAttribute('data-theme-val') === storedTheme) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // 3. Volume Loading
    const storedVolume = localStorage.getItem('chrono-volume') || '80';
    settingVolume.value = storedVolume;
    audioVolume = parseInt(storedVolume) / 100;
    volumeValue.textContent = `${storedVolume}%`;
    if (parseInt(storedVolume) === 0) volumeIcon.className = "fa-solid fa-volume-xmark";
    else if (parseInt(storedVolume) < 40) volumeIcon.className = "fa-solid fa-volume-low";
    else volumeIcon.className = "fa-solid fa-volume-high";

    // 4. Load Alarms
    loadAlarms();

    // 5. Ask for notifications
    requestNotificationPermission();

    // 6. Launch Clock Ticker
    requestAnimationFrame(tickClock);
});
