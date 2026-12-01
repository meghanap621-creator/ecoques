
export function createBuilder(THREE, scene) {

    const materials = {
        tree: 0x348b43,
        bin: 0x168c55,
        solar: 0x174d83,
        wind: 0xe8e8df
    };

    function buildTree(x, z) {
        const group = new THREE.Group();

        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.4, 3, 8),
            new THREE.MeshStandardMaterial({ color: 0x75482a })
        );
        trunk.position.y = 1.5;
        group.add(trunk);

        const leaves = new THREE.Mesh(
            new THREE.SphereGeometry(1.5, 12, 12),
            new THREE.MeshStandardMaterial({
                color: materials.tree
            })
        );
        leaves.position.y = 3.5;
        group.add(leaves);

        group.position.set(x, 0, z);
        scene.add(group);
        return group;
    }

    function buildBin(x, z) {
        const bin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.6, 0.7, 1.5, 12),
            new THREE.MeshStandardMaterial({
                color: materials.bin
            })
        );

        bin.position.set(x, 0.75, z);
        scene.add(bin);
        return bin;
    }

    function buildSolar(x, z) {
        const panel = new THREE.Mesh(
            new THREE.BoxGeometry(3, 0.15, 2),
            new THREE.MeshStandardMaterial({
                color: materials.solar,
                metalness: 0.5,
                roughness: 0.3
            })
        );

        panel.position.set(x, 1.2, z);
        panel.rotation.x = -0.2;
        scene.add(panel);
        return panel;
    }

    function buildWind(x, z) {
        const turbine = new THREE.Group();

        const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.15, 0.25, 9, 10),
            new THREE.MeshStandardMaterial({
                color: materials.wind
            })
        );

        pole.position.y = 4.5;
        turbine.add(pole);

        const rotor = new THREE.Group();
        rotor.position.y = 9;
        turbine.add(rotor);

        for (let i = 0; i < 3; i++) {
            const blade = new THREE.Mesh(
                new THREE.BoxGeometry(0.2, 3.5, 0.15),
                new THREE.MeshStandardMaterial({
                    color: 0xffffff
                })
            );

            blade.position.y = 1.8;
            blade.rotation.z = i * Math.PI * 2 / 3;
            rotor.add(blade);
        }

        turbine.position.set(x, 0, z);
        scene.add(turbine);

        return { turbine, rotor };
    }

    return {
        buildTree,
        buildBin,
        buildSolar,
        buildWind
    };
}
