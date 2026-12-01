
import * as THREE from "three";
import { createAudioManager } from "./audio.js";

/* =====================================================
   ECO HERO – ECOQUEST: SAVE THE PLANET
   Complete game.js
===================================================== */

const audio = createAudioManager();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 35, 140);

const camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.1,
    500
);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

document.body.appendChild(renderer.domElement);

renderer.domElement.style.position = "fixed";
renderer.domElement.style.inset = "0";
renderer.domElement.style.zIndex = "0";

/* =====================================================
   GAME STATE
===================================================== */

const game = {
    started: false,
    tutorialComplete: false,
    tutorialActive: false,
    carryingGarbage: 0,
    score: Number(localStorage.getItem("ecoHeroScore")) || 0,
    health: 100,
    energy: 100,
    hunger: 100,
    seeds: 5,
    wood: 0,
    soil: 0,
    stone: 0,
    bricks: 0,
    food: 3,
    recycled: 0,
    waste: 0,
    day: 1,
    timeOfDay: 8,
    season: 0,
    level: 1,
    buildingMode: false,
    selectedBuilding: "tree",
    completed: Array(50).fill(false),
    missionProgress: Array(50).fill(0),
    lastFootstep: 0,
    won: false,
    campaignLost: false
};

const LEVELS_PER_CAMPAIGN = 5;
const CHALLENGES_PER_LEVEL = 10;
const levelThemes = [
    { season: "SPRING", ground: 0x568b43, grassTop: 0x4f982f, soil: 0x72502f, leaves: 0x287b39, sky: 0x82cfff, water: 0x208ed0 },
    { season: "SUMMER", ground: 0x7b9140, grassTop: 0x9eab45, soil: 0x8a6232, leaves: 0x497b32, sky: 0x71bff0, water: 0x2588b7 },
    { season: "AUTUMN", ground: 0x897342, grassTop: 0xb17a43, soil: 0x715031, leaves: 0xb4572b, sky: 0xc49b7a, water: 0x477f91 },
    { season: "WINTER", ground: 0xa2ada7, grassTop: 0xd3ddd3, soil: 0x6d7068, leaves: 0x829c91, sky: 0xaec4d4, water: 0x7ab5c5 },
    { season: "MONSOON", ground: 0x347457, grassTop: 0x4d9a64, soil: 0x564633, leaves: 0x25a16e, sky: 0x689fa8, water: 0x157b9e }
];
const levelChallengeTitles = [
    [
        "Spring litter patrol", "Start the recycling loop", "Patch a spring water line",
        "Grow the spring harvest", "Meet the community gardeners", "Plant native spring trees",
        "Power the clean-energy network", "Expand the shared harvest", "Protect the spring waterway",
        "Clean the spring watershed"
    ],
    [
        "Clear summer-season litter", "Sort summer community waste", "Repair drought-stressed pipes",
        "Grow heat-resilient food", "Check in with summer residents", "Plant summer shade trees",
        "Boost community solar", "Expand drought-resilient plots", "Protect the summer waterway",
        "Clean the summer watershed"
    ],
    [
        "Collect harvest-season litter", "Recycle farm plastic", "Repair irrigation leaks",
        "Grow the autumn food-bank harvest", "Meet farm communities", "Restore the autumn woodland",
        "Connect clean-energy devices", "Expand community allotments", "Protect the autumn stream",
        "Clean the harvest watershed"
    ],
    [
        "Clear litter from winter routes", "Sort winter community waste", "Repair winter water leaks",
        "Grow winter greenhouse food", "Visit neighbors during winter", "Plant a winter shelterbelt",
        "Keep the clean-energy grid active", "Expand protected winter gardens", "Protect the winter waterway",
        "Clean the spring-source watershed"
    ],
    [
        "Clear storm-borne plastic", "Recycle monsoon debris", "Repair monsoon water leaks",
        "Grow flood-resilient food", "Help residents prepare for floods", "Replant erosion-control trees",
        "Power the monsoon community", "Expand raised garden plots", "Protect riverbanks from erosion",
        "Clean the monsoon watershed"
    ]
];

function getLevelTheme(level = game.level) {
    return levelThemes[Math.max(0, Math.min(LEVELS_PER_CAMPAIGN - 1, level - 1))];
}

const keys = {};

let cameraYaw = 0;
let cameraPitch = 0.28;
let mouseDown = false;
let jumpVelocity = 0;
let isGrounded = true;
let walkTime = 0;

const clock = new THREE.Clock();

const interactables = [];
const obstacles = [];
const buildings = [];
const treeResources = [];
const cropPlots = [];
const villagers = [];
const animals = [];
const homes = [];
let survivalElapsed = 0;
let hungerWarning = 100;
const dayLength = 240;
const tutorialPages = [
    {
        title: "Move around your world",
        text: "Use W A S D to walk. Move the mouse to look around. The map shows where you are, the village, river, and your current EcoQuest location."
    },
    {
        title: "Gather and restore",
        text: "Press E near seeds, soil, stone, trees, leaking pipes, crops, clean-energy devices, or villagers. Mature trees provide wood and seeds. Follow the glowing quest marker."
    },
    {
        title: "Pick up and recycle litter",
        text: "Press P beside plastic litter to pick it up. Carry it to the recycling-bin location shown by your quest, then press T to put it in the bin. You must do both steps."
    },
    {
        title: "Stay alive and begin Day 1",
        text: "Press F to eat fruit or harvested crops before hunger empties. Press N at night near a house to sleep. Press B to build. Complete five seasonal levels—10 challenges each—before Day 10 ends. Your first challenge begins when you continue."
    }
];
let tutorialPageIndex = 0;

/* =====================================================
   UI CREATION
===================================================== */

function createElement(tag, id, parent = document.body) {
    let element = document.getElementById(id);

    if (!element) {
        element = document.createElement(tag);
        element.id = id;
        parent.appendChild(element);
    }

    return element;
}

const startScreen = document.getElementById("startScreen");
const gameUI = document.getElementById("gameUI");
const buildPanel = document.getElementById("buildPanel");
const winScreen = document.getElementById("missionComplete");

/* =====================================================
   LIGHTING
===================================================== */

const ambientLight = new THREE.HemisphereLight(
    0xcceeff,
    0x49633a,
    2
);

scene.add(ambientLight);

const sunlight = new THREE.DirectionalLight(0xffffff, 2.4);
sunlight.position.set(-40, 70, 35);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
sunlight.shadow.camera.left = -100;
sunlight.shadow.camera.right = 100;
sunlight.shadow.camera.top = 100;
sunlight.shadow.camera.bottom = -100;

scene.add(sunlight);

/* =====================================================
   MATERIALS
===================================================== */

const materials = {
    grass: new THREE.MeshStandardMaterial({
        color: 0x568b43,
        roughness: 1
    }),

    darkGrass: new THREE.MeshStandardMaterial({
        color: 0x315c30,
        roughness: 1
    }),

    wood: new THREE.MeshStandardMaterial({
        color: 0x79502d
    }),

    leaves: new THREE.MeshStandardMaterial({
        color: 0x1d7135,
        roughness: 1
    }),

    rock: new THREE.MeshStandardMaterial({
        color: 0x777c78,
        roughness: 1
    }),

    water: new THREE.MeshStandardMaterial({
        color: 0x208ed0,
        transparent: true,
        opacity: 0.78,
        roughness: 0.2,
        metalness: 0.15
    })
};

/* =====================================================
   GROUND AND LANDSCAPE
===================================================== */

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(250, 250, 50, 50),
    materials.grass
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
ground.position.y = -0.1;
scene.add(ground);

// Minecraft-style block grid and soil patches.
const soilMaterial = new THREE.MeshStandardMaterial({ color: getLevelTheme().soil, roughness: 1 });
const grassTopMaterial = new THREE.MeshStandardMaterial({ color: getLevelTheme().grassTop, roughness: 1 });

function applyLevelTheme() {
    const theme = getLevelTheme();
    game.season = game.level - 1;
    scene.background.setHex(theme.sky);
    scene.fog.color.setHex(theme.sky);
    materials.grass.color.setHex(theme.ground);
    materials.water.color.setHex(theme.water);
    soilMaterial.color.setHex(theme.soil);
    grassTopMaterial.color.setHex(theme.grassTop);
    treeResources.forEach(tree => tree.userData.leafMaterial?.color.setHex(theme.leaves));
}

for (let x = -100; x <= 100; x += 10) {
    for (let z = -100; z <= 100; z += 10) {
        if (Math.random() > 0.82) {
            const block = new THREE.Mesh(
                new THREE.BoxGeometry(9.6, 0.12, 9.6),
                Math.random() > 0.5 ? grassTopMaterial : soilMaterial
            );
            block.position.set(x, -0.02, z);
            block.receiveShadow = true;
            scene.add(block);
        }
    }
}

function createMountain(x, z, height, radius) {
    const mountain = new THREE.Mesh(
        new THREE.ConeGeometry(radius, height, 8),
        new THREE.MeshStandardMaterial({
            color: 0x64746b,
            roughness: 1
        })
    );

    mountain.position.set(x, height / 2 - 1, z);
    mountain.castShadow = true;
    mountain.receiveShadow = true;
    scene.add(mountain);

    const snow = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.27, height * 0.23, 8),
        new THREE.MeshStandardMaterial({ color: 0xe8f3ef })
    );

    snow.position.set(x, height * 0.86, z);
    scene.add(snow);
}

for (let i = 0; i < 18; i++) {
    createMountain(
        Math.sin(i * 3) * 100,
        -85 + i * 9,
        22 + Math.random() * 25,
        12 + Math.random() * 12
    );
}

/* =====================================================
   TREES
===================================================== */

