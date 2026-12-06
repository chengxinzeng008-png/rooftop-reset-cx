// Rooftop Reset - Full 6-Level Themed Web Platformer with Cloud Authentication
// Features: Supabase Cloud Auth & Leaderboard Sync, Bilingual Toggle,
// Procedural BGM Synthesizer, Dynamic Moving Platforms, Themed Backgrounds,
// Ergonomic Mobile Touch Gamepad (Thumb-Slide D-Pad & Multi-Touch Jump).

// --- SUPABASE CONFIGURATION ---
const SUPABASE_CONFIG = {
    url: 'https://apecxmiwliyeukweeutk.supabase.co',
    anonKey: 'sb_publishable_Zjz16-xOEsM4kmVOESNkLw_Qg8KSozJ'
};

class CloudAuthService {
    constructor() {
        this.client = null;
        this.user = null;
        this.profile = null;
        this.bestTime = null;
        this.initClient();
    }

    initClient() {
        if (window.supabase && SUPABASE_CONFIG.url && !SUPABASE_CONFIG.url.includes('YOUR_PROJECT_ID')) {
            try {
                this.client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
                // Check existing session
                this.client.auth.getSession().then(({ data: { session } }) => {
                    if (session?.user) {
                        this.user = session.user;
                        this.fetchProfile();
                    }
                });
            } catch (e) {
                console.warn('Supabase client init failed:', e);
            }
        }
    }

    async register(email, password) {
        if (!this.client) {
            return { error: { message: '请先在 game.js 中填入有效的 Supabase URL 和 Key！' } };
        }
        const { data, error } = await this.client.auth.signUp({ email, password });
        if (data?.user) {
            this.user = data.user;
            await this.fetchProfile();
        }
        return { data, error };
    }

    async login(email, password) {
        if (!this.client) {
            return { error: { message: '请先在 game.js 中填入有效的 Supabase URL 和 Key！' } };
        }
        const { data, error } = await this.client.auth.signInWithPassword({ email, password });
        if (data?.user) {
            this.user = data.user;
            await this.fetchProfile();
        }
        return { data, error };
    }

    async logout() {
        if (!this.client) {
            this.user = null;
            this.profile = null;
            this.bestTime = null;
            return;
        }
        await this.client.auth.signOut();
        this.user = null;
        this.profile = null;
        this.bestTime = null;
    }

    async fetchProfile() {
        if (!this.client || !this.user) return null;
        try {
            const { data } = await this.client
                .from('profiles')
                .select('*')
                .eq('id', this.user.id)
                .single();
            if (data) {
                this.profile = data;
            }
            const username = this.user.email.split('@')[0];
            const { data: lbData } = await this.client
                .from('leaderboard')
                .select('total_time, level_reached')
                .eq('username', username)
                .order('level_reached', { ascending: false })
                .order('total_time', { ascending: true })
                .limit(1);
            if (lbData && lbData.length > 0) {
                this.bestTime = lbData[0].total_time;
            }
            return data;
        } catch (e) {
            return null;
        }
    }

    async syncProgress(currentLevel, totalTime, resetCount) {
        if (!this.client || !this.user) return false;
        try {
            const bestLvl = Math.max(currentLevel, this.profile?.best_level || 1);
            // Update profile
            await this.client
                .from('profiles')
                .upsert({
                    id: this.user.id,
                    username: this.user.email.split('@')[0],
                    best_level: bestLvl,
                    min_resets: resetCount
                });

            // Post to leaderboard if reached a high level
            await this.client
                .from('leaderboard')
                .insert([
                    {
                        username: this.user.email.split('@')[0],
                        level_reached: currentLevel,
                        total_time: totalTime,
                        reset_count: resetCount
                    }
                ]);
            await this.fetchProfile();
            return true;
        } catch (e) {
            console.error('Cloud sync error:', e);
            return false;
        }
    }

    async fetchLeaderboard() {
        if (!this.client) return [];
        try {
            const { data, error } = await this.client
                .from('leaderboard')
                .select('*')
                .order('level_reached', { ascending: false })
                .order('total_time', { ascending: true })
                .limit(10);
            if (error) throw error;
            return data || [];
        } catch (e) {
            console.error('Fetch leaderboard error:', e);
            return [];
        }
    }
}

const I18N = {
    zh: {
        title: "ROOFTOP RESET",
        tagline: "“从昏暗地下室一路攀登至城市天台，按下那个最终的重置按钮！”",
        btnLang: "EN / 中文",
        btnMusicOn: "🎵 音乐: 开",
        btnMusicOff: "🔇 音乐: 关",
        footerMove: "A / D 或 方向键 ← → 移动",
        footerJump: "W / 空格 / 方向键 ↑ 跳跃",
        footerShortcuts: "M 键开关音乐 | L 键切换中英文",
        touchHintMove: "左右滑动拇指连贯转向",
        touchLabelJump: "跳 跃",
        levels: [
            { name: "地下暗室", subtitle: "锅炉房与液压升降机", difficulty: "普通" },
            { name: "废弃地铁", subtitle: "隧道检修车与毒雾积水", difficulty: "普通" },
            { name: "摩天大楼", subtitle: "42层全景玻璃观光梯", difficulty: "困难" },
            { name: "顶层温室", subtitle: "奢华悬浮木质花架", difficulty: "困难" },
            { name: "高空脚手架", subtitle: "千米高空悬吊施工吊篮", difficulty: "噩梦" },
            { name: "终极天台", subtitle: "霓虹夜空与最终重置台", difficulty: "决战" }
        ],
        hudResets: "重置次数",
        hudTime: "耗时",
        hudControls: "移动: A/D或方向键 | 跳跃: W/空格/↑ | M: 音乐 | L: 语言",
        victoryTitle: "⚡ 楼顶重置 挑战成功！⚡",
        victoryDesc1: "你成功从阴暗幽闭的地下室一路攀登至摩天楼顶。",
        victoryDesc2: "终极重置按钮已被按下，世界迎来了重启。",
        victoryTime: "总攀爬用时",
        victoryResets: "总重置(阵亡)次数",
        victoryPrompt: "按 [空格] 或 点击画面 重新开启轮回"
    },
    en: {
        title: "ROOFTOP RESET",
        tagline: '"Climb from the dark basement to the city rooftop, and hit that final reset button!"',
        btnLang: "中文 / EN",
        btnMusicOn: "🎵 BGM: ON",
        btnMusicOff: "🔇 BGM: OFF",
        footerMove: "A / D or Arrows ← →: Move",
        footerJump: "W / Space / Arrow ↑: Jump",
        footerShortcuts: "M: Toggle Music | L: Switch Language",
        touchHintMove: "Slide thumb to switch direction",
        touchLabelJump: "JUMP",
        levels: [
            { name: "Basement", subtitle: "Boiler Room & Hydraulic Lift", difficulty: "Normal" },
            { name: "Subway Tunnel", subtitle: "Abandoned Subway & Patrol Car", difficulty: "Normal" },
            { name: "Modern Office", subtitle: "Skyscraper Panoramic Glass Elevator", difficulty: "Hard" },
            { name: "Penthouse Garden", subtitle: "Luxury Greenhouse Floating Planters", difficulty: "Hard" },
            { name: "Scaffolding", subtitle: "Suspended Construction Gondolas", difficulty: "Nightmare" },
            { name: "The Rooftop", subtitle: "Neon Sky Platforms & Ultimate Reset", difficulty: "Climax" }
        ],
        hudResets: "RESETS",
        hudTime: "TIME",
        hudControls: "Move: A/D or Arrows | Jump: W/Space/↑ | M: Music | L: Lang",
        victoryTitle: "⚡ ROOFTOP RESET COMPLETE! ⚡",
        victoryDesc1: "You climbed from the dark basement all the way to the roof.",
        victoryDesc2: "The ultimate reset button was pressed. The cycle restarts.",
        victoryTime: "TOTAL TIME",
        victoryResets: "TOTAL RESETS (DEATHS)",
        victoryPrompt: "PRESS [SPACE] OR TAP SCREEN TO PLAY AGAIN"
    }
};

class AudioEngine {
    constructor() {
        this.ctx = null;
        this.bgmGain = null;
        this.sfxGain = null;
        this.isMuted = false;
        this.unlocked = false;
        this.currentLevel = -1;
        this.timerId = null;
        this.step = 0;
        this.tempo = 100;
    }

    init() {
        // 1. Force iOS Safari (iOS 17+) to use 'playback' audio session so Web Audio plays even if the iPhone mute switch is ON
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
            try {
                navigator.audioSession.type = 'playback';
            } catch (e) {}
        }

        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
                
                this.bgmGain = this.ctx.createGain();
                this.bgmGain.gain.setValueAtTime(0.18, this.ctx.currentTime);
                this.bgmGain.connect(this.ctx.destination);

                this.sfxGain = this.ctx.createGain();
                this.sfxGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
                this.sfxGain.connect(this.ctx.destination);

