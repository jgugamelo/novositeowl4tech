// game.js - Mecânica do Jogo, Renderização 3D e Lógica
// Integrado com sound.js

// Configuração do Grid do Labirinto (1 = Árvore, 0 = Caminho com Fruta, 2 = Flor Dourada, 3 = Caminho Vazio/Início)
const GRID = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 2, 1],
    [1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1],
    [1, 0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 1, 1, 3, 1, 1, 0, 0, 0, 0, 1],
    [1, 1, 0, 1, 0, 0, 0, 3, 0, 0, 0, 1, 0, 1, 1],
    [3, 0, 0, 1, 1, 0, 1, 3, 1, 0, 1, 1, 0, 0, 3], // Túnel de passagem nas bordas
    [1, 1, 0, 1, 0, 0, 1, 3, 1, 0, 0, 1, 0, 1, 1],
    [1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 0, 0, 0, 3, 0, 0, 0, 1, 1, 0, 1],
    [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
    [1, 2, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 2, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];

const TILE_SIZE = 3; // Tamanho físico de cada quadrado do grid no 3D
const ROWS = GRID.length;
const COLS = GRID[0].length;

// Dimensões do mapa no plano 3D
const MAP_WIDTH = COLS * TILE_SIZE;
const MAP_HEIGHT = ROWS * TILE_SIZE;

// Estados do Jogo
let scene, camera, renderer;
let fruits = [];
let particles = [];
let trees = [];
let isPowerUpActive = false;
let powerUpTimer = 0;
const POWERUP_DURATION = 10000; // 10 segundos
let powerUpTimeLeft = 0;

// Variáveis de Jogo
let score = 0;
let lives = 3;
let totalFruits = 0;
let fruitsEaten = 0;
let gameStatus = 'MENU'; // MENU, PLAYING, GAMEOVER, WIN

// Entidades
let player;
let wolf;

// Controle de teclas pressionadas
const keys = {
    w: false, a: false, s: false, d: false,
    ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false
};
let inputDirection = { x: 0, z: 0 }; // Próxima direção desejada pelo jogador
let currentMoveDirection = { x: 0, z: 0 }; // Direção que o jogador está seguindo agora

// Inicialização da aplicação
window.addEventListener('DOMContentLoaded', () => {
    initThreeJS();
    setupEventListeners();
    animate();
});

// Inicialização da Cena 3D
function initThreeJS() {
    const container = document.getElementById('game-container');
    
    // 1. Cena
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1410); // Escuro florestal
    scene.fog = new THREE.FogExp2(0x0a1410, 0.03); // Efeito de névoa mágica para esconder o horizonte

    // 2. Câmera
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    // Posição inicial isométrica
    camera.position.set(MAP_WIDTH / 2, 28, MAP_HEIGHT / 2 + 18);
    camera.lookAt(MAP_WIDTH / 2, 0, MAP_HEIGHT / 2);

    // 3. Renderizador
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    // 4. Luzes
    // Luz ambiente para tons suaves de azul/verde
    const ambientLight = new THREE.AmbientLight(0x2d4f3b, 0.7);
    scene.add(ambientLight);

    // Luz direcional simulando o luar
    const dirLight = new THREE.DirectionalLight(0xa5c5f5, 0.8);
    dirLight.position.set(20, 40, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 100;
    const d = 30;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // 5. Chão (Solo da Floresta)
    const floorGeo = new THREE.PlaneGeometry(MAP_WIDTH + 20, MAP_HEIGHT + 20);
    const floorMat = new THREE.MeshStandardMaterial({
        color: 0x142c1f, // Verde grama escuro profundo
        roughness: 0.8,
        metalness: 0.1
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(MAP_WIDTH / 2 - TILE_SIZE / 2, -0.01, MAP_HEIGHT / 2 - TILE_SIZE / 2);
    floor.receiveShadow = true;
    scene.add(floor);

    // 6. Construir o Mapa e Spawns
    buildMaze();

    // 7. Redimensionamento de Tela
    window.addEventListener('resize', onWindowResize);
}

// Constrói as Árvores, Frutinhas e Flores no Cenário 3D
function buildMaze() {
    totalFruits = 0;
    fruitsEaten = 0;
    
    // Limpar existentes (caso reinicie)
    fruits.forEach(f => scene.remove(f.mesh));
    fruits = [];
    trees.forEach(t => scene.remove(t));
    trees = [];

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const posX = c * TILE_SIZE;
            const posZ = r * TILE_SIZE;

            if (GRID[r][c] === 1) {
                // Criar Árvore (Obstáculo/Parede)
                const tree = createStylizedTree(posX, posZ);
                scene.add(tree);
                trees.push(tree);
            } else if (GRID[r][c] === 0) {
                // Criar Frutinha Normal (Maçã ou Morango)
                const isStrawberry = Math.random() > 0.5;
                const fruit = createFruit(posX, posZ, isStrawberry ? 'strawberry' : 'apple');
                scene.add(fruit.mesh);
                fruits.push(fruit);
                totalFruits++;
            } else if (GRID[r][c] === 2) {
                // Criar Flor Dourada (Power Pellet)
                const flower = createFruit(posX, posZ, 'golden_flower');
                scene.add(flower.mesh);
                fruits.push(flower);
                totalFruits++;
            }
        }
    }
}

// Cria uma árvore low-poly estilizada fofinha
function createStylizedTree(x, z) {
    const treeGroup = new THREE.Group();
    treeGroup.position.set(x, 0, z);

    // Tronco
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.35, 1.2, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.6;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    // Folhagem (Cones empilhados)
    const leafMat = new THREE.MeshStandardMaterial({
        color: Math.random() > 0.5 ? 0x27ae60 : 0x2196f3, // Tons de verde e azul-esverdeado para floresta mágica
        roughness: 0.8,
        flatShading: true
    });

    const coneGeo1 = new THREE.ConeGeometry(1.2, 1.6, 6);
    const cone1 = new THREE.Mesh(coneGeo1, leafMat);
    cone1.position.y = 1.8;
    cone1.castShadow = true;
    treeGroup.add(cone1);

    const coneGeo2 = new THREE.ConeGeometry(0.9, 1.3, 6);
    const cone2 = new THREE.Mesh(coneGeo2, leafMat);
    cone2.position.y = 2.7;
    cone2.castShadow = true;
    treeGroup.add(cone2);

    return treeGroup;
}

// Cria um modelo 3D estilizado para as frutas
function createFruit(x, z, type) {
    const fruitGroup = new THREE.Group();
    fruitGroup.position.set(x, 0.4, z);

    let mesh;
    if (type === 'apple') {
        // Maçã Vermelha
        const bodyGeo = new THREE.SphereGeometry(0.3, 8, 8);
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.3, metalness: 0.1 });
        mesh = new THREE.Mesh(bodyGeo, bodyMat);
        mesh.castShadow = true;
        
        // Cabinho da maçã
        const stemGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.15, 4);
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b });
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.y = 0.33;
        mesh.add(stem);
        fruitGroup.add(mesh);
    } else if (type === 'strawberry') {
        // Morango
        const bodyGeo = new THREE.ConeGeometry(0.28, 0.5, 6);
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff4f79, roughness: 0.4 });
        mesh = new THREE.Mesh(bodyGeo, bodyMat);
        mesh.rotation.x = Math.PI; // Aponta pra baixo
        mesh.castShadow = true;
        
        // Coroa de folhas
        const crownGeo = new THREE.ConeGeometry(0.2, 0.08, 5);
        const crownMat = new THREE.MeshStandardMaterial({ color: 0x2ecc71 });
        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.position.y = -0.26;
        mesh.add(crown);
        fruitGroup.add(mesh);
    } else {
        // Flor Dourada (Power pellet)
        const centerGeo = new THREE.SphereGeometry(0.24, 8, 8);
        const goldenMat = new THREE.MeshStandardMaterial({
            color: 0xf1c40f,
            emissive: 0xd35400,
            roughness: 0.1,
            metalness: 0.8
        });
        mesh = new THREE.Mesh(centerGeo, goldenMat);
        
        // Pétalas
        const petalGeo = new THREE.BoxGeometry(0.5, 0.05, 0.15);
        for (let i = 0; i < 4; i++) {
            const petal = new THREE.Mesh(petalGeo, goldenMat);
            petal.rotation.y = (Math.PI / 4) * i;
            mesh.add(petal);
        }
        
        // Adiciona um ponto de luz brilhante na flor dourada
        const glow = new THREE.PointLight(0xf1c40f, 0.6, 3);
        glow.position.y = 0.2;
        fruitGroup.add(glow);
        fruitGroup.add(mesh);
    }

    return {
        type: type,
        gridX: Math.round(x / TILE_SIZE),
        gridZ: Math.round(z / TILE_SIZE),
        mesh: fruitGroup,
        baseY: 0.4 + Math.random() * 0.1 // Desvia levemente a altura inicial para visual flutuante orgânico
    };
}