function createTree(x, z, size = 1, saveAsBuilding = false) {
    const group = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.BoxGeometry(0.65 * size, 3 * size, 0.65 * size),
        materials.wood
    );

    trunk.position.y = 1.5 * size;
    trunk.castShadow = true;
    group.add(trunk);

    const leafMaterial = new THREE.MeshStandardMaterial({ color: getLevelTheme().leaves });

    const crown = new THREE.Mesh(
        new THREE.BoxGeometry(3.8 * size, 3.2 * size, 3.8 * size),
        leafMaterial
    );

    crown.position.y = 4 * size;
    crown.castShadow = true;
    group.add(crown);

    group.position.set(x, 0, z);
    group.userData.leafMaterial = leafMaterial;
    if (saveAsBuilding) {
        group.scale.setScalar(0.25);
        group.userData.growth = 0;
        group.userData.planted = true;
    } else {
        group.userData.growth = 1;
    }
    scene.add(group);
    treeResources.push(group);

    if (saveAsBuilding) {
        group.userData.kind = "tree";
        buildings.push(group);
    }

    return group;
}

function createCropPlot(x, z) {
    const plot = new THREE.Group();
    const dirt = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.25, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x68472c })
    );
    dirt.position.y = 0.1;
    plot.add(dirt);

    const stalks = [];
    for (let i = 0; i < 4; i++) {
        const stalk = new THREE.Group();
        const stem = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 1, 0.18),
            new THREE.MeshStandardMaterial({ color: 0x4c9a35 })
        );
        stem.position.y = 0.5;
        stalk.add(stem);
        for (const side of [-1, 1]) {
            const leaf = new THREE.Mesh(
                new THREE.BoxGeometry(0.55, 0.16, 0.2),
                new THREE.MeshStandardMaterial({ color: 0x78b843 })
            );
            leaf.position.set(side * 0.25, 0.65, 0);
            leaf.rotation.z = side * -0.3;
            stalk.add(leaf);
        }
        stalk.position.set(i % 2 ? 0.65 : -0.65, 0.2, i < 2 ? -0.65 : 0.65);
        stalk.scale.setScalar(0.05);
        plot.add(stalk);
        stalks.push(stalk);
    }

    const fruit = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.45, 0.45),
        new THREE.MeshStandardMaterial({ color: 0xe84c32 })
    );
    fruit.position.set(0, 1.3, 0);
    fruit.visible = false;
    plot.add(fruit);

    plot.position.set(x, 0, z);
    plot.userData.kind = "farm";
    scene.add(plot);
    cropPlots.push({ object: plot, stalks, fruit, growth: 0, harvested: false, regrow: 0 });
    buildings.push(plot);
    return plot;
}

for (let i = 0; i < 100; i++) {
    const x = (Math.random() - 0.5) * 180;
    const z = (Math.random() - 0.5) * 180;

    if (Math.abs(x) < 15 && Math.abs(z) < 15) continue;
    if (Math.abs(z - 25) < 7) continue;

    createTree(x, z, 0.8 + Math.random() * 0.8);
}

/* =====================================================
   ROCKS
===================================================== */

for (let i = 0; i < 35; i++) {
    const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1 + Math.random() * 2, 0),
        materials.rock
    );

    rock.position.set(
        (Math.random() - 0.5) * 180,
        0.7,
        (Math.random() - 0.5) * 180
    );

    rock.rotation.set(Math.random(), Math.random(), Math.random());
    rock.castShadow = true;
    scene.add(rock);
}

/* =====================================================
   RIVER
===================================================== */

const river = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 13),
    materials.water
);

river.rotation.x = -Math.PI / 2;
river.position.set(0, 0.08, 25);
scene.add(river);

for (let i = 0; i < 18; i++) {
    const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.7, 0),
        materials.rock
    );

    stone.position.set(
        (Math.random() - 0.5) * 130,
        0.3,
        18 + Math.random() * 14
    );

    scene.add(stone);
}

/* =====================================================
   HOUSES
===================================================== */

function createHouse(x, z, ecoBrick = false) {
    const house = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(7, 5, 7),
        new THREE.MeshStandardMaterial({ color: ecoBrick ? 0x9b6840 : 0xd8c6a1 })
    );

    body.position.y = 2.5;
    body.castShadow = true;
    house.add(body);

    const roof = ecoBrick
        ? new THREE.Mesh(
            new THREE.BoxGeometry(7.8, 0.8, 7.8),
            new THREE.MeshStandardMaterial({ color: 0x547b45 })
        )
        : new THREE.Mesh(
            new THREE.ConeGeometry(5.5, 3, 4),
            new THREE.MeshStandardMaterial({ color: 0x8d392b })
        );

    roof.position.y = ecoBrick ? 5.4 : 6.5;
    roof.rotation.y = ecoBrick ? 0 : Math.PI / 4;
    roof.castShadow = true;
    house.add(roof);

    const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 2.6, 0.2),
        materials.wood
    );

    door.position.set(0, 1.3, 3.6);
    house.add(door);

    house.position.set(x, 0, z);
    scene.add(house);
    homes.push(house);
    if (ecoBrick) {
        house.userData.kind = "house";
        buildings.push(house);
    }
    return house;
}

createHouse(-25, -20);
createHouse(25, -35);
createHouse(35, 15);
createHouse(-40, -35);
createHouse(45, 0);

function createCityBlock(x, z, width, height, color) {
    const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, width),
        new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
    );
    building.position.set(x, height / 2, z);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);

    for (let floor = 1; floor < Math.floor(height / 3); floor++) {
        for (const side of [-1, 1]) {
            const windowMesh = new THREE.Mesh(
                new THREE.BoxGeometry(1.2, 1.2, 0.15),
                new THREE.MeshStandardMaterial({
                    color: 0x9bd8e8,
                    emissive: 0x183849
                })
            );
            windowMesh.position.set(
                x + side * (width * 0.25),
                floor * 3,
                z + width / 2 + 0.1
            );
            scene.add(windowMesh);
        }
    }
}

for (let i = 0; i < 5; i++) {
    createCityBlock(65 + (i % 2) * 12, 12 + i * 12, 9, 10 + (i % 3) * 4, [
        0x9c9b8e, 0x9a7761, 0x6e8791, 0xb18a5c
    ][i % 4]);
}

function createVoxelPerson(x, z, shirtColor, name) {
    const person = new THREE.Group();
    const shirt = new THREE.MeshStandardMaterial({ color: shirtColor });
    const trousers = new THREE.MeshStandardMaterial({ color: 0x34445b });
    const skinTone = new THREE.MeshStandardMaterial({ color: 0xc98d68 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.45), shirt);
    torso.position.y = 1.45;
    person.add(torso);

    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), skinTone);
    headMesh.position.y = 2.3;
    person.add(headMesh);

    for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 0.35), trousers);
        leg.position.set(side * 0.2, 0.55, 0);
        person.add(leg);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.85, 0.35), shirt);
        arm.position.set(side * 0.55, 1.45, 0);
        person.add(arm);
    }

    person.position.set(x, 0, z);
    person.userData.name = name;
    scene.add(person);
    villagers.push({ object: person, origin: new THREE.Vector3(x, 0, z), phase: Math.random() * 8 });
}

createVoxelPerson(-10, -25, 0xc88440, "Mira");
createVoxelPerson(8, -31, 0x4c79aa, "Tavi");
createVoxelPerson(30, 8, 0x795b9f, "Nori");
createVoxelPerson(66, 20, 0x4f8966, "City resident");
createVoxelPerson(76, 40, 0xc35f53, "City resident");

function createAnimal(x, z, color, size = 1) {
    const animal = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2 * size, 0.7 * size, 0.65 * size), coat);
    body.position.y = 0.8 * size;
    animal.add(body);
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.5 * size, 0.5 * size, 0.5 * size), coat);
    headMesh.position.set(0.65 * size, 1.05 * size, 0);
    animal.add(headMesh);
    for (const side of [-1, 1]) {
        for (const front of [-1, 1]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18 * size, 0.55 * size, 0.18 * size), coat);
            leg.position.set(front * 0.35 * size, 0.3 * size, side * 0.2 * size);
            animal.add(leg);
        }
    }
    animal.position.set(x, 0, z);
    scene.add(animal);
    animals.push({ object: animal, origin: new THREE.Vector3(x, 0, z), phase: Math.random() * 8 });
}

createAnimal(-22, -15, 0x9a7048, 1);
createAnimal(18, -12, 0xe7e0c8, 0.8);
createAnimal(4, 8, 0x777777, 0.65);
createAnimal(-55, 12, 0xa86a38, 1.2);

/* =====================================================
   SOLAR PANELS
===================================================== */

function createSolarPanel(x, z) {
    const group = new THREE.Group();

    const base = new THREE.Mesh(
        new THREE.BoxGeometry(5, 0.3, 3),
        new THREE.MeshStandardMaterial({
            color: 0x123a59,
            metalness: 0.6,
            roughness: 0.3
        })
    );

    base.position.y = 1.6;
    base.rotation.x = -0.25;
    group.add(base);

    const support = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 1.6, 0.3),
        materials.rock
    );

    support.position.y = 0.8;
    group.add(support);

    group.position.set(x, 0, z);
    scene.add(group);
}

createSolarPanel(-35, 45);
createSolarPanel(-28, 45);
createSolarPanel(-21, 45);

/* =====================================================
   WIND TURBINES
===================================================== */

function createWindTurbine(x, z) {
    const group = new THREE.Group();

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.4, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xdfe5e5 })
    );

    pole.position.y = 6;
    group.add(pole);

    const rotor = new THREE.Group();
    rotor.position.y = 11.5;

    const hub = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
    );

    rotor.add(hub);

    for (let i = 0; i < 3; i++) {
        const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.35, 5, 0.2),
            new THREE.MeshStandardMaterial({ color: 0xf5f5f5 })
        );

        blade.position.y = 2.6;
        blade.rotation.z = i * Math.PI * 2 / 3;
        rotor.add(blade);
    }

    group.add(rotor);
    group.position.set(x, 0, z);
    scene.add(group);

    return rotor;
}