                // Auto-recover if iOS interrupts audio (e.g. control center, notification, tab switch)
                this.ctx.onstatechange = () => {
                    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') && !this.isMuted) {
                        this.ctx.resume().catch(() => {});
                    }
                };
            }
        }

        if (this.ctx) {
            // Handle both standard 'suspended' and iOS Safari specific 'interrupted' state
            if (this.ctx.state !== 'running') {
                this.ctx.resume().catch(() => {});
            }

            // 2. iOS Safari Web Audio hardware unlock: play a 1-sample silent buffer + HTML5 Audio media channel unlocker
            if (!this.unlocked) {
                try {
                    const buffer = this.ctx.createBuffer(1, 1, 22050);
                    const source = this.ctx.createBufferSource();
                    source.buffer = buffer;
                    source.connect(this.ctx.destination);
                    if (source.start) {
                        source.start(0);
                    } else if (source.noteOn) {
                        source.noteOn(0);
                    }

                    // Play a tiny silent WAV via HTML5 <audio> to switch iOS AVAudioSession from Ambient (muted by physical switch) to Playback
                    if (!this.iosMediaUnlocker) {
                        this.iosMediaUnlocker = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA');
                        this.iosMediaUnlocker.setAttribute('playsinline', '');
                    }
                    this.iosMediaUnlocker.play().catch(() => {});

                    if (this.ctx.state === 'running') {
                        this.unlocked = true;
                    }
                } catch (e) {}
            }
        }
    }

    toggleMute() {
        this.init();
        this.isMuted = !this.isMuted;
        if (this.bgmGain && this.ctx) {
            const target = this.isMuted ? 0 : 0.18;
            this.bgmGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.1);
        }
        return !this.isMuted;
    }

    // Sound FX Synthesizer
    playJump() {
        if (!this.ctx || this.isMuted) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.sfxGain);
            
            osc.type = 'square';
            const now = this.ctx.currentTime;
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(390, now + 0.12);
            
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.linearRampToValueAtTime(0.001, now + 0.12);
            
            osc.start(now);
            osc.stop(now + 0.12);
        } catch (e) {}
    }

    playHazard() {
        if (!this.ctx || this.isMuted) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.sfxGain);
            
            osc.type = 'sawtooth';
            const now = this.ctx.currentTime;
            osc.frequency.setValueAtTime(240, now);
            osc.frequency.linearRampToValueAtTime(50, now + 0.22);
            
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.linearRampToValueAtTime(0.001, now + 0.22);
            
            osc.start(now);
            osc.stop(now + 0.22);
        } catch (e) {}
    }

    playLevelClear() {
        if (!this.ctx || this.isMuted) return;
        try {
            const notes = [330, 440, 554, 659];
            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.connect(gain);
                gain.connect(this.sfxGain);
                
                osc.type = 'triangle';
                const now = this.ctx.currentTime + idx * 0.08;
                osc.frequency.setValueAtTime(freq, now);
                
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.linearRampToValueAtTime(0.001, now + 0.18);
                
                osc.start(now);
                osc.stop(now + 0.18);
            });
        } catch (e) {}
    }

    playResetVictory() {
        if (!this.ctx || this.isMuted) return;
        try {
            const chords = [523.25, 659.25, 783.99, 1046.50];
            chords.forEach(freq => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.connect(gain);
                gain.connect(this.sfxGain);
                
                osc.type = 'sine';
                const now = this.ctx.currentTime;
                osc.frequency.setValueAtTime(freq, now);
                
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
                
                osc.start(now);
                osc.stop(now + 1.2);
            });
        } catch (e) {}
    }

    // Dynamic Procedural Background Music Synthesizer
    startBGM(levelIndex) {
        this.init();
        this.currentLevel = levelIndex;
        this.step = 0;

        if (this.timerId) {
            clearInterval(this.timerId);
            this.timerId = null;
        }

        // Tempos matched to level theme & tension
        const tempos = [85, 105, 118, 92, 136, 126];
        this.tempo = tempos[levelIndex] || 110;
        const intervalMs = (60 / this.tempo) * 1000 / 4; // 16th note tick

        this.timerId = setInterval(() => {
            this.playNextTick();
        }, intervalMs);
    }

    playNextTick() {
        if (!this.ctx || this.isMuted || this.ctx.state !== 'running') {
            this.step++;
            return;
        }

        const now = this.ctx.currentTime;
        const s = this.step % 32;

        switch (this.currentLevel) {
            case 0: // Basement - Deep Industrial Drone & Metallic Valve Click
                if (s % 8 === 0) {
                    const bassNotes = [55, 55, 49, 41]; // A1, A1, G1, E1
                    const note = bassNotes[Math.floor(s / 8)];
                    this.synthTone(note, 'sawtooth', 0.18, 0.45, now, 180);
                }
                if (s % 8 === 4) {
                    this.synthClick(now);
                }
                break;

            case 1: // Subway Tunnel - Gritty Minor 7th Driving Synth Bass
                if (s % 4 === 0 || s % 8 === 6) {
                    const subwayBass = [110, 130.8, 146.8, 164.8]; // A2, C3, D3, E3
                    const note = subwayBass[Math.floor((s / 4)) % 4];
                    this.synthTone(note, 'square', 0.14, 0.18, now, 450);
                }
                if (s % 4 === 2) {
                    this.synthNoiseHihat(now);
                }
                break;

            case 2: // Modern Office - Sleek Lo-Fi Cyberpunk Arpeggio (Fmaj7 - Am)
                if (s % 2 === 0) {
                    const officeArp = [
                        261.6, 329.6, 392.0, 523.2, 392.0, 329.6,
                        220.0, 261.6, 329.6, 440.0, 329.6, 261.6,
                        293.6, 349.2, 440.0, 587.3
                    ];
                    const note = officeArp[(s / 2) % officeArp.length];
                    this.synthTone(note, 'triangle', 0.1, 0.14, now, 800);
                }
                if (s % 8 === 0) {
                    this.synthTone(87.3, 'sine', 0.16, 0.35, now); // F2
                }
                break;

            case 3: // Penthouse Garden - Serene Pentatonic Greenhouse Vibes
                if (s % 4 === 0) {
                    const gardenNotes = [329.6, 392.0, 440.0, 523.2, 587.3, 659.2];
                    const note = gardenNotes[(s / 4) % gardenNotes.length];
                    this.synthTone(note, 'sine', 0.12, 0.4, now);
                }
                if (s % 16 === 0) {
                    this.synthTone(130.8, 'triangle', 0.14, 0.7, now); // C3 deep chord
                    this.synthTone(196.0, 'sine', 0.1, 0.7, now); // G3
                }
                break;

            case 4: // Scaffolding (Nightmare) - High-Adrenaline Tense Clockwork Rush
                // Rapid 16th bass
                const scaffoldBass = [82.4, 82.4, 110, 82.4, 98, 82.4, 123.5, 98];
                const note = scaffoldBass[s % scaffoldBass.length];
                this.synthTone(note, 'sawtooth', 0.13, 0.11, now, 320);

                // High tension beep
                if (s % 8 === 0 || s % 8 === 3) {
                    this.synthTone(659.25, 'square', 0.08, 0.08, now, 1200);
                }
                this.synthNoiseHihat(now, 0.03);
                break;

            case 5: // The Rooftop (Climax) - Epic Cyberpunk Synthwave Anthem
                // Driving 8th synth bass
                if (s % 2 === 0) {
                    const rootBass = [65.4, 65.4, 87.3, 87.3, 98.0, 98.0, 110.0, 98.0];
                    const note = rootBass[Math.floor(s / 4) % rootBass.length];
                    this.synthTone(note, 'sawtooth', 0.15, 0.16, now, 500);
                }
                // Lead soaring melody
                if (s % 4 === 0) {
                    const anthemLead = [523.2, 587.3, 659.2, 783.9, 880.0, 783.9, 659.2, 1046.5];
                    const lead = anthemLead[Math.floor(s / 4) % anthemLead.length];
                    this.synthTone(lead, 'triangle', 0.13, 0.28, now);
                }
                if (s % 4 === 2) {
                    this.synthNoiseHihat(now, 0.06);
                }
                break;
        }

        this.step++;
    }

    synthTone(freq, type, volume, duration, time, filterFreq = 0) {
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, time);

            if (filterFreq > 0) {
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(filterFreq, time);
                osc.connect(filter);
                filter.connect(gain);
            } else {
                osc.connect(gain);
            }

            gain.connect(this.bgmGain);

            gain.gain.setValueAtTime(volume, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

            osc.start(time);
            osc.stop(time + duration);
        } catch (e) {}
    }

    synthClick(time) {
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(900, time);
            osc.frequency.exponentialRampToValueAtTime(100, time + 0.04);
            osc.connect(gain);
            gain.connect(this.bgmGain);

            gain.gain.setValueAtTime(0.06, time);
            gain.gain.linearRampToValueAtTime(0.001, time + 0.04);
            osc.start(time);
            osc.stop(time + 0.04);
        } catch (e) {}
    }

    synthNoiseHihat(time, volume = 0.05) {
        try {
            const bufferSize = this.ctx.sampleRate * 0.04;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 7000;

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(volume, time);
            gain.gain.linearRampToValueAtTime(0.001, time + 0.04);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.bgmGain);

            noise.start(time);
        } catch (e) {}
    }
}

class ParticleSystem {
    constructor(canvasWidth, canvasHeight) {
        this.w = canvasWidth;
        this.h = canvasHeight;
        this.particles = [];
        this.initParticles(0);
    }

    initParticles(levelIndex) {
        this.particles = [];
        const count = 35;
        for (let i = 0; i < count; i++) {
            this.particles.push(this.createParticle(levelIndex, true));
        }
    }