// --- PERSONAGEM: Chapeuzinho Vermelho ---
class RedRidingHood {
    constructor() {
        this.mesh = new THREE.Group();
        this.gridX = 7;
        this.gridZ = 11;
        
        // Coordenadas reais de transição
        this.x = this.gridX * TILE_SIZE;
        this.z = this.gridZ * TILE_SIZE;
        this.targetX = this.x;
        this.targetZ = this.z;
        this.isMoving = false;
        this.speed = 4.8; // Velocidade de movimentação

        this.buildMesh();
        scene.add(this.mesh);

        // Luz pessoal da Chapeuzinho para WOW effect!
        this.light = new THREE.PointLight(0xfffaed, 1.2, 8);
        this.light.position.set(0, 2.5, 0);
        this.light.castShadow = true;
        this.light.shadow.bias = -0.002;
        this.mesh.add(this.light);
    }

    buildMesh() {
        // Corpo / Capa Vermelha (Cone)
        const bodyGeo = new THREE.ConeGeometry(0.7, 1.4, 8);
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff2e2e, roughness: 0.5 });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.7;
        body.castShadow = true;
        body.receiveShadow = true;
        this.mesh.add(body);

        // Cabeça (Esfera pele)
        const headGeo = new THREE.SphereGeometry(0.42, 10, 10);
        const headMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.6 }); // Tom de pele pêssego
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 1.6;
        head.castShadow = true;
        this.mesh.add(head);

        // Capuz Vermelho (Esfera levemente maior atrás da cabeça)
        const hoodGeo = new THREE.SphereGeometry(0.48, 10, 10);
        const hoodMat = new THREE.MeshStandardMaterial({ color: 0xcc1b1b, roughness: 0.5 });
        const hood = new THREE.Mesh(hoodGeo, hoodMat);
        hood.position.set(0, 1.62, -0.08);
        hood.castShadow = true;
        this.mesh.add(hood);

        // Cabelo (Marrom)
        const hairGeo = new THREE.SphereGeometry(0.18, 6, 6);
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x5c4033 });
        
        const hairL = new THREE.Mesh(hairGeo, hairMat);
        hairL.position.set(-0.25, 1.5, 0.2);
        this.mesh.add(hairL);
        
        const hairR = new THREE.Mesh(hairGeo, hairMat);
        hairR.position.set(0.25, 1.5, 0.2);
        this.mesh.add(hairR);

        // Olhos (Pretos)
        const eyeGeo = new THREE.SphereGeometry(0.04, 4, 4);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        
        const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
        eyeL.position.set(-0.13, 1.7, 0.35);
        this.mesh.add(eyeL);
        
        const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
        eyeR.position.set(0.13, 1.7, 0.35);
        this.mesh.add(eyeR);

        // Cestinha de doces
        const basketGroup = new THREE.Group();
        basketGroup.position.set(0.6, 0.6, 0.2);
        
        const basketGeo = new THREE.CylinderGeometry(0.2, 0.16, 0.25, 6);
        const basketMat = new THREE.MeshStandardMaterial({ color: 0xcd853f, roughness: 0.8 });
        const basket = new THREE.Mesh(basketGeo, basketMat);
        basket.castShadow = true;
        basketGroup.add(basket);
        
        // Pano da cesta (branco e vermelho quadriculado/simples)
        const clothGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.05, 6);
        const clothMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const cloth = new THREE.Mesh(clothGeo, clothMat);
        cloth.position.y = 0.11;
        basketGroup.add(cloth);

        // Alça da cesta (Torus)
        const handleGeo = new THREE.TorusGeometry(0.18, 0.03, 4, 12, Math.PI);
        const handle = new THREE.Mesh(handleGeo, basketMat);
        handle.position.y = 0.15;
        handle.rotation.x = Math.PI;
        basketGroup.add(handle);

        this.mesh.add(basketGroup);

        this.mesh.position.set(this.x, 0, this.z);
    }

    reset() {
        this.gridX = 7;
        this.gridZ = 11;
        this.x = this.gridX * TILE_SIZE;
        this.z = this.gridZ * TILE_SIZE;
        this.targetX = this.x;
        this.targetZ = this.z;
        this.isMoving = false;
        this.mesh.position.set(this.x, 0, this.z);
        this.mesh.rotation.y = 0;
    }

    update(delta) {
        if (!this.isMoving) {
            // Se houver uma intenção de direção
            if (inputDirection.x !== 0 || inputDirection.z !== 0) {
                // Verifica se o tile vizinho na direção desejada está livre
                const nextX = this.gridX + inputDirection.x;
                const nextZ = this.gridZ + inputDirection.z;
                
                if (isValidTile(nextX, nextZ)) {
                    currentMoveDirection = { ...inputDirection };
                    this.setTargetTile(nextX, nextZ);
                } else if (currentMoveDirection.x !== 0 || currentMoveDirection.z !== 0) {
                    // Se a direção nova estiver bloqueada, tenta continuar na direção atual se estiver livre
                    const keepX = this.gridX + currentMoveDirection.x;
                    const keepZ = this.gridZ + currentMoveDirection.z;
                    if (isValidTile(keepX, keepZ)) {
                        this.setTargetTile(keepX, keepZ);
                    }
                }
            } else if (currentMoveDirection.x !== 0 || currentMoveDirection.z !== 0) {
                // Sem novo comando, continua na direção atual
                const keepX = this.gridX + currentMoveDirection.x;
                const keepZ = this.gridZ + currentMoveDirection.z;
                if (isValidTile(keepX, keepZ)) {
                    this.setTargetTile(keepX, keepZ);
                }
            }
        }

        if (this.isMoving) {
            // Movimentação suave em direção ao target
            const step = this.speed * delta;
            const dx = this.targetX - this.x;
            const dz = this.targetZ - this.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            if (distance <= step) {
                // Chegou ao tile alvo
                this.x = this.targetX;
                this.z = this.targetZ;
                this.gridX = Math.round(this.x / TILE_SIZE);
                this.gridZ = Math.round(this.z / TILE_SIZE);
                this.isMoving = false;
                
                // Trata o teletransporte do túnel lateral
                if (this.gridX < 0) {
                    this.gridX = COLS - 1;
                    this.x = this.gridX * TILE_SIZE;
                    this.targetX = this.x;
                } else if (this.gridX >= COLS) {
                    this.gridX = 0;
                    this.x = this.gridX * TILE_SIZE;
                    this.targetX = this.x;
                }
            } else {
                this.x += (dx / distance) * step;
                this.z += (dz / distance) * step;
            }

            this.mesh.position.set(this.x, 0, this.z);

            // Animação de pulo fofinho ao andar
            const wave = Math.abs(Math.sin((this.x + this.z) * 1.5));
            this.mesh.position.y = wave * 0.25;

            // Rotação suave em direção ao movimento
            if (currentMoveDirection.x !== 0 || currentMoveDirection.z !== 0) {
                const targetAngle = Math.atan2(currentMoveDirection.x, currentMoveDirection.z);
                // Interpolação simples da rotação
                let diff = targetAngle - this.mesh.rotation.y;
                // Normaliza diferença entre -PI e PI
                diff = Math.atan2(Math.sin(diff), Math.cos(diff));
                this.mesh.rotation.y += diff * 0.2;
            }
        } else {
            this.mesh.position.y = 0;
        }
    }

    setTargetTile(nx, nz) {
        this.targetX = nx * TILE_SIZE;
        this.targetZ = nz * TILE_SIZE;
        this.isMoving = true;
    }
}