const turbines = [
    createWindTurbine(45, -45),
    createWindTurbine(55, -45),
    createWindTurbine(65, -45)
];

/* =====================================================
   PLAYER CHARACTER
===================================================== */

const player = new THREE.Group();

const skin = new THREE.MeshStandardMaterial({ color: 0xc58c65 });
const suit = new THREE.MeshStandardMaterial({
    color: 0x1765a5,
    roughness: 0.7
});

const darkSuit = new THREE.MeshStandardMaterial({
    color: 0x102f53
});

const capeMaterial = new THREE.MeshStandardMaterial({
    color: 0xc51f30,
    side: THREE.DoubleSide
});

const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.5, 0.7),
    suit
);

body.position.y = 2.1;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.9, 0.9),
    skin
);

head.position.y = 3.35;
head.castShadow = true;
player.add(head);

const hair = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.25, 0.94),
    new THREE.MeshStandardMaterial({ color: 0x30251f })
);

hair.position.y = 3.75;
player.add(hair);

function createLimb(x, y, material, height = 1.2) {
    const limb = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, height, 0.38),
        material
    );

    limb.position.set(x, y, 0);
    limb.castShadow = true;
    player.add(limb);

    return limb;
}

const leftLeg = createLimb(-0.3, 0.75, darkSuit);
const rightLeg = createLimb(0.3, 0.75, darkSuit);
const leftArm = createLimb(-0.8, 2.1, suit, 0.7);
const rightArm = createLimb(0.8, 2.1, suit, 0.7);

const cape = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.8, 0.12),
    capeMaterial
);

cape.position.set(0, 2.1, -0.72);
cape.rotation.x = -0.12;
player.add(cape);

player.position.set(0, 0, -8);
scene.add(player);

/* =====================================================
   MISSION OBJECTS
===================================================== */

const missionObjects = [];

function addInteractable(type, x, z, color, label) {
    const object = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.18
    });

    if (type === "pipe") {
        const pipeMaterial = new THREE.MeshStandardMaterial({ color: 0x737f86, metalness: 0.45 });
        const pipe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.35), pipeMaterial);
        pipe.position.y = 0.3;
        object.add(pipe);
        const joint = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.8), pipeMaterial);
        joint.position.set(0.7, 0.3, 0);
        object.add(joint);
        const leak = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.35, 0.2), material);
        leak.position.set(0.7, 0.9, 0);
        object.add(leak);
        object.userData.leak = leak;
        object.position.set(x, 0, z);
    } else {
        const geometry = type === "recycler"
            ? new THREE.BoxGeometry(0.9, 1.2, 0.9)
            : new THREE.BoxGeometry(0.8, 0.8, 0.8);
        const pickup = new THREE.Mesh(geometry, material);
        pickup.castShadow = true;
        pickup.position.y = 0.7;
        object.add(pickup);

        if (type === "seed") {
            const leaf = new THREE.Mesh(
                new THREE.BoxGeometry(0.35, 0.55, 0.15),
                new THREE.MeshStandardMaterial({ color: 0x8fe24b })
            );
            leaf.position.set(0.25, 1.1, 0);
            leaf.rotation.z = -0.5;
            object.add(leaf);
        }

        if (type === "recycler") {
            const sign = new THREE.Mesh(
                new THREE.BoxGeometry(0.5, 0.25, 0.08),
                new THREE.MeshStandardMaterial({ color: 0xe7f4df })
            );
            sign.position.set(0, 0.8, 0.49);
            object.add(sign);
        }

        object.position.set(x, 0, z);
    }

    scene.add(object);

    const data = {
        type,
        object,
        label,
        leak: object.userData.leak || null,
        used: false
    };

    interactables.push(data);
    missionObjects.push(data);

    return data;
}

// Mission 1: Forest Guardian
for (let i = 0; i < 5; i++) {
    addInteractable(
        "seed",
        -30 + i * 5,
        -5 - (i % 2) * 5,
        0x9dff43,
        "Collect a seed"
    );
}

// Mission 2: Plastic Destroyer
for (let i = 0; i < 5; i++) {
    addInteractable(
        "plastic",
        -35 + i * 13,
        25 + (i % 2) * 2,
        0xffd43b,
        "Collect river plastic"
    );
}

// Mission 3: Water Protector
for (let i = 0; i < 3; i++) {
    addInteractable(
        "pipe",
        15 + i * 7,
        45,
        0x43c8ff,
        "Repair leaking pipe"
    );
}

// Mission 4: Energy Saver
for (let i = 0; i < 3; i++) {
    addInteractable(
        "energy",
        35 + i * 7,
        -30,
        0xffed58,
        "Activate clean energy"
    );
}

for (let i = 0; i < 10; i++) {
    addInteractable(
        "plastic",
        36 + (i % 5) * 5,
        32 + Math.floor(i / 5) * 7,
        i % 2 ? 0xf2a53c : 0xe76f51,
        "Collect village plastic"
    );
}

for (let i = 0; i < 8; i++) {
    addInteractable("soil", -48 + (i % 4) * 5, -12 + Math.floor(i / 4) * 7, 0x8b542f, "Collect soil");
    addInteractable("stone", 48 + (i % 4) * 5, -8 + Math.floor(i / 4) * 7, 0x909897, "Collect stone");
}

for (let i = 0; i < 6; i++) {
    addInteractable("fruit", -23 + i * 7, -48 + (i % 2) * 5, 0xe34b32, "Pick an apple");
}

addInteractable("recycler", 2, -3, 0x14954d, "Recycle collected plastic");

/* =====================================================
   MISSION INFORMATION
===================================================== */

const questAreas = {
    litter: [
        { name: "Riverbank", x: 0, z: 21 },
        { name: "City park", x: 66, z: 20 },
        { name: "Village lane", x: 30, z: 10 },
        { name: "South river bend", x: -55, z: 24 },
        { name: "Market square", x: 75, z: 43 }
    ],
    pipes: [
        { name: "River waterworks", x: 15, z: 45 },
        { name: "East village pipes", x: 42, z: 14 },
        { name: "City water line", x: 70, z: 32 },
        { name: "South pump", x: -45, z: 40 },
        { name: "North stream", x: -12, z: 52 }
    ],
    farms: [
        { name: "Village garden", x: -25, z: -20 },
        { name: "Meadow plots", x: 12, z: -42 },
        { name: "East community field", x: 40, z: -10 },
        { name: "Forest edge garden", x: -42, z: -36 },
        { name: "City allotment", x: 60, z: 5 }
    ],
    residents: [
        { name: "Village square", x: -10, z: -25 },
        { name: "North homes", x: 8, z: -31 },
        { name: "East homes", x: 30, z: 8 },
        { name: "City neighborhood", x: 66, z: 20 },
        { name: "Market district", x: 76, z: 40 }
    ],
    reforestation: [
        { name: "Western forest edge", x: -65, z: -55 },
        { name: "North meadow grove", x: -30, z: -78 },
        { name: "East field shelterbelt", x: 45, z: -55 },
        { name: "Highland woodland", x: 82, z: -38 },
        { name: "City greenbelt", x: 48, z: 65 }
    ]
};

const missions = Array.from({ length: 50 }, (_, index) => {
    const level = Math.floor(index / CHALLENGES_PER_LEVEL) + 1;
    const day = Math.floor(index / 5) + 1;
    const slot = index % CHALLENGES_PER_LEVEL;
    const areaIndex = (level + index) % 5;
    const farmTarget = Math.ceil(level / 2);
    const collectionTarget = 3 + (level - 1) * 2;
    const blueprints = [
        {
            description: `Pick up ${collectionTarget} pieces of plastic with P.`,
            type: "garbage_pick",
            target: collectionTarget,
            area: questAreas.litter[areaIndex]
        },
        {
            description: `Collect, carry, and recycle ${collectionTarget} pieces of litter at the marked bin with T.`,
            type: "recycle",
            target: collectionTarget,
            area: { name: "Community recycling station", x: 2 + areaIndex * 2, z: -3 }
        },
        {
            description: `Find and repair ${level + 1} marked leaking pipes with E.`,
            type: "pipe",
            target: level + 1,
            area: questAreas.pipes[areaIndex]
        },
        {
            description: `Gather soil and seeds, then build ${farmTarget} crop plot${farmTarget === 1 ? "" : "s"} with B.`,
            type: "farm",
            target: farmTarget,
            area: questAreas.farms[areaIndex]
        },
        {
            description: `Visit ${farmTarget} local resident${farmTarget === 1 ? "" : "s"} near the marked neighborhood with E.`,
            type: "community",
            target: farmTarget,
            area: questAreas.residents[areaIndex]
        },
        {
            description: `Collect seeds and plant ${level} native tree${level === 1 ? "" : "s"} in the marked grove with B.`,
            type: "tree",
            target: level,
            area: questAreas.reforestation[areaIndex]
        },
        {
            description: `Activate ${level + 1} clean-energy markers with E.`,
            type: "energy",
            target: level + 1,
            area: {
                name: "Community solar field",
                x: 45 - (level - 1) * 12,
                z: -45 + (level - 1) * 12
            }
        },
        {
            description: `Build ${farmTarget + 1} crop plots at the marked community field with B.`,
            type: "farm",
            target: farmTarget + 1,
            area: questAreas.farms[(areaIndex + 2) % 5]
        },
        {
            description: `Repair ${level + 2} leaks along the marked waterway with E.`,
            type: "pipe",
            target: level + 2,
            area: questAreas.pipes[(areaIndex + 2) % 5]
        },
        {
            description: `Pick up ${collectionTarget + 1} pieces of plastic along the marked watershed with P.`,
            type: "garbage_pick",
            target: collectionTarget + 1,
            area: questAreas.litter[(areaIndex + 2) % 5]
        }
    ];
    const quest = blueprints[slot];
    return {
        name: levelChallengeTitles[level - 1][slot].toUpperCase(),
        description: quest.description,
        type: quest.type,
        target: quest.target,
        reward: 50 * level,
        day,
        level,
        location: quest.area
    };
});

