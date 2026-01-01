import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { html } from './html.js';

const waterVertexShader = `
  uniform float uTime;
  varying vec3 vPosition;
  varying float vElevation;

  void main() {
    vec3 pos = position;
    // Gentle rolling waves
    float wave1 = sin(pos.x * 0.2 + uTime * 0.8) * 0.6;
    float wave2 = sin(pos.y * 0.15 + uTime * 0.5) * 0.4;
    
    float elevation = wave1 + wave2;
    pos.z += elevation; 
    
    vElevation = elevation;
    vPosition = pos;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const waterFragmentShader = `
  uniform float uTime;
  uniform float uBrightness; // Controls day/night brightness
  varying vec3 vPosition;
  varying float vElevation;

  void main() {
    vec3 deepWater = vec3(0.0, 0.2, 0.5);   // Dark Blue
    vec3 shallowWater = vec3(0.0, 0.5, 0.8); // Lighter Blue
    vec3 foam = vec3(1.0, 1.0, 1.0);        // White

    float mixFactor = smoothstep(-1.0, 1.0, vElevation);
    vec3 color = mix(deepWater, shallowWater, mixFactor);

    // Simple foam tips
    if(vElevation > 0.8) {
        color = mix(color, foam, (vElevation - 0.8) * 2.0);
    }
    
    // Apply Day/Night dimming
    // We clamp minimum brightness so it's not pitch black (moonlight reflection simulation)
    vec3 finalColor = color * max(0.1, uBrightness);

    gl_FragColor = vec4(finalColor, 0.9); // Slight transparency
  }
`;

export const Water = () => {
  const meshRef = useRef();

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uBrightness: { value: 1 }
  }), []);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.material.uniforms.uTime.value = state.clock.elapsedTime;
      
      // Sync Day/Night Cycle with Atmosphere
      // Atmosphere uses: time = elapsed * 0.05 + 10
      // y = sin(time + PI/12) * radius
      // sunHeight = max(0, y/radius)
      
      const time = state.clock.elapsedTime * 0.05 + 10;
      const sunHeight = Math.sin(time + Math.PI / 12);
      // We want brightness to be 1.0 at day, and low at night.
      // sunHeight goes from -1 to 1. 
      // Let's smooth it: positive is day.
      const brightness = Math.max(0.0, sunHeight); // Simple clamping
      
      meshRef.current.material.uniforms.uBrightness.value = brightness;

      // Infinite Ocean Logic: Move water with camera
      meshRef.current.position.x = state.camera.position.x;
      meshRef.current.position.z = state.camera.position.z;
    }
  });

  return html`
    <mesh ref=${meshRef} rotation=${[-Math.PI / 2, 0, 0]} position=${[0, -1.0, 0]}> 
      <planeGeometry args=${[1000, 1000, 64, 64]} /> 
      <shaderMaterial 
        vertexShader=${waterVertexShader}
        fragmentShader=${waterFragmentShader}
        uniforms=${uniforms}
        transparent=${true}
        side=${THREE.DoubleSide}
      />
    </mesh>
  `;
};
