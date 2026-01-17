"use client";
import { useTranslations } from "next-intl";
import { Canvas } from "@react-three/fiber";
import { Environment, ContactShadows } from "@react-three/drei";
import GlitchCube from "./3d/GlitchCube";
import { motion } from "framer-motion";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function Hero() {
    const t = useTranslations('Hero');

    return (
        <section className="h-screen w-full relative flex items-center justify-center overflow-hidden bg-background">
            <LanguageSwitcher />
            {/* 3D Background/Foreground */}
            <div className="absolute inset-0 z-10 w-full h-full">
                <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={[1, 2]}>
                    <Environment preset="city" />
                    <ambientLight intensity={0.5} />
                    <pointLight position={[10, 10, 10]} intensity={1} />
                    <GlitchCube />
                    <ContactShadows
                        position={[0, -2, 0]}
                        opacity={0.5}
                        blur={2.5}
                        resolution={512}
                        frames={1}
                    />
                </Canvas>
            </div>

            {/* Content Overlay */}
            <div className="relative z-20 text-center px-4 max-w-4xl mx-auto pointer-events-none">

                <motion.h1
                    className="text-5xl md:text-8xl font-display font-bold tracking-tighter mb-6 text-white mix-blend-difference"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                >
                    {t.rich('title', {
                        br: () => <br />,
                        gradient: (chunks) => <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">{chunks}</span>
                    })}
                </motion.h1>

                <motion.p
                    className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto font-light leading-relaxed mb-8 mix-blend-plus-lighter"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                >
                    {t.rich('description', {
                        br: () => <br className="hidden md:block" />,
                        highlight: (chunks) => <span className="text-white font-medium">{chunks}</span>
                    })}
                </motion.p>
            </div>

            {/* Decorative Grid - Optional for tech feel */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none z-0"></div>
        </section>
    );
}
