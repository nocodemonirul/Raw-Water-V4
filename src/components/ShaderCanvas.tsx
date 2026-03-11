import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';

const vertexShaderSource = `
void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export interface ShaderCanvasProps {
  fragmentShader: string;
  uniforms: Record<string, any>;
}

// Helper to convert hex color to RGB array for GLSL vec3
function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [r, g, b];
}

function ShaderPlane({ fragmentShader, uniforms }: ShaderCanvasProps) {
  const { size } = useThree();
  const materialRef = useRef<any>(null);

  // Create the uniform objects once
  const shaderUniforms = useMemo(() => {
    const u: Record<string, { value: any }> = {
      iTime: { value: 0 },
      iResolution: { value: [size.width, size.height] },
    };
    
    for (const key in uniforms) {
      const val = uniforms[key];
      if (typeof val === 'string' && val.startsWith('#')) {
        u[key] = { value: hexToRgb(val) };
      } else if (typeof val === 'boolean') {
        u[key] = { value: val ? 1.0 : 0.0 };
      } else {
        u[key] = { value: val };
      }
    }
    return u;
  }, []);

  // Update uniform values when props change
  useEffect(() => {
    if (materialRef.current) {
      for (const key in uniforms) {
        if (materialRef.current.uniforms[key]) {
          const val = uniforms[key];
          if (typeof val === 'string' && val.startsWith('#')) {
            materialRef.current.uniforms[key].value = hexToRgb(val);
          } else if (typeof val === 'boolean') {
            materialRef.current.uniforms[key].value = val ? 1.0 : 0.0;
          } else {
            materialRef.current.uniforms[key].value = val;
          }
        }
      }
    }
  }, [uniforms]);

  // Update time-based uniforms in the animation loop
  useFrame((state, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.iTime.value += delta;
      materialRef.current.uniforms.iResolution.value = [size.width, size.height];
    }
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShaderSource}
        fragmentShader={fragmentShader}
        uniforms={shaderUniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

export function ShaderCanvas({ fragmentShader, uniforms }: ShaderCanvasProps) {
  return (
    <div className="absolute inset-0 w-full h-full bg-black">
      <Canvas orthographic camera={{ position: [0, 0, 1], zoom: 1 }}>
        <ShaderPlane fragmentShader={fragmentShader} uniforms={uniforms} />
      </Canvas>
    </div>
  );
}