    createParticle(levelIndex, randomY = false) {
        const y = randomY ? Math.random() * this.h : (levelIndex === 1 ? -10 : this.h + 10);
        const x = Math.random() * this.w;
        let vx = (Math.random() - 0.5) * 0.5;
        let vy = -Math.random() * 0.8 - 0.3;
        let size = Math.random() * 2.5 + 1;
        let color = 'rgba(255, 255, 255, 0.4)';

        switch (levelIndex) {
            case 0:
                color = `rgba(220, 200, 180, ${Math.random() * 0.35 + 0.1})`;
                size = Math.random() * 4 + 2;
                vy = -Math.random() * 0.7 - 0.2;
                break;
            case 1:
                color = `rgba(100, 240, 220, ${Math.random() * 0.5 + 0.2})`;
                size = Math.random() * 2 + 1;
                vy = Math.random() * 3 + 1.5;
                vx = 0;
                break;
            case 2:
                color = `rgba(200, 230, 255, ${Math.random() * 0.25 + 0.1})`;
                size = Math.random() * 2 + 1;
                vy = -Math.random() * 0.4 - 0.1;
                break;
            case 3:
                color = `rgba(255, 215, 120, ${Math.random() * 0.45 + 0.2})`;
                size = Math.random() * 3 + 1.5;
                vx = Math.sin(Math.random() * Math.PI) * 0.8;
                vy = -Math.random() * 0.5 - 0.2;
                break;
            case 4:
                color = `rgba(255, 255, 255, ${Math.random() * 0.4 + 0.2})`;
                size = Math.random() * 8 + 3;
                vx = Math.random() * 4 + 3;
                vy = Math.random() * 0.4 - 0.2;
                break;
            case 5:
                color = Math.random() > 0.5 ? 'rgba(255, 105, 180, 0.6)' : 'rgba(100, 220, 255, 0.6)';
                size = Math.random() * 2.5 + 1;
                vy = -Math.random() * 0.9 - 0.3;
                break;
        }

        return { x, y, vx, vy, size, color, levelIndex };
    }

    update(levelIndex) {
        this.particles.forEach((p, idx) => {
            p.x += p.vx;
            p.y += p.vy;

            if (levelIndex === 1) {
                if (p.y > this.h + 10) this.particles[idx] = this.createParticle(levelIndex, false);
            } else if (levelIndex === 4) {
                if (p.x > this.w + 20) {
                    this.particles[idx] = this.createParticle(levelIndex, false);
                    this.particles[idx].x = -15;
                    this.particles[idx].y = Math.random() * this.h;
                }
            } else {
                if (p.y < -10) this.particles[idx] = this.createParticle(levelIndex, false);
                if (p.x < -10) p.x = this.w + 10;
                if (p.x > this.w + 10) p.x = -10;
            }
        });
    }

