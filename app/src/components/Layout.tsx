import { NavLink, Outlet } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'ホーム', en: 'Home' },
  { to: '/gojuon', label: '五十音', en: 'Gojūon' },
  { to: '/kanji', label: '漢字対照', en: 'Kanji' },
  { to: '/vocab', label: '語彙バンク', en: 'Vocabulary' },
  { to: '/vocab-qa', label: '詞庫 QA', en: 'Vocab QA' },
  { to: '/word-sheet', label: '單詞表', en: 'Word Sheet' },
  { to: '/grammar', label: '文法', en: 'Grammar' },
  { to: '/levels', label: 'JLPT', en: 'Levels' },
  { to: '/import', label: '匯入', en: 'Import' },
];

export default function Layout() {
  return (
    <div className="min-h-full flex flex-col">
      <header className="sticky top-0 z-30 border-b border-sakura-100/80 bg-white/70 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
          <NavLink to="/" className="flex items-center gap-2 group">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sakura-400 to-sakura-600 text-white font-bold shadow">
              日
            </span>
            <div className="leading-tight">
              <div className="jp-serif text-lg font-bold text-slate-900 group-hover:text-sakura-700 transition">
                日本語学習
              </div>
              <div className="text-[11px] tracking-widest uppercase text-slate-500">
                Japanese Study Hub
              </div>
            </div>
          </NavLink>
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-sakura-100 text-sakura-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <span className="jp-serif">{item.label}</span>
                <span className="ml-1.5 text-[10px] uppercase tracking-wider text-slate-400">
                  {item.en}
                </span>
              </NavLink>
            ))}
          </nav>
        </div>
        {/* Mobile nav */}
        <nav className="md:hidden border-t border-slate-100 bg-white/80 overflow-x-auto">
          <div className="flex gap-1 px-3 py-2 min-w-max">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                    isActive
                      ? 'bg-sakura-100 text-sakura-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200/60 bg-white/50 py-6">
        <div className="mx-auto max-w-6xl px-4 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <span className="jp-serif">日本語学習ハブ</span> · 自習用オープン教材
          </div>
          <div>
            Audio uses your browser's built-in Japanese voice (Web Speech API).
          </div>
        </div>
      </footer>
    </div>
  );
}
