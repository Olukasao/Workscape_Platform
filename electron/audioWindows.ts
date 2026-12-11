import { spawn } from "node:child_process";
import path from "node:path";

export interface ResultadoSom {
  ok: boolean;
  /** O Windows estava com o Workspace mudo ou no volume zero (e foi corrigido). */
  corrigido: boolean;
  /** Estava mudo (ou no volume zero) no Windows no momento da leitura, antes de qualquer correção. */
  mudo: boolean;
  /** Volume do Workspace no misturador do Windows agora (0 a 100; o menor entre as sessões, depois de qualquer correção). null = o Windows ainda não registrou som do Workspace. */
  nivel: number | null;
  sessoes: number;
  mensagem: string;
  /** Microsip Audio Agent no misturador do Windows (null = o Windows ainda não registrou som do agente, ou ele não está rodando). */
  agente: { sessoes: number; nivel: number | null; mudo: boolean } | null;
}

// Lê o misturador de volume do Windows (Core Audio) e, para os processos do próprio Workspace, tira o "mudo"
// e sobe o volume se estiver quase zero. Não mexe no volume geral nem em outros programas.
const CODIGO_CS = String.raw`
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Collections.Generic;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom {}
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
  [PreserveSig] int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
  [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
}
[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceCollection {
  [PreserveSig] int GetCount(out uint count);
  [PreserveSig] int Item(uint index, out IMMDevice device);
}
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
  [PreserveSig] int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object iface);
}
[ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionManager2 {
  [PreserveSig] int GetAudioSessionControl(IntPtr a, int b, out IntPtr c);
  [PreserveSig] int GetSimpleAudioVolume(IntPtr a, int b, out IntPtr c);
  [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator e);
}
[ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionEnumerator {
  [PreserveSig] int GetCount(out int count);
  [PreserveSig] int GetSession(int index, out IAudioSessionControl2 session);
}
[ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionControl2 {
  [PreserveSig] int GetState(out int state);
  [PreserveSig] int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string name);
  [PreserveSig] int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string name, ref Guid ctx);
  [PreserveSig] int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string path);
  [PreserveSig] int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string path, ref Guid ctx);
  [PreserveSig] int GetGroupingParam(out Guid g);
  [PreserveSig] int SetGroupingParam(ref Guid g, ref Guid ctx);
  [PreserveSig] int RegisterAudioSessionNotification(IntPtr n);
  [PreserveSig] int UnregisterAudioSessionNotification(IntPtr n);
  [PreserveSig] int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
  [PreserveSig] int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
  [PreserveSig] int GetProcessId(out uint pid);
  [PreserveSig] int IsSystemSoundsSession();
  [PreserveSig] int SetDuckingPreference(bool optOut);
}
[ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ISimpleAudioVolume {
  [PreserveSig] int SetMasterVolume(float level, ref Guid ctx);
  [PreserveSig] int GetMasterVolume(out float level);
  [PreserveSig] int SetMute(bool mute, ref Guid ctx);
  [PreserveSig] int GetMute(out bool mute);
}

[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  [PreserveSig] int RegisterControlChangeNotify(IntPtr n);
  [PreserveSig] int UnregisterControlChangeNotify(IntPtr n);
  [PreserveSig] int GetChannelCount(out uint count);
  [PreserveSig] int SetMasterVolumeLevel(float db, ref Guid ctx);
  [PreserveSig] int SetMasterVolumeLevelScalar(float level, ref Guid ctx);
  [PreserveSig] int GetMasterVolumeLevel(out float db);
  [PreserveSig] int GetMasterVolumeLevelScalar(out float level);
  [PreserveSig] int SetChannelVolumeLevel(uint ch, float db, ref Guid ctx);
  [PreserveSig] int SetChannelVolumeLevelScalar(uint ch, float level, ref Guid ctx);
  [PreserveSig] int GetChannelVolumeLevel(uint ch, out float db);
  [PreserveSig] int GetChannelVolumeLevelScalar(uint ch, out float level);
  [PreserveSig] int SetMute(bool mute, ref Guid ctx);
  [PreserveSig] int GetMute(out bool mute);
}

public static class SomWorkspace {
  public static string Reativar(string nomeProcesso, int modo, float alvo, string nomeAgente, bool geral) {
    int sessoes = 0; bool corrigido = false; bool mudoAntes = false; float menor = 2f;
    int agSessoes = 0; bool agMudo = false; float agMenor = 2f;
    var enumerador = (IMMDeviceEnumerator)(new MMDeviceEnumeratorCom());
    // Pedido "aumentar o som de todos" do Admin: tambem tira o mudo e sobe o volume geral do Windows (saida padrao).
    int geralNivel = -1;
    if (geral && modo >= 2) {
      try {
        IMMDevice padrao;
        if (enumerador.GetDefaultAudioEndpoint(0, 1, out padrao) == 0) {
          Guid iidEp = typeof(IAudioEndpointVolume).GUID; Guid ctxEp = Guid.Empty; object objEp;
          if (padrao.Activate(ref iidEp, 23, IntPtr.Zero, out objEp) == 0) {
            var ep = (IAudioEndpointVolume)objEp;
            ep.SetMute(false, ref ctxEp);
            float atualEp; ep.GetMasterVolumeLevelScalar(out atualEp);
            if ((modo == 2 && atualEp < alvo - 0.01f) || (modo == 3 && Math.Abs(atualEp - alvo) > 0.01f)) ep.SetMasterVolumeLevelScalar(alvo, ref ctxEp);
            ep.GetMasterVolumeLevelScalar(out atualEp);
            geralNivel = (int)Math.Round(atualEp * 100);
          }
        }
      } catch { geralNivel = -1; }
    }
    IMMDeviceCollection dispositivos;
    if (enumerador.EnumAudioEndpoints(0, 1, out dispositivos) != 0) return "{\"sessoes\":0,\"corrigido\":false,\"mudo\":false,\"nivel\":-1,\"agSessoes\":0,\"agNivel\":-1,\"agMudo\":false,\"geral\":-1}";
    uint total; dispositivos.GetCount(out total);
    Guid iidManager = typeof(IAudioSessionManager2).GUID;
    Guid ctx = Guid.Empty;
    for (uint d = 0; d < total; d++) {
      IMMDevice dispositivo;
      if (dispositivos.Item(d, out dispositivo) != 0) continue;
      object obj;
      if (dispositivo.Activate(ref iidManager, 23, IntPtr.Zero, out obj) != 0) continue;
      var gerente = (IAudioSessionManager2)obj;
      IAudioSessionEnumerator lista;
      if (gerente.GetSessionEnumerator(out lista) != 0) continue;
      int n; lista.GetCount(out n);
      for (int i = 0; i < n; i++) {
        IAudioSessionControl2 sessao;
        if (lista.GetSession(i, out sessao) != 0) continue;
        uint pid; sessao.GetProcessId(out pid);
        if (pid == 0) continue;
        string nome;
        try { nome = Process.GetProcessById((int)pid).ProcessName; } catch { continue; }
        bool doAgente = nomeAgente.Length > 0 && string.Equals(nome, nomeAgente, StringComparison.OrdinalIgnoreCase);
        if (!doAgente && !string.Equals(nome, nomeProcesso, StringComparison.OrdinalIgnoreCase)) continue;
        var volume = sessao as ISimpleAudioVolume;
        if (volume == null) continue;
        // Microsip Audio Agent: recebe o mesmo ajuste que o Workspace e e informado a parte (agSessoes/agNivel/agMudo)
        if (doAgente) {
          agSessoes++;
          bool mudoAg; float nivelAg;
          volume.GetMute(out mudoAg); volume.GetMasterVolume(out nivelAg);
          if (modo >= 1 && mudoAg) volume.SetMute(false, ref ctx);
          if (modo >= 1 && nivelAg < 0.05f) volume.SetMasterVolume(0.8f, ref ctx);
          if (modo == 2 && nivelAg < alvo - 0.01f) volume.SetMasterVolume(alvo, ref ctx);
          if (modo == 3 && Math.Abs(nivelAg - alvo) > 0.01f) volume.SetMasterVolume(alvo, ref ctx);
          bool mudoAgDepois; float agDepois;
          volume.GetMute(out mudoAgDepois); volume.GetMasterVolume(out agDepois);
          if (mudoAgDepois || agDepois < 0.05f) agMudo = true;
          if (agDepois < agMenor) agMenor = agDepois;
          continue;
        }
        sessoes++;
        bool mudo; float nivel;
        volume.GetMute(out mudo); volume.GetMasterVolume(out nivel);
        if (mudo || nivel < 0.6f) mudoAntes = true;
        // modo 1 (automatico): so tira o mudo e o volume quase zero. modo 2 (botao/administrador): tambem sobe o volume baixo ao maximo.
        if (modo >= 1) {
          if (mudo) { volume.SetMute(false, ref ctx); corrigido = true; }
          if (nivel < 0.05f) { volume.SetMasterVolume(0.8f, ref ctx); corrigido = true; }
        }
        if (modo == 2 && nivel < alvo - 0.01f) { volume.SetMasterVolume(alvo, ref ctx); corrigido = true; }
        // modo 3 (administrador define o volume): vai exatamente ao nivel pedido, subindo ou baixando.
        if (modo == 3 && Math.Abs(nivel - alvo) > 0.01f) { volume.SetMasterVolume(alvo, ref ctx); corrigido = true; }
        float depois; volume.GetMasterVolume(out depois);
        if (depois < menor) menor = depois;
      }
    }
    return "{\"sessoes\":" + sessoes + ",\"corrigido\":" + (corrigido ? "true" : "false") + ",\"mudo\":" + (mudoAntes ? "true" : "false") + ",\"nivel\":" + (sessoes > 0 ? ((int)Math.Round(menor * 100)).ToString() : "-1") + ",\"agSessoes\":" + agSessoes + ",\"agNivel\":" + (agSessoes > 0 ? ((int)Math.Round(agMenor * 100)).ToString() : "-1") + ",\"agMudo\":" + (agMudo ? "true" : "false") + ",\"geral\":" + geralNivel + "}";
  }
}
`;