// --- INIMIGO: Lobo Mau ---
class Wolf {
    constructor() {
        this.mesh = new THREE.Group();
        this.gridX = 7;
        this.gridZ = 5;
        this.x = this.gridX * TILE_SIZE;
        this.z = this.gridZ * TILE_SIZE;
        this.targetX = this.x;
        this.targetZ = this.z;
        this.isMoving = false;
        
        this.speed = 3.6; // O lobo é ligeiramente mais lento que a chapeuzinho para ser justo
        this.currentDir = { x: 0, z: -1 };
        
        this.state = 'CHASE'; // CHASE, SCARED, RETURNING (olhos retornando à toca ao ser devorado)

        this.buildMesh();
        scene.add(this.mesh);
    }

    buildMesh() {
        this.mesh.clear(); // Limpa partes antigas

        if (this.state === 'RETURNING') {
            // Apenas olhinhos (esferas brancas com pupilas azuis) correndo de volta
            const eyesGroup = new THREE.Group();
            
            const eyeGeo = new THREE.SphereGeometry(0.18, 6, 6);
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const pupilGeo = new THREE.SphereGeometry(0.08, 4, 4);
            const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0000ff });

            const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
            eyeL.position.set(-0.2, 0.4, 0);
            const pupilL = new THREE.Mesh(pupilGeo, pupilMat);
            pupilL.position.set(0, 0, 0.12);
            eyeL.add(pupilL);