    draw(ctx, levelIndex) {
        this.particles.forEach(p => {
            ctx.fillStyle = p.color;
            if (levelIndex === 4) {
                ctx.fillRect(p.x, p.y, p.size, 1.5);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }
}

class Entity {
    constructor(x, y, width, height, color, style = 'solid') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        this.style = style;
        this.isMoving = false;
        this.dx = 0;
        this.dy = 0;
    }

    update() {}

    draw(ctx) {
        if (this.style === 'steel-girder') {
            ctx.fillStyle = '#2d2d30';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.strokeStyle = '#e6af2e';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
            
            ctx.save();
            ctx.beginPath();
            ctx.rect(this.x, this.y, this.width, this.height);
            ctx.clip();
            ctx.fillStyle = '#e6af2e';
            const stripeWidth = 12;
            for (let sx = this.x - this.height; sx < this.x + this.width; sx += stripeWidth * 2) {
                ctx.beginPath();
                ctx.moveTo(sx, this.y + this.height);
                ctx.lineTo(sx + stripeWidth, this.y + this.height);
                ctx.lineTo(sx + stripeWidth + this.height, this.y);
                ctx.lineTo(sx + this.height, this.y);
                ctx.fill();
            }
            ctx.restore();
            return;
        }

        if (this.style === 'glass') {
            ctx.fillStyle = 'rgba(120, 200, 255, 0.35)';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.strokeStyle = 'rgba(200, 240, 255, 0.8)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.x, this.y, this.width, 2);
            return;
        }

        if (this.style === 'mahogany') {
            ctx.fillStyle = '#5c3a21';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#3e2413';
            ctx.fillRect(this.x, this.y + this.height - 3, this.width, 3);
            ctx.fillStyle = '#835432';
            ctx.fillRect(this.x, this.y, this.width, 2);
            return;
        }

        if (this.style === 'subway-tile') {
            ctx.fillStyle = '#2f3b35';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.strokeStyle = '#4e6b5c';
            ctx.lineWidth = 1;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#ffd152';
            ctx.fillRect(this.x, this.y, this.width, 3);
            return;
        }

        if (this.style === 'rooftop-ledge') {
            ctx.fillStyle = '#262938';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#ff2a6d';
            ctx.fillRect(this.x, this.y, this.width, 3);
            return;
        }

        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(this.x, this.y, this.width, 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(this.x, this.y + this.height - 2, this.width, 2);
    }
}

class MovingPlatform extends Entity {
    constructor(x, y, width, height, color, style = 'solid', moveConfig = {}) {
        super(x, y, width, height, color, style);
        this.isMoving = true;
        this.axis = moveConfig.axis || 'x';
        this.range = moveConfig.range || 140;
        this.speed = moveConfig.speed || 1.4;
        this.phase = moveConfig.phase || 0;
        
        this.originX = x;
        this.originY = y;
        this.time = this.phase;
    }

    update() {
        this.time += 0.02 * this.speed;
        const offset = Math.sin(this.time) * (this.range / 2);

        const prevX = this.x;
        const prevY = this.y;

        if (this.axis === 'x') {
            this.x = this.originX + offset;
            this.y = this.originY;
        } else {
            this.x = this.originX;
            this.y = this.originY + offset;
        }

        this.dx = this.x - prevX;
        this.dy = this.y - prevY;
    }

    draw(ctx) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 3;

        if (this.axis === 'x') {
            const minX = this.originX - this.range / 2;
            const maxX = this.originX + this.range / 2 + this.width;
            const railY = this.originY + this.height / 2;
            
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(minX, railY);
            ctx.lineTo(maxX, railY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#ff9900';
            ctx.fillRect(minX - 4, railY - 6, 4, 12);
            ctx.fillRect(maxX, railY - 6, 4, 12);
        } else {
            const minY = this.originY - this.range / 2;
            const maxY = this.originY + this.range / 2 + this.height;
            const railX1 = this.originX + 8;
            const railX2 = this.originX + this.width - 8;
            
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(railX1, minY);
            ctx.lineTo(railX1, maxY);
            ctx.moveTo(railX2, minY);
            ctx.lineTo(railX2, maxY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#05d9e8';
            ctx.fillRect(this.originX + 4, minY - 6, this.width - 8, 5);
        }
        ctx.restore();

        super.draw(ctx);

        const blink = Math.sin(Date.now() / 120) > 0;
        ctx.fillStyle = blink ? '#05d9e8' : '#005577';
        ctx.fillRect(this.x + 6, this.y + this.height - 5, 5, 3);
        ctx.fillRect(this.x + this.width - 11, this.y + this.height - 5, 5, 3);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = 'bold 9px monospace';
        const arrow = this.axis === 'x' ? '◀ ▶' : '▲ ▼';
        ctx.fillText(arrow, this.x + this.width / 2 - 10, this.y + this.height - 4);
    }
}

class Hazard extends Entity {
    constructor(x, y, width, height, hazardType = 'spikes') {
        super(x, y, width, height, '#ff4444');
        this.hazardType = hazardType;
    }

    draw(ctx) {
        const time = Date.now() / 150;
        
        if (this.hazardType === 'steam') {
            ctx.fillStyle = '#8b2500';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#ff4500';
            for (let i = 0; i < this.width; i += 8) {
                const h = Math.abs(Math.sin(time + i)) * 10 + 4;
                ctx.fillRect(this.x + i, this.y - h, 5, h);
            }
            return;
        }

        if (this.hazardType === 'toxic') {
            const glow = Math.abs(Math.sin(time)) * 4;
            ctx.fillStyle = '#10522c';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#00ff77';
            ctx.fillRect(this.x, this.y, this.width, 4 + glow);
            return;
        }

        if (this.hazardType === 'laser') {
            const alpha = Math.abs(Math.sin(time * 1.5)) * 0.4 + 0.6;
            ctx.fillStyle = `rgba(0, 220, 255, ${alpha})`;
            ctx.fillRect(this.x, this.y + this.height / 2 - 2, this.width, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.x, this.y + this.height / 2 - 1, this.width, 2);
            return;
        }

        if (this.hazardType === 'electricity') {
            ctx.fillStyle = '#ffdd00';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y + this.height / 2);
            for (let x = this.x; x < this.x + this.width; x += 10) {
                const dy = (Math.random() - 0.5) * 12;
                ctx.lineTo(x, this.y + this.height / 2 + dy);
            }
            ctx.stroke();
            return;
        }

        ctx.fillStyle = '#ff4444';
        const numSpikes = Math.max(1, Math.floor(this.width / 12));
        const spikeW = this.width / numSpikes;
        for (let i = 0; i < numSpikes; i++) {
            ctx.beginPath();
            ctx.moveTo(this.x + i * spikeW, this.y + this.height);
            ctx.lineTo(this.x + (i + 0.5) * spikeW, this.y);
            ctx.lineTo(this.x + (i + 1) * spikeW, this.y + this.height);
            ctx.closePath();
            ctx.fill();
        }
    }
}

class Player extends Entity {
    constructor(x, y) {
        super(x, y, 26, 30, '#ff5722');
        this.dy = 0;
        this.jumpForce = 9.5;
        this.gravity = 0.46;
        this.grounded = false;
        this.speed = 4.8;
        this.facing = 1;

        this.currentPlatform = null;
        this.coyoteCounter = 0;
        this.coyoteTimeMax = 7;
        this.jumpBufferCounter = 0;
        this.jumpBufferMax = 7;
        this.squishX = 1;
        this.squishY = 1;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.scale(this.squishX, this.squishY);

        ctx.fillStyle = '#ff5722';
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, 6);

        ctx.fillStyle = '#111111';
        const eyeOffset = this.facing === 1 ? 2 : -7;
        ctx.fillRect(eyeOffset, -this.height / 2 + 10, 5, 5);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(eyeOffset + (this.facing === 1 ? 2 : 0), -this.height / 2 + 10, 2, 2);

        ctx.restore();
    }

    update(keys, platforms, hazards, canvasHeight, audio) {
        if (this.grounded && this.currentPlatform && this.currentPlatform.isMoving) {
            this.x += this.currentPlatform.dx;
            this.y += this.currentPlatform.dy;
        }

        if (keys.ArrowRight || keys.KeyD) {
            this.x += this.speed;
            this.facing = 1;
        }
        if (keys.ArrowLeft || keys.KeyA) {
            this.x -= this.speed;
            this.facing = -1;
        }

        if (keys.ArrowUp || keys.KeyW || keys.Space) {
            this.jumpBufferCounter = this.jumpBufferMax;
        } else if (this.jumpBufferCounter > 0) {
            this.jumpBufferCounter--;
        }

        if (this.grounded) {
            this.coyoteCounter = this.coyoteTimeMax;
        } else if (this.coyoteCounter > 0) {
            this.coyoteCounter--;
        }

        if (this.jumpBufferCounter > 0 && this.coyoteCounter > 0) {
            this.dy = -this.jumpForce;
            this.grounded = false;
            this.currentPlatform = null;
            this.coyoteCounter = 0;
            this.jumpBufferCounter = 0;
            this.squishX = 0.75;
            this.squishY = 1.3;
            if (audio) audio.playJump();
        }

        this.squishX += (1 - this.squishX) * 0.15;
        this.squishY += (1 - this.squishY) * 0.15;

        this.dy += this.gravity;
        this.y += this.dy;

        const wasGrounded = this.grounded;
        this.grounded = false;
        let standingPlatform = null;

        platforms.forEach(platform => {
            if (this.x < platform.x + platform.width &&
                this.x + this.width > platform.x &&
                this.y + this.height >= platform.y &&
                this.y + this.height <= platform.y + platform.height + 15 &&
                this.dy >= 0) {
                
                this.y = platform.y - this.height;
                this.dy = 0;
                this.grounded = true;
                standingPlatform = platform;

                if (!wasGrounded) {
                    this.squishX = 1.35;
                    this.squishY = 0.75;
                }
            }
        });

        this.currentPlatform = standingPlatform;

        let hitHazard = false;
        hazards.forEach(h => {
            if (this.x < h.x + h.width &&
                this.x + this.width > h.x &&
                this.y < h.y + h.height &&
                this.y + this.height > h.y) {
                hitHazard = true;
            }
        });

        if (hitHazard) {
            if (audio) audio.playHazard();
            return 'hazard';
        }

        if (this.y > canvasHeight + 20) {
            if (audio) audio.playHazard();
            return 'fall';
        }

        if (this.x < 0) this.x = 0;
        if (this.x + this.width > 800) this.x = 800 - this.width;

        return 'ok';
    }

    reset(spawnX = 50, spawnY = 490) {
        this.x = spawnX;
        this.y = spawnY;
        this.dy = 0;
        this.squishX = 1;
        this.squishY = 1;
        this.currentPlatform = null;
    }
}

class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.audio = new AudioEngine();
        this.particles = new ParticleSystem(canvas.width, canvas.height);
        this.lang = 'zh'; // Default language: Chinese

        this.levels = [
            {
                id: '01',
                spawn: { x: 40, y: 490 },
                platforms: [
                    new Entity(0, 550, 800, 50, '#3e342f'),
                    new Entity(150, 460, 130, 18, '#4a3f38'),
                    new MovingPlatform(360, 420, 120, 18, '#5d4e44', 'solid', { axis: 'y', range: 120, speed: 1.2, phase: 0 }),
                    new Entity(590, 310, 170, 18, '#4a3f38')
                ],
                hazards: [
                    new Hazard(290, 532, 90, 18, 'steam')
                ],
                goal: new Entity(700, 250, 44, 44, '#ffd700')
            },
            {
                id: '02',
                spawn: { x: 40, y: 490 },
                platforms: [
                    new Entity(0, 550, 200, 50, '#2f3b35', 'subway-tile'),
                    new Entity(390, 550, 410, 50, '#2f3b35', 'subway-tile'),
                    new MovingPlatform(280, 510, 100, 18, '#ffd152', 'subway-tile', { axis: 'x', range: 130, speed: 1.5, phase: 0 }),
                    new Entity(180, 410, 110, 18, '#2f3b35', 'subway-tile'),
                    new MovingPlatform(380, 340, 110, 18, '#2f3b35', 'subway-tile', { axis: 'x', range: 90, speed: 1.3, phase: Math.PI }),
                    new Entity(630, 260, 140, 18, '#2f3b35', 'subway-tile')
                ],
                hazards: [
                    new Hazard(200, 536, 190, 14, 'toxic'),
                    new Hazard(500, 326, 40, 14, 'spikes')
                ],
                goal: new Entity(710, 200, 44, 44, '#ffd700')
            },
            {
                id: '03',
                spawn: { x: 40, y: 490 },
                platforms: [
                    new Entity(0, 550, 800, 50, '#1c2833'),
                    new Entity(120, 470, 110, 16, '#2a4055', 'glass'),
                    new MovingPlatform(290, 360, 110, 16, '#2a4055', 'glass', { axis: 'y', range: 170, speed: 1.4, phase: 0 }),
                    new Entity(140, 260, 100, 16, '#2a4055', 'glass'),
                    new MovingPlatform(460, 240, 120, 16, '#2a4055', 'glass', { axis: 'x', range: 120, speed: 1.6, phase: Math.PI / 2 }),
                    new Entity(650, 170, 130, 16, '#2a4055', 'glass')
                ],
                hazards: [
                    new Hazard(240, 535, 140, 15, 'laser'),
                    new Hazard(430, 535, 100, 15, 'laser'),
                    new Hazard(170, 246, 40, 14, 'laser')
                ],
                goal: new Entity(720, 110, 44, 44, '#ffd700')
            },
            {
                id: '04',
                spawn: { x: 40, y: 490 },
                platforms: [
                    new Entity(0, 550, 800, 50, '#3e2413', 'mahogany'),
                    new Entity(140, 460, 100, 18, '#5c3a21', 'mahogany'),
                    new MovingPlatform(330, 410, 100, 18, '#5c3a21', 'mahogany', { axis: 'x', range: 110, speed: 1.3, phase: 0 }),
                    new MovingPlatform(540, 300, 95, 18, '#5c3a21', 'mahogany', { axis: 'y', range: 130, speed: 1.5, phase: Math.PI }),
                    new Entity(310, 230, 110, 18, '#5c3a21', 'mahogany'),
                    new MovingPlatform(150, 160, 100, 18, '#5c3a21', 'mahogany', { axis: 'x', range: 90, speed: 1.4, phase: 0.5 }),
                    new Entity(360, 110, 150, 18, '#5c3a21', 'mahogany')
                ],
                hazards: [
                    new Hazard(250, 535, 110, 15, 'spikes'),
                    new Hazard(470, 535, 110, 15, 'spikes'),
                    new Hazard(380, 216, 40, 14, 'spikes')
                ],
                goal: new Entity(430, 50, 44, 44, '#ffd700')
            },
            {
                id: '05',
                spawn: { x: 40, y: 490 },
                platforms: [
                    new Entity(0, 550, 150, 50, '#2d2d30', 'steel-girder'),
                    new MovingPlatform(250, 460, 105, 18, '#2d2d30', 'steel-girder', { axis: 'x', range: 140, speed: 1.6, phase: 0 }),
                    new MovingPlatform(450, 360, 95, 18, '#2d2d30', 'steel-girder', { axis: 'y', range: 150, speed: 1.7, phase: Math.PI / 2 }),
                    new Entity(280, 250, 95, 18, '#2d2d30', 'steel-girder'),
                    new MovingPlatform(140, 170, 105, 18, '#2d2d30', 'steel-girder', { axis: 'x', range: 100, speed: 1.8, phase: Math.PI }),
                    new MovingPlatform(360, 110, 110, 18, '#2d2d30', 'steel-girder', { axis: 'x', range: 90, speed: 1.5, phase: 0 }),
                    new Entity(610, 110, 170, 18, '#2d2d30', 'steel-girder')
                ],
                hazards: [
                    new Hazard(150, 545, 650, 20, 'electricity'),
                    new Hazard(400, 346, 30, 14, 'spikes'),
                    new Hazard(210, 156, 30, 14, 'spikes')
                ],
                goal: new Entity(700, 50, 44, 44, '#ffd700')
            },
            {
                id: '06',
                spawn: { x: 40, y: 490 },
                platforms: [
                    new Entity(0, 550, 800, 50, '#262938', 'rooftop-ledge'),
                    new Entity(130, 450, 110, 18, '#262938', 'rooftop-ledge'),
                    new MovingPlatform(310, 370, 110, 18, '#262938', 'rooftop-ledge', { axis: 'x', range: 130, speed: 1.7, phase: 0 }),
                    new MovingPlatform(520, 280, 110, 18, '#262938', 'rooftop-ledge', { axis: 'y', range: 140, speed: 1.8, phase: Math.PI / 2 }),
                    new MovingPlatform(310, 190, 110, 18, '#262938', 'rooftop-ledge', { axis: 'x', range: 100, speed: 1.6, phase: Math.PI }),
                    new Entity(90, 130, 120, 18, '#262938', 'rooftop-ledge'),
                    new Entity(480, 130, 280, 24, '#ff2a6d', 'rooftop-ledge')
                ],
                hazards: [
                    new Hazard(240, 535, 140, 15, 'electricity'),
                    new Hazard(450, 535, 140, 15, 'electricity'),
                    new Hazard(380, 176, 40, 14, 'electricity')
                ],
                goal: new Entity(670, 66, 52, 52, '#ff0055')
            }
        ];

        this.currentLevelIndex = 0;
        this.resetCount = 0;
        this.timer = 0;
        this.victory = false;
        this.victoryTimer = 0;

        this.player = new Player(40, 490);
        this.keys = {};

        this.cloudAuth = new CloudAuthService();

        // Fixed timestep (60 FPS) state for consistent speed across 60Hz/120Hz/144Hz monitors
        this.lastFrameTime = null;
        this.accumulator = 0;
        this.fixedStep = 1000 / 60;

        this.loadLevel(0);
        this.bindEvents();
        this.bindTouchControls();
        this.bindAuthModal();
        this.updateDOMTexts();
    }

