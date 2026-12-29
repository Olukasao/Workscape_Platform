import "../../styles/acervo-nav.css";
import { useState, type ComponentType } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Pin, PinOff, Search } from "lucide-react";
import { clsx } from "clsx";
import logo from "../../assets/brand/logo-acessanet.png";
import type { User } from "../../stores/workspace";
import { Avatar, Kbd, StatusDot } from "../../components/ui/primitives";
import { separarFixadas, useFixadas } from "./fixadas";
import { precarregarRota } from "../prefetchRotas";
import SituacaoUsuario from "../../components/SituacaoUsuario";
import { SeloPop } from "../../components/motion/SeloPop";
import { MOLA, DUR, EASE_OUT } from "../../services/movimento";

export type NavEntry = {
  path: string;
  label: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  badge?: number;
  /** Efeito de brilho na linha inteira (destaque de uma aba nova ou importante). */
  suave?: boolean;
  /** Céu de estrelas cintilando na linha inteira (usado pelo Acervo). */
  galaxia?: boolean;
  /** Selo de texto curto ao lado do nome (ex.: "NOVO"). Vira um pontinho quando a barra está recolhida. */
  tag?: string;
  /** Em vez de abrir uma página, faz uma ação (ex.: abrir o Pré-cadastro no Navegador). O "path" só serve de identificador. */
  aoClicar?: () => void;
};

/**
 * Nome da empresa para mostrar embaixo do logo. Quando é só "AcessaNet" ele repete o próprio logo, então não aparece;
 * só entra se for outra empresa (nome diferente da marca).
 */
export function rotuloEmpresaSobLogo(nome?: string | null): string {
  const limpo = String(nome ?? "").trim();
  if (!limpo) return "";
  const semAcento = limpo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return /^acessa[\s._-]*net$/.test(semAcento) ? "" : limpo;
}

type Fixar = { fixadas: string[]; alternar: (path: string) => void };

function NavList({
  entries,
  active,
  label,
  fixar,
}: {
  entries: NavEntry[];
  active: (path: string) => boolean;
  label: string;
  /** Sem isto a lista não tem alfinete (ex.: Sistema, que já fica sempre à vista). */
  fixar?: Fixar;
}) {
  const navigate = useNavigate();
  return (
    <nav aria-label={label}>
      {entries.map((i) => {
        const on = active(i.path), fixada = !!fixar?.fixadas.includes(i.path);
        const acao = `${fixada ? "Desafixar" : "Fixar no topo"}: ${i.label}`;
        return (
          <div className="nav-linha" key={i.path} onContextMenu={fixar ? (e) => { e.preventDefault(); fixar.alternar(i.path); } : undefined}>
          <button
            className={clsx("nav-item", on && "active", i.suave && "nav-item--suave", i.galaxia && "nav-item--galaxia")}
            data-tip={i.label}
            data-tour={`nav${i.path.replace(/\//g, "-")}`}
            aria-label={i.label}
            onClick={() => (i.aoClicar ? i.aoClicar() : navigate(i.path))}
            onPointerEnter={() => precarregarRota(i.path)}
            onFocus={() => precarregarRota(i.path)}
            aria-current={on ? "page" : undefined}
          >
            {on ? <motion.span layoutId="nav-ativo" className="nav-ativo" aria-hidden="true" transition={MOLA} /> : null}
            <span className="nav-trace" aria-hidden="true" />
            <i.icon size={18} strokeWidth={on ? 2 : 1.75} />
            <span className="nav-text">{i.label}</span>
            {i.tag ? (
              <b className="nav-tag" aria-hidden="true">
                <span className="nav-tag-text">{i.tag}</span>
                <span className="nav-tag-dot" />
              </b>
            ) : null}
            {i.badge ? (
              <SeloPop className="nav-badge" valor={i.badge}>{i.badge > 99 ? "99+" : i.badge}</SeloPop>
            ) : null}
          </button>
          {fixar ? (
            <button type="button" className="nav-fixar" aria-label={acao} title={acao} onClick={() => fixar.alternar(i.path)}>
              {fixada ? <PinOff size={14} /> : <Pin size={14} />}
            </button>
          ) : null}
          </div>
        );
      })}
    </nav>
  );
}

const CHAVE_GRUPOS = "workspace:nav-grupos-fechados";
const lerFechados = (): string[] => {
  try { return JSON.parse(localStorage.getItem(CHAVE_GRUPOS) || "[]"); } catch { return []; }
};