            const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
            eyeR.position.set(0.2, 0.4, 0);
            const pupilR = new THREE.Mesh(pupilGeo, pupilMat);
            pupilR.position.set(0, 0, 0.12);
            eyeR.add(pupilR);

            eyesGroup.add(eyeL);
            eyesGroup.add(eyeR);
            
            this.mesh.add(eyesGroup);
            return;
        }

        // Caso normal (CHASE ou SCARED)
        const isScared = this.state === 'SCARED';
        const bodyColor = isScared ? 0x22a6b3 : 0x4f5d75; // Azul assustado ou Cinza Lobo
        const detailColor = isScared ? 0xdff9fb : 0x2d3436; // Detalhe azul claro ou cinza escuro

        // Corpo
        const bodyGeo = new THREE.BoxGeometry(0.9, 0.9, 1.2);
        const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.6 });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        this.mesh.add(body);

        // Cabeça
        const headGeo = new THREE.BoxGeometry(0.7, 0.6, 0.7);
        const head = new THREE.Mesh(headGeo, bodyMat);
        head.position.set(0, 1.05, 0.25);
        head.castShadow = true;
        this.mesh.add(head);

        // Focinho Longo
        const snoutGeo = new THREE.BoxGeometry(0.4, 0.3, 0.5);
        const snout = new THREE.Mesh(snoutGeo, bodyMat);
        snout.position.set(0, 0.95, 0.75);
        snout.castShadow = true;
        this.mesh.add(snout);

        // Nariz Preto
        const noseGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
        const noseMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
        const nose = new THREE.Mesh(noseGeo, noseMat);
        nose.position.set(0, 1.0, 1.02);
        this.mesh.add(nose);

        // Olhos
        const eyeGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
        // Olhos amarelos brilhantes para o lobo mau, ou azul/branco piscando se estiver assustado
        const eyeMat = new THREE.MeshBasicMaterial({ color: isScared ? 0xffffff : 0xffd700 });
        
        const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
        eyeL.position.set(-0.25, 1.15, 0.55);
        this.mesh.add(eyeL);

        const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
        eyeR.position.set(0.25, 1.15, 0.55);
        this.mesh.add(eyeR);

        // Orelhas pontudas
        const earGeo = new THREE.ConeGeometry(0.15, 0.4, 4);
        const earL = new THREE.Mesh(earGeo, bodyMat);
        earL.position.set(-0.25, 1.45, 0.15);
        earL.rotation.z = 0.1;
        earL.castShadow = true;
        this.mesh.add(earL);

        const earR = new THREE.Mesh(earGeo, bodyMat);
        earR.position.set(0.25, 1.45, 0.15);
        earR.rotation.z = -0.1;
        earR.castShadow = true;
        this.mesh.add(earR);

        // Cauda peluda
        const tailGeo = new THREE.CylinderGeometry(0.15, 0.05, 0.8, 4);
        const tail = new THREE.Mesh(tailGeo, bodyMat);
        tail.position.set(0, 0.5, -0.9);
        tail.rotation.x = -Math.PI / 3;
        tail.castShadow = true;
        this.mesh.add(tail);

        this.mesh.position.set(this.x, 0, this.z);
    }

    reset() {
        this.gridX = 7;
        this.gridZ = 5;
        this.x = this.gridX * TILE_SIZE;
        this.z = this.gridZ * TILE_SIZE;
        this.targetX = this.x;
        this.targetZ = this.z;
        this.isMoving = false;
        this.state = 'CHASE';
        this.speed = 3.6;
        this.currentDir = { x: 0, z: -1 };
        this.buildMesh();
        this.mesh.position.set(this.x, 0, this.z);
        this.mesh.rotation.y = Math.PI;
    }

    update(delta, playerGridX, playerGridZ) {
        // Velocidade baseada no estado
        let activeSpeed = this.speed;
        if (this.state === 'SCARED') {
            activeSpeed = this.speed * 0.55; // Muito lento quando assustado
        } else if (this.state === 'RETURNING') {
            activeSpeed = this.speed * 2.5; // Corre super rápido de volta para a base
        }

        if (!this.isMoving) {
            // Trata o teletransporte do túnel lateral antes de decidir o próximo movimento
            if (this.gridX < 0) {
                this.gridX = COLS - 1;
                this.x = this.gridX * TILE_SIZE;
                this.targetX = this.x;
            } else if (this.gridX >= COLS) {
                this.gridX = 0;
                this.x = this.gridX * TILE_SIZE;
                this.targetX = this.x;
            }

            // Decide a próxima direção baseada no algoritmo de IA (Decisão por distância nos tiles vizinhos)
            const nextDirection = this.chooseNextDirection(playerGridX, playerGridZ);
            
            this.currentDir = nextDirection;
            this.targetX = (this.gridX + nextDirection.x) * TILE_SIZE;
            this.targetZ = (this.gridZ + nextDirection.z) * TILE_SIZE;
            this.isMoving = true;
        }

        if (this.isMoving) {
            const step = activeSpeed * delta;
            const dx = this.targetX - this.x;
            const dz = this.targetZ - this.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            if (distance <= step) {
                this.x = this.targetX;
                this.z = this.targetZ;
                this.gridX = Math.round(this.x / TILE_SIZE);
                this.gridZ = Math.round(this.z / TILE_SIZE);
                this.isMoving = false;

                // Se o lobo retornar à base (7, 5) enquanto estiver no estado RETURNING, ele revive
                if (this.state === 'RETURNING' && this.gridX === 7 && this.gridZ === 5) {
                    this.state = 'CHASE';
                    this.buildMesh();
                }
            } else {
                this.x += (dx / distance) * step;
                this.z += (dz / distance) * step;
            }

            this.mesh.position.set(this.x, 0, this.z);

            // Animação de corrida (inclinação para frente e oscilação)
            if (this.state !== 'RETURNING') {
                const wave = Math.abs(Math.sin((this.x + this.z) * 2.0));
                this.mesh.position.y = wave * 0.15;
            } else {
                this.mesh.position.y = 0.2; // Altura flutuante para os olhinhos correndo
            }

            // Rotação suave em direção ao movimento
            if (this.currentDir.x !== 0 || this.currentDir.z !== 0) {
                const targetAngle = Math.atan2(this.currentDir.x, this.currentDir.z);
                let diff = targetAngle - this.mesh.rotation.y;
                diff = Math.atan2(Math.sin(diff), Math.cos(diff));
                this.mesh.rotation.y += diff * 0.25;
            }
        }
    }

    // IA do Lobo
    chooseNextDirection(targetX, targetZ) {
        // Se estiver retornando para a base, o alvo é o centro do labirinto (7, 5)
        if (this.state === 'RETURNING') {
            targetX = 7;
            targetZ = 5;
        }

        const possibleDirs = [
            { x: 0, z: -1 }, // Cima
            { x: 0, z: 1 },  // Baixo
            { x: -1, z: 0 }, // Esquerda
            { x: 1, z: 0 }   // Direita
        ];

        let bestDir = null;
        // Queremos a menor distância em CHASE (ou RETURNING), ou a maior distância em SCARED
        let bestScore = (this.state === 'SCARED') ? -Infinity : Infinity;

        possibleDirs.forEach(dir => {
            // Proíbe voltar imediatamente na direção oposta, a menos que seja um beco sem saída
            if (dir.x === -this.currentDir.x && dir.z === -this.currentDir.z) {
                return;
            }

            const checkGridX = this.gridX + dir.x;
            const checkGridZ = this.gridZ + dir.z;

            // Se for um tile válido no labirinto
            if (isValidTile(checkGridX, checkGridZ)) {
                // Distância euclidiana simples até o alvo
                const dx = checkGridX - targetX;
                const dz = checkGridZ - targetZ;
                const dist = dx * dx + dz * dz;

                if (this.state === 'SCARED') {
                    // Quanto mais longe melhor
                    if (dist > bestScore) {
                        bestScore = dist;
                        bestDir = dir;
                    }
                } else {
                    // Quanto mais perto melhor (CHASE / RETURNING)
                    if (dist < bestScore) {
                        bestScore = dist;
                        bestDir = dir;
                    }
                }
            }
        });

        // Se não houver direção válida exceto voltar para trás (beco sem saída)
        if (!bestDir) {
            bestDir = { x: -this.currentDir.x, z: -this.currentDir.z };
        }

        return bestDir;
    }

    changeState(newState) {
        if (this.state === newState) return;
        this.state = newState;
        this.buildMesh(); // Recria a malha 3D correspondente
    }
}

