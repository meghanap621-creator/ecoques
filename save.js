
const SAVE_KEY = "ecoHeroSaveData";

export function saveGame(data) {
    const saveData = {
        score: data.score,
        health: data.health,
        energy: data.energy,
        missionIndex: data.missionIndex,
        missions: data.missions,
        playerPosition: data.playerPosition,
        savedAt: new Date().toISOString()
    };

    try {
        localStorage.setItem(
            SAVE_KEY,
            JSON.stringify(saveData)
        );

        return true;
    } catch (error) {
        console.error("Could not save game:", error);
        return false;
    }
}

export function loadGame() {
    try {
        const saved = localStorage.getItem(SAVE_KEY);

        if (!saved) return null;

        return JSON.parse(saved);
    } catch (error) {
        console.error("Could not load saved game:", error);
        return null;
    }
}

export function deleteSave() {
    localStorage.removeItem(SAVE_KEY);
}