let currentMission = 0;
let pendingLevelTransition = null;
let migratedCampaignSave = false;

function drawWorldMap() {
    const canvas = document.getElementById("worldMap");
    const context = canvas.getContext("2d");
    const theme = getLevelTheme();
    const width = canvas.width;
    const height = canvas.height;
    const mapX = x => (x + 115) / 230 * width;
    const mapY = z => (z + 115) / 230 * height;

    context.fillStyle = `#${theme.ground.toString(16).padStart(6, "0")}`;
    context.fillRect(0, 0, width, height);
    context.fillStyle = `#${theme.water.toString(16).padStart(6, "0")}`;
    context.fillRect(0, mapY(18), width, mapY(32) - mapY(18));
    context.fillStyle = "#a18a69";
    context.fillRect(mapX(-20), mapY(-40), mapX(45) - mapX(-20), mapY(5) - mapY(-40));
    context.fillStyle = "#8b8b83";
    context.fillRect(mapX(58), mapY(8), mapX(88) - mapX(58), mapY(55) - mapY(8));

    context.fillStyle = "#e9c27b";
    for (const villager of villagers) {
        context.fillRect(mapX(villager.origin.x) - 2, mapY(villager.origin.z) - 2, 4, 4);
    }

    context.fillStyle = "#84e3ff";
    for (const item of interactables) {
        if (item.used) continue;
        context.fillRect(mapX(item.object.position.x) - 1, mapY(item.object.position.z) - 1, 3, 3);
    }

    const activeQuest = pendingLevelTransition ? null : missions[currentMission];
    if (activeQuest) {
        const playerMapX = mapX(player.position.x);
        const playerMapY = mapY(player.position.z);
        const targetX = mapX(activeQuest.location.x);
        const targetY = mapY(activeQuest.location.z);

        context.save();
        context.setLineDash([5, 3]);
        context.strokeStyle = "#ff3939";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(playerMapX, playerMapY);
        context.lineTo(targetX, targetY);
        context.stroke();
        context.restore();

        context.fillStyle = "#e51f2b";
        context.strokeStyle = "#fff";
        context.lineWidth = 2;
        context.beginPath();
        context.arc(targetX, targetY, 5, 0, Math.PI * 2);
        context.fill();
        context.stroke();

        const label = activeQuest.location.name.toUpperCase();
        context.font = "bold 10px monospace";
        const maxLabelWidth = width - 8;
        const lines = [];
        for (const word of label.split(/\s+/)) {
            const previousLine = lines[lines.length - 1];
            const candidate = previousLine ? `${previousLine} ${word}` : word;
            if (previousLine && context.measureText(candidate).width > maxLabelWidth) {
                lines.push(word);
            } else if (previousLine) {
                lines[lines.length - 1] = candidate;
            } else {
                lines.push(word);
            }
        }
        const labelWidth = Math.min(maxLabelWidth, Math.ceil(Math.max(...lines.map(line => context.measureText(line).width)))) + 8;
        const labelHeight = lines.length * 11 + 6;
        const labelX = Math.max(2, Math.min(width - labelWidth - 2, targetX + 7));
        const labelTop = Math.max(2, Math.min(height - labelHeight - 2, targetY - labelHeight - 2));
        context.fillStyle = "rgba(130, 12, 20, 0.96)";
        context.fillRect(labelX, labelTop, labelWidth, labelHeight);
        context.fillStyle = "#fff";
        lines.forEach((line, index) => {
            context.fillText(line, labelX + 4, labelTop + 3 + (index + 1) * 11);
        });
    }

    context.fillStyle = "#fff";
    context.strokeStyle = "#222";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(mapX(player.position.x), mapY(player.position.z), 4, 0, Math.PI * 2);
    context.fill();
    context.stroke();
}

function activateCurrentChallenge() {
    const quest = missions[currentMission];
    if (!quest) return;

    const remaining = Math.max(0, quest.target - game.missionProgress[currentMission]);
    const { x, z } = quest.location;
    const spawn = (type, px, pz, color, label) => {
        const item = addInteractable(type, px, pz, color, label);
        item.questGenerated = true;
        return item;
    };

    if (quest.type === "garbage_pick") {
        for (let i = 0; i < remaining; i++) {
            const offsetX = ((i % 4) - 1.5) * 2.2;
            const offsetZ = (Math.floor(i / 4) - 1) * 2.5;
            spawn("plastic", x + offsetX, z + offsetZ, 0xf2a53c, "Plastic litter — press P to pick up");
        }
    } else if (quest.type === "recycle") {
        const nearBin = interactables.some(item =>
            item.type === "recycler" &&
            item.object.position.distanceTo(new THREE.Vector3(x, 0, z)) < 3
        );
        if (!nearBin) {
            const bin = spawn("recycler", x, z, 0x14954d, "Quest recycling bin — press T to recycle");
            bin.object.userData.questBin = true;
        }
        const litterNeeded = Math.max(0, remaining - game.carryingGarbage);
        for (let i = 0; i < litterNeeded; i++) {
            const offsetX = ((i % 4) - 1.5) * 2.2;
            const offsetZ = 4 + Math.floor(i / 4) * 2.2;
            spawn("plastic", x + offsetX, z + offsetZ, 0xe76f51, "Plastic litter — press P to pick up");
        }
    } else if (quest.type === "pipe") {
        for (let i = 0; i < remaining; i++) {
            const offsetX = (i - (remaining - 1) / 2) * 2.5;
            spawn("pipe", x + offsetX, z, 0x43c8ff, "Leaking water pipe — press E to repair");
        }
    } else if (quest.type === "farm") {
        const soilNeeded = Math.max(0, quest.target * 2 - game.soil);
        for (let i = 0; i < soilNeeded; i++) {
            spawn("soil", x + 5 + i * 2, z + 2, 0x8b542f, "Garden soil — press E to collect");
        }
        const seedsNeeded = Math.max(0, quest.target - game.seeds);
        for (let i = 0; i < seedsNeeded; i++) {
            spawn("seed", x + 5 + i * 2, z - 2, 0x9dff43, "Crop seed — press E to collect");
        }
    } else if (quest.type === "energy") {
        for (let i = 0; i < remaining; i++) {
            const offsetX = (i - (remaining - 1) / 2) * 2.5;
            spawn("energy", x + offsetX, z + 3, 0xffed58, "Clean energy device — press E to activate");
        }
    } else if (quest.type === "community") {
        const residentsAtLocation = villagers.filter(person =>
            person.origin.distanceTo(new THREE.Vector3(x, 0, z)) < 8
        );
        for (let i = 0; i < remaining; i++) {
            const resident = residentsAtLocation[i];
            if (resident) {
                resident.object.userData.spoken = false;
            } else {
                createVoxelPerson(x + (i - (remaining - 1) / 2) * 2, z + 2, 0x4c79aa, "Local resident");
            }
        }
    } else if (quest.type === "tree") {
        const seedsNeeded = Math.max(0, quest.target - game.seeds);
        for (let i = 0; i < seedsNeeded; i++) {
            spawn("seed", x + (i - 1) * 2, z + 3, 0x9dff43, "Native tree seed — press E to collect");
        }
    }

    updateUI();
}

/* =====================================================
   GAME UI UPDATE
===================================================== */

function updateUI() {
    document.getElementById("score").textContent = game.score;
    document.getElementById("level").textContent = game.level;
    document.getElementById("healthBar").style.width = game.health + "%";
    document.getElementById("energyBar").style.width = game.energy + "%";
    document.getElementById("hungerValue").textContent = Math.ceil(game.hunger) + "%";
    document.getElementById("hungerBar").style.width = game.hunger + "%";
    document.getElementById("seedCount").textContent = game.seeds;
    document.getElementById("wasteCount").textContent = game.carryingGarbage;
    document.getElementById("woodCount").textContent = game.wood;
    document.getElementById("soilCount").textContent = game.soil;
    document.getElementById("stoneCount").textContent = game.stone;
    document.getElementById("brickCount").textContent = game.bricks;
    document.getElementById("foodCount").textContent = game.food;
    document.getElementById("recycledCount").textContent = game.recycled;

    const hours = Math.floor(game.timeOfDay);
    const minutes = Math.floor((game.timeOfDay - hours) * 60);
    const timeLabel = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    document.getElementById("clockValue").textContent = `DAY ${game.day} · ${timeLabel}`;
    document.getElementById("seasonValue").textContent =
        `LEVEL ${game.level} · ${getLevelTheme().season}`;
    document.getElementById("campaignValue").textContent =
        pendingLevelTransition
            ? `LEVEL ${game.level} COMPLETE`
            : currentMission < missions.length
                ? `DAY ${game.day} / 10 · LEVEL ${game.level} / 5 · CHALLENGE ${currentMission % CHALLENGES_PER_LEVEL + 1} / 10`
                : "ALL FIVE LEVELS COMPLETE";

    const mission = pendingLevelTransition ? null : missions[currentMission];

    if (mission) {
        document.getElementById("questName").textContent = mission.name;
        document.getElementById("questText").textContent = mission.description;
        document.getElementById("questLocation").textContent =
            `LOCATION: ${mission.location.name} (${Math.round(mission.location.x)}, ${Math.round(mission.location.z)})`;
        document.getElementById("questRoute").textContent =
            `FROM: ${Math.round(player.position.x)}, ${Math.round(player.position.z)} → TO: ${mission.location.name}`;
        document.getElementById("progressText").textContent =
            `${game.missionProgress[currentMission]} / ${mission.target} actions`;
        document.getElementById("questProgress").style.width =
            (game.missionProgress[currentMission] / mission.target * 100) + "%";
    } else if (pendingLevelTransition) {
        document.getElementById("questName").textContent = `LEVEL ${pendingLevelTransition - 1} COMPLETE`;
        document.getElementById("questText").textContent =
            `Continue to begin Level ${pendingLevelTransition} in ${getLevelTheme(pendingLevelTransition).season}.`;
        document.getElementById("questLocation").textContent =
            `NEXT SEASON: ${getLevelTheme(pendingLevelTransition).season}`;
        document.getElementById("questRoute").textContent = "ROUTE: CONTINUE TO THE NEXT LEVEL";
        document.getElementById("progressText").textContent = "10 / 10 challenges";
        document.getElementById("questProgress").style.width = "100%";
    } else {
        document.getElementById("questName").textContent = "All missions completed!";
        document.getElementById("questText").textContent =
            "All 50 environmental challenges are complete. Keep exploring and caring for your world!";
        document.getElementById("questLocation").textContent = "LOCATION: OPEN WORLD";
        document.getElementById("questRoute").textContent = "FROM: ANYWHERE → TO: OPEN WORLD";
        document.getElementById("progressText").textContent = "100% completed";
        document.getElementById("questProgress").style.width = "100%";
    }
    drawWorldMap();
}