// --- PARTÍCULAS: Explosão fofa de purpurina ao comer fruta ---
class ParticleEmitter {
    constructor(x, z, color) {
        const count = 8;
        this.particles = [];

        for (let i = 0; i < count; i++) {
            const geo = new THREE.SphereGeometry(0.08 + Math.random() * 0.05, 4, 4);
            const mat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 1.0
            });
            const mesh = new THREE.Mesh(geo, mat);
            
            mesh.position.set(
                x + (Math.random() - 0.5) * 0.4,
                0.4 + (Math.random() - 0.5) * 0.4,
                z + (Math.random() - 0.5) * 0.4
            );
            
            scene.add(mesh);

            this.particles.push({
                mesh: mesh,
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 2.5,
                    0.8 + Math.random() * 2,
                    (Math.random() - 0.5) * 2.5
                ),
                life: 0.5 + Math.random() * 0.3 // tempo de vida em segundos
            });
        }
    }

    update(delta) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= delta;
            
            if (p.life <= 0) {
                scene.remove(p.mesh);
                this.particles.splice(i, 1);
            } else {
                // Atualiza posição pela velocidade física
                p.mesh.position.addScaledVector(p.velocity, delta);
                // Gravidade
                p.velocity.y -= 3.5 * delta;
                // Desaparecimento suave (fade-out)
                p.mesh.material.opacity = p.life / 0.8;
            }
        }
    }

    isDead() {
        return this.particles.length === 0;
    }
}