    haptic(ms = 8) {
        if (navigator.vibrate) {
            try {
                navigator.vibrate(ms);
            } catch (e) {}
        }
    }

    bindTouchControls() {
        const dpadZone = document.getElementById('dpad-zone');
        const btnLeft = document.getElementById('btn-touch-left');
        const btnRight = document.getElementById('btn-touch-right');
        const btnJump = document.getElementById('btn-touch-jump');

        // Detect touch capability and expose virtual gamepad
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            document.body.classList.add('touch-enabled');
        }

        const ensureAudioStarted = () => {
            document.body.classList.add('touch-enabled');
            this.audio.init();
            if (this.audio.currentLevel === -1) {
                this.audio.startBGM(this.currentLevelIndex);
            }
        };

        // Unified D-Pad Zone: allows smooth thumb sliding between Left and Right without lifting finger
        if (dpadZone && btnLeft && btnRight) {
            let currentDir = null;

            const updateDpadFromTouches = (touches) => {
                if (!touches || touches.length === 0) {
                    this.keys.ArrowLeft = false;
                    this.keys.ArrowRight = false;
                    btnLeft.classList.remove('active');
                    btnRight.classList.remove('active');
                    currentDir = null;
                    return;
                }

                const rect = dpadZone.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                // Use the latest touch on the D-Pad
                const touch = touches[touches.length - 1];
                const deadzone = 6;

                if (touch.clientX < centerX - deadzone) {
                    this.keys.ArrowLeft = true;
                    this.keys.ArrowRight = false;
                    btnLeft.classList.add('active');
                    btnRight.classList.remove('active');
                    if (currentDir !== 'left') {
                        currentDir = 'left';
                        this.haptic(6);
                    }
                } else if (touch.clientX > centerX + deadzone) {
                    this.keys.ArrowLeft = false;
                    this.keys.ArrowRight = true;
                    btnLeft.classList.remove('active');
                    btnRight.classList.add('active');
                    if (currentDir !== 'right') {
                        currentDir = 'right';
                        this.haptic(6);
                    }
                } else {
                    this.keys.ArrowLeft = false;
                    this.keys.ArrowRight = false;
                    btnLeft.classList.remove('active');
                    btnRight.classList.remove('active');
                    currentDir = null;
                }
            };

            dpadZone.addEventListener('touchstart', (e) => {
                e.preventDefault();
                ensureAudioStarted();
                updateDpadFromTouches(e.targetTouches);
            }, { passive: false });

            dpadZone.addEventListener('touchmove', (e) => {
                e.preventDefault();
                updateDpadFromTouches(e.targetTouches);
            }, { passive: false });

            const endDpad = (e) => {
                e.preventDefault();
                ensureAudioStarted();
                updateDpadFromTouches(e.targetTouches);
            };
            dpadZone.addEventListener('touchend', endDpad, { passive: false });
            dpadZone.addEventListener('touchcancel', endDpad, { passive: false });
        }

        // Independent Right-Thumb Jump Button (Multi-Touch safe)
        if (btnJump) {
            btnJump.addEventListener('touchstart', (e) => {
                e.preventDefault();
                ensureAudioStarted();
                this.keys.Space = true;
                btnJump.classList.add('active');
                this.haptic(10);
            }, { passive: false });

            const endJump = (e) => {
                e.preventDefault();
                ensureAudioStarted();
                if (e.targetTouches.length === 0) {
                    this.keys.Space = false;
                    btnJump.classList.remove('active');
                }
            };
            btnJump.addEventListener('touchend', endJump, { passive: false });
            btnJump.addEventListener('touchcancel', endJump, { passive: false });

            // Also support mouse click on touch buttons for testing on PC
            btnJump.addEventListener('mousedown', () => {
                ensureAudioStarted();
                this.keys.Space = true;
                btnJump.classList.add('active');
            });
            window.addEventListener('mouseup', () => {
                if (btnJump.classList.contains('active')) {
                    this.keys.Space = false;
                    btnJump.classList.remove('active');
                }
            });
        }

        // Tap canvas on Victory Screen to restart cycle on mobile
        this.canvas.addEventListener('touchstart', (e) => {
            ensureAudioStarted();
            if (this.victory && this.victoryTimer > 0.3) {
                e.preventDefault();
                this.restartGame();
            }
        }, { passive: false });