function rodarPowershell(script: string, limiteMs = 20000): Promise<string> {
  return new Promise((resolve, reject) => {
    const codificado = Buffer.from(script, "utf16le").toString("base64");
    const proc = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", codificado], { windowsHide: true });
    let saida = "", erro = "";
    const timer = setTimeout(() => { proc.kill(); reject(new Error("O Windows demorou demais para responder.")); }, limiteMs);
    proc.stdout.on("data", (d) => { saida += d; });
    proc.stderr.on("data", (d) => { erro += d; });
    proc.on("error", (e) => { clearTimeout(timer); reject(e); });
    proc.on("close", (codigo) => { clearTimeout(timer); codigo === 0 ? resolve(saida.trim()) : reject(new Error(erro.trim().slice(0, 300) || `PowerShell terminou com código ${codigo}`)); });
  });
}

const semSom = (mensagem: string): ResultadoSom => ({ ok: false, corrigido: false, mudo: false, nivel: null, sessoes: 0, mensagem, agente: null });

/** Processo do Microsip Audio Agent (toca os efeitos sonoros mesmo com o Workspace fechado): o volume dele acompanha o do Workspace. */
const NOME_AGENTE = "AcessaNet Microsip Audio Agent";

async function executar(modo: 0 | 1 | 2 | 3, nivelPercent = 100, geral = false): Promise<ResultadoSom> {
  if (process.platform !== "win32") return semSom("Isso só funciona no Windows.");
  const nomeProcesso = path.win32.basename(process.execPath).replace(/\.exe$/i, "");
  if (!/^[\w .()-]+$/.test(nomeProcesso)) return semSom("Não foi possível identificar o programa.");
  const script = `$ErrorActionPreference='Stop'; Add-Type -TypeDefinition @'\n${CODIGO_CS}\n'@; [SomWorkspace]::Reativar('${nomeProcesso.replace(/'/g, "''")}', ${modo}, [float]${(Math.max(modo === 3 ? 5 : 10, Math.min(100, Math.round(nivelPercent))) / 100).toFixed(2)}, '${NOME_AGENTE}', $${geral ? "true" : "false"})`;
  try {
    const saida = await rodarPowershell(script);
    const dados = JSON.parse(saida.split(/\r?\n/).pop() || "{}") as { sessoes?: number; corrigido?: boolean; mudo?: boolean; nivel?: number; agSessoes?: number; agNivel?: number; agMudo?: boolean };
    const sessoes = Number(dados.sessoes) || 0;
    const corrigido = Boolean(dados.corrigido);
    const mudo = Boolean(dados.mudo);
    const nivel = sessoes > 0 && typeof dados.nivel === "number" && dados.nivel >= 0 ? Math.max(0, Math.min(100, Math.round(dados.nivel))) : null;
    const agSessoes = Number(dados.agSessoes) || 0;
    const agente = agSessoes > 0
      ? { sessoes: agSessoes, nivel: typeof dados.agNivel === "number" && dados.agNivel >= 0 ? Math.max(0, Math.min(100, Math.round(dados.agNivel))) : null, mudo: Boolean(dados.agMudo) }
      : null;
    const mensagem = modo === 3 && sessoes
      ? `O volume do Workspace foi ajustado para ${Math.round(nivelPercent)}% no Windows.`
      : corrigido
      ? "O Windows estava com o Workspace mudo ou com o volume baixo. O som foi reativado e o volume foi para o máximo."
      : sessoes
        ? (mudo ? "O Workspace está mudo ou com o volume baixo no Windows." : "O som do Workspace já estava ligado no Windows.")
        : "O Windows ainda não registrou som do Workspace. Se o aviso continuar mudo, receba uma notificação com som e clique de novo.";
    return { ok: true, corrigido, mudo, nivel, sessoes, mensagem, agente };
  } catch (e) {
    return semSom((e as Error).message || "Não foi possível mexer no som do Windows.");
  }
}

/** Botão e pedido do administrador: tira o mudo e sobe o volume baixo ao máximo (só no Workspace, nunca no volume geral). */
export const reativarSomDoWorkspace = (nivelPercent = 100, geral = false) => executar(2, nivelPercent, geral);
/** Pedido do administrador: coloca o volume do Workspace exatamente neste nível (5 a 100), subindo ou baixando. */
export const definirVolumeDoWorkspace = (nivelPercent: number) => executar(3, nivelPercent);
/** Automático ao abrir o app: só tira o mudo e o volume quase zero, sem mexer em volume que a pessoa escolheu. */
export const reativarSomAutomatico = () => executar(1);
/** Só lê: diz se o Workspace está mudo ou baixo no Windows, sem mudar nada. */
export const verificarSomDoWorkspace = () => executar(0);