/** Grupo da barra lateral: o título recolhe/abre a lista com animação de altura; o grupo da página aberta nunca fica escondido. */
function GrupoRecolhivel({ grupo, active, barraRecolhida, fixar }: { grupo: NavGroup; fixar: Fixar; active: (path: string) => boolean; barraRecolhida: boolean }) {
  const [fechados, setFechados] = useState<string[]>(lerFechados);
  const [animando, setAnimando] = useState(false);
  const temAtivo = grupo.entries.some((e) => active(e.path));
  const aberto = barraRecolhida || temAtivo || !fechados.includes(grupo.label);
  const alternar = () => {
    const prox = fechados.includes(grupo.label) ? fechados.filter((x) => x !== grupo.label) : [...fechados, grupo.label];
    setFechados(prox);
    try { localStorage.setItem(CHAVE_GRUPOS, JSON.stringify(prox)); } catch { /* sem armazenamento: só não lembra */ }
  };
  return (
    <section className="nav-group" data-aberto={aberto || undefined}>
      <button type="button" className="nav-label nav-label-botao" aria-expanded={aberto} onClick={alternar} disabled={temAtivo || barraRecolhida}>
        <span>{grupo.label}</span>
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {aberto ? (
          <motion.div
            key="lista"
            style={{ overflow: animando && !barraRecolhida ? "hidden" : "visible" }}
            onAnimationStart={() => setAnimando(true)}
            onAnimationComplete={() => setAnimando(false)}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: { duration: DUR.lenta, ease: EASE_OUT } }}
            exit={{ height: 0, opacity: 0, transition: { duration: DUR.media, ease: EASE_OUT } }}
          >
            <NavList entries={grupo.entries} active={active} label={grupo.label} fixar={fixar} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

export type NavGroup = { label: string; entries: NavEntry[] };

export function Sidebar({
  groups,
  system,
  active,
  status,
  collapsed,
  onToggle,
  onSearch,
  user,
  auto = false,
}: {
  groups: NavGroup[];
  system: NavEntry[];
  active: (path: string) => boolean;
  status: string;
  collapsed: boolean;
  onToggle: () => void;
  onSearch: () => void;
  user: User | null;
  /** Recolhimento automático: o botão passa a fixar/soltar a barra. */
  auto?: boolean;
}) {
  const navigate = useNavigate();
  const live = status === "Conectado";
  const fixar = useFixadas(user?.id);
  const { fixas, grupos } = separarFixadas(groups, fixar.fixadas);
  return (
    <aside className="sidebar" aria-label="Navegação principal">
      <button
        className="brand"
        onClick={() => navigate("/")}
        aria-label="Acessa Workspace início"
      >
        <span className="brand-logo">
          <img src={logo} alt="" width={877} height={444} />
        </span>
        {rotuloEmpresaSobLogo(user?.empresa_nome) ? (
          <span className="brand-sub">{rotuloEmpresaSobLogo(user?.empresa_nome)}</span>
        ) : null}
      </button>
      <button
        className="sidebar-search"
        onClick={onSearch}
        aria-label="Buscar módulos e ferramentas"
        data-tip="Buscar (Ctrl K)"
      >
        <Search size={15} />
        <span className="nav-text">Buscar</span>
        <Kbd>Ctrl K</Kbd>
      </button>
      <div className="sidebar-scroll">
        {[{ label: "Fixadas", entries: fixas }, ...grupos]
          .filter((g) => g.entries.length > 0)
          .map((g) => (
            <GrupoRecolhivel key={g.label} grupo={g} active={active} barraRecolhida={collapsed} fixar={fixar} />
          ))}
      </div>
      <div className="sidebar-bottom">
        <span className="nav-label">Sistema</span>
        <NavList entries={system} active={active} label="Sistema" />
        <SituacaoUsuario />
        <div className="sidebar-status" data-live={live || undefined}>
          <StatusDot tone={live ? "live" : "warn"} pulse={!live} />
          <span className="nav-text">{status}</span>
          <button
            aria-label={
              auto
                ? collapsed ? "Fixar barra lateral aberta" : "Voltar a recolher a barra lateral sozinha"
                : collapsed ? "Expandir barra lateral" : "Recolher barra lateral"
            }
            aria-expanded={!collapsed}
            title={
              auto
                ? collapsed ? "Fixar aberta" : "Recolher sozinha"
                : collapsed ? "Expandir" : "Recolher"
            }
            onClick={onToggle}
          >
            {collapsed ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </button>
        </div>
        <button
          className="user-summary"
          onClick={() => navigate("/profile")}
          aria-label={`Perfil de ${user?.nome || "usuário"}`}
          data-tip={user?.nome}
        >
          <Avatar name={user?.nome} src={user?.avatar} brand size="md" />
          <span className="nav-text">
            <strong>{user?.nome}</strong>
            <small>{user?.setor_nome || user?.perfil}</small>
          </span>
        </button>
      </div>
    </aside>
  );
}