// --- FUNÇÕES UTILITÁRIAS ---

// Verifica se um tile no Grid é caminhável (não é árvore)
function isValidTile(gridX, gridZ) {
    // Trata passagens das bordas (túnel do Pac-Man)
    if (gridZ === 6 && (gridX === -1 || gridX === COLS)) {
        return true;
    }
    // Fora dos limites da matriz
    if (gridX < 0 || gridX >= COLS || gridZ < 0 || gridZ >= ROWS) {
        return false;
    }
    // Retorna verdadeiro se não for parede (1)
    return GRID[gridZ][gridX] !== 1;
}

// Inicializa Ouvintes de Teclado e Interface
function setupEventListeners() {
    // 1. Controles de Teclado
    window.addEventListener('keydown', (e) => {
        if (e.key in keys) keys[e.key] = true;
        updateInputDirection();
    });

    window.addEventListener('keyup', (e) => {
        if (e.key in keys) keys[e.key] = false;
        updateInputDirection();
    });

    // 2. Controles de Touch (D-Pad visual)
    setupTouchButton('dpad-up', 0, -1);
    setupTouchButton('dpad-down', 0, 1);
    setupTouchButton('dpad-left', -1, 0);
    setupTouchButton('dpad-right', 1, 0);

    // 3. Botões de Menu/Telas
    document.getElementById('btn-play').addEventListener('click', startGame);
    document.getElementById('btn-restart-over').addEventListener('click', startGame);
    document.getElementById('btn-restart-win').addEventListener('click', startGame);
}

