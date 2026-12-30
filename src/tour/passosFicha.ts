import type { PassoTour } from "./tour";

export const TOUR_FICHA = "ficha-cliente-v1";

const PASSOS: PassoTour[] = [
  { id: "inicio", titulo: "Conheça a ficha do cliente", texto: "Tudo sobre o cliente numa janela só. Ela pode abrir sozinha durante uma ligação ou quando você buscar um cliente. Neste tutorial o cliente é inventado: nada aqui mexe em cadastro de verdade." },
  { id: "busca", alvo: "ficha-busca", titulo: "Abra qualquer cliente", texto: "Digite o número do contrato, o CPF ou CNPJ, ou o telefone com DDD. A busca não funciona por nome.", lado: "baixo" },
  { id: "quem", alvo: "ficha-quem", rolagem: "start", titulo: "Quem é o cliente", texto: "Nome, situação do contrato, plano e há quanto tempo é cliente. Se houver queda na região dele, o aviso aparece logo acima.", lado: "baixo" },
  { id: "lembrete", alvo: "ficha-lembrete", rolagem: "start", titulo: "Lembrete da equipe", texto: "Deixe um recado que todos os colegas veem ao abrir este cliente, como \"só atende depois das 18h\". O lápis muda o texto; salvar vazio tira o lembrete.", lado: "baixo" },
  { id: "enviar", alvo: "ficha-enviar", rolagem: "start", titulo: "Enviar para alguém", texto: "Escolha uma pessoa ou um setor e escreva um recado curto. O aviso que chega para o colega já abre esta ficha.", lado: "baixo" },
  { id: "wifi", alvo: "ficha-wifi", rolagem: "start", titulo: "Trocar o Wi-Fi", texto: "Troque a senha ou o nome do Wi-Fi do cliente daqui mesmo. Nada muda antes de você confirmar. O botão só aparece para quem tem a área Roteador do cliente.", lado: "baixo" },
  { id: "diagnostico", alvo: "ficha-diagnostico", rolagem: "start", titulo: "Diagnóstico em um clique", texto: "Confere sinal, quedas, faturas, chamados e roteador, e responde com uma frase e o que fazer.", lado: "baixo" },
  { id: "conexao", alvo: "ficha-conexao", rolagem: "start", titulo: "Conexão", texto: "Mostra se o cliente está online, o sinal da fibra e a última queda. Verde é bom, amarelo está no limite e vermelho é sinal fraco.", lado: "baixo" },
  { id: "segunda-via", alvo: "ficha-segunda-via", rolagem: "start", titulo: "Segunda via e PIX", texto: "Clique em PIX, Link do boleto ou Código de barras para copiar e cole na conversa com o cliente. As faturas vencidas aparecem primeiro.", lado: "baixo" },
  { id: "historico", alvo: "ficha-historico", rolagem: "start", titulo: "Histórico do contato", texto: "Ligações, recados, trocas de Wi-Fi e chamados numa lista só, com quem atendeu e quanto durou. Assim o cliente não precisa repetir a história.", lado: "baixo" },
  { id: "contatos", alvo: "ficha-contatos", rolagem: "start", titulo: "Ligar para o cliente", texto: "O botão verde liga pelo Workscape Phone. O botão ao lado copia o telefone ou o e-mail.", lado: "cima" },
  { id: "personalizar", alvo: "ficha-personalizar", titulo: "Deixe do seu jeito", texto: "Mude a cor, o fundo e o tamanho da letra, e escolha quais blocos aparecem. Fica guardado só no seu computador.", lado: "baixo" },
  { id: "fim", alvo: "ficha-tutorial", titulo: "Pronto!", texto: "Para rever este tutorial, clique neste botão a qualquer momento.", lado: "baixo" },
];

/** Durante uma ligação a ficha não tem o campo de busca: esse passo fica de fora. */
export const passosTourFicha = (comBusca: boolean) => (comBusca ? PASSOS : PASSOS.filter((p) => p.id !== "busca"));
