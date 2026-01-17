export default function Manifesto() {
    return (
        <section className="py-32 px-4 bg-background text-white flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,240,255,0.05),transparent_70%)] pointer-events-none" />

            <div className="max-w-4xl mx-auto text-center relative z-10">
                <h2 className="text-sm md:text-base text-primary mb-8 font-mono tracking-[0.2em] uppercase">
                    The Manifesto
                </h2>
                <div className="text-3xl md:text-6xl font-display font-bold leading-tight tracking-tight mix-blend-screen">
                    <p className="mb-4">МНОГИМ ЭТО НЕ ПОДХОДИТ.</p>
                    <p className="text-neutral-500 mb-12">
                        МЫ БЕРЕМ ТОЛЬКО <span className="text-white">3 ПРОЕКТА</span> В МЕСЯЦ.
                        РАБОТАЕМ С ТЕМИ, КТО ЦЕНИТ КАЧЕСТВО КОДА ТАК ЖЕ, КАК ВИЗУАЛ.
                    </p>
                    <p className="text-2xl md:text-4xl text-white font-light">
                        НИКАКОЙ ВОДЫ. ТОЛЬКО РЕЗУЛЬТАТ.
                    </p>
                </div>
            </div>
        </section>
    );
}
