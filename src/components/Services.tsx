"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

const services = [
    {
        title: "START",
        price: "$100",
        description: "Быстрый запуск. Лаконичные лендинги с идеальной типографикой для проверки гипотез.",
        color: "from-neutral-800 to-neutral-900"
    },
    {
        title: "PRO",
        price: "$399",
        description: "Бизнес-стандарт. Сложные системы на Next.js + GSAP анимации. Скорость и SEO-оптимизация.",
        color: "from-neutral-900 to-black border border-primary/20",
        highlight: true
    },
    {
        title: "PREMIUM",
        price: "$799",
        description: "Технологический Wow-эффект. Интеграция WebGL/Three.js и сложный скроллителлинг.",
        color: "from-neutral-800 to-neutral-900"
    }
];

export default function Services() {
    const sectionRef = useRef<HTMLDivElement>(null);
    const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

    useLayoutEffect(() => {
        const ctx = gsap.context(() => {
            gsap.from(cardsRef.current, {
                scrollTrigger: {
                    trigger: sectionRef.current,
                    start: "top 80%",
                },
                y: 100,
                opacity: 0,
                duration: 0.8,
                stagger: 0.2,
                ease: "power3.out"
            });
        }, sectionRef);

        return () => ctx.revert();
    }, []);

    return (
        <section ref={sectionRef} className="py-24 px-4 bg-black relative z-10">
            <div className="max-w-6xl mx-auto">
                <h2 className="text-4xl md:text-6xl font-display font-bold text-white mb-16 text-center">SOLUTIONS</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {services.map((service, index) => (
                        <div
                            key={index}
                            ref={el => { cardsRef.current[index] = el }}
                            className={cn(
                                "p-8 rounded-2xl bg-gradient-to-b relative overflow-hidden group hover:border-primary/50 transition-colors border border-transparent",
                                service.color
                            )}
                        >
                            {service.highlight && (
                                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                            )}

                            <h3 className="text-2xl font-bold text-white mb-2">{service.title}</h3>
                            <div className="text-4xl font-display font-bold text-primary mb-6">{service.price}</div>
                            <p className="text-neutral-400 leading-relaxed">
                                {service.description}
                            </p>

                            <button className="mt-8 px-6 py-2 border border-white/20 rounded-full text-white text-sm hover:bg-white hover:text-black transition-all">
                                Select Plan
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
