import { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getTerrainHeight } from './Utils.js';
import { html } from './html.js';

const TreeInstances = () => {
    const meshRef = useRef();
    const count = 300; // Number of trees

    const { positions, scales } = useMemo(() => {
        const pos = [];
        const sc = [];
        
        for (let i = 0; i < count; i++) {
            // Random position
            const r = 10 + Math.random() * 80; // Distance from center
            const theta = Math.random() * Math.PI * 2;
            const x = Math.cos(theta) * r;
            const z = Math.sin(theta) * r;

            // Use the centralized height function
            const h = getTerrainHeight(x, z);
            
            // Vegetation Rules
            // 0.5 to 8 is mostly Grass/Plains level
            // 8+ is rock
            if (h > 0.5 && h < 8) {
                // Sink slightly (-0.2) - less sink needed as plains are flatter
                pos.push(x, h - 0.2, z);
                sc.push(0.8 + Math.random() * 0.5);
            }
        }
        return { positions: pos, scales: sc };
    }, []);

    const geometry = useMemo(() => {
        // Detailed Tree Geometry Construction
        const treeGroup = new THREE.Group();
        
        // Trunk - Thicker and more visible
        const trunkGeo = new THREE.CylinderGeometry(0.3, 0.4, 1.5, 8);
        trunkGeo.translate(0, 0.75, 0);
        
        // Foliage (Multiple spheres for detail)
        const foliageGeo = new THREE.IcosahedronGeometry(0.8, 1);
        foliageGeo.translate(0, 2, 0);
        
        // Merge helper? 
        const trunkPos = trunkGeo.attributes.position.array;
        const trunkNorm = trunkGeo.attributes.normal.array;
        const foliagePos = foliageGeo.attributes.position.array;
        const foliageNorm = foliageGeo.attributes.normal.array;
        
        const combinedPos = new Float32Array(trunkPos.length + foliagePos.length);
        const combinedNorm = new Float32Array(trunkNorm.length + foliageNorm.length);
        const combinedColor = new Float32Array(trunkPos.length + foliagePos.length); 
        
        combinedPos.set(trunkPos);
        combinedPos.set(foliagePos, trunkPos.length);
        
        combinedNorm.set(trunkNorm);
        combinedNorm.set(foliageNorm, trunkNorm.length);
        
        // Colors
        for(let i=0; i<trunkPos.length; i+=3) {
            combinedColor[i] = 0.35; combinedColor[i+1] = 0.25; combinedColor[i+2] = 0.2; // Brown
        }
        for(let i=trunkPos.length; i<combinedColor.length; i+=3) {
            combinedColor[i] = 0.1; combinedColor[i+1] = 0.4 + Math.random()*0.1; combinedColor[i+2] = 0.1; // Green
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(combinedPos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(combinedNorm, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(combinedColor, 3));
        
        return geo;
    }, []);

    useEffect(() => {
        if (meshRef.current) {
            const dummy = new THREE.Object3D();
            for (let i = 0; i < positions.length / 3; i++) {
                dummy.position.set(positions[i*3], positions[i*3+1], positions[i*3+2]);
                const s = scales[i] || 1;
                dummy.scale.set(s, s, s);
                dummy.updateMatrix();
                meshRef.current.setMatrixAt(i, dummy.matrix);
            }
            meshRef.current.instanceMatrix.needsUpdate = true;
        }
    }, [positions, scales]);

    return html`
        <instancedMesh ref=${meshRef} args=${[geometry, null, positions.length / 3]} castShadow receiveShadow>
            <meshStandardMaterial vertexColors roughness=${0.8} />
        </instancedMesh>
    `;
};

export const Vegetation = () => {
    return html`<${TreeInstances} />`;
};
