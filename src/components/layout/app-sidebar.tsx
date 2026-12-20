import {
  FileText,
  Folder,
  LayoutDashboard,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";

const folders = [
  { name: "Desenvolvimento", count: 12 },
  { name: "Estudos", count: 8 },
  { name: "Projetos", count: 5 },
];

export function AppSidebar() {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-[#30283D] bg-[#13101A] p-5 md:flex md:flex-col">
      <a href="/" className="mb-10 flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-violet-600 text-lg font-bold">
          M
        </span>
        <span className="text-lg font-semibold tracking-tight">MindOS</span>
      </a>

      <button
        type="button"
        className="mb-7 flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium transition hover:bg-violet-500"
      >
        <Plus size={17} />
        Nova nota
      </button>

      <nav className="space-y-1 text-sm">
        <a
          href="/"
          className="flex items-center gap-3 rounded-lg bg-[#211C2B] px-3 py-2.5 text-white"
        >
          <LayoutDashboard size={17} />
          Visão geral
        </a>

        <a
          href="/library"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#A9A2B8] transition hover:bg-[#211C2B] hover:text-white"
        >
          <FileText size={17} />
          Minha biblioteca
        </a>

        <a
          href="#"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#A9A2B8] transition hover:bg-[#211C2B] hover:text-white"
        >
          <Sparkles size={17} />
          Mind AI
        </a>
      </nav>

      <div className="mt-9">
        <div className="mb-3 flex items-center justify-between px-2">
          <p className="text-xs font-medium uppercase tracking-wider text-[#81798F]">
            Pastas
          </p>
          <button
            type="button"
            aria-label="Adicionar pasta"
            className="text-lg text-[#81798F] hover:text-white"
          >
            +
          </button>
        </div>

        <div className="space-y-1">
          {folders.map((folder) => (
            <a
              key={folder.name}
              href="/library"
              className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-[#A9A2B8] transition hover:bg-[#211C2B] hover:text-white"
            >
              <span className="flex items-center gap-3">
                <Folder size={16} className="text-[#A78BFA]" />
                {folder.name}
              </span>
              <span className="text-xs text-[#81798F]">{folder.count}</span>
            </a>
          ))}
        </div>
      </div>

      <div className="mt-auto border-t border-[#30283D] pt-4">
        <a
          href="#"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#A9A2B8] hover:bg-[#211C2B] hover:text-white"
        >
          <Settings size={16} />
          Configurações
        </a>

        <div className="mt-3 flex items-center gap-3 px-2 py-2">
          <div className="grid size-9 place-items-center rounded-full bg-[#30283D] text-sm font-medium text-[#F3D58A]">
            DB
          </div>
          <div>
            <p className="text-sm font-medium">Minha conta</p>
            <p className="text-xs text-[#81798F]">Plano gratuito</p>
          </div>
        </div>
      </div>
    </aside>
  );
}