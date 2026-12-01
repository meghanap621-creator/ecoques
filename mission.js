
export const missionList = [
    {
        name: "Forest Guardian",
        type: "tree",
        objective: "Plant 5 trees",
        required: 5,
        completed: 0
    },
    {
        name: "Plastic Destroyer",
        type: "plastic",
        objective: "Collect 5 plastic items",
        required: 5,
        completed: 0
    },
    {
        name: "Water Protector",
        type: "water",
        objective: "Repair 3 water leaks",
        required: 3,
        completed: 0
    },
    {
        name: "Energy Saver",
        type: "energy",
        objective: "Activate 3 clean energy devices",
        required: 3,
        completed: 0
    }
];

export class MissionManager {
    constructor(onUpdate = () => {}) {
        this.missions = missionList.map(m => ({ ...m }));
        this.current = 0;
        this.score = 0;
        this.onUpdate = onUpdate;
    }

    getCurrentMission() {
        return this.missions[this.current] || null;
    }

    completeAction(type) {
        const mission = this.getCurrentMission();

        if (!mission || mission.type !== type) {
            return false;
        }

        mission.completed++;

        if (mission.completed >= mission.required) {
            this.score += 100;
            this.current++;
        }

        this.onUpdate(this);
        return true;
    }

    getProgress() {
        const mission = this.getCurrentMission();

        if (!mission) return 100;

        return Math.round(
            mission.completed / mission.required * 100
        );
    }

    isFinished() {
        return this.current >= this.missions.length;
    }
}