function updateInputDirection() {
    let dx = 0;
    let dz = 0;

    if (keys.w || keys.ArrowUp) dz = -1;
    else if (keys.s || keys.ArrowDown) dz = 1;
    
    if (keys.a || keys.ArrowLeft) dx = -1;
    else if (keys.d || keys.ArrowRight) dx = 1;

    // Prioriza e não permite diagonal
    if (dx !== 0 && dz !== 0) {
        // Mantém a última tecla
        if (keys.w || keys.s || keys.ArrowUp || keys.ArrowDown) {
            dx = 0;
        } else {
            dz = 0;
        }
    }

    if (dx !== 0 || dz !== 0) {
        inputDirection = { x: dx, z: dz };
    }
}

// Configura evento de clique nos botões virtuais do D-Pad
function setupTouchButton(id, dx, dz) {
    const el = document.getElementById(id);
    if (!el) return;

    const handlePress = (e) => {
        e.preventDefault();
        inputDirection = { x: dx, z: dz };
    };

    el.addEventListener('touchstart', handlePress, { passive: false });
    el.addEventListener('mousedown', handlePress);
}

// --- FLUXO DE JOGO ---

function startGame() {
    // Inicializa Web Audio (resolvendo políticas do navegador)
    if (window.sounds) {
        window.sounds.init();
    }

    score = 0;
    lives = 3;
    isPowerUpActive = false;
    powerUpTimer = 0;
    
    updateHUD();
    buildMaze();
    
    // Instanciar entidades se não existirem
    if (!player) {
        player = new RedRidingHood();
    } else {
        player.reset();
    }

    if (!wolf) {
        wolf = new Wolf();
    } else {
        wolf.reset();
    }

    // Reseta direções
    inputDirection = { x: 0, z: 0 };
    currentMoveDirection = { x: 0, z: 0 };

    // Esconde overlays
    document.getElementById('screen-menu').classList.add('hidden');
    document.getElementById('screen-gameover').classList.add('hidden');
    document.getElementById('screen-win').classList.add('hidden');
    document.getElementById('powerup-indicator').classList.remove('active');

    gameStatus = 'PLAYING';
    
    // Toca som de início
    if (window.sounds) {
        window.sounds.playEatFruit();
    }
}

function updateHUD() {
    document.getElementById('score-value').innerText = score;
    
    const hearts = document.querySelectorAll('.heart');
    hearts.forEach((heart, idx) => {
        if (idx < lives) {
            heart.classList.remove('lost');
        } else {
            heart.classList.add('lost');
        }
    });
}

function loseLife() {
    lives--;
    updateHUD();
    
    if (window.sounds) {
        window.sounds.playHit();
    }

    // Efeito visual na tela (pode adicionar flash no futuro)
    
    if (lives <= 0) {
        gameOver();
    } else {
        // Reinicia posições
        player.reset();
        wolf.reset();
        inputDirection = { x: 0, z: 0 };
        currentMoveDirection = { x: 0, z: 0 };
    }
}

function gameOver() {
    gameStatus = 'GAMEOVER';
    document.getElementById('screen-gameover').classList.remove('hidden');
    if (window.sounds) {
        window.sounds.playGameOver();
    }
}

