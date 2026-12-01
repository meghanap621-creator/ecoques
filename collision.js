
export function createCollisionSystem() {

    const obstacles = [];

    function addObstacle(object, radius = 2) {
        obstacles.push({ object, radius });
    }

    function canMoveTo(position, playerRadius = 0.8) {

        for (const obstacle of obstacles) {

            const distance = position.distanceTo(
                obstacle.object.position
            );

            if (distance < playerRadius + obstacle.radius) {
                return false;
            }
        }

        return true;
    }

    function moveSafely(player, movement) {

        const nextPosition = player.position.clone()
            .add(movement);

        if (canMoveTo(nextPosition)) {
            player.position.copy(nextPosition);
            return true;
        }

        return false;
    }

    return {
        addObstacle,
        canMoveTo,
        moveSafely
    };
}
