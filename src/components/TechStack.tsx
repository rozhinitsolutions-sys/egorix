"use client";

import { motion } from "framer-motion";

const stack = ["Next.js 15", "WebGL", "Three.js", "GSAP", "Tailwind CSS", "TypeScript", "React Three Fiber", "Framer Motion", "PostgreSQL", "Node.js"];

export default function TechStack() {
    return (
        <section className="py-12 bg-black border-y border-white/5 overflow-hidden">
            <div className="flex whitespace-nowrap">
                {[0, 1].map((i) => (
                    <motion.div
                        key={i}
                        initial={{ x: 0 }}
                        animate={{ x: "-100%" }}
                        transition={{ repeat: Infinity, ease: "linear", duration: 20 }}
                        className="flex gap-16 pr-16"
                    >
                        {stack.map((tech, index) => (
                            <span key={index} className="text-2xl md:text-4xl font-mono text-neutral-600 font-bold uppercase hover:text-primary transition-colors cursor-default">
                                {tech}
                            </span>
                        ))}
                    </motion.div>
                ))}
            </div>
        </section>
    );
}
