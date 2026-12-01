
export function updateGameUI(data) {

    const setText = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };

    const setWidth = (id, value) => {
        const element = document.getElementById(id);
        if (element) {
            element.style.width =
                Math.max(0, Math.min(100, value)) + "%";
        }
    };

    setText("score", data.score ?? 0);
    setText("level", data.level ?? 1);
    setWidth("healthBar", data.health ?? 100);
    setWidth("energyBar", data.energy ?? 100);

    if (data.mission) {
        setText("questName", data.mission.name);
        setText("questText", data.mission.objective);

        const percentage = Math.round(
            data.mission.completed /
            data.mission.required * 100
        );

        setWidth("questProgress", percentage);

        setText(
            "progressText",
            `${data.mission.completed} / ${data.mission.required} actions`
        );
    }
}

export function showGameMessage(message) {
    const toast = document.getElementById("toast");

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showGameMessage.timer);

    showGameMessage.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}