function gameWin() {
    gameStatus = 'WIN';
    document.getElementById('screen-win').classList.remove('hidden');
    if (window.sounds) {
        window.sounds.playWin();
    }
}

// Ativa modo super força da chapeuzinho
function activatePowerUp() {
    isPowerUpActive = true;
    powerUpTimeLeft = POWERUP_DURATION;
    
    document.getElementById('powerup-indicator').classList.add('active');
    
    if (wolf && wolf.state !== 'RETURNING') {
        wolf.changeState('SCARED');
    }

    if (window.sounds) {
        window.sounds.playPowerUp();
    }
}

// Loop Principal de Atualização Física
let lastTime = 0;
function animate(time = 0) {
    requestAnimationFrame(animate);

    const delta = Math.min((time - lastTime) / 1000, 0.1); // Evita pulo físico enorme se abaixar a aba
    lastTime = time;

    if (gameStatus === 'PLAYING') {
        // 1. Atualiza Entidades
        player.update(delta);
        wolf.update(delta, player.gridX, player.gridZ);

        // 2. Câmera acompanha o jogador suavemente (Interpolação LERP)
        const targetCamX = player.x;
        const targetCamZ = player.z + 18;
        camera.position.x += (targetCamX - camera.position.x) * 0.05;
        camera.position.z += (targetCamZ - camera.position.z) * 0.05;
        camera.lookAt(player.x, 0.5, player.z);

        // 3. Gerenciamento do Power-Up de Flor de Ouro
        if (isPowerUpActive) {
            powerUpTimeLeft -= delta * 1000;
            const percent = Math.max(0, (powerUpTimeLeft / POWERUP_DURATION) * 100);
            document.getElementById('powerup-fill').style.width = `${percent}%`;

            if (powerUpTimeLeft <= 0) {
                isPowerUpActive = false;
                document.getElementById('powerup-indicator').classList.remove('active');
                if (wolf && wolf.state === 'SCARED') {
                    wolf.changeState('CHASE');
                }
            }
        }

        // 4. Detecção de Colisão com as Frutas
        for (let i = fruits.length - 1; i >= 0; i--) {
            const fruit = fruits[i];
            
            // Animação de rotação e flutuação da frutinha no loop
            fruit.mesh.rotation.y += delta * 1.5;
            fruit.mesh.position.y = fruit.baseY + Math.sin(time * 0.003 + fruit.gridX) * 0.08;

            // Se o player estiver no mesmo grid tile da fruta
            if (player.gridX === fruit.gridX && player.gridZ === fruit.gridZ) {
                // Comer fruta!
                scene.remove(fruit.mesh);
                fruits.splice(i, 1);
                fruitsEaten++;

                // Cor da explosão de partículas baseado no item
                let pColor = 0xff3b30; // Vermelho maça
                if (fruit.type === 'strawberry') pColor = 0xff4f79;
                else if (fruit.type === 'golden_flower') pColor = 0xf1c40f;

                particles.push(new ParticleEmitter(fruit.mesh.position.x, fruit.mesh.position.z, pColor));

                if (fruit.type === 'golden_flower') {
                    score += 50;
                    activatePowerUp();
                } else {
                    score += 10;
                    if (window.sounds) {
                        window.sounds.playEatFruit();
                    }
                }

                updateHUD();

                // Verifica condição de vitória
                if (fruitsEaten >= totalFruits) {
                    gameWin();
                }
            }
        }

        // 5. Detecção de Colisão Chapeuzinho e Lobo Mau
        const dx = player.x - wolf.x;
        const dz = player.z - wolf.z;
        const collisionDist = 1.0; // Distância limite para encostar

        if (Math.sqrt(dx * dx + dz * dz) < collisionDist) {
            if (wolf.state === 'CHASE') {
                // Chapeuzinho é pega
                loseLife();
            } else if (wolf.state === 'SCARED') {
                // Lobo é comido pela chapeuzinho!
                wolf.changeState('RETURNING');
                score += 200;
                updateHUD();
                
                // Cria faíscas brilhantes
                particles.push(new ParticleEmitter(wolf.x, wolf.z, 0xffffff));
                
                if (window.sounds) {
                    window.sounds.playEatWolf();
                }
            }
        }
    }

    // 6. Atualização de Efeitos de Partículas (sempre roda)
    for (let i = particles.length - 1; i >= 0; i--) {
        const emitter = particles[i];
        emitter.update(delta);
        if (emitter.isDead()) {
            particles.splice(i, 1);
        }
    }

    // 7. Renderização
    renderer.render(scene, camera);
}

// Redimensionar Canvas 3D
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
