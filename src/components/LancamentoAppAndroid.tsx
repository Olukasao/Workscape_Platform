import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Check, Copy, FileText, MapPin, Smartphone, Wifi, X } from "lucide-react";
import qrcode from "qrcode-generator";
import { useSession } from "../stores/workspace";
import { jaViu, marcarVisto, useTour } from "../tour/tour";
import iconeApp from "../assets/lancamento/icone-app.png";
import "../styles/lancamento-app.css";

export const LINK_APP_ANDROID = "https://play.google.com/store/apps/details?id=br.com.acessanet.portal";
const AVISO = "app-android-v1";
const ATRASO_MS = 800;

/** QR do link da Google Play: preto sobre fundo branco, para a câmera do celular ler com folga. */
function QrPlay() {
  const { caminho, n } = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(LINK_APP_ANDROID);
    q.make();
    const n = q.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { caminho: d, n };
  }, []);
  return (
    <svg className="lanc-qr" viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label="QR code para abrir o app na Google Play" shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} rx="1.6" fill="#fff" />
      <path d={caminho} fill="#07102e" />
    </svg>
  );
}

/** O celular animado: a tela mostra, em ciclo, o que o app faz pelo cliente. Tudo em CSS, sem imagens. */
function Celular() {
  return (
    <div className="lanc-palco" aria-hidden="true">
      <div className="lanc-halo" />
      <div className="lanc-orbita">
        {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ ["--a" as string]: `${i * 25.7}deg`, ["--d" as string]: `${(i % 5) * 0.7}s`, ["--r" as string]: `${150 + (i % 4) * 22}px` }} />)}
      </div>
      <div className="lanc-celular">
        <span className="lanc-botao-lateral" />
        <div className="lanc-tela">
          <span className="lanc-camera" />
          <div className="lanc-status"><b>9:41</b><span><Wifi size={11} /> 5G</span></div>
          <header className="lanc-app-topo">
            <img src={iconeApp} alt="" />
            <div><small>Bom dia</small><strong>Central do assinante</strong></div>
          </header>
          <div className="lanc-cartao c1">
            <span className="lanc-sinal"><i /><i /><i /><i /></span>
            <div><strong>Plano 500 Mega</strong><small>Conexão ativa</small></div>
            <em><u /> Online</em>
          </div>
          <div className="lanc-cartao c2">
            <FileText size={18} />
            <div><strong>Sua fatura</strong><small>Vence dia 10</small></div>
            <button type="button" tabIndex={-1}>Pagar Pix</button>
          </div>
          <div className="lanc-cartao c3">
            <MapPin size={18} />
            <div><strong>Visita agendada</strong><small>Amanhã · tarde</small></div>
            <span className="lanc-ok"><Check size={13} /></span>
          </div>
          <div className="lanc-cartao c4">
            <Smartphone size={18} />
            <div><strong>Abrir chamado</strong><small>Fale com o suporte</small></div>
          </div>
          <div className="lanc-push">
            <span><Bell size={13} /></span>
            <div><strong>AcessaNet</strong><small>Sua visita foi agendada para amanhã à tarde.</small></div>
          </div>
          <span className="lanc-reflexo" />
        </div>
      </div>
      <span className="lanc-chip a">Fatura em 1 toque</span>
      <span className="lanc-chip b">Aviso de visita</span>
      <span className="lanc-chip c">Chamados na mão</span>
      <div className="lanc-sombra" />
    </div>
  );
}

/**
 * Aviso de lançamento: logo depois de atualizar (uma única vez por pessoa), mostra que o app AcessaNet para Android
 * já está na Google Play, com um celular animado, o botão da loja e um QR code. Vem antes dos tours de novidade.
 */
export default function LancamentoAppAndroid() {
  const usuario = useSession((s) => s.user);
  const emTour = useTour((s) => !!s.ativo);
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const botao = useRef<HTMLAnchorElement>(null);
  const elegivel = !!usuario && !jaViu(AVISO, usuario.id, "visto");

  useEffect(() => {
    if (!elegivel || emTour) return;
    const t = window.setTimeout(() => setAberto(true), ATRASO_MS);
    return () => window.clearTimeout(t);
  }, [elegivel, emTour]);

  const fechar = () => { if (usuario) marcarVisto(AVISO, usuario.id, "visto"); setAberto(false); };

  useEffect(() => {
    if (!aberto) return;
    botao.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { if (usuario) marcarVisto(AVISO, usuario.id, "visto"); setAberto(false); } };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [aberto, usuario]);

  if (!aberto || !usuario) return null;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(LINK_APP_ANDROID); setCopiado(true); window.setTimeout(() => setCopiado(false), 2200); } catch { /* sem permissão para copiar */ }
  };
  return (
    <div className="lanc-app" role="dialog" aria-modal="true" aria-labelledby="lanc-titulo" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="lanc-estrelas" aria-hidden="true" />
      <section className="lanc-cartao-geral">
        <button type="button" className="lanc-x" onClick={fechar} aria-label="Fechar"><X size={18} /></button>
        <Celular />
        <div className="lanc-texto">
          <span className="lanc-selo"><i /> Lançamento</span>
          <h2 id="lanc-titulo">O app da AcessaNet chegou ao Android</h2>
          <p>Já está na Google Play. Nossos clientes agora têm a Central do assinante direto no celular, com tudo o que precisam em poucos toques.</p>
          <ul>
            <li><Check size={15} /> Fatura e pagamento com Pix</li>
            <li><Check size={15} /> Abrir e acompanhar chamados</li>
            <li><Check size={15} /> Aviso quando a visita é agendada</li>
            <li><Check size={15} /> Enviar a localização da casa para o técnico</li>
          </ul>
          <div className="lanc-baixar">
            <QrPlay />
            <div>
              <a ref={botao} className="lanc-play" href={LINK_APP_ANDROID} target="_blank" rel="noreferrer" onClick={fechar}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#00d7fe" d="M3.6 2.4 13.4 12 3.6 21.6a1.6 1.6 0 0 1-.6-1.3V3.7c0-.5.2-1 .6-1.3Z" /><path fill="#00f076" d="m16.7 8.7-3.3 3.3L3.6 2.4c.5-.3 1.1-.3 1.7 0l11.4 6.3Z" /><path fill="#ff3a44" d="m16.7 15.3-11.4 6.3c-.6.3-1.2.3-1.7 0l9.8-9.6 3.3 3.3Z" /><path fill="#ffd500" d="M20.6 10.9c.9.5.9 1.7 0 2.2l-3.9 2.2-3.3-3.3 3.3-3.3 3.9 2.2Z" /></svg>
                <span><small>Disponível no</small><strong>Google Play</strong></span>
              </a>
              <button type="button" className="lanc-copiar" onClick={() => void copiar()}>
                {copiado ? <><Check size={14} /> Link copiado</> : <><Copy size={14} /> Copiar link para enviar ao cliente</>}
              </button>
              <small className="lanc-dica">Ou aponte a câmera do celular para o QR code.</small>
            </div>
          </div>
          <button type="button" className="lanc-depois" onClick={fechar}>Agora não</button>
        </div>
      </section>
    </div>
  );
}