function craftEcoBricks() {
    if (!game.started || game.tutorialActive || game.won) return;
    if (game.wood < 2 || game.soil < 2 || game.stone < 1) {
        showMessage("Need 2 wood, 2 soil, and 1 stone to craft 2 eco-bricks.");
        return;
    }

    game.wood -= 2;
    game.soil -= 2;
    game.stone -= 1;
    game.bricks += 2;
    game.score += 10;
    showMessage("Crafted 2 sturdy eco-bricks from local materials.");
    saveGame();
    updateUI();
}

function eatFood() {
    if (!game.started || game.tutorialActive || game.won) return;
    if (game.food < 1) {
        showMessage("No food in your pack. Harvest fruit or grow a farm plot.");
        return;
    }

    if (game.hunger >= 95) {
        showMessage("You're not hungry yet.");
        return;
    }

    game.food--;
    game.hunger = Math.min(100, game.hunger + 40);
    game.energy = Math.min(100, game.energy + 12);
    hungerWarning = 100;
    checkCampaignDeadline();
    if (game.won) return;
    showMessage("A good meal restores hunger and energy.");
    saveGame();
    updateUI();
}

function sleepUntilMorning() {
    if (!game.started || game.tutorialActive || game.won) return;
    const isNight = game.timeOfDay >= 19 || game.timeOfDay < 6;
    if (!isNight) {
        showMessage("You can sleep in a house after sunset.");
        return;
    }

    const nearHome = homes.some(home => player.position.distanceTo(home.position) < 13);
    if (!nearHome) {
        showMessage("Find a village home before sleeping.");
        return;
    }

    if (game.timeOfDay >= 19) game.day++;
    game.timeOfDay = 6.5;
    game.energy = 100;
    game.health = Math.min(100, game.health + 20);
    game.hunger = Math.max(0, game.hunger - 8);
    hungerWarning = 100;
    showMessage("Rested safely at home. A new day begins.");
    saveGame();
    updateUI();
}

function updateSurvivalWorld(delta) {
    if (!game.started || game.won || game.tutorialActive) return;

    const movementActive = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD;
    game.hunger = Math.max(0, game.hunger - delta * (movementActive ? 0.18 : 0.1));

    if (game.hunger <= 0) {
        game.health = Math.max(0, game.health - delta * 8);
        if (game.health <= 0) {
            endCampaign("You starved. The guardian's health ran out.");
            return;
        }
        if (hungerWarning > 0) {
            showMessage("Starving! Eat food now or your health will run out.");
            hungerWarning = 0;
        }
    }

    if (game.hunger < 25 && hungerWarning >= 25) {
        showMessage("You're getting hungry. Eat fruit with F or harvest your crops.");
        hungerWarning = game.hunger;
    }

    const previousHour = game.timeOfDay;
    game.timeOfDay += delta * 24 / dayLength;
    if (game.timeOfDay >= 24) {
        game.timeOfDay -= 24;
        game.day++;
        checkCampaignDeadline();
        if (game.won) return;
    }

    const night = game.timeOfDay >= 19 || game.timeOfDay < 6;
    const daylight = Math.max(0, Math.sin(((game.timeOfDay - 6) / 13) * Math.PI));
    const theme = getLevelTheme();
    const sky = new THREE.Color(night ? 0x182744 : theme.sky);
    scene.background.copy(sky);
    scene.fog.color.copy(sky);
    ambientLight.intensity = 0.45 + daylight * 1.55;
    sunlight.intensity = 0.1 + daylight * 2.3;

    for (const tree of treeResources) {
        if (tree.userData.planted && tree.userData.growth < 1) {
            tree.userData.growth = Math.min(1, tree.userData.growth + delta / 45);
            tree.scale.setScalar(0.25 + tree.userData.growth * 0.75);
        }
    }

    for (const plot of cropPlots) {
        if (plot.harvested) {
            plot.regrow += delta;
            if (plot.regrow >= 35) {
                plot.harvested = false;
                plot.growth = 45;
                plot.regrow = 0;
                plot.fruit.visible = true;
            }
        } else if (plot.growth < 45) {
            const seasonalGrowth = game.season === 3 ? 0.65 : 1;
            plot.growth = Math.min(45, plot.growth + delta * seasonalGrowth);
            const stage = Math.max(0.05, plot.growth / 45);
            plot.stalks.forEach((stalk, index) => {
                stalk.scale.setScalar(Math.min(1, stage * (0.85 + index * 0.05)));
            });
            if (plot.growth >= 45) plot.fruit.visible = true;
        }
    }

    for (const villager of villagers) {
        villager.phase += delta * 0.35;
        villager.object.position.x = villager.origin.x + Math.sin(villager.phase) * 2.2;
        villager.object.position.z = villager.origin.z + Math.cos(villager.phase * 0.7) * 1.5;
        villager.object.rotation.y = Math.sin(villager.phase) * 0.35;
    }

    for (const animal of animals) {
        animal.phase += delta * 0.45;
        animal.object.position.x = animal.origin.x + Math.sin(animal.phase) * 4;
        animal.object.position.z = animal.origin.z + Math.cos(animal.phase * 0.8) * 3;
    }

    for (const item of interactables) {
        if (item.type === "pipe" && item.leak && !item.used) {
            item.leak.position.y = 0.7 + Math.abs(Math.sin(performance.now() * 0.006)) * 0.35;
        }
    }

    survivalElapsed += delta;
    if (survivalElapsed >= 0.5) {
        survivalElapsed = 0;
        updateUI();
        if (Math.floor(previousHour) !== Math.floor(game.timeOfDay)) saveGame();
    }
}

function endCampaign(message) {
    game.started = false;
    game.tutorialActive = false;
    game.won = true;
    game.campaignLost = true;
    startScreen.classList.add("hidden");
    gameUI.classList.remove("hidden");
    document.exitPointerLock?.();
    document.getElementById("deathTitle").textContent = "CAMPAIGN LOST";
    document.getElementById("deathText").textContent = message;
    document.getElementById("deathScreen").classList.remove("hidden");
    saveGame();
}

function checkCampaignDeadline() {
    if (game.day > 10 && currentMission < missions.length) {
        endCampaign("Day 10 ended before all 50 EcoQuests were completed. Restart and try again.");
    }
}

/* =====================================================
   MESSAGE SYSTEM
===================================================== */

let messageTimer;

function showMessage(message) {
    const messageBox = document.getElementById("toast");
    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.classList.add("show");

    clearTimeout(messageTimer);

    messageTimer = setTimeout(() => {
        messageBox.classList.remove("show");
    }, 2500);
}

/* =====================================================
   SAVE SYSTEM
===================================================== */

function saveGame() {
    const data = {
        saveVersion: 3,
        score: game.score,
        level: game.level,
        health: game.health,
        energy: game.energy,
        hunger: game.hunger,
        seeds: game.seeds,
        wood: game.wood,
        soil: game.soil,
        stone: game.stone,
        bricks: game.bricks,
        food: game.food,
        waste: game.waste,
        carryingGarbage: game.carryingGarbage,
        recycled: game.recycled,
        day: game.day,
        timeOfDay: game.timeOfDay,
        season: game.season,
        progress: game.missionProgress,
        completed: game.completed,
        currentMission,
        pendingLevelTransition,
        tutorialComplete: game.tutorialComplete,
        campaignLost: game.campaignLost,
        playerPosition: player.position.toArray(),
        usedItems: interactables.map(item => item.used),
        harvestedTrees: treeResources
            .filter(tree => tree.userData.harvested)
            .map(tree => tree.position.toArray()),
        builtStructures: buildings
            .filter(building => building.userData.kind)
            .map(building => ({
                kind: building.userData.kind,
                position: building.position.toArray(),
                growth: building.userData.growth
            })),
        crops: cropPlots.map(plot => ({
            position: plot.object.position.toArray(),
            growth: plot.growth,
            harvested: plot.harvested,
            regrow: plot.regrow
        }))
    };

    localStorage.setItem("ecoHeroSave", JSON.stringify(data));
    localStorage.setItem("ecoHeroScore", game.score);
}

