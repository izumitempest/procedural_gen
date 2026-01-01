import React, { Suspense, useState, useEffect, Fragment, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { html } from './html.js';

import { Atmosphere } from './Atmosphere.js';
import { World } from './World.js';
import { Water } from './Water.js';
import { Effects } from './Effects.js';

// FlyCamera Component
import { getTerrainHeight } from './Utils.js';

const FlyCamera = () => {
    const headlightRef = useRef();

    useFrame((state, delta) => {
        const { camera } = state;
        const currentSpeed = 20; // Faster for big worlds
        camera.position.z -= currentSpeed * delta;
        
        // Terrain Following with LOOKAHEAD
        const currentGround = getTerrainHeight(camera.position.x, camera.position.z);
        const lookAheadGround = getTerrainHeight(camera.position.x, camera.position.z - 30); // Check 30 units ahead
        
        // Target is the highest point + safety margin
        // We want to be at least 15 units above the ground right below us
        // And ensure we are clearing the mountain ahead
        const targetHeight = Math.max(20, currentGround + 15, lookAheadGround + 25);
        
        // Smooth ascent, fast descent? No, fast ascent safety.
        if (camera.position.y < targetHeight) {
            // ASCEND FAST (avoid crash)
            camera.position.y += (targetHeight - camera.position.y) * 5.0 * delta;
        } else {
            // Descend smooth
            camera.position.y += (targetHeight - camera.position.y) * 1.0 * delta;
        }
        
        // Hard Floor Safety (Strict)
        if (camera.position.y < currentGround + 5) {
             camera.position.y = currentGround + 5;
        }
        
        // Bobbing
        camera.position.y += Math.sin(Date.now() * 0.001) * 0.05; 
        
        camera.lookAt(camera.position.x, camera.position.y * 0.8, camera.position.z - 100);
        
        // Headlight Logic
        if (headlightRef.current) {
            headlightRef.current.position.copy(camera.position);
            
            const time = state.clock.elapsedTime * 0.05 + 10;
            const sunHeight = Math.sin(time + Math.PI / 12);
            // Night = sunHeight < 0.
            // Intensity = 0 in day, 2 at night
            const nightFactor = Math.max(0, -sunHeight); 
            headlightRef.current.intensity = nightFactor * 5.0; // Bright light at night
        }
    });
    
    return html`
        <pointLight ref=${headlightRef} distance=${150} decay=${1} color="#ffeebb" />
    `;
}

const Scene = () => {
    return html`
        <${Fragment}>
            <${Atmosphere} />
            <group position=${[0, -2, 0]}>
                <${World} />
                <${Water} />
            </group>
            <${FlyCamera} />
            <${Effects} />
        <//>
    `;
};

const App = () => {
    return html`
        <${Fragment}>
            <${Canvas}
                shadows
                camera=${{ position: [0, 20, 25], fov: 45 }}
                gl=${{ 
                    antialias: false, 
                    toneMapping: THREE.ACESFilmicToneMapping,
                    toneMappingExposure: 1.0,
                    outputColorSpace: THREE.SRGBColorSpace
                }}
                dpr=${1} 
            >
                <${Suspense} fallback=${null}>
                    <${Scene} />
                <//>
            <//>
        <//>
    `;
};

const root = createRoot(document.getElementById('root'));
root.render(html`<${App} />`);
