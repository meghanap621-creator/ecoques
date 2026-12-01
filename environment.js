
export function createEnvironment(THREE, scene) {
    const sun = new THREE.DirectionalLight(0xffe6b0, 2);
    sun.position.set(-30, 50, 20);
    sun.castShadow = true;
    scene.add(sun);

    const clouds = [];

    for (let i = 0; i < 10; i++) {
        const cloud = new THREE.Group();

        for (let j = 0; j < 4; j++) {
            const part = new THREE.Mesh(
                new THREE.SphereGeometry(2.5, 10, 8),
                new THREE.MeshStandardMaterial({
                    color: 0xffffff,
                    transparent: true,
                    opacity: 0.8
                })
            );

            part.position.x = j * 2;
            cloud.add(part);
        }

        cloud.position.set(
            Math.random() * 100 - 50,
            30 + Math.random() * 15,
            Math.random() * 100 - 50
        );

        scene.add(cloud);
        clouds.push(cloud);
    }

    const animals = [];

    for (let i = 0; i < 5; i++) {
        const animal = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.SphereGeometry(0.55, 12, 10),
            new THREE.MeshStandardMaterial({
                color: 0x9b704b
            })
        );

        body.scale.set(1.4, 0.8, 0.7);
        animal.add(body);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.3, 12, 10),
            new THREE.MeshStandardMaterial({
                color: 0x9b704b
            })
        );

        head.position.set(0.65, 0.25, 0);
        animal.add(head);

        animal.position.set(
            Math.random() * 60 - 30,
            0.6,
            Math.random() * 60 - 30
        );

        scene.add(animal);

        animals.push({
            object: animal,
            direction: Math.random() * Math.PI * 2
        });
    }

    return { sun, clouds, animals };
}

export function updateEnvironment(environment, delta) {
    for (const cloud of environment.clouds) {
        cloud.position.x += delta * 0.7;

        if (cloud.position.x > 110) {
            cloud.position.x = -110;
        }
    }

    for (const animal of environment.animals) {
        animal.object.position.x +=
            Math.sin(animal.direction) * delta;

        animal.object.position.z +=
            Math.cos(animal.direction) * delta;

        animal.object.rotation.y = animal.direction;
    }
}

export function setDayNight(environment, THREE, hour) {
    const night = hour < 6 || hour >= 18;

    environment.sun.intensity = night ? 0.15 : 2;

    environment.sun.color.set(
        night ? 0x9bb8ff : 0xffe6b0
    );
}
