export default function Footer() {
    return (
        <footer className="bg-black text-white pt-32 pb-12 px-4 border-t border-white/10">
            <div className="max-w-6xl mx-auto text-center">
                <h2 className="text-5xl md:text-8xl font-display font-bold mb-8 tracking-tighter">
                    ХВАТИТ БЫТЬ <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">«КАК ВСЕ»</span>.
                    <br />
                    ДАВАЙТЕ СТРОИТЬ БУДУЩЕЕ.
                </h2>

                <button className="bg-white text-black text-lg md:text-xl font-bold py-4 px-12 rounded-full hover:scale-105 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)] transition-all duration-300 mb-24">
                    Обсудить проект за 15 минут
                </button>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left border-t border-white/10 pt-8 text-neutral-500 text-sm">
                    <div>
                        © {new Date().getFullYear()} Egorix Studio. All rights reserved.
                    </div>
                    <div className="flex justify-start md:justify-end gap-6">
                        <a href="#" className="hover:text-white transition-colors">Twitter</a>
                        <a href="#" className="hover:text-white transition-colors">LinkedIn</a>
                        <a href="#" className="hover:text-white transition-colors">Instagram</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
