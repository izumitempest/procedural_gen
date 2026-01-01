import React, { useRef, useState, Fragment } from 'react';
import { Sky, Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { html } from './html.js';

export const Atmosphere = () => {
  const [sunPosition, setSunPosition] = useState(new THREE.Vector3(100, 20, 100));
  const lightRef = useRef();
  const fogRef = useRef();
  const ambientRef = useRef();

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime * 0.05 + 10; // offset to start at day
    const radius = 100;
    const x = Math.sin(time) * radius; 
    const y = Math.sin(time + Math.PI / 12) * radius; 
    const z = Math.cos(time) * radius;
    
    const newPos = new THREE.Vector3(x, y, z);
    setSunPosition(newPos);
    
    // Day/Night Logic
    const sunHeight = Math.max(0, y / radius);
    // console.log('SunHeight:', sunHeight); 
    
    if (lightRef.current) {
        lightRef.current.position.copy(newPos);
        lightRef.current.intensity = sunHeight * 2.5;
    }
    
    if (ambientRef.current) {
        ambientRef.current.intensity = 0.1 + sunHeight * 0.4;
    }

    if (fogRef.current) {
         // Interpolate fog color
         const dayColor = new THREE.Color('#7a8a9a');
         const nightColor = new THREE.Color('#1a1e26'); // Lighter night fog
         fogRef.current.color.lerpColors(nightColor, dayColor, sunHeight);
    }
  });

  return html`
    <${Fragment}>
      <${Sky} 
        sunPosition=${sunPosition} 
        turbidity=${8} 
        rayleigh=${6} 
        mieCoefficient=${0.005} 
        mieDirectionalG=${0.8} 
      />
      <${Stars} radius=${100} depth=${50} count=${1000} factor=${4} saturation=${0} fade speed=${1} />
      
      <directionalLight 
        ref=${lightRef}
        intensity=${2.5} 
        castShadow 
        shadow-bias=${-0.0001}
        shadow-mapSize=${[1024, 1024]}
      >
        <orthographicCamera attach="shadow-camera" args=${[-50, 50, 50, -50, 0.1, 200]} />
      </directionalLight>
      
      <ambientLight ref=${ambientRef} intensity=${0.4} />
      <fog ref=${fogRef} attach="fog" args=${['#7a8a9a', 50, 250]} />
    <//>
  `;
};
