import React, { useMemo, useRef, Fragment } from 'react';
import * as THREE from 'three';
import { getTerrainHeight } from './Utils.js';
import { html } from './html.js';

// Reusing the procedural texture generation logic we made
// We create it ONCE outside the component so it's shared between chunks
const terrainTexture = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    const imgData = ctx.createImageData(512, 512);
    const data = imgData.data;
    
    for(let i = 0; i < data.length; i += 4) {
         const val = 100 + Math.random() * 100;
         data[i] = val;
         data[i+1] = val;
         data[i+2] = val;
         data[i+3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8); // Repeat less for chunks to avoid grid look
    return tex;
})();

// Shared Geometries to reduce GC and creation cost significantly
const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.5, 6);
trunkGeo.translate(0, 0.75, 0);
const foliageGeo = new THREE.DodecahedronGeometry(1.2);
foliageGeo.translate(0, 2.5, 0);

// Trees Component handling the imperative matrix updates
const Trees = ({ positions, scales, trunkGeo, foliageGeo }) => {
    const trunkRef = useRef();
    const leafRef = useRef();

    useMemo(() => {
        // We will update matrices in useLayoutEffect ideally, but useMemo for initialization is ok if we don't animate them
        // Actually, we can just return nothing and set the instances on mount
    }, []);
    
    // Using a callback ref or useEffect to set instance matrices
    const setInstances = (mesh) => {
        if (!mesh) return;
        const temp = new THREE.Object3D();
        positions.forEach((p, i) => {
            temp.position.set(p.x, p.y, p.z);
            const s = scales[i];
            temp.scale.set(s, s, s);
            temp.updateMatrix();
            mesh.setMatrixAt(i, temp.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
    };

    return html`
        <group>
            <instancedMesh ref=${setInstances} args=${[trunkGeo, null, positions.length]} castShadow receiveShadow>
                <meshStandardMaterial color="#3e2723" />
            </instancedMesh>
            <instancedMesh ref=${setInstances} args=${[foliageGeo, null, positions.length]} castShadow receiveShadow>
                <meshStandardMaterial color="#2e7d32" />
            </instancedMesh>
        </group>
    `;
}

// Fixed Chunk Component with corrected Tree Rendering
export const FixedChunk = ({ offset, size, resolution, lod }) => {
    const { geometry } = useMemo(() => {
        const geo = new THREE.PlaneGeometry(size, size, resolution, resolution);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const count = pos.count;
        const colorArray = new Float32Array(count * 3);
        const c = new THREE.Color();
        for (let i = 0; i < count; i++) {
            const x = pos.getX(i) + offset[0];
            const z = pos.getZ(i) + offset[1];
            const h = getTerrainHeight(x, z);
            pos.setY(i, h);
            if (h < -0.5) c.set('#C2B280');
            else if (h < 1.0) c.set('#C2B280').lerp(new THREE.Color('#335522'), (h + 0.5) / 1.5);
            else if (h < 8) { c.set('#335522'); if (h > 6) c.lerp(new THREE.Color('#555555'), (h - 6) / 2); }
            else if (h < 15) c.set('#555555');
            else c.set('#ffffff');
            colorArray[i * 3] = c.r;
            colorArray[i * 3 + 1] = c.g;
            colorArray[i * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
        geo.computeVertexNormals();
        return { geometry: geo };
    }, [offset, size, resolution]);

    const { positions, scales } = useMemo(() => {
        if (lod === 'low') return { positions: [], scales: [] };

        const treeCount = 30;  // Reduced from 40 for performance
        
        const pos = [];
        const sc = [];
        for(let i=0; i<treeCount; i++) {
            const localX = (Math.random() - 0.5) * size;
            const localZ = (Math.random() - 0.5) * size;
            const worldX = localX + offset[0];
            const worldZ = localZ + offset[1];
            const h = getTerrainHeight(worldX, worldZ);
            if (h > 0.8 && h < 8) {
                 pos.push({ x: localX, y: h - 0.2, z: localZ });
                 sc.push(0.8 + Math.random() * 0.6);
            }
        }
        return { positions: pos, scales: sc };
    }, [offset, size, lod]);

    return html`
        <group position=${[offset[0], 0, offset[1]]}>
            <mesh geometry=${geometry} receiveShadow castShadow>
                <meshStandardMaterial vertexColors map=${terrainTexture} roughness=${0.9} metalness=${0.1} />
            </mesh>
            ${lod === 'high' && html`<${Trees} positions=${positions} scales=${scales} trunkGeo=${trunkGeo} foliageGeo=${foliageGeo} />`}
        </group>
    `;
};
