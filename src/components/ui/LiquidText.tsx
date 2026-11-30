"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { cn } from "@/lib/utils";

interface LiquidTextProps {
    /** Text to display */
    text?: string;
    /** Font size in pixels */
    fontSize?: number;
    /** Font family */
    font?: string;
    /** Fixed text color (overrides theme colors) */
    color?: string;
    /** Optional horizontal gradient colors (e.g. ["#16a34a", "#f5b700", "#dc2626"]) */
    gradientColors?: string[];
    /** Text color in light mode */
    lightColor?: string;
    /** Text color in dark mode */
    darkColor?: string;
    /** Additional CSS classes */
    className?: string;
}

const createTextTexture = (
    text: string,
    size: number,
    font: string,
    color: string,
    gradientColors?: string[]
): THREE.Texture => {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.CanvasTexture(canvas);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = `700 ${size}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (gradientColors && gradientColors.length >= 2) {
        const metrics = ctx.measureText(text);
        const textWidth = Math.max(metrics.width, 400);
        const startX = (canvas.width - textWidth) / 2;
        const grad = ctx.createLinearGradient(startX, 0, startX + textWidth, 0);
        gradientColors.forEach((c, idx) => {
            grad.addColorStop(idx / (gradientColors.length - 1), c);
        });
        ctx.fillStyle = grad;
    } else {
        ctx.fillStyle = color;
    }

    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
};

const vertexShader = `
    varying vec2 vUv;
    uniform vec3 uDisplacement;

    float easeInOutCubic(float x) {
        return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0;
    }

    float map(float value, float min1, float max1, float min2, float max2) {
        return min2 + (value - min1) * (max2 - min2) / (max1 - min1);
    }

    void main() {
        vUv = uv;
        vec3 displaced = position;
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        float dist = length(uDisplacement - worldPosition.rgb);
        float minDistance = 4.2;

        if (dist < minDistance) {
            float mapped = map(dist, 0.0, minDistance, 1.0, 0.0);
            displaced.z += easeInOutCubic(mapped) * 1.85;
        }

        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
    }
`;

const fragmentShader = `
    varying vec2 vUv;
    uniform sampler2D uTexture;

    void main() {
        gl_FragColor = texture2D(uTexture, vUv);
    }
`;

export function LiquidText({
    text = "Liquid Text",
    fontSize = 360,
    font = "Fraunces, Georgia, serif",
    color,
    gradientColors,
    lightColor = "#000000",
    darkColor = "#ffffff",
    className,
}: LiquidTextProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const rect = container.getBoundingClientRect();
        const width = rect.width || 1;
        const height = rect.height || 1;
        if (height === 0) return;

        const scene = new THREE.Scene();
        scene.background = null;

        const getCameraDistance = () => (window.innerWidth < 768 ? 10.5 : 6.5);
        let cameraDistance = getCameraDistance();
        const aspect = width / height;
        const camera = new THREE.OrthographicCamera(
            -cameraDistance * aspect, cameraDistance * aspect,
            cameraDistance, -cameraDistance, 0.01, 1000
        );
        camera.position.set(0, -6, 8);
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setClearColor(0x000000, 0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height, false);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        container.appendChild(renderer.domElement);

        const geometry = new THREE.PlaneGeometry(24, 12, 140, 70);
        const getActiveColor = () => color || (document.documentElement.classList.contains("dark") ? darkColor : lightColor);

        let currentColor = getActiveColor();
        let textTexture = createTextTexture(text, fontSize, font, currentColor, gradientColors);

        const targetDisplacement = new THREE.Vector3(999, 999, 0);
        const currentDisplacement = new THREE.Vector3(999, 999, 0);

        const shaderMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTexture: { value: textTexture },
                uDisplacement: { value: currentDisplacement },
            },
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
        });

        const plane = new THREE.Mesh(geometry, shaderMaterial);
        const updateMobileTilt = () => {
            plane.rotation.z = window.innerWidth < 768 ? Math.PI / 8 : 0;
        };
        updateMobileTilt();
        scene.add(plane);

        const hitPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(500, 500),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 })
        );
        scene.add(hitPlane);

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const interactionRoot = container.closest("footer") ?? container.parentElement ?? container;
        let lastManualInteraction = 0;

        const onPointerMove = (e: PointerEvent) => {
            lastManualInteraction = performance.now();
            const bounds = container.getBoundingClientRect();
            pointer.x = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
            pointer.y = -((e.clientY - bounds.top) / bounds.height) * 2 + 1;
            raycaster.setFromCamera(pointer, camera);
            const [hit] = raycaster.intersectObject(hitPlane);
            if (hit) targetDisplacement.copy(hit.point);
        };

        const onPointerLeave = () => {
            targetDisplacement.set(999, 999, 0);
        };

        interactionRoot.addEventListener("pointermove", onPointerMove as EventListener);
        interactionRoot.addEventListener("pointerleave", onPointerLeave as EventListener);

        let autoPulseStart = 0;
        let nextAutoPulseAt = performance.now() + 900;

        const handleResize = () => {
            updateMobileTilt();
            cameraDistance = getCameraDistance();
            const r = container.getBoundingClientRect();
            if (r.height === 0) return;
            const a = r.width / r.height;
            camera.left = -cameraDistance * a;
            camera.right = cameraDistance * a;
            camera.top = cameraDistance;
            camera.bottom = -cameraDistance;
            camera.updateProjectionMatrix();
            renderer.setSize(r.width, r.height, false);
        };

        window.addEventListener("resize", handleResize);

        let animationId = 0;
        const RIPPLE_DURATION_MS = 1800;
        const WAIT_AFTER_RIPPLE_MS = 5000;

        const render = () => {
            animationId = requestAnimationFrame(render);
            const now = performance.now();

            if (window.innerWidth < 768) {
                if (autoPulseStart === 0 && now >= nextAutoPulseAt && now - lastManualInteraction >= WAIT_AFTER_RIPPLE_MS) {
                    autoPulseStart = now;
                }
                if (autoPulseStart > 0) {
                    const elapsed = now - autoPulseStart;
                    if (elapsed < RIPPLE_DURATION_MS) {
                        const progress = elapsed / RIPPLE_DURATION_MS;
                        const x = -11 + progress * 22;
                        const y = Math.sin(progress * Math.PI) * 1.8;
                        targetDisplacement.set(x, y, 0);
                    } else {
                        autoPulseStart = 0;
                        nextAutoPulseAt = now + WAIT_AFTER_RIPPLE_MS;
                        targetDisplacement.set(999, 999, 0);
                    }
                }
            }

            currentDisplacement.lerp(targetDisplacement, 0.16);
            renderer.render(scene, camera);
        };
        render();

        const observer = new MutationObserver(() => {
            const next = getActiveColor();
            if (next !== currentColor) {
                const tex = createTextTexture(text, fontSize, font, next, gradientColors);
                shaderMaterial.uniforms.uTexture.value = tex;
                textTexture.dispose();
                textTexture = tex;
                currentColor = next;
            }
        });
        if (!color && !gradientColors?.length) {
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        }

        return () => {
            window.removeEventListener("resize", handleResize);
            interactionRoot.removeEventListener("pointermove", onPointerMove as EventListener);
            interactionRoot.removeEventListener("pointerleave", onPointerLeave as EventListener);
            cancelAnimationFrame(animationId);
            observer.disconnect();
            if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
            renderer.dispose();
            textTexture.dispose();
            geometry.dispose();
            shaderMaterial.dispose();
        };
    }, [text, fontSize, font, color, gradientColors, lightColor, darkColor]);

    return <div ref={containerRef} className={cn("relative w-full h-[420px]", className)} />;
}

export default LiquidText;