function loadGame() {
    const saved = localStorage.getItem("ecoHeroSave");

    if (!saved) return;

    try {
        const data = JSON.parse(saved);
        const hasCampaignSave = data.saveVersion === 3;
        migratedCampaignSave = data.saveVersion === 2;

        game.score = data.score ?? game.score;
        game.level = hasCampaignSave ? data.level ?? 1 : 1;
        game.health = data.health ?? 100;
        game.energy = data.energy ?? 100;
        game.hunger = data.hunger ?? 100;
        game.seeds = hasCampaignSave ? (data.seeds ?? 5) : 5;
        game.wood = hasCampaignSave ? (data.wood ?? 0) : 0;
        game.soil = hasCampaignSave ? (data.soil ?? 0) : 0;
        game.stone = hasCampaignSave ? (data.stone ?? 0) : 0;
        game.bricks = hasCampaignSave ? (data.bricks ?? 0) : 0;
        game.food = hasCampaignSave ? (data.food ?? 3) : 3;
        game.waste = hasCampaignSave ? (data.waste ?? 0) : 0;
        game.carryingGarbage = hasCampaignSave ? (data.carryingGarbage ?? 0) : 0;
        game.recycled = hasCampaignSave ? (data.recycled ?? 0) : 0;
        game.day = hasCampaignSave ? (data.day ?? 1) : 1;
        game.timeOfDay = hasCampaignSave ? (data.timeOfDay ?? 8) : 8;
        game.season = hasCampaignSave ? (data.season ?? 0) : 0;
        game.hunger = hasCampaignSave ? (data.hunger ?? 100) : 100;
        game.tutorialComplete = (hasCampaignSave || migratedCampaignSave) && Boolean(data.tutorialComplete);
        game.campaignLost = hasCampaignSave && Boolean(data.campaignLost);
        pendingLevelTransition = hasCampaignSave &&
            Number.isInteger(data.pendingLevelTransition) &&
            data.pendingLevelTransition > 1 &&
            data.pendingLevelTransition <= LEVELS_PER_CAMPAIGN
                ? data.pendingLevelTransition
                : null;

        if (hasCampaignSave && Array.isArray(data.progress)) {
            game.missionProgress = missions.map((_, index) =>
                Math.max(0, Math.min(missions[index].target, Number(data.progress[index]) || 0))
            );
        }

        if (hasCampaignSave && Array.isArray(data.completed)) {
            game.completed = missions.map((_, index) => Boolean(data.completed[index]));
        }
        if (hasCampaignSave && Array.isArray(data.usedItems)) {
            interactables.forEach((item, index) => {
                item.used = Boolean(data.usedItems[index]);
                if (item.used) scene.remove(item.object);
            });
        }
        currentMission = hasCampaignSave
            ? Math.min(Math.max(0, data.currentMission ?? 0), missions.length)
            : 0;
        game.level = hasCampaignSave
            ? pendingLevelTransition
                ? pendingLevelTransition - 1
                : Math.min(LEVELS_PER_CAMPAIGN, Math.floor(currentMission / CHALLENGES_PER_LEVEL) + 1)
            : 1;
        game.season = game.level - 1;
        game.won = Boolean(pendingLevelTransition);
        if (hasCampaignSave && Array.isArray(data.playerPosition) && data.playerPosition.length === 3) {
            player.position.set(...data.playerPosition);
        }

        if (hasCampaignSave && Array.isArray(data.builtStructures)) {
            for (const structure of data.builtStructures) {
                if (!Array.isArray(structure.position) || structure.position.length !== 3) continue;
                const [x, , z] = structure.position;
                if (structure.kind === "house") {
                    createHouse(x, z, true);
                } else if (structure.kind === "tree") {
                    const tree = createTree(x, z, 1, true);
                    tree.userData.growth = Math.max(0, Math.min(1, structure.growth ?? 0));
                    tree.scale.setScalar(0.25 + tree.userData.growth * 0.75);
                } else if (structure.kind === "farm") {
                    createCropPlot(x, z);
                } else if (structure.kind === "solar") {
                    const panel = new THREE.Mesh(
                        new THREE.BoxGeometry(4, 0.3, 3),
                        new THREE.MeshStandardMaterial({ color: 0x123a7a, metalness: 0.6, roughness: 0.3 })
                    );
                    panel.position.set(x, 1.5, z);
                    panel.rotation.x = -0.25;
                    panel.userData.kind = "solar";
                    scene.add(panel);
                    buildings.push(panel);
                } else if (structure.kind === "wind") {
                    const rotor = createWindTurbine(x, z);
                    rotor.parent.userData.kind = "wind";
                    buildings.push(rotor.parent);
                } else if (structure.kind === "bin") {
                    const bin = addInteractable("recycler", x, z, 0x14954d, "Recycle collected plastic");
                    bin.object.userData.kind = "bin";
                    buildings.push(bin.object);
                }
            }
        }

        if (hasCampaignSave && Array.isArray(data.harvestedTrees)) {
            if (data.harvestedTrees.length && Array.isArray(data.harvestedTrees[0])) {
                for (const position of data.harvestedTrees) {
                    if (!Array.isArray(position) || position.length !== 3) continue;
                    const tree = treeResources.find(candidate =>
                        candidate.position.distanceTo(new THREE.Vector3(...position)) < 0.1
                    );
                    if (tree) {
                        tree.userData.harvested = true;
                        scene.remove(tree);
                    }
                }
            } else {
                treeResources.forEach((tree, index) => {
                    tree.userData.harvested = Boolean(data.harvestedTrees[index]);
                    if (tree.userData.harvested) scene.remove(tree);
                });
            }
        }

        if (hasCampaignSave && Array.isArray(data.crops)) {
            data.crops.forEach((savedCrop, index) => {
                const plot = cropPlots[index];
                if (!plot) return;
                plot.growth = Math.max(0, Math.min(45, savedCrop.growth || 0));
                plot.harvested = Boolean(savedCrop.harvested);
                plot.regrow = Math.max(0, savedCrop.regrow || 0);
                plot.fruit.visible = plot.growth >= 45 && !plot.harvested;
                const stage = Math.max(0.05, plot.growth / 45);
                plot.stalks.forEach(stalk => stalk.scale.setScalar(Math.min(1, stage)));
            });
        }

        if (game.campaignLost || (game.day > 10 && currentMission < missions.length)) {
            endCampaign(game.day > 10
                ? "Day 10 ended before all 50 EcoQuests were completed. Restart and try again."
                : "The guardian starved. Restart and protect your health and food.");
        }
        if (migratedCampaignSave) saveGame();
    } catch (error) {
        console.warn("Could not load saved game:", error);
    }
}

loadGame();
applyLevelTheme();
if (!game.campaignLost && !pendingLevelTransition) activateCurrentChallenge();
updateUI();

/* =====================================================
   MISSION COMPLETION
===================================================== */

function completeMissionAction(type) {
    if (game.won || currentMission >= missions.length) return;

    const mission = missions[currentMission];

    if (mission.type !== type) {
        return;
    }

    const questDistance = player.position.distanceTo(
        new THREE.Vector3(mission.location.x, 0, mission.location.z)
    );
    if (questDistance > 16) {
        showMessage(`Go to ${mission.location.name} to complete this challenge.`);
        return;
    }

    game.missionProgress[currentMission]++;
    game.score += 20;

    if (game.missionProgress[currentMission] >= mission.target) {
        game.completed[currentMission] = true;
        game.score += mission.reward;

        showMessage("CHALLENGE COMPLETE! +" + mission.reward + " BONUS");

        if (audio.missionComplete) audio.missionComplete();

        currentMission++;

        if (currentMission >= missions.length) {
            finishGame();
        } else if (currentMission % CHALLENGES_PER_LEVEL === 0) {
            completeLevel(game.level);
        } else {
            activateCurrentChallenge();
        }
    } else {
        showMessage("Great work! Mission progress updated.");
    }

    saveGame();
    updateUI();
}

function pickGarbage() {
    if (!game.started || game.tutorialActive || game.buildingMode || game.won) return;
    if (game.carryingGarbage >= 3) {
        showMessage("Your hands are full. Take the litter to a recycling bin with T.");
        return;
    }

    const quest = missions[currentMission];
    if (quest?.type === "garbage_pick" &&
        player.position.distanceTo(new THREE.Vector3(quest.location.x, 0, quest.location.z)) > 16) {
        showMessage(`Go to ${quest.location.name} to pick up quest litter.`);
        return;
    }

    const item = interactables
        .filter(candidate => !candidate.used && candidate.type === "plastic")
        .sort((a, b) =>
            player.position.distanceTo(a.object.position) -
            player.position.distanceTo(b.object.position)
        )[0];

    if (!item || player.position.distanceTo(item.object.position) >= 5) {
        showMessage("Move close to plastic litter, then press P to pick it up.");
        return;
    }

    item.used = true;
    scene.remove(item.object);
    game.carryingGarbage++;
    showMessage(`Picked up plastic (${game.carryingGarbage}/3). Find the marked recycling bin.`);
    completeMissionAction("garbage_pick");
    saveGame();
    updateUI();
}

function throwGarbageInBin() {
    if (!game.started || game.tutorialActive || game.buildingMode || game.won) return;
    if (game.carryingGarbage < 1) {
        showMessage("You aren't carrying litter. Press P beside plastic to pick it up.");
        return;
    }

    const bin = interactables
        .filter(candidate => !candidate.used && candidate.type === "recycler")
        .sort((a, b) =>
            player.position.distanceTo(a.object.position) -
            player.position.distanceTo(b.object.position)
        )[0];

    if (!bin || player.position.distanceTo(bin.object.position) >= 5) {
        const quest = missions[currentMission];
        showMessage(quest?.type === "recycle"
            ? `Take the litter to the marked bin at ${quest.location.name}.`
            : "Find a recycling bin and stand beside it.");
        return;
    }

    const quest = missions[currentMission];
    if (quest?.type === "recycle" &&
        player.position.distanceTo(new THREE.Vector3(quest.location.x, 0, quest.location.z)) > 12) {
        showMessage(`Use the marked bin at ${quest.location.name} for this challenge.`);
        return;
    }

    game.carryingGarbage--;
    game.recycled++;
    game.score += 10;
    completeMissionAction("recycle");
    showMessage(`Plastic sorted for recycling (${game.carryingGarbage} still carried).`);
    if (audio.recycle) audio.recycle();
    saveGame();
    updateUI();
}

/* =====================================================
   INTERACTION SYSTEM
===================================================== */

