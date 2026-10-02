import React, { useEffect, useRef, useState } from 'react';
import FragmentCanvas from 'fragment-canvas';

interface SomaticShaderCanvasProps {
  colorA?: [number, number, number]; // RGB normalized 0-1
  colorB?: [number, number, number]; // RGB normalized 0-1
  className?: string;
  intensity?: number;
}

// Cap the render buffer at 2x density. High-DPR phones otherwise pay 3x the
// fragment work for pixels nobody can distinguish.
const MAX_DEVICE_PIXEL_RATIO = 2;

const defaultShader = `
    precision mediump float;

    uniform vec2 iResolution;
    uniform float iTime;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform float uIntensity;

    float random(vec2 pos) {
        return fract(sin(dot(pos, vec2(12.9898, 78.233))) * 43758.5453);
    }

    float noise(vec2 pos) {
        vec2 i = floor(pos);
        vec2 f = fract(pos);
        float a = random(i + vec2(0.0, 0.0));
        float b = random(i + vec2(1.0, 0.0));
        float c = random(i + vec2(0.0, 1.0));
        float d = random(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
    }

    float fbm(vec2 pos) {
        float v = 0.0;
        float a = 0.5;
        vec2 shift = vec2(20.0);
        mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
        for (int i = 0; i < 4; i++) {
            v += a * noise(pos);
            pos = rot * pos * 2.0 + shift;
            a *= 0.5;
        }
        return v;
    }

    void main(void) {
        vec2 uv = (gl_FragCoord.xy - 0.5 * iResolution.xy) / iResolution.y;
        uv *= 0.8;

        vec2 q = vec2(
            fbm(uv + 0.15 * iTime),
            fbm(uv + 5.2)
        );
        vec2 r = vec2(
            fbm(uv + 2.0 * q + 0.15 * iTime),
            fbm(uv + 2.0 * q + 1.2)
        );

        float f = fbm(uv + r);

        vec3 color = mix(
            vec3(0.02, 0.02, 0.05),
            uColorA,
            clamp((f * f) * 4.0, 0.0, 1.0)
        );

        color = mix(
            color,
            uColorB,
            clamp(length(q), 0.0, 1.0)
        );

        color = mix(
            color,
            vec3(1.0, 1.0, 1.0),
            clamp(length(r.x) * 0.2, 0.0, 0.1)
        );

        vec3 finalColor = (f * f * f + 0.6 * f * f + 0.5 * f) * color * uIntensity;
        gl_FragColor = vec4(finalColor, 1.0);
    }
`;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// Static CSS approximation of the shader's two-color organic glow. Used when
// WebGL is unavailable, initialization fails, or the user prefers reduced
// motion. It is a decorative fallback, not an error state.
const StaticShaderFallback: React.FC<{
  colorA: [number, number, number];
  colorB: [number, number, number];
  className: string;
}> = ({ colorA, colorB, className }) => {
  const rgb = (c: number[]) =>
    `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;
  return (
    <div
      className={`pointer-events-none ${className}`}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        background: `radial-gradient(80% 90% at 25% 30%, ${rgb(colorA)}55 0%, transparent 70%), radial-gradient(80% 90% at 75% 70%, ${rgb(colorB)}44 0%, transparent 72%), rgba(2,2,5,1)`,
        filter: 'blur(4px)',
      }}
    />
  );
};

export const SomaticShaderCanvas: React.FC<SomaticShaderCanvasProps> = ({
  colorA = [0.0, 0.5, 1.0],
  colorB = [0.5, 0.0, 1.0],
  className = "",
  intensity = 1.0
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shaderFailed, setShaderFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);

  // Latest uniforms live in a ref so the animation loop reads current values
  // without being torn down whenever the parent re-renders with new arrays.
  const uniformsRef = useRef({ colorA, colorB, intensity });
  useEffect(() => {
    uniformsRef.current = { colorA, colorB, intensity };
  }, [colorA, colorB, intensity]);

  // Track prefers-reduced-motion changes live.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(query.matches);
    onChange();
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (shaderFailed || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Fail-safe: a decorative shader must never crash the React tree.
    // fragment-canvas throws synchronously from its constructor when the
    // WebGL context cannot be created (browser context cap, GPU blocked).
    let fc: FragmentCanvas;
    try {
      fc = new FragmentCanvas(canvas, {
        fragmentShader: defaultShader,
        // We drive rendering ourselves so the loop is cancellable: the
        // library's autoRender loop has no stop/destroy API and would keep
        // requestAnimationFrame running after unmount.
        autoRender: false,
        uniforms: {
          uColorA: (gl: WebGLRenderingContext, loc: WebGLUniformLocation) =>
            gl.uniform3fv(loc, uniformsRef.current.colorA),
          uColorB: (gl: WebGLRenderingContext, loc: WebGLUniformLocation) =>
            gl.uniform3fv(loc, uniformsRef.current.colorB),
          uIntensity: (gl: WebGLRenderingContext, loc: WebGLUniformLocation) =>
            gl.uniform1f(loc, uniformsRef.current.intensity),
        }
      });
    } catch {
      setShaderFailed(true);
      return;
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
        canvas.width = parent.clientWidth * dpr;
        canvas.height = parent.clientHeight * dpr;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    // Cancellable render loop.
    let rafId = 0;
    let running = true;
    let visible = true;
    const renderLoop = (time: number) => {
      if (!running) return;
      if (visible) fc.render(time);
      rafId = window.requestAnimationFrame(renderLoop);
    };
    rafId = window.requestAnimationFrame(renderLoop);

    // Pause the loop while the canvas is off-screen. Animation resumes when it
    // scrolls back into view; the observer is disconnected on cleanup.
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver((entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      });
      observer.observe(canvas);
    }

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      observer?.disconnect();
      // fragment-canvas has no destroy(); releasing the GL context frees the
      // program/buffers and cancels any further drawing on this canvas.
      try {
        (fc.gl as WebGLRenderingContext | undefined)?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // Context release is best-effort cleanup only.
      }
    };
  }, [shaderFailed, reducedMotion]);

  if (shaderFailed || reducedMotion) {
    return <StaticShaderFallback colorA={colorA} colorB={colorB} className={className} />;
  }

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none ${className}`}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
};
