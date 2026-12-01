
// ==========================================
// ECO HERO - ECOQUEST AUDIO SYSTEM
// Procedural nature ambience and game sounds
// ==========================================

export function createAudioManager() {

    let audioContext;
    let masterVolume;
    let ambienceGain;
    let soundEnabled = true;

    let ambienceTimer = null;
    let windSource = null;

    function initialize() {

        if (audioContext) return;

        audioContext = new (
            window.AudioContext ||
            window.webkitAudioContext
        )();

        masterVolume = audioContext.createGain();
        masterVolume.gain.value = 0.65;
        masterVolume.connect(audioContext.destination);

        ambienceGain = audioContext.createGain();
        ambienceGain.gain.value = 0.25;
        ambienceGain.connect(masterVolume);
    }

    function resume() {
        initialize();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }
    }

    // --------------------------------------
    // BASIC TONE
    // --------------------------------------

    function tone(
        frequency,
        duration = 0.2,
        type = "sine",
        volume = 0.2
    ) {

        if (!soundEnabled) return;

        resume();

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(
            volume,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(masterVolume);

        oscillator.start();
        oscillator.stop(
            audioContext.currentTime + duration
        );
    }

    // --------------------------------------
    // NATURAL WIND SOUND
    // --------------------------------------

    function createWind() {

        if (!soundEnabled || windSource) return;

        resume();

        const bufferSize = audioContext.sampleRate * 3;

        const buffer = audioContext.createBuffer(
            1,
            bufferSize,
            audioContext.sampleRate
        );

        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.3;
        }

        windSource = audioContext.createBufferSource();
        windSource.buffer = buffer;
        windSource.loop = true;

        const filter = audioContext.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 450;

        const gain = audioContext.createGain();
        gain.gain.value = 0.12;

        windSource.connect(filter);
        filter.connect(gain);
        gain.connect(ambienceGain);

        windSource.start();
    }

    // --------------------------------------
    // BIRD CHIRPING
    // --------------------------------------

    function birdChirp() {

        if (!soundEnabled) return;

        const first = 1500 + Math.random() * 1000;
        const second = first + 500;

        tone(first, 0.12, "sine", 0.06);

        setTimeout(() => {
            tone(second, 0.15, "sine", 0.05);
        }, 140);
    }

    // --------------------------------------
    // RIVER / WATER SOUND
    // --------------------------------------

    function waterSound() {

        if (!soundEnabled) return;

        resume();

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(
            300,
            audioContext.currentTime
        );

        oscillator.frequency.linearRampToValueAtTime(
            180,
            audioContext.currentTime + 0.5
        );

        gain.gain.setValueAtTime(
            0.12,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.5
        );

        oscillator.connect(gain);
        gain.connect(masterVolume);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.5);
    }

    // --------------------------------------
    // FOOTSTEPS
    // --------------------------------------

    function footstep() {
        tone(95, 0.09, "triangle", 0.12);
    }

    // --------------------------------------
    // JUMP
    // --------------------------------------

    function jump() {
        tone(250, 0.12, "sine", 0.16);

        setTimeout(() => {
            tone(420, 0.14, "sine", 0.12);
        }, 90);
    }

    // --------------------------------------
    // TREE PLANTING
    // --------------------------------------

    function plantTree() {

        tone(350, 0.18, "sine", 0.15);

        setTimeout(() => {
            tone(500, 0.2, "sine", 0.16);
        }, 120);

        setTimeout(() => {
            tone(700, 0.35, "sine", 0.12);
        }, 250);
    }

    // --------------------------------------
    // PLASTIC RECYCLING
    // --------------------------------------

    function recycle() {

        tone(500, 0.12, "square", 0.09);

        setTimeout(() => {
            tone(750, 0.2, "sine", 0.12);
        }, 120);
    }

    // --------------------------------------
    // WATER PIPE REPAIR
    // --------------------------------------

    function repairWater() {
        waterSound();

        setTimeout(() => {
            tone(600, 0.25, "sine", 0.12);
        }, 200);
    }

    // --------------------------------------
    // ENERGY ACTIVATION
    // --------------------------------------

    function activateEnergy() {

        tone(300, 0.15, "sine", 0.15);

        setTimeout(() => {
            tone(450, 0.15, "sine", 0.15);
        }, 120);

        setTimeout(() => {
            tone(650, 0.3, "sine", 0.15);
        }, 240);
    }

    // --------------------------------------
    // MISSION COMPLETED
    // --------------------------------------

    function missionComplete() {

        const notes = [523, 659, 784, 1046];

        notes.forEach((frequency, index) => {
            setTimeout(() => {
                tone(frequency, 0.4, "sine", 0.18);
            }, index * 170);
        });
    }

    // --------------------------------------
    // VICTORY
    // --------------------------------------

    function victory() {

        const notes = [523, 659, 784, 1046, 1318];

        notes.forEach((frequency, index) => {
            setTimeout(() => {
                tone(frequency, 0.55, "triangle", 0.2);
            }, index * 220);
        });
    }

    // --------------------------------------
    // BACKGROUND NATURE AMBIENCE
    // --------------------------------------

    function startBackground() {

        resume();

        if (!soundEnabled || ambienceTimer) return;

        createWind();

        birdChirp();

        ambienceTimer = setInterval(() => {

            if (!soundEnabled) return;

            birdChirp();

            if (Math.random() > 0.55) {
                waterSound();
            }

        }, 3500);
    }

    // --------------------------------------
    // STOP BACKGROUND AUDIO
    // --------------------------------------

    function stopBackground() {

        if (ambienceTimer) {
            clearInterval(ambienceTimer);
            ambienceTimer = null;
        }

        if (windSource) {
            try {
                windSource.stop();
            } catch (error) {}

            windSource = null;
        }
    }

    // --------------------------------------
    // SOUND ON / OFF
    // --------------------------------------

    function toggleSound() {

        soundEnabled = !soundEnabled;

        if (!soundEnabled) {
            stopBackground();
        }

        return soundEnabled;
    }

    function setVolume(value) {

        initialize();

        masterVolume.gain.value =
            Math.max(0, Math.min(1, value));
    }

    return {
        startBackground,
        stopBackground,
        toggleSound,
        setVolume,
        footstep,
        jump,
        plantTree,
        recycle,
        repairWater,
        activateEnergy,
        missionComplete,
        victory,
        waterSound
    };
}