function findNearestObject() {
    let nearest = null;
    let shortestDistance = 4.8;

    for (const item of interactables) {
        if (item.used) continue;

        const distance = player.position.distanceTo(
            item.object.position
        );

        if (distance < shortestDistance) {
            shortestDistance = distance;
            nearest = item;
        }
    }

    for (const tree of treeResources) {
        if (tree.userData.harvested || tree.userData.growth < 1) continue;
        const distance = player.position.distanceTo(tree.position);
        if (distance < shortestDistance) {
            shortestDistance = distance;
            nearest = { type: "wood", object: tree, label: "Harvest tree wood" };
        }
    }

    for (const plot of cropPlots) {
        if (plot.harvested || plot.growth < 45) continue;
        const distance = player.position.distanceTo(plot.object.position);
        if (distance < shortestDistance) {
            shortestDistance = distance;
            nearest = { type: "cropFood", object: plot.object, plot, label: "Harvest ripe crops" };
        }
    }

    for (const villager of villagers) {
        if (villager.object.userData.spoken) continue;
        const distance = player.position.distanceTo(villager.object.position);
        if (distance < shortestDistance) {
            shortestDistance = distance;
            nearest = {
                type: "community",
                object: villager.object,
                label: `Talk to ${villager.object.userData.name}`
            };
        }
    }

    return nearest;
}

function interact() {
    if (!game.started || game.tutorialActive || game.buildingMode || game.won) return;

    const nearest = findNearestObject();

    if (!nearest) {
        showMessage("Move closer to an EcoQuest object.");
        return;
    }

    const activeQuest = missions[currentMission];
    if (activeQuest && activeQuest.type === nearest.type &&
        player.position.distanceTo(new THREE.Vector3(
            activeQuest.location.x,
            0,
            activeQuest.location.z
        )) > 16) {
        showMessage(`Go to ${activeQuest.location.name} to complete this challenge.`);
        return;
    }

    if (nearest.type === "community") {
        nearest.object.userData.spoken = true;
        completeMissionAction("community");
        showMessage(`${nearest.object.userData.name}: Thanks for helping our community!`);
        return;
    }

    if (nearest.type === "cropFood") {
        nearest.plot.harvested = true;
        nearest.plot.regrow = 0;
        nearest.plot.fruit.visible = false;
        game.food += 2;
        game.score += 12;
        showMessage("Harvested fresh food. Press F to eat it.");
        saveGame();
        updateUI();
        return;
    }

    if (nearest.type === "wood") {
        nearest.object.userData.harvested = true;
        scene.remove(nearest.object);
        game.wood += 3;
        game.seeds += 1;
        game.score += 5;
        showMessage("Collected 3 wood and a seed from the tree.");
        saveGame();
        updateUI();
        return;
    }

    if (nearest.type === "recycler") {
        showMessage("Stand by the bin with litter and press T to recycle it.");
        return;
    }

    if (nearest.type === "soil" || nearest.type === "stone") {
        nearest.used = true;
        scene.remove(nearest.object);
        game[nearest.type]++;
        showMessage(`Collected ${nearest.type}. Craft eco-bricks from wood, soil, and stone.`);
        saveGame();
        updateUI();
        return;
    }

    if (nearest.type === "fruit") {
        nearest.used = true;
        scene.remove(nearest.object);
        game.food++;
        showMessage("Picked fresh fruit. Press F to eat when hungry.");
        saveGame();
        updateUI();
        return;
    }

    if (nearest.type === "plastic") {
        showMessage("Press P beside litter to pick it up.");
        return;
    }

    nearest.used = true;
    scene.remove(nearest.object);

    if (nearest.type === "seed") {
        game.seeds++;
        completeMissionAction("seed");
        if (audio.plantTree) audio.plantTree();
        showMessage("Seed collected. Plant a farm plot to grow food.");
    } else if (nearest.type === "pipe") {
        completeMissionAction("pipe");
        showMessage("Water leak repaired. The stream is safe again.");
        if (audio.repairWater) audio.repairWater();
    } else if (nearest.type === "energy") {
        completeMissionAction("energy");
        showMessage("Clean energy system activated!");
        if (audio.activateEnergy) audio.activateEnergy();
    }

    saveGame();
    updateUI();
}

/* =====================================================
   BUILDING SYSTEM
===================================================== */

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const buildGround = new THREE.Plane(
    new THREE.Vector3(0, 1, 0),
    0
);

function toggleBuildMode() {
    if (!game.started || game.tutorialActive || game.won) return;
    game.buildingMode = !game.buildingMode;

    buildPanel.classList.toggle("hidden", !game.buildingMode);

    if (game.buildingMode) {
        showMessage("Building mode activated. Select an item and click the ground.");
        document.exitPointerLock?.();
    } else {
        showMessage("Building mode closed.");
    }
}

buildPanel.querySelectorAll("[data-build]").forEach(button => {
    button.addEventListener("click", () => {
        game.selectedBuilding = button.dataset.build;
        showMessage("Selected: " + game.selectedBuilding);
    });
});

document.getElementById("craftBtn").addEventListener("click", craftEcoBricks);

document.getElementById("closeBuild").addEventListener("click", () => {
    game.buildingMode = false;
    buildPanel.classList.add("hidden");
});

document.getElementById("buildBtn").addEventListener("click", toggleBuildMode);

function placeBuilding(event) {
    if (!game.started || game.tutorialActive || game.won || !game.buildingMode) return;

    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    const position = new THREE.Vector3();

    if (!raycaster.ray.intersectPlane(buildGround, position)) return;

    if (position.length() > 115) {
        showMessage("Build inside the game world.");
        return;
    }

    const x = position.x;
    const z = position.z;
    if (Math.abs(z - 25) < 8) {
        showMessage("Choose dry land away from the river to build.");
        return;
    }

    const activeQuest = missions[currentMission];
    if (game.selectedBuilding === "farm" && activeQuest?.type === "farm") {
        const questPosition = new THREE.Vector3(activeQuest.location.x, 0, activeQuest.location.z);
        if (player.position.distanceTo(questPosition) > 16 ||
            new THREE.Vector3(x, 0, z).distanceTo(questPosition) > 12) {
            showMessage(`Build the crop plot at ${activeQuest.location.name}, shown on the map.`);
            return;
        }
    }

    if (game.selectedBuilding === "tree" && activeQuest?.type === "tree") {
        const questPosition = new THREE.Vector3(activeQuest.location.x, 0, activeQuest.location.z);
        if (player.position.distanceTo(questPosition) > 16 ||
            new THREE.Vector3(x, 0, z).distanceTo(questPosition) > 12) {
            showMessage(`Plant the native tree at ${activeQuest.location.name}, shown on the map.`);
            return;
        }
    }

    if (game.selectedBuilding === "tree") {
        if (game.seeds < 1) {
            showMessage("You need a seed to plant a tree. Gather one from the forest.");
            return;
        }
        game.seeds--;
        createTree(x, z, 1, true);
        if (activeQuest?.type === "tree") completeMissionAction("tree");
    } else if (game.selectedBuilding === "bin") {
        const bin = addInteractable("recycler", x, z, 0x14954d, "Recycle collected plastic");
        bin.object.userData.kind = "bin";
        buildings.push(bin.object);
    } else if (game.selectedBuilding === "solar") {
        if (game.stone < 2) {
            showMessage("Solar panels need 2 stone. Collect stone from the rocky hills.");
            return;
        }
        game.stone -= 2;
        const panel = new THREE.Mesh(
            new THREE.BoxGeometry(4, 0.3, 3),
            new THREE.MeshStandardMaterial({
                color: 0x123a7a,
                metalness: 0.6,
                roughness: 0.3
            })
        );

        panel.position.set(x, 1.5, z);
        panel.rotation.x = -0.25;
        panel.userData.kind = "solar";
        scene.add(panel);
        buildings.push(panel);
    } else if (game.selectedBuilding === "wind") {
        if (game.wood < 3) {
            showMessage("Wind turbines need 3 wood. Harvest mature trees.");
            return;
        }
        game.wood -= 3;
        const rotor = createWindTurbine(x, z);
        rotor.parent.userData.kind = "wind";
        buildings.push(rotor.parent);
    } else if (game.selectedBuilding === "house") {
        if (game.bricks < 5) {
            showMessage("An eco-brick house needs 5 bricks. Gather materials and craft them.");
            return;
        }
        game.bricks -= 5;
        createHouse(x, z, true);
        createVoxelPerson(x + 5, z + 4, 0x4c79aa, "New villager");
        completeMissionAction("house");
    } else if (game.selectedBuilding === "farm") {
        if (game.soil < 2 || game.seeds < 1) {
            showMessage("A crop plot needs 2 soil and 1 seed.");
            return;
        }
        game.soil -= 2;
        game.seeds--;
        createCropPlot(x, z);
        completeMissionAction("farm");
    }

    game.score += 5;
    saveGame();
    updateUI();

    showMessage("Eco structure built! +5 points");
}

/* =====================================================
   PLAYER MOVEMENT
===================================================== */