        this.canvas.addEventListener('click', () => {
            if (this.victory && this.victoryTimer > 0.3) {
                this.restartGame();
            }
        });
    }

    restartGame() {
        this.victory = false;
        this.currentLevelIndex = 0;
        this.timer = 0;
        this.resetCount = 0;
        this.loadLevel(0);
    }

    bindAuthModal() {
        const modal = document.getElementById('auth-modal');
        const authBtn = document.getElementById('btn-auth');
        const closeBtn = document.getElementById('modal-close-btn');
        const tabLogin = document.getElementById('tab-login');
        const tabRegister = document.getElementById('tab-register');
        const tabLeaderboard = document.getElementById('tab-leaderboard');
        const loginForm = document.getElementById('login-form');
        const regForm = document.getElementById('register-form');
        const profileView = document.getElementById('auth-profile-view');
        const lbView = document.getElementById('leaderboard-view');
        const lbList = document.getElementById('leaderboard-list');
        const btnRefreshLb = document.getElementById('btn-refresh-leaderboard');
        const errorMsg = document.getElementById('auth-error-msg');
        const successMsg = document.getElementById('auth-success-msg');
        const authBtnText = document.getElementById('auth-btn-text');

        const renderLeaderboard = async () => {
            lbList.innerHTML = '<div class="lb-loading">正在拉取全球排行榜...</div>';
            const data = await this.cloudAuth.fetchLeaderboard();
            if (!data || data.length === 0) {
                lbList.innerHTML = '<div class="lb-empty">暂无记录或尚未开启读取策略</div>';
                return;
            }
            lbList.innerHTML = '';
            data.forEach((item, idx) => {
                const row = document.createElement('div');
                row.className = 'leaderboard-item';
                let rankClass = '';
                if (idx === 0) rankClass = 'gold';
                else if (idx === 1) rankClass = 'silver';
                else if (idx === 2) rankClass = 'bronze';

                const mins = Math.floor((item.total_time || 0) / 60).toString().padStart(2, '0');
                const secs = Math.floor((item.total_time || 0) % 60).toString().padStart(2, '0');

                row.innerHTML = `
                    <div class="lb-player">
                        <span class="lb-rank ${rankClass}">${idx + 1}</span>
                        <span>${item.username || '匿名玩家'}</span>
                    </div>
                    <div class="lb-score">
                        <span>Lvl ${item.level_reached}</span>
                        <span>⏱️ ${mins}:${secs}</span>
                    </div>
                `;
                lbList.appendChild(row);
            });
        };

        const updateAuthUI = () => {
            if (this.cloudAuth.user) {
                authBtnText.innerText = this.cloudAuth.user.email.split('@')[0];
                tabLogin.classList.add('hidden');
                tabRegister.classList.add('hidden');
                loginForm.classList.add('hidden');
                regForm.classList.add('hidden');
                lbView.classList.add('hidden');
                profileView.classList.remove('hidden');

                const emailEl = document.getElementById('profile-email');
                if (emailEl) emailEl.innerText = this.cloudAuth.user.email;

                const lvlEl = document.getElementById('cloud-best-level');
                const bestLvl = Math.max(this.currentLevelIndex + 1, this.cloudAuth.profile?.best_level || 1);
                if (lvlEl) lvlEl.innerText = bestLvl.toString().padStart(2, '0');

                const timeEl = document.getElementById('cloud-best-time');
                if (timeEl) {
                    if (this.cloudAuth.bestTime != null) {
                        const mins = Math.floor(this.cloudAuth.bestTime / 60).toString().padStart(2, '0');
                        const secs = Math.floor(this.cloudAuth.bestTime % 60).toString().padStart(2, '0');
                        timeEl.innerText = `${mins}:${secs}`;
                    } else {
                        timeEl.innerText = '--:--';
                    }
                }
            } else {
                authBtnText.innerText = this.lang === 'zh' ? '登录 / 注册' : 'Login / Sign Up';
                tabLogin.classList.remove('hidden');
                tabRegister.classList.remove('hidden');
                profileView.classList.add('hidden');
                lbView.classList.add('hidden');
                tabLogin.click();
            }
        };

        if (authBtn) {
            authBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                modal.classList.remove('hidden');
                updateAuthUI();
            });
        }

        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        }

        if (tabLogin) {
            tabLogin.addEventListener('click', () => {
                tabLogin.classList.add('active');
                tabRegister.classList.remove('active');
                tabLeaderboard.classList.remove('active');
                loginForm.classList.remove('hidden');
                regForm.classList.add('hidden');
                lbView.classList.add('hidden');
                errorMsg.classList.add('hidden');
                successMsg.classList.add('hidden');
            });
        }

        if (tabRegister) {
            tabRegister.addEventListener('click', () => {
                tabRegister.classList.add('active');
                tabLogin.classList.remove('active');
                tabLeaderboard.classList.remove('active');
                regForm.classList.remove('hidden');
                loginForm.classList.add('hidden');
                lbView.classList.add('hidden');
                errorMsg.classList.add('hidden');
                successMsg.classList.add('hidden');
            });
        }

        if (tabLeaderboard) {
            tabLeaderboard.addEventListener('click', () => {
                tabLeaderboard.classList.add('active');
                tabLogin.classList.remove('active');
                tabRegister.classList.remove('active');
                lbView.classList.remove('hidden');
                loginForm.classList.add('hidden');
                regForm.classList.add('hidden');
                profileView.classList.add('hidden');
                errorMsg.classList.add('hidden');
                successMsg.classList.add('hidden');
                renderLeaderboard();
            });
        }

        if (btnRefreshLb) {
            btnRefreshLb.addEventListener('click', () => {
                renderLeaderboard();
            });
        }

        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                errorMsg.classList.add('hidden');
                const email = document.getElementById('login-email').value;
                const pass = document.getElementById('login-password').value;
                const { error } = await this.cloudAuth.login(email, pass);
                if (error) {
                    errorMsg.innerText = error.message;
                    errorMsg.classList.remove('hidden');
                } else {
                    updateAuthUI();
                }
            });
        }

        if (regForm) {
            regForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                errorMsg.classList.add('hidden');
                const email = document.getElementById('reg-email').value;
                const pass = document.getElementById('reg-password').value;
                const { error } = await this.cloudAuth.register(email, pass);
                if (error) {
                    errorMsg.innerText = error.message;
                    errorMsg.classList.remove('hidden');
                } else {
                    successMsg.innerText = '注册成功！请查收验证邮件或直接登录。';
                    successMsg.classList.remove('hidden');
                    setTimeout(() => tabLogin.click(), 1200);
                }
            });
        }

        const logoutBtn = document.getElementById('btn-logout');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                await this.cloudAuth.logout();
                updateAuthUI();
            });
        }

        const syncBtn = document.getElementById('btn-cloud-sync');
        if (syncBtn) {
            syncBtn.addEventListener('click', async () => {
                syncBtn.innerText = '正在同步...';
                await this.cloudAuth.syncProgress(this.currentLevelIndex + 1, this.timer, this.resetCount);
                updateAuthUI();
                syncBtn.innerText = '✅ 云端同步完成！';
                setTimeout(() => {
                    syncBtn.innerText = '🔄 立即向云端同步进度';
                }, 2000);
            });
        }
    }

    toggleLanguage() {
        this.lang = this.lang === 'zh' ? 'en' : 'zh';
        this.updateDOMTexts();
    }

    updateDOMTexts() {
        const t = I18N[this.lang];
        const titleEl = document.getElementById('title-text');
        if (titleEl) titleEl.innerText = t.title;

        const tagEl = document.getElementById('tagline-text');
        if (tagEl) tagEl.innerText = t.tagline;

        const langBtn = document.getElementById('btn-lang');
        if (langBtn) langBtn.innerText = t.btnLang;

        const musicBtn = document.getElementById('btn-music');
        if (musicBtn) {
            musicBtn.innerText = this.audio.isMuted ? t.btnMusicOff : t.btnMusicOn;
        }

        const moveGuide = document.getElementById('guide-move');
        if (moveGuide) moveGuide.innerText = t.footerMove;

        const jumpGuide = document.getElementById('guide-jump');
        if (jumpGuide) jumpGuide.innerText = t.footerJump;

        const shortcutGuide = document.getElementById('guide-shortcuts');
        if (shortcutGuide) shortcutGuide.innerText = t.footerShortcuts;

        const touchHintMove = document.getElementById('touch-hint-move');
        if (touchHintMove) touchHintMove.innerText = t.touchHintMove;

        const touchLabelJump = document.getElementById('touch-label-jump');
        if (touchLabelJump) touchLabelJump.innerText = t.touchLabelJump;
    }

    bindEvents() {
        window.addEventListener('keydown', (e) => {
            // Do not intercept keys when typing inside form inputs
            if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
                return;
            }

            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }

            this.audio.init();
            if (this.audio.currentLevel === -1) {
                this.audio.startBGM(this.currentLevelIndex);
            }
            this.keys[e.code] = true;

            // 'L' key to toggle language
            if (e.code === 'KeyL') {
                this.toggleLanguage();
            }

            // 'M' key to toggle BGM mute
            if (e.code === 'KeyM') {
                this.audio.toggleMute();
                this.updateDOMTexts();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        const unlockAudioHandler = () => {
            this.audio.init();
            if (this.audio.currentLevel === -1) {
                this.audio.startBGM(this.currentLevelIndex);
            }
        };

        window.addEventListener('click', unlockAudioHandler, { capture: true });
        window.addEventListener('touchstart', unlockAudioHandler, { capture: true, passive: true });
        window.addEventListener('touchend', unlockAudioHandler, { capture: true, passive: true });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && this.audio.ctx && !this.audio.isMuted) {
                this.audio.ctx.resume().catch(() => {});
            }
        });

        // DOM Button Binds
        const langBtn = document.getElementById('btn-lang');
        if (langBtn) {
            langBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleLanguage();
            });
        }

        const musicBtn = document.getElementById('btn-music');
        if (musicBtn) {
            musicBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.audio.toggleMute();
                this.updateDOMTexts();
            });
        }

        const fsBtn = document.getElementById('btn-fullscreen');
        if (fsBtn) {
            fsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const docEl = document.documentElement;
                if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                    if (docEl.requestFullscreen) {
                        docEl.requestFullscreen().catch(() => {});
                    } else if (docEl.webkitRequestFullscreen) {
                        docEl.webkitRequestFullscreen();
                    }
                } else {
                    if (document.exitFullscreen) {
                        document.exitFullscreen().catch(() => {});
                    } else if (document.webkitExitFullscreen) {
                        document.webkitExitFullscreen();
                    }
                }
            });
        }
    }

    loadLevel(index) {
        const lvl = this.levels[index];
        this.platforms = lvl.platforms;
        this.hazards = lvl.hazards;
        this.goal = lvl.goal;
        this.player.reset(lvl.spawn.x, lvl.spawn.y);
        this.particles.initParticles(index);

        // Transition BGM to match level
        if (this.audio.ctx) {
            this.audio.startBGM(index);
        }
    }

    update() {
        this.timer += 1 / 60;
        this.particles.update(this.currentLevelIndex);

        this.platforms.forEach(p => p.update());

        if (this.victory) {
            this.victoryTimer += 1 / 60;
            if ((this.keys.Space || this.keys.Enter) && this.victoryTimer > 0.4) {
                this.restartGame();
            }
            return;
        }

        const status = this.player.update(this.keys, this.platforms, this.hazards, this.canvas.height, this.audio);
        if (status === 'hazard' || status === 'fall') {
            this.resetCount++;
            this.haptic(25);
            const lvl = this.levels[this.currentLevelIndex];
            this.player.reset(lvl.spawn.x, lvl.spawn.y);
        }

        if (this.player.x < this.goal.x + this.goal.width &&
            this.player.x + this.player.width > this.goal.x &&
            this.player.y < this.goal.y + this.goal.height &&
            this.player.y + this.player.height > this.goal.y) {
            
            if (this.currentLevelIndex === this.levels.length - 1) {
                this.victory = true;
                this.victoryTimer = 0;
                this.resetCount++;
                this.haptic([30, 50, 60]);
                this.audio.playResetVictory();
                // Auto sync to cloud leaderboard upon game victory!
                if (this.cloudAuth.user) {
                    this.cloudAuth.syncProgress(6, this.timer, this.resetCount);
                }
            } else {
                this.currentLevelIndex++;
                this.haptic(15);
                this.loadLevel(this.currentLevelIndex);
                this.audio.playLevelClear();
                // Auto sync checkpoint progress
                if (this.cloudAuth.user) {
                    this.cloudAuth.syncProgress(this.currentLevelIndex + 1, this.timer, this.resetCount);
                }
            }
        }
    }

    drawBackground() {
        const time = Date.now() / 1000;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const ctx = this.ctx;

        switch (this.currentLevelIndex) {
            case 0: { // 01 Basement
                const g = ctx.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0, '#1c1511');
                g.addColorStop(1, '#0e0b08');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);

                ctx.strokeStyle = '#2b211a';
                ctx.lineWidth = 1;
                for (let y = 0; y < h; y += 28) {
                    ctx.beginPath();
                    ctx.moveTo(0, y);
                    ctx.lineTo(w, y);
                    ctx.stroke();
                    const shift = (y / 28) % 2 === 0 ? 0 : 25;
                    for (let x = shift; x < w; x += 50) {
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        ctx.lineTo(x, y + 28);
                        ctx.stroke();
                    }
                }

                ctx.save();
                ctx.translate(220, 180);
                ctx.fillStyle = '#140e0b';
                ctx.beginPath();
                ctx.arc(0, 0, 52, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#4e382b';
                ctx.lineWidth = 4;
                ctx.stroke();

                ctx.rotate(time * 3);
                ctx.fillStyle = '#2c211a';
                for (let i = 0; i < 4; i++) {
                    ctx.rotate(Math.PI / 2);
                    ctx.beginPath();
                    ctx.ellipse(0, 24, 14, 26, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = '#5c4335';
                ctx.beginPath();
                ctx.arc(0, 0, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                ctx.fillStyle = '#3a2e26';
                ctx.fillRect(0, 80, w, 24);
                ctx.fillRect(80, 0, 26, h);
                ctx.fillRect(660, 0, 30, h);

                ctx.fillStyle = '#654f41';
                ctx.fillRect(75, 75, 36, 34);
                ctx.fillRect(655, 75, 40, 34);

                ctx.fillStyle = '#f4e8c1';
                ctx.beginPath();
                ctx.arc(673, 160, 16, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#333';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.strokeStyle = '#c0392b';
                ctx.beginPath();
                ctx.moveTo(673, 160);
                const needleAngle = Math.sin(time * 6) * 0.4 - 0.7;
                ctx.lineTo(673 + Math.cos(needleAngle) * 11, 160 + Math.sin(needleAngle) * 11);
                ctx.stroke();

                const flicker = Math.sin(time * 18) > 0.8 ? 0.3 : 0.85;
                ctx.fillStyle = `rgba(255, 200, 100, ${flicker * 0.15})`;
                ctx.beginPath();
                ctx.arc(440, 40, 220, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = '#555';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(440, 0);
                ctx.lineTo(440, 40);
                ctx.stroke();
                ctx.fillStyle = `rgba(255, 220, 140, ${flicker})`;
                ctx.fillRect(436, 40, 8, 12);
                break;
            }

            case 1: { // 02 Subway Tunnel
                const g = ctx.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0, '#0f1715');
                g.addColorStop(1, '#080d0c');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);

                ctx.strokeStyle = '#1e2e28';
                ctx.lineWidth = 4;
                for (let r = 80; r < 500; r += 70) {
                    ctx.beginPath();
                    ctx.arc(w / 2, h / 2 + 50, r, Math.PI, 0);
                    ctx.stroke();
                }

                ctx.strokeStyle = '#16241f';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, h);
                ctx.lineTo(w / 2, h / 2 + 50);
                ctx.lineTo(w, h);
                ctx.stroke();

                ctx.fillStyle = 'rgba(255, 42, 109, 0.45)';
                ctx.font = 'bold 22px "Courier New", monospace';
                ctx.fillText('NO ESCAPE', 80, 220);
                ctx.fillStyle = 'rgba(5, 217, 232, 0.4)';
                ctx.fillText('→ ROOFTOP', 80, 250);

                const beaconX = 720;
                const beaconY = 110;
                const sweepAngle = time * 3.5;
                ctx.save();
                ctx.translate(beaconX, beaconY);
                ctx.fillStyle = 'rgba(255, 170, 0, 0.14)';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, 220, sweepAngle - 0.35, sweepAngle + 0.35);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = '#222';
                ctx.fillRect(-10, 4, 20, 10);
                ctx.fillStyle = '#ffaa00';
                ctx.beginPath();
                ctx.arc(0, 0, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                ctx.fillStyle = '#143026';
                ctx.fillRect(50, 40, 180, 42);
                ctx.strokeStyle = '#00ffaa';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(50, 40, 180, 42);
                ctx.fillStyle = '#00ffaa';
                ctx.font = 'bold 16px monospace';
                ctx.fillText('SUBWAY UPTOWN', 65, 66);
                break;
            }

            case 2: { // 03 Modern Office
                const skyG = ctx.createLinearGradient(0, 0, 0, h);
                skyG.addColorStop(0, '#10172e');
                skyG.addColorStop(0.5, '#2e1c3b');
                skyG.addColorStop(1, '#5c2c35');
                ctx.fillStyle = skyG;
                ctx.fillRect(0, 0, w, h);

                const heliX = (w - ((time * 45) % (w + 120))) - 40;
                const heliY = 110 + Math.sin(time * 2) * 8;
                ctx.fillStyle = '#05070e';
                ctx.fillRect(heliX, heliY, 24, 10);
                ctx.fillRect(heliX + 22, heliY + 2, 14, 3);
                ctx.strokeStyle = '#222';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(heliX - 10, heliY - 2);
                ctx.lineTo(heliX + 34, heliY - 2);
                ctx.stroke();
                if (Math.sin(time * 8) > 0) {
                    ctx.fillStyle = '#ff0033';
                    ctx.fillRect(heliX + 10, heliY + 8, 3, 3);
                }

                ctx.fillStyle = '#0a0d18';
                ctx.fillRect(80, 180, 90, 400);
                ctx.fillRect(210, 120, 130, 450);
                ctx.fillRect(390, 220, 100, 350);
                ctx.fillRect(530, 150, 120, 420);

                ctx.fillStyle = '#ffd175';
                for (let by = 160; by < 500; by += 22) {
                    for (let bx = 225; bx < 320; bx += 20) {
                        if ((bx + by) % 5 === 0) ctx.fillRect(bx, by, 7, 10);
                    }
                    for (let bx = 545; bx < 630; bx += 20) {
                        if ((bx * by) % 4 === 0) ctx.fillRect(bx, by, 7, 10);
                    }
                }

                ctx.fillStyle = '#080a10';
                for (let x = 0; x < w; x += 160) {
                    ctx.fillRect(x, 0, 14, h);
                }
                ctx.fillRect(0, 280, w, 12);
                break;
            }

            case 3: { // 04 Penthouse Garden
                const g = ctx.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0, '#2d1820');
                g.addColorStop(0.6, '#4d2825');
                g.addColorStop(1, '#7a3e2a');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);

                ctx.strokeStyle = 'rgba(255, 200, 150, 0.25)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(w / 2, 0, 360, 0, Math.PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(w / 2, 0, 240, 0, Math.PI);
                ctx.stroke();

                const vineX = [90, 250, 480, 710];
                vineX.forEach((vx, vIdx) => {
                    const sway = Math.sin(time * 1.8 + vIdx) * 12;
                    ctx.strokeStyle = '#23381a';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(vx, 0);
                    ctx.quadraticCurveTo(vx + sway * 0.5, 70, vx + sway, 130);
                    ctx.stroke();

                    ctx.fillStyle = '#2f4b23';
                    for (let i = 25; i <= 120; i += 22) {
                        const lx = vx + (sway * (i / 130));
                        ctx.beginPath();
                        ctx.ellipse(lx + (vIdx % 2 === 0 ? 6 : -6), i, 7, 4, 0.3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                ctx.fillStyle = '#170f0e';
                for (let x = 0; x < w; x += 65) {
                    ctx.beginPath();
                    ctx.ellipse(x + 20, h - 30, 30, 75, -0.2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.ellipse(x + 45, h - 25, 25, 60, 0.3, 0, Math.PI * 2);
                    ctx.fill();
                }

                const lampX = [180, 400, 620];
                lampX.forEach(lx => {
                    ctx.strokeStyle = '#222';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(lx, 0);
                    ctx.lineTo(lx, 70);
                    ctx.stroke();

                    ctx.fillStyle = 'rgba(255, 220, 130, 0.22)';
                    ctx.beginPath();
                    ctx.arc(lx, 75, 45, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = '#ffd77a';
                    ctx.fillRect(lx - 6, 70, 12, 10);
                });
                break;
            }

            case 4: { // 05 Scaffolding
                const g = ctx.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0, '#0c1a2e');
                g.addColorStop(0.7, '#1b3452');
                g.addColorStop(1, '#3b587a');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);

                ctx.strokeStyle = '#08111e';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(680, 0);
                ctx.lineTo(680, h);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(220, 80);
                ctx.lineTo(760, 80);
                ctx.stroke();

                const hookSway = Math.sin(time * 1.5) * 14;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(420, 80);
                ctx.lineTo(420 + hookSway, 230);
                ctx.stroke();

                ctx.fillStyle = '#ffd152';
                ctx.fillRect(413 + hookSway, 230, 14, 10);

                ctx.strokeStyle = 'rgba(10, 20, 35, 0.5)';
                ctx.lineWidth = 2;
                for (let x = 40; x < w; x += 140) {
                    ctx.beginPath();
                    ctx.moveTo(x, 0);
                    ctx.lineTo(x, h);
                    ctx.stroke();
                    for (let y = 40; y < h; y += 120) {
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        ctx.lineTo(x + 140, y + 120);
                        ctx.moveTo(x + 140, y);
                        ctx.lineTo(x, y + 120);
                        ctx.stroke();
                    }
                }
                break;
            }

            case 5: { // 06 The Rooftop
                const g = ctx.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0, '#0b091a');
                g.addColorStop(0.6, '#180d2b');
                g.addColorStop(1, '#35113d');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);

                const beam1 = Math.sin(time * 0.8) * 0.45 - 0.2;
                ctx.save();
                ctx.translate(160, h - 60);
                ctx.fillStyle = 'rgba(5, 217, 232, 0.08)';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, 680, -Math.PI / 2 + beam1 - 0.16, -Math.PI / 2 + beam1 + 0.16);
                ctx.closePath();
                ctx.fill();
                ctx.restore();

                const beam2 = Math.cos(time * 0.9) * 0.45 + 0.2;
                ctx.save();
                ctx.translate(620, h - 60);
                ctx.fillStyle = 'rgba(255, 42, 109, 0.08)';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, 680, -Math.PI / 2 + beam2 - 0.16, -Math.PI / 2 + beam2 + 0.16);
                ctx.closePath();
                ctx.fill();
                ctx.restore();

                ctx.fillStyle = '#080512';
                const skyline = [
                    { x: 20, w: 90, h: 320 },
                    { x: 130, w: 120, h: 380 },
                    { x: 270, w: 75, h: 260 },
                    { x: 370, w: 140, h: 420 },
                    { x: 530, w: 100, h: 340 },
                    { x: 650, w: 120, h: 400 }
                ];
                skyline.forEach(b => {
                    ctx.fillRect(b.x, h - b.h, b.w, b.h);
                    if (b.h >= 400) {
                        ctx.strokeStyle = '#444';
                        ctx.lineWidth = 2;
                        ctx.beginPath();
                        ctx.moveTo(b.x + b.w / 2, h - b.h);
                        ctx.lineTo(b.x + b.w / 2, h - b.h - 40);
                        ctx.stroke();
                        const blink = Math.sin(time * 5) > 0 ? '#ff1144' : '#550011';
                        ctx.fillStyle = blink;
                        ctx.fillRect(b.x + b.w / 2 - 2, h - b.h - 43, 4, 4);
                    }
                });

                ctx.fillStyle = '#100a20';
                ctx.fillRect(50, 430, 60, 50);
                ctx.beginPath();
                ctx.moveTo(40, 430);
                ctx.lineTo(80, 390);
                ctx.lineTo(120, 430);
                ctx.fill();

                const neonPulse = Math.sin(time * 3) * 0.2 + 0.8;
                ctx.strokeStyle = `rgba(255, 42, 109, ${neonPulse})`;
                ctx.lineWidth = 2;
                ctx.strokeRect(w / 2 - 130, 20, 260, 44);
                ctx.fillStyle = `rgba(255, 42, 109, ${neonPulse})`;
                ctx.font = 'bold 20px "Courier New", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('⚡ ROOFTOP RESET ⚡', w / 2, 48);
                ctx.textAlign = 'left';
                break;
            }
        }
    }

    drawHUD() {
        const lvl = this.levels[this.currentLevelIndex];
        const ctx = this.ctx;
        const t = I18N[this.lang];
        const lvlInfo = t.levels[this.currentLevelIndex];

        ctx.fillStyle = 'rgba(10, 12, 18, 0.78)';
        ctx.fillRect(15, 12, 350, 66);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(15, 12, 350, 66);

        ctx.fillStyle = '#05d9e8';
        ctx.font = 'bold 15px monospace';
        ctx.fillText(`${lvl.id} / 06 · ${lvlInfo.name}`, 26, 33);

        ctx.fillStyle = '#a0aab8';
        ctx.font = '12px sans-serif';
        ctx.fillText(lvlInfo.subtitle, 26, 50);

        ctx.fillStyle = '#ff2a6d';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`${t.hudResets}: ${this.resetCount}`, 26, 68);

        const mins = Math.floor(this.timer / 60).toString().padStart(2, '0');
        const secs = Math.floor(this.timer % 60).toString().padStart(2, '0');
        ctx.fillStyle = '#ffc837';
        ctx.fillText(`${t.hudTime}: ${mins}:${secs}`, 145, 68);

        let badgeColor = '#05d9e8';
        if (lvlInfo.difficulty === '困难' || lvlInfo.difficulty === 'Hard') badgeColor = '#ff9900';
        if (lvlInfo.difficulty === '噩梦' || lvlInfo.difficulty === 'Nightmare') badgeColor = '#ff2a6d';
        if (lvlInfo.difficulty === '决战' || lvlInfo.difficulty === 'Climax') badgeColor = '#ffe600';
        ctx.fillStyle = badgeColor;
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`[${lvlInfo.difficulty}]`, 280, 68);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.font = '11px sans-serif';
        ctx.fillText(t.hudControls, 500, 590);
    }

    drawGoal() {
        const time = Date.now() / 200;
        const pulse = Math.sin(time) * 4;
        const isFinal = this.currentLevelIndex === this.levels.length - 1;

        if (isFinal) {
            this.ctx.save();
            const gx = this.goal.x;
            const gy = this.goal.y;

            this.ctx.fillStyle = '#3a1c28';
            this.ctx.fillRect(gx - 8, gy + 30, this.goal.width + 16, 24);

            this.ctx.strokeStyle = '#05d9e8';
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.arc(gx + this.goal.width / 2, gy + this.goal.height / 2, 32 + pulse, 0, Math.PI * 2);
            this.ctx.stroke();

            const g = this.ctx.createRadialGradient(
                gx + this.goal.width / 2, gy + this.goal.height / 2, 4,
                gx + this.goal.width / 2, gy + this.goal.height / 2, 26
            );
            g.addColorStop(0, '#ff4b72');
            g.addColorStop(1, '#b3002d');
            this.ctx.fillStyle = g;
            this.ctx.beginPath();
            this.ctx.arc(gx + this.goal.width / 2, gy + this.goal.height / 2, 24, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 11px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('RESET', gx + this.goal.width / 2, gy + this.goal.height / 2 + 4);
            this.ctx.textAlign = 'left';

            this.ctx.restore();
        } else {
            this.ctx.fillStyle = '#ffd700';
            this.ctx.fillRect(
                this.goal.x - pulse / 2,
                this.goal.y - pulse / 2,
                this.goal.width + pulse,
                this.goal.height + pulse
            );
            this.ctx.fillStyle = '#111';
            this.ctx.font = 'bold 20px monospace';
            this.ctx.fillText('▲', this.goal.x + 13, this.goal.y + 29);
        }
    }

    drawVictoryScreen() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const t = I18N[this.lang];

        ctx.fillStyle = 'rgba(10, 8, 20, 0.9)';
        ctx.fillRect(0, 0, w, h);

        ctx.textAlign = 'center';

        ctx.fillStyle = '#ff2a6d';
        ctx.font = 'bold 34px "Courier New", monospace';
        ctx.fillText(t.victoryTitle, w / 2, 180);

        ctx.fillStyle = '#05d9e8';
        ctx.font = '16px sans-serif';
        ctx.fillText(t.victoryDesc1, w / 2, 222);
        ctx.fillText(t.victoryDesc2, w / 2, 248);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(w / 2 - 180, 280, 360, 110);
        ctx.strokeStyle = '#ff2a6d';
        ctx.strokeRect(w / 2 - 180, 280, 360, 110);

        const mins = Math.floor(this.timer / 60).toString().padStart(2, '0');
        const secs = Math.floor(this.timer % 60).toString().padStart(2, '0');

        ctx.fillStyle = '#ffffff';
        ctx.font = '15px monospace';
        ctx.fillText(`${t.victoryTime}: ${mins}:${secs}`, w / 2, 320);
        ctx.fillText(`${t.victoryResets}: ${this.resetCount}`, w / 2, 354);

        const blink = Math.sin(Date.now() / 180) > 0;
        if (blink) {
            ctx.fillStyle = '#ffe600';
            ctx.font = 'bold 17px monospace';
            ctx.fillText(t.victoryPrompt, w / 2, 440);
        }

        ctx.textAlign = 'left';
    }

    draw() {
        this.drawBackground();
        this.particles.draw(this.ctx, this.currentLevelIndex);

        this.platforms.forEach(p => p.draw(this.ctx));
        this.hazards.forEach(h => h.draw(this.ctx));

        this.drawGoal();
        this.player.draw(this.ctx);
        this.drawHUD();

        if (this.victory) {
            this.drawVictoryScreen();
        }
    }

    run(timestamp = performance.now()) {
        if (this.lastFrameTime === null) {
            this.lastFrameTime = timestamp;
        }
        const delta = Math.min(timestamp - this.lastFrameTime, 100);
        this.lastFrameTime = timestamp;
        this.accumulator += delta;

        while (this.accumulator >= this.fixedStep) {
            this.update();
            this.accumulator -= this.fixedStep;
        }

        this.draw();
        requestAnimationFrame((ts) => this.run(ts));
    }
}

const game = new Game(document.getElementById('gameCanvas'));
game.run();
