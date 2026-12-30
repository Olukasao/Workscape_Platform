import { abrirAviso } from "./fichaRecados";
import { mostrarAviso, dispensarAviso, useAvisos } from "../stores/avisos";
import { tocarSomAlto } from "./reaviso";
import { ligarPara } from "./ramais";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useNotices, useSession } from "../stores/workspace";
import {
  anunciarWorkspace,
  connectSocket,
  disconnectSocket,
  socket,
  syncSocketUser,
} from "./socket";
import { useChatData, unreadCount } from "./data";
import { chatDestacadoMostra } from "./janelaDestacada";
import { removerFormatacaoMensagem } from "../legacy/utils/formatacaoMensagem";
import { resumoCurto } from "../modules/rede/explicacao";
import { CHAVE_QUEDAS_MASSA, leituraQueda, type QuedaMassa, type QuedasMassaResposta } from "./redeOlt";
import { cartaoDaOlt, chaveDaPon, chavePon, compararPons, guardarVistas, lerVistas, primeiroAviso, type PonFora } from "./ponsFora";
import { avisarNaTela } from "./avisosZabbix";
import { cartoesDosAvisos, type AvisoZabbix } from "./avisosZabbixCartoes";
/** Cartões abertos pela OLT Cloud (id do aviso) por PON: o cartão da OLT inteira toma o lugar deles. */
const cartoesDaPon = new Map<string, Set<string>>();
const ANEXOS: Record<string, string> = {
  imagem: "📷 Imagem",
  image: "📷 Imagem",
  audio: "🎵 Áudio",
  video: "🎬 Vídeo",
  sticker: "🖼️ Figurinha",
  figurinha: "🖼️ Figurinha",
};
const CAMINHO_UPLOAD = /^(?:https?:\/\/[^\s/]+)?\/uploads\/(chat|stickers)\/\S+$/i;
/** Texto do aviso: mensagem sem marcações de formatação, ou o tipo do anexo. */
export function messagePreview(m: any) {
  const tipo = String(m.tipo_mensagem || "").toLowerCase();
  const bruto = String(m.mensagem || m.preview || m.ultima_mensagem || "").trim();
  // Anexos (figurinha, imagem, áudio...) guardam o caminho do arquivo como texto: mostrar o tipo.
  const caminho = CAMINHO_UPLOAD.exec(bruto);
  if (ANEXOS[tipo] || caminho) {
    if (ANEXOS[tipo]) return ANEXOS[tipo];
    return caminho![1].toLowerCase() === "stickers" ? ANEXOS.sticker : "📎 Arquivo recebido";
  }
  const texto = removerFormatacaoMensagem(bruto).replace(/\s+/g, " ").trim();
  if (texto) return texto.slice(0, 500);
  if (m.anexo_nome && !ANEXOS[tipo]) return `📎 ${String(m.anexo_nome).slice(0, 200)}`;
  return ANEXOS[tipo] || "Arquivo recebido";
}
const miniaturas = new Map<string, string>();
/** Foto de perfil reduzida (96px) para caber no aviso; vazio se não houver foto ou falhar. */
async function miniaturaAvatar(chave: string, origem: unknown): Promise<string | undefined> {
  const src = String(origem || "");
  if (!/^data:image\//i.test(src) && !src.startsWith("/uploads/")) return undefined;
  const id = `${chave}:${src.length}:${src.slice(-32)}`;
  const guardada = miniaturas.get(id);
  if (guardada !== undefined) return guardada || undefined;
  const pronta = await new Promise<string>((resolve) => {
    const img = new Image();
    const tempo = setTimeout(() => resolve(""), 1500);
    img.onload = () => {
      clearTimeout(tempo);
      try {
        const lado = Math.min(img.naturalWidth, img.naturalHeight);
        if (!lado) return resolve("");
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 96;
        canvas.getContext("2d")!.drawImage(
          img,
          (img.naturalWidth - lado) / 2,
          (img.naturalHeight - lado) / 2,
          lado,
          lado,
          0,
          0,
          96,
          96,
        );
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      } catch {
        resolve("");
      }
    };
    img.onerror = () => {
      clearTimeout(tempo);
      resolve("");
    };
    img.src = src;
  });
  miniaturas.set(id, pronta);
  if (miniaturas.size > 100) miniaturas.delete(miniaturas.keys().next().value!);
  return pronta || undefined;
}
/**
 * Miniatura da imagem enviada no chat, para aparecer no aviso do canto da tela.
 * Reduzida (no máximo 640x300, o dobro do que aparece, para ficar nítida) e em JPEG, para caber no aviso.
 */
async function miniaturaImagem(m: any): Promise<string | undefined> {
  const tipo = String(m.tipo_mensagem || "").toLowerCase();
  if (tipo !== "imagem" && tipo !== "image") return undefined;
  const bruto = String(m.mensagem || "").trim();
  const caminho = /^(?:https?:\/\/[^\s/]+)?(\/uploads\/chat\/\S+)$/i.exec(bruto)?.[1];
  const src = caminho ?? (/^data:image\/(jpeg|png|webp|gif);base64,/i.test(bruto) ? bruto : "");
  if (!src) return undefined;
  return new Promise<string | undefined>((resolve) => {
    const img = new Image();
    const tempo = setTimeout(() => resolve(undefined), 4000);
    img.onload = () => {
      clearTimeout(tempo);
      try {
        const w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) return resolve(undefined);
        const escala = Math.min(1, 640 / w, 300 / h);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * escala));
        canvas.height = Math.max(1, Math.round(h * escala));
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#0a1633";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let pronta = canvas.toDataURL("image/jpeg", 0.8);
        if (pronta.length > 190000) pronta = canvas.toDataURL("image/jpeg", 0.55);
        resolve(pronta.length <= 190000 ? pronta : undefined);
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => {
      clearTimeout(tempo);
      resolve(undefined);
    };
    img.src = src;
  });
}
export function isChatVisible() {
  return (
    location.hash.startsWith("#/chat") &&
    document.visibilityState === "visible" &&
    document.hasFocus()
  );
}
export function useRealtime() {
  const user = useSession((s) => s.user),
    token = useSession((s) => s.token);
  const query = useQueryClient(),
    navigate = useNavigate();
  const [status, setStatus] = useState("Desconectado");
  const { conversations, groups } = useChatData();
  useEffect(() => {
    const total =
      unreadCount(conversations.data || []) + unreadCount(groups.data || []);
    void window.desktop?.unread(total);
  }, [conversations.data, groups.data]);
  useEffect(
    () => window.desktop?.onNavigate((target) => abrirAviso(navigate, target)),
    [navigate],
  );
  useEffect(() => {
    if (!user || !token) {
      disconnectSocket();
      setStatus("Desconectado");
      return;
    }
    const seen = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const invalidate = () => {
      clearTimeout(timer);
      timer = setTimeout(
        () => void query.invalidateQueries({ queryKey: ["chat"] }),
        300,
      );
    };
    const onConnect = () => {
      setStatus("Conectado");
      syncSocketUser(user);
      void anunciarWorkspace();
      // Quem tem acesso à rede entra na sala que recebe os avisos de incidente novo (o servidor confere a permissão).
      socket.emit("olt_watch");
      invalidate();
    };
    // Evento em massa (ex.: falta de energia regional): salto grande de clientes afetados entre duas leituras.
    const eventoMassa = (e: { semEnergia?: number; loss?: number; aumento?: number; olts?: string[] }) => {
      void query.invalidateQueries({ queryKey: ["rede"] });
      const total = (e.semEnergia ?? 0) + (e.loss ?? 0);
      const body = `${(e.semEnergia ?? 0).toLocaleString("pt-BR")} sem energia e ${(e.loss ?? 0).toLocaleString("pt-BR")} em LOSS (+${(e.aumento ?? 0).toLocaleString("pt-BR")} agora)${e.olts?.length ? " · " + e.olts.join(", ") : ""}`.slice(0, 480);
      useNotices.getState().add({ id: `olt:massa:${Date.now()}`, title: "Muitos clientes afetados na rede", body, target: "/rede", time: new Date().toISOString() });
      void window.desktop?.notify({ title: `${total.toLocaleString("pt-BR")} clientes afetados`.slice(0, 120), body, target: "/rede", kind: "system", context: "Rede · OLT", tone: "crit" });
      // Crítico: fica na tela, com a borda pulsando devagar, até alguém dispensar.
      mostrarAviso({ id: "olt:massa", titulo: "clientes afetados na rede", texto: body, numero: total, nivel: "critico", duracaoMs: 0, aoClicar: () => { window.location.hash = "#/rede"; } });
    };
    const incidenteNovo = (i: { id?: string; tipo?: string; olt?: string; pon?: string; slotPon?: string; cto?: string; dispositivosAtivos?: number | null; totalDispositivos?: number | null }) => {
      void query.invalidateQueries({ queryKey: ["rede"] });
      const titulo = ({ pon_loss: "Queda de PON", pon_down: "PON fora do ar", pon_no_power: "PON sem energia", cto_loss: "Queda de CTO", cto_no_power: "CTO sem energia", no_power: "Sem energia" } as Record<string, string>)[i.tipo ?? ""] || "Alerta de rede";
      const local = [i.olt, i.slotPon ? `slot ${i.slotPon}` : "", i.pon ? `PON ${i.pon}` : "", i.cto].filter(Boolean).join(" · ") || "local não informado";
      const afetados = typeof i.dispositivosAtivos === "number" ? ` — ${resumoCurto({ tipo: i.tipo ?? "", dispositivosAtivos: i.dispositivosAtivos, totalDispositivos: i.totalDispositivos ?? null })}` : "";
      const body = `${local}${afetados}`.slice(0, 480);
      useNotices.getState().add({ id: `olt:${i.id}`, title: `${titulo} na OLT Cloud`, body, target: "/rede", time: new Date().toISOString() });
      if (i.tipo === "pon_loss" || i.tipo === "pon_down") {
        // A OLT Cloud abre dois alertas da mesma queda, e o Zabbix pode já ter avisado: um cartão só.
        const chave = chavePon(i.olt ?? "", i.slotPon ?? "");
        if (i.olt && i.slotPon && !primeiroAviso("fora", chave)) return;
        cartoesDaPon.set(chave, (cartoesDaPon.get(chave) ?? new Set()).add(`olt:${i.id}`));
        mostrarAviso({ id: `olt:${i.id}`, titulo: `${titulo} na OLT Cloud`, texto: body, nivel: "critico", duracaoMs: 0, aoClicar: () => { window.location.hash = "#/rede"; } });
      }
      void window.desktop?.notify({ title: titulo.slice(0, 120), body, target: "/rede", kind: "system", context: "Rede · OLT", tone: (({ pon_loss: "crit", pon_down: "crit", pon_no_power: "warn", cto_loss: "warn" } as Record<string, "crit" | "warn">)[i.tipo ?? ""]) ?? "info" });
    };
    // Queda em massa por caixa/bairro (detector do chat): o cartão com mapa (QuedaMassaAviso) lê a lista; aqui só atualiza e avisa o sistema.
    const quedasMassa = (e: { quedas?: QuedaMassa[] }) => {
      query.setQueriesData<QuedasMassaResposta>({ queryKey: CHAVE_QUEDAS_MASSA }, (velho) => ({ configurada: velho?.configurada ?? true, quedas: e.quedas ?? [] }));
    };
    const quedaMassaNova = (q: QuedaMassa) => {
      void query.invalidateQueries({ queryKey: CHAVE_QUEDAS_MASSA });
      const title = `Queda em massa: ${q.nome}`.slice(0, 120);
      const body = `${q.afetados}${q.total ? ` de ${q.total}` : ""} clientes fora do ar · ${leituraQueda(q)}${q.pon ? ` · ${q.pon.olt} PON ${q.pon.slotPon}` : ""}`.slice(0, 480);
      useNotices.getState().add({ id: `olt:queda-massa:${q.id}:${q.inicio}`, title, body, target: "/rede", time: new Date().toISOString() });
      void window.desktop?.notify({ title, body, target: "/rede", kind: "system", context: "Rede · queda em massa", tone: "crit" });
    };
    const quedaMassaNormalizada = (q: { id?: string; nome?: string; pico?: number; duracaoMs?: number }) => {
      void query.invalidateQueries({ queryKey: CHAVE_QUEDAS_MASSA });
      const minutos = Math.max(0, Math.round((q.duracaoMs ?? 0) / 60000));
      const durou = minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h ${String(minutos % 60).padStart(2, "0")} min`;
      const title = `${q.nome || "Área"} voltou`.slice(0, 120);
      const body = `Queda em massa encerrada depois de ${durou} · chegou a ${q.pico ?? 0} clientes fora`.slice(0, 480);
      useNotices.getState().add({ id: `olt:queda-massa:voltou:${q.id}:${Date.now()}`, title, body, target: "/rede", time: new Date().toISOString() });
      mostrarAviso({ id: `olt:queda-massa:voltou:${q.id}`, titulo: title, texto: body, nivel: "info", duracaoMs: 8000, aoClicar: () => { window.location.hash = "#/rede"; } });
      void window.desktop?.notify({ title, body, target: "/rede", kind: "system", context: "Rede · queda em massa", tone: "novo" });
    };
    // Queda normalizada: aviso verde "PON X voltou", com a duração total.
    const incidenteNormalizado = (i: { id?: string; tipo?: string; olt?: string; pon?: string; slotPon?: string; cto?: string; dispositivosAtivos?: number | null; duracaoMs?: number }) => {
      void query.invalidateQueries({ queryKey: ["rede"] });
      const minutos = Math.max(0, Math.round((i.duracaoMs ?? 0) / 60000));
      const durou = minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h ${String(minutos % 60).padStart(2, "0")} min`;
      const alvo = i.tipo?.startsWith("cto") ? (i.cto || "CTO") : i.pon ? `PON ${i.pon}` : "Rede";
      const local = [i.olt, i.slotPon ? `slot ${i.slotPon}` : "", i.pon ? `PON ${i.pon}` : "", i.cto].filter(Boolean).join(" · ") || "local não informado";
      const clientes = typeof i.dispositivosAtivos === "number" && i.dispositivosAtivos > 0 ? ` · ${i.dispositivosAtivos} cliente${i.dispositivosAtivos === 1 ? "" : "s"} afetado${i.dispositivosAtivos === 1 ? "" : "s"}` : "";
      const title = `${alvo} voltou`.slice(0, 120);
      const body = `${local} — ficou ${durou} fora${clientes}`.slice(0, 480);
      useNotices.getState().add({ id: `olt:voltou:${i.id}`, title, body, target: "/rede", time: new Date().toISOString() });
      if (i.tipo?.startsWith("pon_") && i.olt && i.slotPon && !primeiroAviso("voltou", chavePon(i.olt, i.slotPon))) { dispensarAviso(`olt:${i.id}`); return; }
      // O aviso crítico dessa queda sai da tela e dá lugar a um aviso curto de que voltou.
      const eraCritico = useAvisos.getState().fila.some((a) => a.id === `olt:${i.id}`);
      dispensarAviso(`olt:${i.id}`);
      if (eraCritico) mostrarAviso({ id: `olt:voltou:${i.id}`, titulo: title, texto: body, nivel: "info", duracaoMs: 8000, aoClicar: () => { window.location.hash = "#/rede"; } });
      void window.desktop?.notify({ title, body, target: "/rede", kind: "system", context: "Rede · OLT", tone: "novo" });
    };
    // ONU instalada esperando autorização na OLT: aviso âmbar para quem acompanha a rede.
    const onuNaoAutorizada = ({ itens = [], total = itens.length }: { itens?: { serie: string; modelo?: string; olt?: string; slot?: string; pon?: string }[]; total?: number } = {}) => {
      if (!itens.length) return;
      void query.invalidateQueries({ queryKey: ["rede", "nao-autorizadas"] });
      const o = itens[0];
      const local = [o.olt, o.slot && o.pon ? `slot ${o.slot} · PON ${o.pon}` : ""].filter(Boolean).join(" · ") || "OLT não informada";
      const title = total > 1 ? `${total} ONUs aguardando autorização` : "ONU aguardando autorização";
      const body = `${local} — ${[o.modelo, o.serie].filter(Boolean).join(" ")}${total > 1 ? ` (+${total - 1})` : ""}`.slice(0, 480);
      useNotices.getState().add({ id: `olt:autorizar:${itens.map((i) => i.serie).join(",")}`, title, body, target: "/rede", time: new Date().toISOString() });
      void window.desktop?.notify({ title, body, target: "/rede", kind: "system", context: "Rede · ONU nova", tone: "warn" });
    };
    // PONs fora (Zabbix): a lista inteira chega ao conectar, então quem abre depois da queda também vê. Um cartão por OLT.
    const ponsFora = ({ pons = [] }: { pons?: PonFora[] } = {}) => {
      const { novas, voltaram } = compararPons(lerVistas(), pons);
      guardarVistas(pons);
      if (!novas.length && !voltaram.length) return;
      void query.invalidateQueries({ queryKey: ["rede"] });
      const abrir = () => { window.location.hash = "#/rede"; };
      for (const olt of new Set([...novas, ...voltaram].map((p) => p.olt))) {
        const daOlt = pons.filter((p) => p.olt === olt), novasDaOlt = novas.filter((p) => p.olt === olt), id = `pon:${olt}`;
        const naTela = useAvisos.getState().fila.some((a) => a.id === id);
        if (!daOlt.length) dispensarAviso(id);
        else if (novasDaOlt.length || naTela) mostrarAviso({ id, ...cartaoDaOlt(daOlt), nivel: "critico", duracaoMs: 0, aoClicar: abrir });
        for (const p of novasDaOlt) { for (const c of cartoesDaPon.get(chaveDaPon(p)) ?? []) dispensarAviso(c); cartoesDaPon.delete(chaveDaPon(p)); }
        const ineditas = novasDaOlt.filter((p) => primeiroAviso("fora", chaveDaPon(p)));
        if (ineditas.length) {
          const { titulo: title, texto: body } = cartaoDaOlt(ineditas);
          useNotices.getState().add({ id: `pon:${ineditas.map((p) => `${chaveDaPon(p)}|${p.desde}`).join(",")}`, title, body, target: "/rede", time: new Date().toISOString() });
          void window.desktop?.notify({ title: title.slice(0, 120), body, target: "/rede", kind: "system", context: "Rede · PON", tone: "crit" });
        }
        const deVolta = voltaram.filter((p) => p.olt === olt && primeiroAviso("voltou", chaveDaPon(p)));
        if (deVolta.length) {
          const title = `PON ${deVolta.map((p) => `${p.slot}/${p.pon}`).slice(0, 4).join(", ")} do ${deVolta[0].pop} voltou`, body = olt;
          useNotices.getState().add({ id: `pon:voltou:${olt}:${Date.now()}`, title, body, target: "/rede", time: new Date().toISOString() });
          mostrarAviso({ id: `pon:voltou:${olt}`, titulo: title, texto: body, nivel: "info", duracaoMs: 8000, aoClicar: abrir });
          void window.desktop?.notify({ title, body, target: "/rede", kind: "system", context: "Rede · PON", tone: "novo" });
        }
      }
    };
    // Os mesmos avisos do Telegram (Zabbix). Em rajada, um cartão só; a lista completa fica em Monitoramento > Avisos.
    const avisosDoZabbix = ({ itens = [] }: { itens?: AvisoZabbix[] } = {}) => {
      void query.invalidateQueries({ queryKey: ["zabbix-avisos"] });
      if (!avisarNaTela()) return;
      // PON que já teve aviso (OLT Cloud ou lista de PONs fora) não repete.
      const novos = itens.filter((a) => !a.pon || primeiroAviso(a.voltou ? "voltou" : "fora", chavePon(a.pon.olt, a.pon.slotPon)));
      for (const a of itens) if (a.voltou) dispensarAviso(`zabbix:${a.gatilho}`);
      for (const c of cartoesDosAvisos(novos)) {
        if (c.pon) { const chave = chavePon(c.pon.olt, c.pon.slotPon); if (!c.voltou) cartoesDaPon.set(chave, (cartoesDaPon.get(chave) ?? new Set()).add(c.id)); }
        useNotices.getState().add({ id: c.chave, title: c.titulo, body: c.texto, target: "/monitoramento?ver=avisos", time: new Date().toISOString() });
        mostrarAviso({ id: c.id, titulo: c.titulo, texto: c.texto, nivel: c.nivel, aoClicar: () => { window.location.hash = "#/monitoramento?ver=avisos"; } });
        void window.desktop?.notify({ title: c.titulo.slice(0, 120), body: c.texto, target: "/monitoramento?ver=avisos", kind: "system", context: "Rede · Zabbix", tone: c.voltou ? "novo" : c.nivel === "critico" ? "crit" : "warn" });
      }
    };
    // POP esquentando além do normal dele (Zabbix): fica na tela até alguém dispensar.
    const popQuente = (p: { pop: string; temperatura: number; normal: number; nivel: "alerta" | "critico"; desde: string }) => {
      void query.invalidateQueries({ queryKey: ["rede", "zabbix"] });
      const title = `${p.nivel === "critico" ? "Temperatura crítica" : "Temperatura alta"} no POP ${p.pop}`;
      const body = `Sensor mais quente em ${p.temperatura} °C. O normal dele neste horário é ${p.normal} °C. Confira o ar-condicionado.`;
      useNotices.getState().add({ id: `pop:${p.pop}:${p.nivel}:${p.desde}`, title, body, target: "/rede", time: new Date().toISOString() });
      mostrarAviso({ id: `pop:${p.pop}`, titulo: title, texto: body, nivel: "critico", duracaoMs: 0, aoClicar: () => { window.location.hash = "#/rede"; } });
      void window.desktop?.notify({ title, body, target: "/rede", kind: "system", context: "Rede · temperatura", tone: p.nivel === "critico" ? "crit" : "warn" });
    };
    const popNormal = (p: { pop: string; temperatura: number; pico: number; desde: string }) => {
      void query.invalidateQueries({ queryKey: ["rede", "zabbix"] });
      dispensarAviso(`pop:${p.pop}`);
      const title = `Temperatura do POP ${p.pop} voltou ao normal`, body = `Sensor mais quente em ${p.temperatura} °C. Chegou a ${p.pico} °C.`;
      useNotices.getState().add({ id: `pop:${p.pop}:normal:${p.desde}`, title, body, target: "/rede", time: new Date().toISOString() });
      void window.desktop?.notify({ title, body, target: "/rede", kind: "system", context: "Rede · temperatura", tone: "novo" });
    };
    const onDisconnect = () =>
      setStatus(navigator.onLine ? "Reconectando…" : "Sem conexão");
    const onError = (e: Error) => {
      setStatus("Falha na conexão");
      if (/auth|token|expir|autentic/i.test(e.message))
        useSession.getState().clear();
    };
    const notify = (kind: "direct" | "group") => (m: any) => {
      invalidate();
      if (Number(m.remetente_id) === Number(user.id)) return;
      const peer = kind === "group" ? m.grupo_id : m.remetente_id;
      if (!Number.isInteger(Number(peer)) || Number(peer) <= 0) return;
      const id = `${kind}:${m.id || [peer, m.criada_em || m.created_at, m.mensagem || m.ultima_mensagem].join(":")}`;
      if (seen.has(id)) return;
      seen.add(id);
      if (seen.size > 1000) seen.delete(seen.values().next().value!);
      const target = `/chat?${kind === "group" ? "grupo" : "conversa"}=${peer}`;
      const sender = String(m.remetente_nome || "").trim();
      const title =
        kind === "group"
          ? sender || m.grupo_nome || "Mensagem no grupo"
          : sender || "Nova mensagem";
      const body = messagePreview(m);
      const mentioned =
        kind === "group" &&
        Array.isArray(m.mencoes) &&
        m.mencoes.some((x: any) => Number(x?.usuario_id ?? x?.id ?? x) === Number(user.id));
      const context =
        kind === "group"
          ? `${mentioned ? "Mencionou você em " : "em "}${m.grupo_nome || "grupo"}`
          : "";
      useNotices.getState().add({
        id,
        title: kind === "group" && m.grupo_nome ? `${title} · ${m.grupo_nome}` : title,
        body,
        target,
        time: new Date().toISOString(),
      });
      // Pop-up no canto da tela, exceto quando a própria conversa já está aberta e em foco.
      if ((!isChatVisible() || location.hash !== `#${target}`) && !chatDestacadoMostra(target))
        void Promise.all([miniaturaAvatar(String(m.remetente_id), m.remetente_avatar), miniaturaImagem(m)]).then(([avatar, imagem]) =>
          window.desktop?.notify({
            title: title.slice(0, 120),
            body,
            target,
            sender: sender.slice(0, 120) || undefined,
            context: context.slice(0, 120) || undefined,
            kind,
            avatar,
            imagem,
          }),
        );
    };
    // Pedido de ligação vindo do mapa do Escritório (botão "Ligar" no cartão da pessoa): discamos pelo nosso telefone.
    // Aviso do Escritório (ex.: proposta de troca de monstrinho): notificação do sistema que leva à aba Escritório.
    const avisoEscritorio = (e: { titulo?: string; texto?: string; alvo?: string }) => {
      const titulo = String(e?.titulo ?? "").slice(0, 120);
      if (!titulo) return;
      const body = String(e?.texto ?? "").slice(0, 480);
      const target = "/escritorio";
      useNotices.getState().add({ id: `escritorio:${Date.now()}`, title: titulo, body, target, time: new Date().toISOString() });
      void window.desktop?.notify({ title: titulo, body, target, context: "Escritório", kind: "system", tone: "info" });
    };
    // Conteúdo novo no Acervo: aviso para todos (menos quem publicou), que leva à aba Acervo.
    const acervoNovo = (e: { id?: number; autorId?: number | string; autor?: string; legenda?: string; total?: number }) => {
      if (String(e?.autorId) === String(user.id)) return;
      const n = Number(e?.total) || 1;
      const titulo = n > 1 ? `Acervo: ${n} artes novas` : "Acervo: arte nova";
      const body = `${String(e?.autor ?? "O designer").slice(0, 60)} publicou${e?.legenda ? `: ${String(e.legenda).slice(0, 100)}` : " algo novo no Acervo."}`;
      useNotices.getState().add({ id: `acervo:${e?.id ?? Date.now()}`, title: titulo, body, target: "/acervo", time: new Date().toISOString() });
      void window.desktop?.notify({ title: titulo, body, target: "/acervo", context: "Acervo", kind: "system", tone: "novo" });
    };
    // Alguém pediu para avisar de novo: mesma notificação da mensagem, de novo, com som alto (sem checar se a conversa está aberta).
    const reavisoMensagem = (m: { id?: number; tipo?: string; remetente_id?: number; remetente_nome?: string; grupo_id?: number; grupo_nome?: string; preview?: string; avisado_por_id?: number; avisado_por?: string }) => {
      const grupo = m?.tipo === "grupo";
      const peer = grupo ? m.grupo_id : m.remetente_id;
      if (!Number.isInteger(Number(peer)) || Number(peer) <= 0) return;
      const sender = String(m.remetente_nome || "").trim();
      const title = (grupo ? sender || m.grupo_nome || "Mensagem no grupo" : sender || "Nova mensagem").slice(0, 120);
      // quem pediu atenção, quando não foi quem escreveu (ex.: alguém do grupo reavisou a mensagem de outra pessoa)
      const por = String(m.avisado_por || "").trim();
      const outraPessoa = por && Number(m.avisado_por_id) !== Number(m.remetente_id);
      const body = `${outraPessoa ? `${por.split(/\s+/)[0]} pediu atenção: ` : ""}${String(m.preview || "Nova mensagem")}`.slice(0, 480);
      const target = `/chat?${grupo ? "grupo" : "conversa"}=${peer}`;
      useNotices.getState().add({ id: `reaviso:${m.id}:${Date.now()}`, title, body, target, time: new Date().toISOString() });
      void tocarSomAlto();
      void window.desktop?.notify({ title, body, target, sender: sender.slice(0, 120) || undefined, context: grupo ? `em ${String(m.grupo_nome || "grupo").slice(0, 100)}` : "Lembrete da mensagem", kind: grupo ? "group" : "direct", tone: "warn" });
    };
    const ligarDoMapa = async (e: { numero?: string; nome?: string }) => {
      const numero = String(e?.numero ?? "").replace(/\D/g, "");
      if (!numero) return;
      const erro = await ligarPara(numero);
      if (erro) void window.desktop?.notify({ title: `Não foi possível ligar para ${String(e?.nome ?? "o colega").slice(0, 60)}`, body: erro.slice(0, 200), target: "/", kind: "system", context: "Escritório", tone: "warn" });
    };
    const direct = notify("direct"),
      group = notify("group");
    socket
      .on("connect", onConnect)
      .on("disconnect", onDisconnect)
      .on("connect_error", onError);
    socket
      .on("receive_direct_message", direct)
      .on("new_direct_message_notification", direct)
      .on("receive_group_message", group)
      .on("olt_incidente_novo", incidenteNovo)
      .on("olt_incidente_normalizado", incidenteNormalizado)
      .on("olt_onu_nao_autorizada", onuNaoAutorizada)
      .on("olt_evento_massa", eventoMassa)
      .on("olt_quedas_massa", quedasMassa)
      .on("olt_queda_massa_nova", quedaMassaNova)
      .on("olt_queda_massa_normalizada", quedaMassaNormalizada)
      .on("zabbix_avisos", avisosDoZabbix)
      .on("pons_fora", ponsFora)
      .on("pop_temperatura", popQuente)
      .on("pop_temperatura_normal", popNormal)
      .on("escritorio_ligar", ligarDoMapa)
      .on("escritorio_aviso", avisoEscritorio)
      .on("acervo_novo", acervoNovo)
      .on("reaviso_mensagem", reavisoMensagem);
    const events = [
      "user_status_changed",
      "direct_message_status",
      "group_message_status",
      "message_deleted",
      "message_updated",
      "user_groups_joined",
      "grupo_atualizado",
      "group_members_updated",
    ];
    events.forEach((e) => socket.on(e, invalidate));
    const online = () => {
      if (!socket.connected) socket.connect();
      invalidate();
    };
    window.addEventListener("online", online);
    window.addEventListener("offline", onDisconnect);
    window.addEventListener("focus", invalidate);
    connectSocket(token);
    return () => {
      clearTimeout(timer);
      socket
        .off("connect", onConnect)
        .off("disconnect", onDisconnect)
        .off("connect_error", onError)
        .off("receive_direct_message", direct)
        .off("new_direct_message_notification", direct)
        .off("receive_group_message", group)
        .off("olt_incidente_novo", incidenteNovo)
        .off("olt_incidente_normalizado", incidenteNormalizado)
        .off("olt_onu_nao_autorizada", onuNaoAutorizada)
        .off("olt_evento_massa", eventoMassa)
        .off("olt_quedas_massa", quedasMassa)
        .off("olt_queda_massa_nova", quedaMassaNova)
        .off("olt_queda_massa_normalizada", quedaMassaNormalizada)
        .off("zabbix_avisos", avisosDoZabbix)
        .off("pons_fora", ponsFora)
        .off("pop_temperatura", popQuente)
        .off("pop_temperatura_normal", popNormal)
        .off("escritorio_ligar", ligarDoMapa)
        .off("escritorio_aviso", avisoEscritorio)
        .off("acervo_novo", acervoNovo)
        .off("reaviso_mensagem", reavisoMensagem);
      events.forEach((e) => socket.off(e, invalidate));
      window.removeEventListener("online", online);
      window.removeEventListener("offline", onDisconnect);
      window.removeEventListener("focus", invalidate);
      disconnectSocket();
    };
  }, [user, token, query]);
  return status;
}
