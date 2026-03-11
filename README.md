# Generative Contoured Noise Shader

A beautiful, interactive 2D GLSL shader running in React using `@react-three/fiber`. It generates smooth, organic, topographic-like patterns using Fractional Brownian Motion (fBm) and domain warping.

## Features

- **Pure GLSL Focus**: The Three.js boilerplate is completely abstracted away into a reusable `<ShaderCanvas />` component. You only need to write GLSL and React state!
- **Interactive Settings Panel**: Tweak the shader parameters in real-time:
  - **Palette**: 6 customizable color slots.
  - **Smoothness**: Transition smoothly between colors, or make them sharp and discrete.
  - **Scale & Speed**: Control the zoom level and animation speed.
  - **Color Bands**: Adjust the number of color steps.
  - **Warp Strength**: Control how heavily the shapes distort themselves.
  - **Contours**: Toggle dark topographic contour lines.
- **No Deprecation Warnings**: Fully compatible with the latest Three.js and React Three Fiber versions.

## Project Structure

- \`src/App.tsx\`: Contains the raw GLSL fragment shader string and the React state for the settings panel.
- \`src/components/ShaderCanvas.tsx\`: A reusable component that takes a \`fragmentShader\` string and a \`uniforms\` object, and handles all the Three.js/WebGL boilerplate to render it as a full-screen 2D quad.

## How to Use

1. Edit the \`fragmentShader\` string in \`src/App.tsx\` to write your own GLSL code.
2. Pass any uniforms you need via the \`uniforms\` prop to the \`<ShaderCanvas />\` component.
3. The \`ShaderCanvas\` automatically provides \`iTime\` and \`iResolution\` uniforms to your shader.

## Running Locally

\`\`\`bash
npm install
npm run dev
\`\`\`
