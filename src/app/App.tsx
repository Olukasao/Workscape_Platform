import { eventoNoTerminal } from "../services/terminalFoco";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PAGINA } from "../services/movimento";
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePhone } from "../stores/phone";
import { carregarConsultas, conferirSessao, perfilSalvo, servidorFora, useGuardarOffline, useOffline, useVigiaServidor } from "../services/offline";
import {
  Home as HomeIcon,
  ChartLine,
  ChartNoAxesCombined,
  MessageSquare,
  CalendarDays,
  CalendarClock,
  Route as RouteIcon,
  Wrench,
  Globe,
  RadioTower,
  Network,
  Bell,
  UserRound,
  Settings2,
  WifiOff,
  ArrowLeft,
  RefreshCw,
  CloudOff,
  LayoutDashboard,
  ClipboardCheck,
  ClipboardList,
  PackageMinus,
  ShieldCheck,
  ScrollText,
  AlarmClock,
  Megaphone,
  GraduationCap,
  Bot,
  Building,
  Building2,
  UserPlus,
  Sparkles,
  ShoppingCart,
  Ghost,
} from "lucide-react";
import {
  useSession,
  useServers,
  usePreferences,
  useNotices,
} from "../stores/workspace";
import { api } from "../services/api";
import { initializeSocket, connectSocket, disconnectSocket, syncSocketUser } from "../services/socket";
import { useRealtime } from "../services/realtime";
import { useChatData, unreadCount } from "../services/data";
import LegacyThemeBridge from "../components/LegacyThemeBridge";
import FichaClienteJanela from "../components/FichaClienteJanela";
import PostItJanela from "../components/PostItJanela";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { Button } from "../components/ui/button";
import Login from "../modules/Login";
import Settings from "../modules/Settings";
import { useComprasAcesso } from "../services/comprasAcesso";
import { useApplicationZoom } from "../services/useApplicationZoom";
import { useAparencia } from "../services/aparencia";
import { useRenovarSessao } from "../services/sessaoRenovacao";
import Home from "../modules/Home";
import { carregar, precarregarTelasComuns } from "./prefetchRotas";
const Resumo = lazy(carregar.Resumo);
const Contratacoes = lazy(carregar.Contratacoes);
const Changelog = lazy(carregar.Changelog);
const Lembretes = lazy(carregar.Lembretes);
const SuporteRemoto = lazy(carregar.SuporteRemoto);
const RoteadorCliente = lazy(carregar.RoteadorCliente);
const Marketing = lazy(carregar.Marketing);
const RoteadorPublico = lazy(carregar.RoteadorPublico);
const ClubeVantagens = lazy(carregar.ClubeVantagens);
const ClientesAtraso = lazy(carregar.ClientesAtraso);
import { useEscalasStatus } from "../modules/agenda/escalas/api";
const EscalaPagina = lazy(carregar.EscalaPagina);
const Visitas = lazy(carregar.Visitas);
/** Clube de Vantagens desligado por enquanto (pedido em 11/12). Para ligar no ambiente de teste, troque para true. */
const CLUBE_VANTAGENS_LIGADO = false;
const Acervo = lazy(carregar.Acervo);
const Escritorio3D = lazy(carregar.Escritorio3D);
const Cursos = lazy(carregar.Cursos);
const Chamados = lazy(carregar.Chamados);
const Retiradas = lazy(carregar.Retiradas);
const ComprasSolicitante = lazy(carregar.ComprasSolicitante);
const ComprasPainel = lazy(carregar.ComprasPainel);
import ContratacoesFlutuante from "../components/ContratacoesFlutuante";
import QuedaMassaAviso from "../components/QuedaMassaAviso";
import AssistenteFlutuante from "../components/AssistenteFlutuante";
import MassivosFlutuante from "../components/MassivosFlutuante";
import AvisoChamadosAtrasados from "../components/AvisoChamadosAtrasados";
import AtendimentoAlertas from "../components/AtendimentoAlertas";
import { totalNaoLidas, useAtendimento } from "../stores/atendimentoSessao";
import RemotoMotor from "../components/RemotoMotor";
import AtalhosTeclado from "../components/AtalhosTeclado";
import EfeitoHackWorkspace from "../components/EfeitoHackWorkspace";
import SustoWorkspace from "../components/SustoWorkspace";
import PegadinhaEscala from "../components/PegadinhaEscala";
import TelefoneFlutuante, { TelefoneJanela } from "../components/TelefoneFlutuante";
import TelefoneMotor from "../components/TelefoneMotor";
import AvisoMicrosip from "../components/AvisoMicrosip";
import NovidadeTelefone from "../components/NovidadeTelefone";
import NovidadesVersao from "../components/NovidadesVersao";
import AmbienteTeste, { AMBIENTE_TESTE } from "../components/AmbienteTeste";
import { useEscritorioDisponivel } from "../services/escritorioAcesso";
import { CHAVE_ULTIMA_ROTA, rotaParaRestaurar, serializarRota } from "../services/ultimaRota";
import ChamadaRecebida from "../components/ChamadaRecebida";
import AlarmeLembretes from "../components/AlarmeLembretes";
import TourGuiado from "../components/TourGuiado";
import ConviteTourIA from "../components/ConviteTourIA";
import ConviteTourFicha from "../components/ConviteTourFicha";
import ConviteTourBgp from "../components/ConviteTourBgp";
import BoasVindasAcervo from "../components/BoasVindasAcervo";
import { useAcervoNovos } from "../modules/acervo/useNovos";
import LancamentoAppAndroid from "../components/LancamentoAppAndroid";
import { TOUR_AGENDA_FIN } from "../tour/passosAgendaFinanceira";
import { TOUR_REDE } from "../tour/passosRede";
import BoasVindasAgendaFinanceira from "../components/BoasVindasAgendaFinanceira";
import BoasVindasRede from "../components/BoasVindasRede";
import BoasVindasMapa from "../components/BoasVindasMapa";
import { PRECADASTRO, abrirSgpNoWorkspace } from "../services/navegadorInterno";
import UpdateBanner from "../components/UpdateBanner";
import PilhaAvisos from "../components/PilhaAvisos";
import AvisoSiteNatal from "../components/AvisoSiteNatal";
import AvisoAppAndroid from "../components/AvisoAppAndroid";
import CelebracaoVenda from "../components/CelebracaoVenda";
import CelebracaoAtualizacao from "../components/celebracao/CelebracaoAtualizacao";
import EfeitosSonorosRemotos from "../components/EfeitosSonorosRemotos";
import PegadinhasRemotas from "../components/PegadinhasRemotas";
import { ehDonoPegadinhas } from "../services/pegadinhasAcesso";
import { useContratacoes, useContratacoesFeed } from "../services/contratacoes";
import { useAvaliacoesFeed } from "../services/avaliacoes";
import { useRecadosFicha } from "../services/fichaRecados";
import { MODULOS_FICHA, abrirFichaCliente, fichaDaRota } from "../services/clienteLigacao";
import { useTrocasWifiAviso } from "../services/trocasWifi";
import { useChamadosSiteAviso } from "../services/chamadosSiteAviso";
import { useAdminLoginFalhasAviso } from "../services/adminLoginFalhasAviso";
import { useSomWindows } from "../services/somWindows";
import { useMarketingWifiAviso } from "../services/marketingWifi";
/** Uma página = primeiro trecho da rota (/cursos/x → "cursos"), para sub-rotas não reanimarem a tela inteira. */
const chaveDaPagina = (p: string) => p.split("/")[1] || "inicio";
const Agenda = lazy(carregar.Agenda);
const Profile = lazy(carregar.Profile);
const Notifications = lazy(carregar.Notifications);
const Pegadinhas = lazy(carregar.Pegadinhas);
import { useAccess, allowedIds } from "../services/access";
import { useFuncoes } from "../services/funcoes";
import { useDashboardConnection } from "../services/dashboard";
import { useIncidentesFiltrados } from "../services/redeOlt";
import { useSobreposicao } from "../services/sobreposicao";
import { JANELA_FICHA, JANELA_POSTIT, JANELA_DESTACADA, MINIAPPS, useDestacada, useSincronizacaoAgenda, useSincronizacaoGeral, usePresencaChat, destacar, reintegrar, trazerDeVolta, fixarSobre, type JanelaKind } from "../services/janelaDestacada";
import ModuleLinkBoundary from "../components/ModuleLinkBoundary";
import { Titlebar } from "./shell/Titlebar";
import { Router as RouterIcon, Gift, FileWarning, Headset, SquareTerminal, ExternalLink, PanelTopOpen, PanelTopClose, Pin, PinOff, Maximize2, Minimize2 } from "lucide-react";
import { Sidebar, type NavEntry, type NavGroup } from "./shell/Sidebar";
import { Topbar } from "./shell/Topbar";
import { CommandPalette } from "./shell/CommandPalette";
import { findTool } from "../modules/toolCatalog";
import {
  EmptyState,
  FiberMark,
  PageSkeleton,
} from "../components/ui/primitives";
import FundoUsuario from "../components/FundoUsuario";
import Neve from "../components/natal/Neve";
const Dashboard = lazy(carregar.Dashboard);
const Chat = lazy(carregar.Chat);
const Navegador = lazy(carregar.Navegador);
const RedeOlt = lazy(carregar.RedeOlt);
const Monitoramento = lazy(carregar.Monitoramento);
const RotasBgp = lazy(carregar.RotasBgp);
import InternalNoticeManager from "../legacy/components/InternalNoticeManager";
const TerminalSsh = lazy(carregar.TerminalSsh);
const AtendimentoChat = lazy(carregar.AtendimentoChat);
const Workspaces = lazy(carregar.Workspaces);
const Assistente = lazy(carregar.Assistente);
const Tools = lazy(carregar.Tools);
const query = new QueryClient({
  // staleTime: voltar a uma tela em até 30 s mostra os dados guardados na hora, sem refazer a consulta; depois disso atualiza por baixo.
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 30_000, gcTime: 10 * 60_000 } },
});
/** Avisos internos obrigatórios: valem em qualquer tela do Workspace, mesmo sem ter aberto o Chat. */
function AvisosInternos() {
  const token = useSession((s) => s.token);
  const clear = useSession((s) => s.clear);
  return token ? <InternalNoticeManager token={token} onUnauthorized={clear} /> : null;
}
/** Transição curta ao trocar de módulo, sem remontar componentes. */
function useRouteTransition(path: string) {
  useEffect(() => {
    // O contêiner de rotas é compartilhado: cada página abre no topo.
    document.querySelector(".route-container")?.scrollTo({ top: 0 });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = document.querySelector<HTMLElement>(
      ".module-area > :not([hidden])",
    );
    el?.animate?.(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 240, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  }, [path]);
}
function Shell() {
  useEffect(() => {
    if (!JANELA_DESTACADA) precarregarTelasComuns();
  }, []);
  useRenovarSessao();
  useDashboardConnection();
  useContratacoesFeed();
  useAvaliacoesFeed();
  useRecadosFicha(!JANELA_DESTACADA);
  useTrocasWifiAviso();
  useChamadosSiteAviso();
  useAdminLoginFalhasAviso();
  useSomWindows();
  useMarketingWifiAviso();
  const contratacoesPendentes = useContratacoes((s) => s.pendentes);
  const atdNaoLidas = useAtendimento((s) => totalNaoLidas(s.naoLidas));
  const user = useSession((s) => s.user),
    loc = useLocation(),
    navigate = useNavigate(),
    { collapsed, toggleSidebar, autoHideSidebar, sidebarPinned, toggleSidebarPinned } = usePreferences();
  // Recolhimento automático: a barra vira um trilho de ícones e abre por cima do conteúdo
  // quando o mouse encosta na borda esquerda da tela (ou fica um instante sobre o trilho).
  const [sidebarHover, setSidebarHover] = useState(false);
  const hoverTimer = useRef<number | undefined>(undefined);
  const suprimir = useRef(false); // depois de escolher um item, só reabre depois que o mouse sair
  const hoverSidebar = (on: boolean, atraso: number) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setSidebarHover(on), atraso);
  };
  const fecharSidebar = () => {
    window.clearTimeout(hoverTimer.current);
    setSidebarHover(false);
  };
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  useEffect(() => {
    // Janela sem foco (ex.: mouse foi para outro programa) ou Esc: recolhe.
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fecharSidebar();
    window.addEventListener("blur", fecharSidebar);
    window.addEventListener("keydown", esc);
    document.documentElement.addEventListener("mouseleave", fecharSidebar);
    return () => {
      window.removeEventListener("blur", fecharSidebar);
      window.removeEventListener("keydown", esc);
      document.documentElement.removeEventListener("mouseleave", fecharSidebar);
    };
  }, []);
  const autoRail = autoHideSidebar && !sidebarPinned;
  const sidebarCollapsed = autoHideSidebar ? !sidebarPinned && !sidebarHover : collapsed;
  // Transição suave só na primeira montagem logo após o login.
  const [chegada] = useState(() => {
    try {
      const v = sessionStorage.getItem("workspace:chegada") === "1";
      sessionStorage.removeItem("workspace:chegada");
      return v;
    } catch { return false; }
  });
  const status = useRealtime(),
    access = useAccess();
  const [online, setOnline] = useState(navigator.onLine),
    [chatVisited, setChatVisited] = useState(false),
    [agendaVisited, setAgendaVisited] = useState(false),
    [navegadorVisited, setNavegadorVisited] = useState(false),
    [palette, setPalette] = useState(false),
    chamadaTocando = useSobreposicao((s) => s.chamada),
    escritorioOk = useEscritorioDisponivel(),
    semServidor = useOffline((s) => s.ativo),
    telefoneLigado = usePhone((s) => s.snapshot.registro === "registrado");
  useGuardarOffline(query);
  useVigiaServidor(query);
  const { conversations, groups } = useChatData();
  const unread =
    unreadCount(conversations.data || []) + unreadCount(groups.data || []);
  const path = loc.pathname;
  // Uma página nativa do Electron fica acima do React. Esta proteção no nível
  // da rota garante que ela seja escondida mesmo se o módulo que a abriu falhar.
  useEffect(() => {
    if (path !== "/agenda" && path !== "/navegador" && path !== "/escritorio")
      void window.desktop?.browserHide?.();
  }, [path]);
  // Aviso com a ficha do cliente (?ficha=contrato): abre a janela da ficha e limpa o endereço, para não abrir de novo ao voltar à tela.
  useEffect(() => {
    const contrato = fichaDaRota(loc.search);
    if (!contrato) return;
    abrirFichaCliente(contrato);
    const resto = new URLSearchParams(loc.search);
    resto.delete("ficha");
    resto.delete("recado");
    navigate({ pathname: path, search: resto.toString() }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.search]);
  // O app reinicia sozinho para atualizar: ao abrir no Início, volta para a tela em que a pessoa estava (até 12 h antes).
  const restaurou = useRef(false);
  useEffect(() => {
    if (restaurou.current) return;
    restaurou.current = true;
    try {
      const destino = rotaParaRestaurar(localStorage.getItem(CHAVE_ULTIMA_ROTA), path);
      if (destino) navigate(destino, { replace: true });
    } catch { /* Sem armazenamento: abre no Início. */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!restaurou.current || fichaDaRota(loc.search)) return;
    try {
      const guardada = serializarRota(path + loc.search);
      if (guardada) localStorage.setItem(CHAVE_ULTIMA_ROTA, guardada);
    } catch { /* Sem armazenamento. */ }
  }, [path, loc.search]);
  // 0.6.62: depois desta atualização, o app abre uma vez direto no Escritório (para quem o servidor liberar).
  useEffect(() => {
    if (!escritorioOk) return;
    try {
      const chave = "workspace:abrir-escritorio:0.6.62";
      if (localStorage.getItem(chave) === "1") return;
      localStorage.setItem(chave, "1");
    } catch { /* Sem armazenamento: abre no Escritório assim mesmo, só desta vez. */ }
    navigate("/escritorio", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escritorioOk]);
  const { q: rede, visiveis: redeVisiveis } = useIncidentesFiltrados();
  const agendaDestacada = useDestacada("agenda"),
    chatDestacado = useDestacada("chat"),
    navegadorDestacado = useDestacada("navegador"),
    redeDestacada = useDestacada("rede"),
    dashboardDestacado = useDestacada("dashboard"),
    resumoDestacado = useDestacada("resumo"),
    terminalDestacado = useDestacada("terminal");
  useSincronizacaoAgenda(query);
  useSincronizacaoGeral(query);
  // Link para uma OS ou conversa enquanto o módulo está em outra janela: leva a janela para frente.
  useEffect(() => {
    if (agendaDestacada && path === "/agenda" && loc.search) destacar("agenda", loc.search);
    if (chatDestacado && path === "/chat" && loc.search) destacar("chat", loc.search);
  }, [agendaDestacada, chatDestacado, path, loc.search]);
  useEffect(() => { useSobreposicao.getState().setPaleta(palette); }, [palette]);
  const isChat = path === "/chat";
  useRouteTransition(path);
  useEffect(() => {
    if (isChat) setChatVisited(true);
    if (path === "/agenda") setAgendaVisited(true);
    if (path === "/navegador") setNavegadorVisited(true);
  }, [isChat, path]);
  useEffect(() => {
    const on = () => setOnline(true),
      off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      // Com o foco no terminal, Ctrl+K, Ctrl+\ e Esc são do equipamento (nada de abrir busca ou recolher a barra).
      if (eventoNoTerminal(e)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "\\") {
        e.preventDefault();
        const prefs = usePreferences.getState();
        if (prefs.autoHideSidebar) prefs.toggleSidebarPinned();
        else toggleSidebar();
      }
      if (e.key === "Escape")
        document.dispatchEvent(new CustomEvent("workspace:escape"));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [toggleSidebar]);
  const { pode } = useFuncoes();
  const escalasLigado = !!useEscalasStatus().data?.enabled;
  const compras = useComprasAcesso(pode("compras"));
  const acervoNovos = useAcervoNovos(pode("acervo"), path === "/acervo" || path.startsWith("/acervo/"), user?.id);
  const allowed = allowedIds(access.data);
  const agendaAllowed =
    pode("agenda") &&
    (allowed.has("agenda") ||
      allowed.has("agenda-tecnicos") ||
      user?.perfil === "admin");
  const navGroups: NavGroup[] = [
    {
      label: "Visão geral",
      entries: [
        { path: "/", label: "Início", icon: HomeIcon },
        ...(pode("resumo") ? [{ path: "/resumo", label: "Resumo", icon: LayoutDashboard }] : []),
        ...(pode("dashboard") ? [{ path: "/dashboard", label: "Dashboard", icon: ChartNoAxesCombined }] : []),
        ...(pode("assistente") ? [{ path: "/assistente", label: "Inteligência Artificial", icon: Bot }] : []),
        ...(pode("lembretes") ? [{ path: "/lembretes", label: "Lembretes", icon: AlarmClock }] : []),
      ],
    },
    {
      label: "Comunicação",
      entries: [
        ...(pode("chat") ? [{ path: "/chat", label: "Chat Interno", icon: MessageSquare, badge: unread }] : []),
        // Escritório 3D: logo abaixo do Chat Interno, só para quem o servidor liberar (ESCRITORIO_USUARIOS).
        ...(escritorioOk ? [{ path: "/escritorio", label: "Escritório", icon: Building2, suave: true, tag: "NOVO" }] : []),
      ],
    },
    {
      label: "Operação",
      entries: [
        ...(agendaAllowed
          ? [{ path: "/agenda", label: "Agenda de Técnicos", icon: CalendarDays }]
          : []),
        ...(agendaAllowed ? [{ path: "/visitas", label: "Sugestão de visitas", icon: RouteIcon, tag: "NOVO" }] : []),
        // Escala: atalho logo abaixo da Agenda, só quando o servidor liberar o módulo.
        ...(agendaAllowed && escalasLigado ? [{ path: "/escala", label: "Escala", icon: CalendarClock }] : []),
        ...(pode("contratacoes") ? [{ path: "/contratacoes", label: "Contratações", icon: ClipboardCheck, badge: contratacoesPendentes }] : []),
        ...(compras.visivel ? [{ path: "/solicitacoes", label: "Compras", icon: ShoppingCart, badge: compras.naoLidas }] : []),
        ...(pode("chamados") ? [{ path: "/chamados", label: "Chamados", icon: ClipboardList }] : []),
        ...(pode("retiradas") ? [{ path: "/retiradas", label: "Retiradas e Cancelamentos", icon: PackageMinus }] : []),
        ...(pode("cobranca") ? [{ path: "/cobranca", label: "Clientes em atraso", icon: FileWarning }] : []),
        ...(rede.data && !rede.data.negado
          ? [{ path: "/rede", label: "Rede (OLT)", icon: RadioTower, badge: redeVisiveis.length }]
          : []),
        // Painéis do Grafana: mesma permissão da Rede (o servidor confere de novo).
        ...(rede.data && !rede.data.negado ? [{ path: "/monitoramento", label: "Monitoramento", icon: ChartLine, tag: "NOVO" }] : []),
        ...(rede.data && !rede.data.negado ? [{ path: "/rotas", label: "Rotas (BGP)", icon: Network }] : []),
        ...(pode("tools") ? [{ path: "/tools", label: "Ferramentas", icon: Wrench }] : []),
        ...(pode("atendimento") && window.desktop?.atendimentoEntrar ? [{ path: "/atendimento", label: "Atendimento", icon: Headset, badge: atdNaoLidas }] : []),
        ...(pode("terminal") && window.desktop ? [{ path: "/terminal", label: "Terminal", icon: SquareTerminal }] : []),
        ...(pode("navegador") ? [{ path: "/navegador", label: "Navegador", icon: Globe }] : []),
        // Atalhos de Pré-cadastro (SGP) direto no menu: abrem no Navegador, na aba SGP, sem passar por Ferramentas.
        ...(pode("navegador") && window.desktop
          ? PRECADASTRO.map((p) => ({ path: `#precadastro-${p.id.toLowerCase()}`, label: `Pré-cadastro ${p.curto}`, icon: p.id === "F" ? UserPlus : Building, aoClicar: () => void abrirSgpNoWorkspace(p.url, navigate) }))
          : []),
        ...(pode("suporte") && window.desktop ? [{ path: "/suporte", label: "Suporte T.I.", icon: Headset }] : []),
        ...(pode("roteador") && window.desktop?.roteadorAbrirPainel ? [{ path: "/roteador", label: "Roteador do cliente", icon: RouterIcon }] : []),
      ],
    },
    {
      label: "Conteúdo",
      entries: [
        ...(pode("cursos") ? [{ path: "/cursos", label: "Cursos", icon: GraduationCap }] : []),
        ...(pode("marketing") ? [{ path: "/marketing", label: "Marketing", icon: Megaphone }] : []),
        ...(pode("marketing") ? [{ path: "/roteador-publico", label: "Roteador público", icon: RouterIcon }] : []),
        // Clube de Vantagens: ainda em teste, só aparece no ambiente de testes.
        ...(pode("marketing") && AMBIENTE_TESTE && CLUBE_VANTAGENS_LIGADO ? [{ path: "/clube-vantagens", label: "Clube de Vantagens", icon: Gift }] : []),
        ...(pode("acervo") ? [{ path: "/acervo", label: "Acervo", icon: Sparkles, galaxia: true, badge: acervoNovos }] : []),
      ],
    },
    {
      label: "Espaço de trabalho",
      entries: [
        ...(user?.perfil === "admin"
          ? [{ path: "/admin", label: "Administração", icon: ShieldCheck }]
          : []),
        // Pegadinhas: só para o dono (o Lucas). O servidor confere de novo a cada envio.
        ...(ehDonoPegadinhas(user?.nome) ? [{ path: "/pegadinhas", label: "Pegadinhas", icon: Ghost }] : []),
        { path: "/changelog", label: "Changelog", icon: ScrollText },
      ],
    },
  ];
  // Função do setor: quem não tem o módulo liberado volta ao Início se abrir o endereço na mão ou por um atalho.
  const moduloDaRota = ["resumo", "dashboard", "assistente", "lembretes", "chat", "agenda", "contratacoes", "chamados", "rede", "tools", "terminal", "atendimento", "navegador", "suporte", "roteador", "cursos", "marketing", "acervo", "retiradas", "cobranca"].find((m) => path === `/${m}` || path.startsWith(`/${m}/`));
  const rotaBloqueada = (!!moduloDaRota && !pode(moduloDaRota)) || (path.startsWith("/roteador-publico") && !pode("marketing")) || (path.startsWith("/clube-vantagens") && !pode("marketing")) || (path.startsWith("/solicitacoes") && !pode("compras")) || (path.startsWith("/pegadinhas") && !ehDonoPegadinhas(user?.nome));
  useEffect(() => {
    if (rotaBloqueada) navigate("/", { replace: true });
  }, [rotaBloqueada, navigate]);
  const entries: NavEntry[] = navGroups.flatMap((g) => g.entries);
  const system: NavEntry[] = [
    { path: "/profile", label: "Perfil", icon: UserRound },
    { path: "/settings", label: "Configurações", icon: Settings2 },
  ];
  const tool = findTool(path);
  // As telas internas de Cursos (/cursos/...) mantêm o item do menu marcado.
  const itemPath = path.startsWith("/cursos") ? "/cursos" : path;
  // Notificações ficam no sino da barra superior, mas a tela continua com título próprio.
  const current = [...entries, ...system, { path: "/notifications", label: "Notificações", icon: Bell }].find((i) => i.path === itemPath);
  const isActive = (p: string) => p === itemPath || (p === "/tools" && !current);
  return (
    <>
      <ModuleLinkBoundary />
      <ContratacoesFlutuante />
      <AssistenteFlutuante />
      <MassivosFlutuante ativo={pode("dashboard")} />
      <TelefoneMotor />
      <AvisoMicrosip />
      <NovidadeTelefone />
      <NovidadesVersao />
      <AmbienteTeste />
      <AtalhosTeclado />
      <EfeitoHackWorkspace />
      <SustoWorkspace />
      <PegadinhaEscala />
      <RemotoMotor />
      <AvisoChamadosAtrasados ativo={agendaAllowed} />
      <AtendimentoAlertas permitido={pode("atendimento") && !!window.desktop?.atendimentoEntrar} />
      <ChamadaRecebida />
      <TelefoneFlutuante />
      <AlarmeLembretes />
      <LancamentoAppAndroid />
      <ConviteTourIA />
      <ConviteTourBgp ativo={!!rede.data && !rede.data.negado} />
      <ConviteTourFicha ativo={MODULOS_FICHA.some((m) => pode(m))} />
      <BoasVindasAgendaFinanceira ativo={agendaAllowed} />
      <BoasVindasRede ativo={!!rede.data && !rede.data.negado && !!rede.data.configurada} aguardarAgenda={agendaAllowed} />
      <BoasVindasMapa ativo={!!rede.data && !rede.data.negado && !!rede.data.configurada} />
      <BoasVindasAcervo
        ativo={pode("acervo")}
        antes={[{ tour: TOUR_AGENDA_FIN, ativo: agendaAllowed }, { tour: TOUR_REDE, ativo: !!rede.data && !rede.data.negado && !!rede.data.configurada }]}
      />
      <QuedaMassaAviso ativo={!!rede.data && !rede.data.negado && !!rede.data.configurada} />
      <AvisosInternos />
      <TourGuiado />
      <div
        className={`workspace ${sidebarCollapsed ? "collapsed" : ""} ${autoRail ? "auto-recolher" : ""} ${chegada ? "is-chegada" : ""}`}
      >
        {autoRail && (
          <div
            className="sidebar-borda"
            aria-hidden="true"
            onMouseEnter={() => { if (!suprimir.current) hoverSidebar(true, 0); }}
          />
        )}
        <div
          className="sidebar-slot"
          onMouseEnter={() => { if (autoRail && !suprimir.current) hoverSidebar(true, 500); }}
          onMouseLeave={() => {
            suprimir.current = false;
            if (autoRail) hoverSidebar(false, 150);
          }}
          onClickCapture={(e) => {
            // Escolheu um destino: recolhe na hora para não cobrir o conteúdo.
            if (autoRail && (e.target as HTMLElement).closest(".nav-item, .brand, .user-summary, .sidebar-search")) {
              suprimir.current = true;
              fecharSidebar();
            }
          }}
          onFocusCapture={(e) => { if (autoRail && !suprimir.current && (e.target as HTMLElement).matches(":focus-visible")) hoverSidebar(true, 0); }}
          onBlurCapture={(e) => {
            if (autoRail && !e.currentTarget.contains(e.relatedTarget as Node | null)) hoverSidebar(false, 150);
          }}
        >
          <Sidebar
            groups={navGroups}
            system={system}
            active={isActive}
            status={status}
            collapsed={autoHideSidebar ? !sidebarPinned : collapsed}
            onToggle={autoHideSidebar ? toggleSidebarPinned : toggleSidebar}
            onSearch={() => setPalette(true)}
            user={user}
            auto={autoHideSidebar}
          />
        </div>
        <main className="main">
          <FundoUsuario userId={user?.id} />
          <Neve />
          <Topbar
            section={current?.label || "Ferramentas"}
            sectionIcon={current?.icon || Wrench}
            page={!current && tool ? tool.title : undefined}
            onSectionClick={() => navigate("/tools")}
            status={status}
            onSearch={() => setPalette(true)}
            user={user}
          />
          {!online ? (
            <div className="offline-banner" role="status">
              <WifiOff size={15} />
              Sem conexão com a rede. Reconectaremos automaticamente.
            </div>
          ) : semServidor ? (
            <div className="offline-banner" role="status">
              <CloudOff size={15} />
              Servidor fora do ar. {telefoneLigado ? "O telefone continua funcionando e a" : "A"} agenda mostra os últimos dados recebidos. Reconectaremos automaticamente.
            </div>
          ) : null}
          <div className="module-area">
            <ErrorBoundary>
              <Suspense fallback={<PageSkeleton />}>
                {chatVisited || isChat ? (
                  <div className="chat-container" hidden={!isChat}>
                    {chatDestacado ? <JanelaEmOutraTela kind="chat" /> : <Chat active={isChat} />}
                  </div>
                ) : null}
                <div
                  className="route-container"
                  hidden={isChat || path === "/agenda" || path === "/navegador"}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div key={chaveDaPagina(path)} className="rota-pagina" {...PAGINA}>
                  <Suspense fallback={<PageSkeleton />}>
                  <Routes location={loc}>
                    <Route path="/" element={<Home />} />
                    <Route path="/resumo" element={resumoDestacado ? <JanelaEmOutraTela kind="resumo" /> : <Resumo />} />
                    <Route path="/marketing" element={<Marketing />} />
                    <Route path="/roteador-publico" element={<RoteadorPublico />} />
                    {AMBIENTE_TESTE && CLUBE_VANTAGENS_LIGADO ? <Route path="/clube-vantagens" element={<ClubeVantagens />} /> : null}
                    <Route path="/acervo" element={<Acervo />} />
                    {escritorioOk ? <Route path="/escritorio" element={<Escritorio3D />} /> : null}
                    <Route path="/cursos/*" element={<Cursos />} />
                    <Route path="/chamados" element={<Chamados />} />
                    <Route path="/retiradas" element={<Retiradas />} />
                    <Route path="/cobranca" element={<ClientesAtraso />} />
                    <Route path="/escala" element={<EscalaPagina />} />
                    <Route path="/visitas" element={agendaAllowed ? <Visitas /> : <Navigate to="/" replace />} />
                    <Route path="/solicitacoes" element={<ComprasSolicitante />} />
                    <Route path="/solicitacoes-compras" element={<ComprasPainel />} />
                    <Route path="/painel-almoxarifado" element={<Navigate to="/solicitacoes-compras" replace />} />
                    <Route path="/contratacoes" element={<Contratacoes />} />
                    <Route path="/workspaces" element={<Workspaces />} />
                    <Route path="/assistente" element={<Assistente />} />
                    <Route path="/atendimento" element={<AtendimentoChat active />} />
                    <Route path="/terminal" element={terminalDestacado ? <JanelaEmOutraTela kind="terminal" /> : <TerminalSsh active />} />
                    <Route path="/rotas" element={<RotasBgp />} />
                    <Route path="/monitoramento" element={<Monitoramento />} />
                    <Route path="/rede" element={redeDestacada ? <JanelaEmOutraTela kind="rede" /> : <RedeOlt />} />
                    <Route path="/dashboard" element={dashboardDestacado ? <JanelaEmOutraTela kind="dashboard" /> : <Dashboard />} />
                    <Route
                      path="/monitoramento-total"
                      element={<Navigate to="/dashboard" replace />}
                    />
                    <Route
                      path="/noc/monitoramento-total"
                      element={<Navigate to="/dashboard" replace />}
                    />
                    <Route
                      path="/agenda-tecnicos"
                      element={<Navigate to="/agenda" replace />}
                    />
                    <Route
                      path="/agenda-tecnicos-instalacao"
                      element={<Navigate to="/" replace />}
                    />
                    <Route
                      path="/noc/teste-conectividade-sites"
                      element={
                        <Navigate to="/teste-conectividade-sites" replace />
                      }
                    />
                    <Route path="/agenda" element={null} />
                    <Route path="/navegador" element={null} />
                    <Route
                      path="/instalacao"
                      element={<Navigate to="/" replace />}
                    />
                    <Route path="/disparo" element={<Navigate to="/chat?aba=disparo" replace />} />
                    <Route path="/changelog" element={<Changelog />} />
                    <Route path="/lembretes" element={<Lembretes />} />
                    <Route path="/suporte" element={<SuporteRemoto />} />
                    <Route path="/roteador" element={<RoteadorCliente />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/pegadinhas" element={<Pegadinhas />} />
                    <Route
                      path="/login"
                      element={<Navigate to="/" replace />}
                    />
                    <Route path="/wiki/:categoriaId" element={<Tools />} />
                    <Route path="/admin/usuarios/:id/mensagens" element={<Tools />} />
                    <Route
                      path="/wiki/curso/:cursoId/aula/:lessonSlug"
                      element={<Tools />}
                    />
                    <Route path="/wiki/curso/:cursoId" element={<Tools />} />
                    <Route path="*" element={<Tools />} />
                  </Routes>
                  </Suspense>
                  </motion.div>
                  </AnimatePresence>
                </div>
                {(navegadorVisited || path === "/navegador") && (
                  <div
                    className="persistent-module"
                    hidden={path !== "/navegador"}
                  >
                    {navegadorDestacado ? (
                      <JanelaEmOutraTela kind="navegador" />
                    ) : (
                      <Navegador active={path === "/navegador"} paused={palette} />
                    )}
                  </div>
                )}
                {(agendaVisited || path === "/agenda") && (
                  <div
                    className="persistent-module"
                    hidden={path !== "/agenda"}
                  >
                    {agendaDestacada ? (
                      <JanelaEmOutraTela kind="agenda" />
                    ) : agendaAllowed ? (
                      <Agenda service="agenda" />
                    ) : (
                      <div className="page">
                        <EmptyState
                          icon={CalendarDays}
                          tone="warn"
                          title="Agenda indisponível para sua conta"
                        >
                          Acesso à agenda não liberado pelo servidor.
                        </EmptyState>
                      </div>
                    )}
                  </div>
                )}
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        entries={[...entries, ...system]}
      />
    </>
  );
}
function SessionGate() {
  const { ready, load } = useServers(),
    { user, token, setSession, clear, entrando } = useSession(),
    loc = useLocation();
  const [booting, setBooting] = useState(true),
    [failure, setFailure] = useState(""),
    [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let guardado: string | undefined;
      try {
        await load();
        initializeSocket(useServers.getState().config.chat);
        const saved = window.desktop ? await window.desktop.getSession() : null;
        const current = useSession.getState().token || saved?.token;
        if (current) {
          guardado = current;
          sessionStorage.setItem("token", current);
          useSession.setState({ token: current });
          const data = await conferirSessao();
          if (cancelled) return;
          setSession(current, data);
        }
        if (!cancelled) setFailure("");
      } catch (e) {
        const status = isAxiosError(e) ? e.response?.status : undefined;
        if (status === 401 || status === 403 || status === 404) clear();
        else if (!cancelled) {
          // Servidor fora: abre com o perfil e os dados guardados neste computador, se houver.
          const perfil = guardado && servidorFora(e) ? await perfilSalvo(guardado) : null;
          if (cancelled) return;
          if (perfil && guardado) {
            await carregarConsultas(query, perfil.id);
            if (cancelled) return;
            useOffline.setState({ ativo: true });
            setSession(guardado, perfil);
            setFailure("");
            return;
          }
          useSession.setState({ token: null, user: null });
          setFailure(
            useServers.getState().ready
              ? "Não foi possível validar sua sessão. Ela foi preservada para reconectar."
              : "Não foi possível carregar a configuração local.",
          );
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load, setSession, clear, tentativa]);
  // Tenta de novo sozinho: o servidor pode voltar sem a rede deste computador ter caído.
  useEffect(() => {
    if (!failure) return;
    const retry = () => setTentativa((n) => n + 1);
    window.addEventListener("online", retry);
    const timer = window.setInterval(retry, 20_000);
    return () => {
      window.removeEventListener("online", retry);
      window.clearInterval(timer);
    };
  }, [failure]);
  useAparencia();
  const theme = usePreferences((s) => s.theme);
  useEffect(() => {
    document.documentElement.dataset.theme =
      theme === "light" ? "claro" : "escuro";
    document.documentElement.dataset.anTheme = theme;
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem("chatTema", theme === "light" ? "claro" : "escuro");
  }, [theme]);
  useEffect(() => {
    const logout = () => {
      clear();
      query.clear();
      useOffline.setState({ ativo: false });
    };
    window.addEventListener("workspace:logout", logout);
    return () => window.removeEventListener("workspace:logout", logout);
  }, [clear]);
  useEffect(() => {
    if (!token) {
      query.clear();
      useNotices.getState().clear();
      void window.desktop?.unread(0);
    }
  }, [token]);
  if (booting)
    return (
      <div className="startup" role="status">
        <FiberMark animated />
        <span>Preparando seu workspace…</span>
      </div>
    );
  if (failure)
    return (
      <>
        <Titlebar />
        <div className="standalone-state">
          <EmptyState
            icon={CloudOff}
            tone="warn"
            title={failure}
            action={
              <Button onClick={() => location.reload()}>
                <RefreshCw size={15} />
                Tentar novamente
              </Button>
            }
          >
            Tentaremos de novo automaticamente a cada 20 segundos.
          </EmptyState>
        </div>
      </>
    );
  return (
    <>
      <Titlebar />
      <UpdateBanner />
      <PilhaAvisos />
      <CelebracaoVenda />
      <CelebracaoAtualizacao />
      <AvisoSiteNatal />
      <AvisoAppAndroid />
      <EfeitosSonorosRemotos />
      <PegadinhasRemotas />
      {user && token && !entrando ? (
        <Shell />
      ) : loc.pathname === "/settings" ? (
        <div className="setup-page">
          <Button
            variant="ghost"
            size="sm"
            className="setup-back"
            onClick={() => (location.hash = "/login")}
          >
            <ArrowLeft size={15} />
            Voltar ao acesso
          </Button>
          <Settings />
        </div>
      ) : (
        <Login />
      )}
    </>
  );
}
/** Mostrado na janela principal enquanto o módulo está aberto em janela própria. */
function JanelaEmOutraTela({ kind }: { kind: JanelaKind }) {
  return (
    <div className="agenda-destacada-aviso">
      <div className="panel">
        <ExternalLink size={28} />
        <h2>{MINIAPPS[kind].artigo} está em outra janela</h2>
        <p>Você pode continuar usando o Workspace normalmente.{kind === "agenda" ? " Tudo o que for alterado lá aparece aqui quando voltar." : ""}</p>
        <div className="acoes">
          <Button onClick={() => destacar(kind)}>
            <ExternalLink size={15} /> Mostrar janela
          </Button>
          <Button variant="outline" onClick={() => trazerDeVolta(kind)}>
            <PanelTopOpen size={15} /> Trazer de volta
          </Button>
        </div>
      </div>
    </div>
  );
}
/** O Painel NOC e o Resumo recebem os números pela ligação com o dashboard; cada janela abre a sua. */
function LigacaoDashboard() {
  useDashboardConnection();
  return null;
}
/** Janela destacada: só o módulo escolhido, com a sessão do Workspace lida do armazenamento seguro. */
function JanelaDestacada({ kind }: { kind: JanelaKind }) {
  const { load } = useServers(),
    { user, token, setSession } = useSession(),
    navigate = useNavigate();
  const [estado, setEstado] = useState<"carregando" | "ok" | "erro">("carregando");
  const iniciarCompacta = new URLSearchParams(location.hash.split("?")[1] || "").get("compacto") === "1";
  const [compacto, setCompacto] = useState(() => {
    if (iniciarCompacta) return true;
    try { return kind === "agenda" && localStorage.getItem("workspace:agenda-compacta") === "1"; } catch { return false; }
  });
  const alternar = () =>
    setCompacto((v) => {
      if (kind === "agenda") try { localStorage.setItem("workspace:agenda-compacta", v ? "0" : "1"); } catch { /* sem armazenamento */ }
      void window.desktop?.detachedCompact?.({ kind, compacto: !v });
      return !v;
    });
  useSincronizacaoAgenda(query);
  useSincronizacaoGeral(query);
  // Janela pequena: aplica sozinha o visual compacto, para o conteúdo continuar útil em qualquer tamanho.
  const [apertada, setApertada] = useState(() => innerWidth < 760 || innerHeight < 480);
  useEffect(() => {
    const medir = () => setApertada(innerWidth < 760 || innerHeight < 480);
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);
  const [fixada, setFixada] = useState(() => new URLSearchParams(location.hash.split("?")[1] || "").get("porcima") === "1");
  usePresencaChat(kind === "chat" && estado === "ok");
  useGuardarOffline(query, true);
  useApplicationZoom();
  useAparencia();
  const theme = usePreferences((s) => s.theme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme === "light" ? "claro" : "escuro";
    document.documentElement.dataset.anTheme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        await load();
        const salva = await window.desktop?.getSession();
        if (!salva?.token) throw new Error("sem sessão");
        sessionStorage.setItem("token", salva.token);
        useSession.setState({ token: salva.token });
        // O chat precisa da conexão em tempo real própria desta janela.
        if (kind === "chat") initializeSocket(useServers.getState().config.chat);
        let data;
        try { data = await conferirSessao(); }
        catch (e) {
          const perfil = servidorFora(e) ? await perfilSalvo(salva.token) : null;
          if (!perfil) throw e;
          data = perfil;
          await carregarConsultas(query, perfil.id);
          if (!cancelado) useOffline.setState({ ativo: true });
        }
        if (!cancelado) {
          setSession(salva.token, data);
          setEstado("ok");
        }
      } catch {
        if (!cancelado) setEstado("erro");
      }
    })();
    return () => { cancelado = true; };
  }, [load, setSession, kind]);
  useEffect(() => {
    if (kind !== "chat" || estado !== "ok" || !user || !token) return;
    const s = connectSocket(token);
    const entrar = () => syncSocketUser(user);
    s.on("connect", entrar);
    if (s.connected) entrar();
    return () => {
      s.off("connect", entrar);
      disconnectSocket();
    };
  }, [kind, estado, user, token]);
  useEffect(
    () => window.desktop?.onDetachedDeeplink((search) => navigate(`/${kind}${search.startsWith("?") ? search : `?${search}`}`)),
    [navigate, kind],
  );
  useEffect(() => {
    document.title = `${MINIAPPS[kind].titulo} · Acessa Workspace`;
  }, [kind]);
  if (estado !== "ok" || !user || !token)
    return (
      <div className="agenda-janela-estado" role="status">
        {estado === "erro" ? (
          <EmptyState icon={CloudOff} tone="warn" title="Não foi possível abrir esta janela">
            Entre no Workspace e use “Destacar” de novo.
            <div style={{ marginTop: 12 }}>
              <Button onClick={() => reintegrar(kind)}>Fechar</Button>
            </div>
          </EmptyState>
        ) : (
          <span>Abrindo…</span>
        )}
      </div>
    );
  return (
    <div className={`janela-destacada${compacto ? " janela-compacta" : ""}${apertada ? " janela-apertada" : ""}`}>
      {(kind === "dashboard" || kind === "resumo") && <LigacaoDashboard />}
      {(kind === "chat" || kind === "rede" || kind === "dashboard" || kind === "resumo" || kind === "terminal" || kind === "telefone") && (
        <div className="janela-barra">
          <strong>{MINIAPPS[kind].titulo}</strong>
          <div className="janela-barra-acoes">
            {kind !== "terminal" && kind !== "telefone" && (
              <Button variant={compacto ? "soft" : "outline"} size="sm" aria-pressed={compacto} onClick={alternar} title="Menos textos e espaços, para ocupar pouco da tela">
                {compacto ? <Maximize2 size={15} /> : <Minimize2 size={15} />} <span className="rotulo">{compacto ? "Normal" : "Compacto"}</span>
              </Button>
            )}
            <Button
              variant={fixada ? "soft" : "outline"}
              size="sm"
              aria-pressed={fixada}
              onClick={() => { fixarSobre(kind, !fixada); setFixada(!fixada); }}
              title="Mantém esta janela sempre por cima das outras"
            >
              {fixada ? <PinOff size={15} /> : <Pin size={15} />} <span className="rotulo">{fixada ? "Soltar" : "Fixar por cima"}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => reintegrar(kind)} title="Fecha esta janela e devolve ao Workspace">
              <PanelTopClose size={15} /> <span className="rotulo">Reintegrar</span>
            </Button>
          </div>
        </div>
      )}
      <div className="janela-corpo">
        <ErrorBoundary>
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              {kind === "agenda" && (
                <Route path="/agenda" element={<div className="agenda-janela"><Agenda service="agenda" detached compact={compacto} onToggleCompact={alternar} /></div>} />
              )}
              {kind === "chat" && (
                <Route path="/chat" element={<div className="chat-container"><Chat active /></div>} />
              )}
              {kind === "navegador" && (
                <Route path="/navegador" element={<Navegador active paused={false} />} />
              )}
              {kind === "rede" && <Route path="/rede" element={<RedeOlt />} />}
              {kind === "dashboard" && <Route path="/dashboard" element={<Dashboard />} />}
              {kind === "resumo" && <Route path="/resumo" element={<Resumo />} />}
              {kind === "terminal" && <Route path="/terminal" element={<TerminalSsh active />} />}
              {kind === "telefone" && <Route path="/telefone" element={<TelefoneJanela />} />}
              <Route path="*" element={<Navigate to={`/${kind}?janela=1`} replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}
export default function App() {
  if (JANELA_POSTIT)
    return (
      <QueryClientProvider client={query}>
        <ErrorBoundary>
          <PostItJanela id={JANELA_POSTIT} />
        </ErrorBoundary>
      </QueryClientProvider>
    );
  if (JANELA_FICHA)
    return (
      <QueryClientProvider client={query}>
        <ErrorBoundary>
          <LegacyThemeBridge>
            <FichaClienteJanela />
          </LegacyThemeBridge>
        </ErrorBoundary>
      </QueryClientProvider>
    );
  if (JANELA_DESTACADA)
    return (
      <QueryClientProvider client={query}>
        <HashRouter>
          <ErrorBoundary>
            <LegacyThemeBridge>
              <JanelaDestacada kind={JANELA_DESTACADA} />
            </LegacyThemeBridge>
          </ErrorBoundary>
        </HashRouter>
      </QueryClientProvider>
    );
  return <MainApp />;
}
function MainApp() {
  useApplicationZoom();
  return (
    <QueryClientProvider client={query}>
      <MotionConfig reducedMotion="user">
        <HashRouter>
          <ErrorBoundary>
            <LegacyThemeBridge>
              <SessionGate />
            </LegacyThemeBridge>
          </ErrorBoundary>
        </HashRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}
