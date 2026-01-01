import React, { useState, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { FixedChunk } from './Chunk.js';
import { html } from './html.js';

export const World = () => {
    const CHUNK_SIZE = 60;
    const RENDER_DISTANCE = 5; 
    
    // State now only holds *rendered* chunks
    const [chunks, setChunks] = useState([]);
    
    // Logic refs
    const camPosRef = useRef(new THREE.Vector2(0, 0));
    const targetChunksMap = useRef(new Map()); // Key -> ChunkData
    const processedKeys = useRef(new Set());   // Keys currently in 'chunks'
    
    useFrame(({ camera }) => {
        const currentX = Math.round(camera.position.x / CHUNK_SIZE);
        const currentZ = Math.round(camera.position.z / CHUNK_SIZE);

        if (isNaN(currentX) || isNaN(currentZ)) return;

        // 1. Calculate Target Chunks (What SHOULD be there)
        if (currentX !== camPosRef.current.x || currentZ !== camPosRef.current.y || chunks.length === 0) {
             camPosRef.current.set(currentX, currentZ);
             
             // Rebuild target map
             const newTargetMap = new Map();
             for (let x = -RENDER_DISTANCE; x <= RENDER_DISTANCE; x++) {
                for (let z = -RENDER_DISTANCE; z <= RENDER_DISTANCE; z++) {
                     const key = `${currentX + x}_${currentZ + z}`;
                     const dist = Math.max(Math.abs(x), Math.abs(z));
                     // Prioritize nearby chunks? No, spread load evenly.
                     newTargetMap.set(key, {
                         key: key,
                         offset: [(currentX + x) * CHUNK_SIZE, (currentZ + z) * CHUNK_SIZE],
                         lod: dist > 2 ? 'low' : 'high'
                     });
                }
             }
             targetChunksMap.current = newTargetMap;
             
             // Immediate Cleanup: Remove chunks that are no longer in target
             setChunks(prev => {
                 const kept = prev.filter(c => newTargetMap.has(c.key));
                 // Update processedKeys to match
                 processedKeys.current = new Set(kept.map(c => c.key));
                 return kept;
             });
        }

        // 2. Queue Processing: Add MISSING chunks one by one
        // Check finding 1 missing chunk
        let addedCount = 0;
        const toAdd = [];
        
        // Iterating map is fast enough (121 items)
        for (const [key, data] of targetChunksMap.current.entries()) {
            if (!processedKeys.current.has(key)) {
                toAdd.push(data);
                processedKeys.current.add(key); // Mark as processed so we don't add again
                addedCount++;
                if (addedCount >= 1) break; // LIMIT: 1 Chunk per frame!
            }
        }
        
        if (toAdd.length > 0) {
             setChunks(prev => [...prev, ...toAdd]);
        }
    });

    return html`
        <group>
            ${chunks.map(chunk => html`
                <${FixedChunk} 
                    key=${chunk.key} 
                    offset=${chunk.offset} 
                    size=${CHUNK_SIZE} 
                    resolution=${chunk.lod === 'high' ? 32 : 16}
                    lod=${chunk.lod} 
                />
            `)}
        </group>
    `;
};
