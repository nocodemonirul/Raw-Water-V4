import React, { useState } from 'react';
import { ShaderCanvas } from './components/ShaderCanvas';

const fragmentShader = `
uniform vec2 iResolution;
uniform float iTime;

uniform vec3 u_color0;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform vec3 u_color4;
uniform vec3 u_color5;

uniform float u_scale;
uniform float u_speed;
uniform float u_numBands;
uniform float u_warpStrength;
uniform float u_smoothness;
uniform float u_showContours;
uniform float u_greyscaleMode;

// 1. A simple hash function to generate pseudo-random numbers
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// 2. Smooth 2D Value Noise function
float noise(vec2 x) {
    vec2 i = floor(x);
    vec2 f = fract(x);

    // Cubic interpolation (smoothstep) for organic curves
    f = f * f * (3.0 - 2.0 * f);

    // Sample the four corners of the cell
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));

    // Bilinear interpolation
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// 3. Fractional Brownian Motion (fBm)
float fbm(vec2 x) {
    float v = 0.0;
    float a = 0.5;
    vec2 shift = vec2(100.0);
    // Rotation matrix to reduce grid alignment artifacts between layers
    mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
    
    for (int i = 0; i < 6; ++i) { // 6 layers of detail
        v += a * noise(x);
        x = rot * x * 2.0 + shift;
        a *= 0.5;
    }
    return v;
}

// 4. Custom Discrete Color Palette
vec3 getPalette(float index) {
    int i = int(mod(index, 6.0));
    if (i == 0) return u_color0;
    if (i == 1) return u_color1;
    if (i == 2) return u_color2;
    if (i == 3) return u_color3;
    if (i == 4) return u_color4;
    return u_color5;
}

void mainImage( out vec4 fragColor, in vec2 fragCoord )
{
    // Normalize coordinates and account for screen aspect ratio
    vec2 uv = fragCoord.xy / iResolution.y;

    float time = iTime * u_speed;

    // --- Domain Warping ---
    vec2 warp;
    warp.x = fbm(uv * u_scale + time);
    warp.y = fbm(uv * u_scale + vec2(5.2, 1.3) + time);

    // Get the final continuous heightmap value
    float n = fbm(uv * u_scale + warp * u_warpStrength);

    // --- Greyscale Mode ---
    if (u_greyscaleMode > 0.5) {
        fragColor = vec4(vec3(n), 1.0);
        return;
    }

    // --- Banding (Contour Generation) ---
    float v = n * u_numBands;

    float bandIndex = floor(v);
    float fraction = fract(v);

    // Look up the solid colors for the current and next band
    vec3 col1 = getPalette(bandIndex);
    vec3 col2 = getPalette(bandIndex + 1.0);
    
    // --- Smooth Transition ---
    // u_smoothness maps from 0.0 (sharp) to 1.0 (very smooth)
    float edge0 = 0.5 - (u_smoothness * 0.5);
    float edge1 = 0.5 + (u_smoothness * 0.5);
    
    // Calculate the blend factor based on smoothness
    float blend = (u_smoothness < 0.001) ? step(0.5, fraction) : smoothstep(edge0, edge1, fraction);
    
    vec3 col = mix(col1, col2, blend);

    // --- Edges and Shading (Optional) ---
    if (u_showContours > 0.5) {
        float distToEdge = min(fraction, 1.0 - fraction);
        float fw = fwidth(v);
        float lineMask = smoothstep(0.0, fw * 1.5, distToEdge);
        
        col *= mix(0.75, 1.0, fraction);
        vec3 lineColor = vec3(0.12, 0.12, 0.15);
        col = mix(lineColor, col, lineMask);
    }

    // Output final color
    fragColor = vec4(col, 1.0);
}

void main() {
    mainImage(gl_FragColor, gl_FragCoord.xy);
}
`;

export default function App() {
  const [settings, setSettings] = useState({
    u_color0: '#d9eda5', // Pale Green
    u_color1: '#8cd4c4', // Cyan/Aqua
    u_color2: '#fae684', // Yellow
    u_color3: '#eba86b', // Orange/Tan
    u_color4: '#a18c70', // Brown
    u_color5: '#6b545e', // Dark Purple/Grey
    u_scale: 3.5,
    u_speed: 0.15,
    u_numBands: 12.0,
    u_warpStrength: 1.2,
    u_smoothness: 1.0, // Default to 1.0 for smooth, progressive transitions
    u_showContours: false, // Default to false to emphasize the smooth colors
    u_greyscaleMode: false,
  });

  const updateSetting = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="relative w-full h-screen bg-neutral-900 overflow-hidden font-sans">
      <ShaderCanvas fragmentShader={fragmentShader} uniforms={settings} />
      
      {/* Settings Panel */}
      <div className="absolute top-6 right-6 w-80 max-h-[calc(100vh-3rem)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl text-white">
        <h2 className="text-lg font-medium tracking-tight mb-6">Shader Settings</h2>
        
        <div className="space-y-6">
          {/* Colors */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Palette</h3>
            
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const key = `u_color${i}`;
              return (
                <div key={key} className="flex items-center justify-between">
                  <label className="text-sm text-white/80">Color {i + 1}</label>
                  <input 
                    type="color" 
                    value={settings[key as keyof typeof settings] as string} 
                    onChange={(e) => updateSetting(key, e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                </div>
              );
            })}
          </div>

          {/* Parameters */}
          <div className="space-y-4 pt-4 border-t border-white/10">
            <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Parameters</h3>
            
            <div className="space-y-1">
              <div className="flex justify-between">
                <label className="text-sm text-white/80">Smoothness</label>
                <span className="text-xs text-white/50">{settings.u_smoothness.toFixed(2)}</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.01"
                value={settings.u_smoothness}
                onChange={(e) => updateSetting('u_smoothness', parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <label className="text-sm text-white/80">Scale</label>
                <span className="text-xs text-white/50">{settings.u_scale.toFixed(1)}</span>
              </div>
              <input 
                type="range" min="0.5" max="10" step="0.1"
                value={settings.u_scale}
                onChange={(e) => updateSetting('u_scale', parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <label className="text-sm text-white/80">Speed</label>
                <span className="text-xs text-white/50">{settings.u_speed.toFixed(2)}</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.01"
                value={settings.u_speed}
                onChange={(e) => updateSetting('u_speed', parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <label className="text-sm text-white/80">Color Bands</label>
                <span className="text-xs text-white/50">{settings.u_numBands.toFixed(1)}</span>
              </div>
              <input 
                type="range" min="2" max="30" step="1"
                value={settings.u_numBands}
                onChange={(e) => updateSetting('u_numBands', parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <label className="text-sm text-white/80">Warp Strength</label>
                <span className="text-xs text-white/50">{settings.u_warpStrength.toFixed(2)}</span>
              </div>
              <input 
                type="range" min="0" max="5" step="0.1"
                value={settings.u_warpStrength}
                onChange={(e) => updateSetting('u_warpStrength', parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-4 border-t border-white/10">
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-sm text-white/80 group-hover:text-white transition-colors">Greyscale Mode</span>
              <input 
                type="checkbox" 
                checked={settings.u_greyscaleMode}
                onChange={(e) => updateSetting('u_greyscaleMode', e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-white/10 text-blue-500 focus:ring-blue-500 focus:ring-offset-gray-900"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-sm text-white/80 group-hover:text-white transition-colors">Show Contours</span>
              <input 
                type="checkbox" 
                checked={settings.u_showContours}
                onChange={(e) => updateSetting('u_showContours', e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-white/10 text-blue-500 focus:ring-blue-500 focus:ring-offset-gray-900"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
