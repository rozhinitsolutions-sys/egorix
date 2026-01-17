"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const projects = [
    {
        title: "Fintech Ecosystem",
        category: "High-load System",
        description: "Processing 50k+ transactions/sec with real-time analytics.",
        stack: "Next.js, Node.js, Kafka",
        className: "md:col-span-2 md:row-span-2 bg-neutral-900"
    },
    {
        title: "Luxe Fashion Grid",
        category: "E-commerce",
        description: "Immersive 3D product viewer.",
        stack: "WebGL, React Three Fiber",
        className: "md:col-span-1 md:row-span-1 bg-neutral-800"
    },
    {
        title: "Crypto Dashboard",
        category: "Web3",
        description: "Zero-latency data visualization.",
        stack: "D3.js, WebSocket",
        className: "md:col-span-1 md:row-span-1 bg-neutral-800"
    }
];

export default function Portfolio() {
    return (
        <section className="py-24 px-4 bg-black relative z-10">
            <div className="max-w-6xl mx-auto">
                <h2 className="text-4xl md:text-6xl font-display font-bold text-white mb-16">SELECTED WORKS</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 grid-rows-2 gap-4 h-auto md:h-[600px]">
                    {projects.map((project, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, scale: 0.95 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className={cn(
                                "rounded-3xl p-8 flex flex-col justify-between hover:bg-neutral-800 transition-colors border border-white/10 group cursor-pointer",
                                project.className
                            )}
                        >
                            <div>
                                <span className="text-primary text-xs font-mono uppercase tracking-wider mb-2 block">{project.category}</span>
                                <h3 className="text-3xl font-bold text-white mb-2">{project.title}</h3>
                                <p className="text-neutral-400 max-w-sm">{project.description}</p>
                            </div>

                            <div className="flex justify-between items-end border-t border-white/10 pt-4 mt-8 opacity-50 group-hover:opacity-100 transition-opacity">
                                <span className="text-xs text-neutral-500">{project.stack}</span>
                                <span className="text-white text-xl">↗</span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