function updatePlayer(delta) {
    if (!game.started || game.won || game.tutorialActive || game.buildingMode) return;

    const forward = new THREE.Vector3(
        -Math.sin(cameraYaw),
        0,
        -Math.cos(cameraYaw)
    );

    const right = new THREE.Vector3(
        Math.cos(cameraYaw),
        0,
        -Math.sin(cameraYaw)
    );

    const movement = new THREE.Vector3();

    if (keys["KeyW"] || keys["ArrowUp"]) {
        movement.add(forward);
    }

    if (keys["KeyS"] || keys["ArrowDown"]) {
        movement.sub(forward);
    }

    if (keys["KeyD"] || keys["ArrowRight"]) {
        movement.add(right);
    }

    if (keys["KeyA"] || keys["ArrowLeft"]) {
        movement.sub(right);
    }

    const moving = movement.lengthSq() > 0;

    if (moving) {
        movement.normalize();

        const running = keys["ShiftLeft"] || keys["ShiftRight"];
        const speed = running ? 13 : 7;

        player.position.addScaledVector(movement, speed * delta);

        player.rotation.y = Math.atan2(
            -movement.x,
            -movement.z
        );

        walkTime += delta * (running ? 13 : 8);

        leftLeg.rotation.x = Math.sin(walkTime) * 0.55;
        rightLeg.rotation.x = -Math.sin(walkTime) * 0.55;
        leftArm.rotation.x = -Math.sin(walkTime) * 0.4;
        rightArm.rotation.x = Math.sin(walkTime) * 0.4;

        if (performance.now() - game.lastFootstep > 400) {
            if (audio.footstep) audio.footstep();
            game.lastFootstep = performance.now();
        }

        if (running) {
            game.energy = Math.max(0, game.energy - delta * 3);
        } else {
            game.energy = Math.min(100, game.energy + delta * 2);
        }
    } else {
        leftLeg.rotation.x *= 0.8;
        rightLeg.rotation.x *= 0.8;
        leftArm.rotation.x *= 0.8;
        rightArm.rotation.x *= 0.8;

        game.energy = Math.min(100, game.energy + delta);
    }

    if (keys["Space"] && isGrounded) {
        jumpVelocity = 9;
        isGrounded = false;

        if (audio.jump) audio.jump();
    }

    jumpVelocity -= 22 * delta;
    player.position.y += jumpVelocity * delta;

    if (player.position.y <= 0) {
        player.position.y = 0;
        jumpVelocity = 0;
        isGrounded = true;
    }

    player.position.x = THREE.MathUtils.clamp(
        player.position.x,
        -115,
        115
    );

    player.position.z = THREE.MathUtils.clamp(
        player.position.z,
        -115,
        115
    );

    updateCamera();
}

/* =====================================================
   THIRD-PERSON CAMERA
===================================================== */

function updateCamera() {
    const distance = 9;

    const offset = new THREE.Vector3(
        Math.sin(cameraYaw) * distance,
        4 + cameraPitch * 3,
        Math.cos(cameraYaw) * distance
    );

    camera.position.copy(player.position).add(offset);

    const target = player.position.clone();
    target.y += 2.2;

    camera.lookAt(target);
}

updateCamera();

/* =====================================================
   MOUSE CAMERA CONTROL
===================================================== */

function requestGamePointerLock() {
    try {
        const request = renderer.domElement.requestPointerLock?.();
        if (request && typeof request.catch === "function") {
            request.catch(() => {
                showMessage("Mouse look is unavailable in this browser tab; WASD movement still works.");
            });
        }
    } catch (error) {
        showMessage("Mouse look is unavailable in this browser tab; WASD movement still works.");
    }
}

renderer.domElement.addEventListener("click", () => {
    if (
        game.started &&
        !game.buildingMode &&
        !document.pointerLockElement
    ) {
        requestGamePointerLock();
    }
});

document.addEventListener("mousemove", event => {
    if (!game.started || game.buildingMode) return;

    if (document.pointerLockElement === renderer.domElement) {
        cameraYaw -= event.movementX * 0.002;
        cameraPitch -= event.movementY * 0.002;

        cameraPitch = THREE.MathUtils.clamp(
            cameraPitch,
            -0.3,
            1.1
        );
    }
});

/* =====================================================
   KEYBOARD CONTROLS
===================================================== */

document.addEventListener("keydown", event => {
    keys[event.code] = true;

    if (!event.repeat) {
        if (event.code === "KeyE") interact();
        if (event.code === "KeyP") pickGarbage();
        if (event.code === "KeyT") throwGarbageInBin();
        if (event.code === "KeyF") eatFood();
        if (event.code === "KeyN") sleepUntilMorning();
        if (event.code === "KeyB") toggleBuildMode();
    }

    if (event.code === "Space") {
        event.preventDefault();
    }
});

document.addEventListener("keyup", event => {
    keys[event.code] = false;
});

/* =====================================================
   BUILDING CLICK
===================================================== */

renderer.domElement.addEventListener("pointerdown", event => {
    if (game.buildingMode) {
        placeBuilding(event);
    }
});

/* =====================================================
   ANIMATION
===================================================== */

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    updatePlayer(delta);
    updateSurvivalWorld(delta);

    // Rotate the wind turbine blades.
    turbines.forEach(rotor => {
        rotor.rotation.z += delta * 1.8;
    });

    // Make mission objects float and glow.
    for (const item of interactables) {
        if (!item.used && item.type !== "pipe" && item.type !== "recycler") {
            item.object.position.y =
                1.2 + Math.sin(performance.now() * 0.002 + item.object.position.x) * 0.2;
        }
    }

    // Animate the superhero cape.
    cape.rotation.x = -0.12 + Math.sin(performance.now() * 0.006) * 0.05;

    renderer.render(scene, camera);
}

animate();

/* =====================================================
   START GAME
===================================================== */

document.getElementById("startBtn").addEventListener("click", () => {
    if (game.campaignLost) return;
    game.started = true;
    startScreen.classList.add("hidden");
    gameUI.classList.remove("hidden");

    if (audio.initialize) audio.initialize();
    if (audio.startBackground) audio.startBackground();

    if (migratedCampaignSave) {
        showMessage("The new five-level campaign starts at Level 1. Your score has been kept.");
        migratedCampaignSave = false;
    }

    if (pendingLevelTransition) {
        showLevelCompleteScreen(pendingLevelTransition - 1);
        return;
    }

    if (!game.tutorialComplete) {
        game.tutorialActive = true;
        tutorialPageIndex = 0;
        renderTutorialPage();
        document.getElementById("tutorialScreen").classList.remove("hidden");
        saveGame();
    } else {
        showMessage(`Day ${game.day}: ${missions[currentMission]?.location.name || "Open world"} is your next EcoQuest location.`);
        requestGamePointerLock();
    }

    updateCamera();
});

function renderTutorialPage() {
    const page = tutorialPages[tutorialPageIndex];
    document.getElementById("tutorialStep").textContent =
        `DAY 1 ORIENTATION · ${tutorialPageIndex + 1} / ${tutorialPages.length}`;
    document.getElementById("tutorialTitle").textContent = page.title;
    document.getElementById("tutorialText").textContent = page.text;
    document.getElementById("tutorialNext").textContent =
        tutorialPageIndex === tutorialPages.length - 1 ? "START DAY 1" : "NEXT";
}

document.getElementById("tutorialNext").addEventListener("click", () => {
    tutorialPageIndex++;
    if (tutorialPageIndex < tutorialPages.length) {
        renderTutorialPage();
        return;
    }

    game.tutorialActive = false;
    game.tutorialComplete = true;
    document.getElementById("tutorialScreen").classList.add("hidden");
    showMessage(`Day 1 begins. Go to ${missions[currentMission]?.location.name || "your next EcoQuest"}; follow its marker on the map.`);
    saveGame();
    requestGamePointerLock();
    updateUI();
});

document.getElementById("instructionsBtn").addEventListener("click", () => {
    document.getElementById("instructions").classList.toggle("hidden");
});

/* =====================================================
   GAME COMPLETION
===================================================== */

function showLevelCompleteScreen(completedLevel) {
    const nextLevel = completedLevel + 1;
    document.getElementById("deathScreen").classList.add("hidden");
    winScreen.querySelector("h2").textContent = `LEVEL ${completedLevel} COMPLETE!`;
    document.getElementById("completeText").textContent =
        `You completed all 10 challenges in ${levelThemes[completedLevel - 1].season.toLowerCase()}. Level ${nextLevel} brings a new season, landscape colors, and tougher EcoQuests.`;
    document.getElementById("finalScore").textContent = `SCORE: ${game.score}`;
    document.getElementById("continueBtn").textContent = `BEGIN LEVEL ${nextLevel}`;
    winScreen.classList.remove("hidden");
}

function completeLevel(completedLevel) {
    pendingLevelTransition = completedLevel + 1;
    game.won = true;
    game.buildingMode = false;
    buildPanel.classList.add("hidden");
    showLevelCompleteScreen(completedLevel);
}

function finishGame() {
    game.won = true;
    game.buildingMode = false;
    buildPanel.classList.add("hidden");
    pendingLevelTransition = null;

    if (audio.victory) audio.victory();

    saveGame();

    document.exitPointerLock?.();

    document.getElementById("completeText").textContent =
        `You completed all 50 EcoQuests across five seasons by Day ${game.day}, helping restore forests, waterways, farms, and communities.`;
    document.getElementById("finalScore").textContent =
        "Final Score: " + game.score;
    winScreen.querySelector("h2").textContent = "ALL FIVE LEVELS COMPLETE!";
    document.getElementById("continueBtn").textContent = "CONTINUE EXPLORING";

    winScreen.classList.remove("hidden");
}

/* =====================================================
   PLAY AGAIN
===================================================== */

document.getElementById("continueBtn").addEventListener("click", () => {
    winScreen.classList.add("hidden");
    if (pendingLevelTransition) {
        game.level = pendingLevelTransition;
        game.season = game.level - 1;
        pendingLevelTransition = null;
        game.won = false;
        applyLevelTheme();
        activateCurrentChallenge();
        showMessage(`Level ${game.level}: ${getLevelTheme().season} begins. Follow the new EcoQuest marker.`);
        saveGame();
        updateUI();
        requestGamePointerLock();
        return;
    }
    game.won = false;
});

document.getElementById("restartBtn").addEventListener("click", () => {
    localStorage.removeItem("ecoHeroSave");
    localStorage.removeItem("ecoHeroScore");
    window.location.reload();
});

/* =====================================================
   WINDOW RESIZE
===================================================== */

window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
});

/* =====================================================
   AUTO SAVE
===================================================== */

setInterval(() => {
    if (game.started) {
        saveGame();
    }
}, 10000);

document.getElementById("loading").classList.add("hidden");

console.log("ECO HERO – ECOQUEST game loaded successfully!");
