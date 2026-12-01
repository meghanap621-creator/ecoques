import * as THREE from "three";
export function createPlayer(THREE, scene) {
    const hero = new THREE.Group();

    const suit = new THREE.MeshStandardMaterial({
        color: 0x174c31
    });

    const skin = new THREE.MeshStandardMaterial({
        color: 0xc88e68
    });

    const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.55, 0.9, 5, 10),
        suit
    );
    body.position.y = 1.5;
    hero.add(body);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 20, 16),
        skin
    );
    head.position.y = 2.55;
    hero.add(head);

    const cape = new THREE.Mesh(
        new THREE.ConeGeometry(0.7, 1.7, 8),
        new THREE.MeshStandardMaterial({
            color: 0x078343,
            side: THREE.DoubleSide
        })
    );
    cape.position.set(0, 1.35, -0.55);
    hero.add(cape);

    const legMaterial = suit;

    const legs = [];

    for (const x of [-0.25, 0.25]) {
        const leg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.19, 0.9, 10),
            legMaterial
        );
        leg.position.set(x, 0.55, 0);
        hero.add(leg);
        legs.push(leg);
    }

    hero.position.set(0, 0, 0);
    scene.add(hero);

    return {
        hero,
        legs,
        cape,
        velocityY: 0,
        onGround: true,
        walkTime: 0
    };
}

export function movePlayer(
    player,
    keys,
    cameraYaw,
    delta
) {
    const hero = player.hero;

    let forward =
        Number(keys.KeyW || keys.ArrowUp) -
        Number(keys.KeyS || keys.ArrowDown);

    let side =
        Number(keys.KeyD || keys.ArrowRight) -
        Number(keys.KeyA || keys.ArrowLeft);

    if (forward || side) {
        const direction = new THREE.Vector3(
            Math.sin(cameraYaw), 0, Math.cos(cameraYaw)
        );

        const right = new THREE.Vector3(
            Math.cos(cameraYaw), 0, -Math.sin(cameraYaw)
        );

        const movement = direction
            .multiplyScalar(forward)
            .add(right.multiplyScalar(side))
            .normalize();

        const speed = keys.ShiftLeft ? 9 : 5;

        hero.position.addScaledVector(
            movement,
            speed * delta
        );

        hero.rotation.y = Math.atan2(
            movement.x,
            movement.z
        );

        player.walkTime += delta * 10;

        player.legs[0].rotation.x =
            Math.sin(player.walkTime) * 0.55;

        player.legs[1].rotation.x =
            -Math.sin(player.walkTime) * 0.55;
    } else {
        player.legs.forEach(leg => {
            leg.rotation.x *= 0.8;
        });
    }

    player.velocityY -= 20 * delta;
    hero.position.y += player.velocityY * delta;

    if (hero.position.y <= 0) {
        hero.position.y = 0;
        player.velocityY = 0;
        player.onGround = true;
    }

    player.cape.rotation.z =
        Math.sin(player.walkTime) * 0.04;
}

export function jumpPlayer(player) {
    if (!player.onGround) return;

    player.velocityY = 8;
    player.onGround = false;
}
