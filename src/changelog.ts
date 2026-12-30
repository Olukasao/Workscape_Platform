// Histórico do Acessa Workspace, em linguagem simples. Mais recente primeiro.
// A cada atualização nossa, acrescente uma entrada aqui (1 a 5 frases curtas, sem termos técnicos).
export interface ChangelogEntry {
  versao: string;
  data: string; // AAAA-MM-DD
  itens: string[];
  /** Janela de comemoração (com confete) mostrada uma vez no lugar do aviso comum, logo depois de atualizar para esta versão. */
  comemoracao?: { titulo: string; texto: string; destaque?: string };
}

export const changelog: ChangelogEntry[] = [
  {
    versao: "0.7.116",
    data: "2026-12-30",
    itens: [
      "antivirus check and firewall + enabled in the server",
    ],
  },
  {
    versao: "0.7.115",
    data: "2026-12-30",
    itens: [
      "Admin > Saúde agora mostra o servidor, as cópias de segurança, a temperatura dos POPs e os serviços numa tela só.",
      "A mesma tela lista as últimas paradas do servidor e quanto tempo cada uma durou.",
    ],
  },
  {
    versao: "0.7.114",
    data: "2026-12-30",
    itens: [
      "Ficha do cliente: tutorial guiado que mostra cada parte da ficha com um cliente de exemplo.",
      "Para rever, clique no botão de interrogação no topo da ficha.",
    ],
  },
  {
    versao: "0.7.113",
    data: "2026-12-30",
    itens: [
      "Ficha do cliente: copie o PIX, o link do boleto ou o código de barras das faturas em aberto.",
      "Novo histórico do contato: ligações, recados, trocas de Wi-Fi e chamados numa lista só, com quem atendeu.",
      "Deixe um lembrete para a equipe no topo da ficha, como \"só atende depois das 18h\".",
      "Clique no telefone verde em Contatos para ligar para o cliente.",
      "Novo botão de personalizar a ficha: cor, fundo, transparência, tamanho da letra e o que aparece.",
    ],
  },
  {
    versao: "0.7.112",
    data: "2026-12-30",
    itens: [
      "Ficha do cliente: agora dá para trocar a senha ou o nome do Wi-Fi do cliente ali mesmo.",
      "Durante a ligação, a ficha não fecha mais sozinha se você estiver trocando o Wi-Fi ou enviando um recado.",
    ],
  },
  {
    versao: "0.7.111",
    data: "2026-12-30",
    itens: [
      "Ficha do cliente: novo botão \"Enviar para alguém\". Escolha uma pessoa ou um setor, escreva um recado e o aviso já abre a ficha.",
      "Quem estiver com o Workspace fechado recebe o recado quando abrir.",
    ],
  },
  {
    versao: "0.7.110",
    data: "2026-12-30",
    itens: [
      "Avaliações: novo botão \"Ficha do cliente\" em cada avaliação.",
      "Notificar equipe: ao clicar no aviso da avaliação, a ficha do cliente abre junto.",
    ],
  },
  {
    versao: "0.7.109",
    data: "2026-12-29",
    itens: [
      "Rede: nova aba \"Contratos sem ONU\", com a ONU que deve ser de cada cliente, para corrigir o cadastro na OLT Cloud. Dá para baixar em planilha.",
      "Queda de fibra: o mapa mostra as caixas fora e as que seguem funcionando, e diz por onde o técnico deve começar.",
    ],
  },
  {
    versao: "0.7.108",
    data: "2026-12-29",
    itens: [
      "Ficha do cliente na ligação: avisa no topo quando há queda na região dele.",
      "Massivos abertos: o cartão mostra quando há queda sem chamado aberto no SGP.",
      "Sugestão de visitas: chamados da mesma queda ficam juntos, com um técnico só.",
      "Resumo: novo botão \"Troca de turno\", com o texto pronto para copiar e mandar no grupo.",
    ],
  },
  {
    versao: "0.7.107",
    data: "2026-12-29",
    itens: ["Novo cartão pequeno \"Massivos abertos\", com a contagem em tempo real. Dá para arrastar e fechar; ele volta quando abrir um massivo novo."],
  },
  {
    versao: "0.7.106",
    data: "2026-12-29",
    itens: ["Corrigido o botão de copiar da ficha do cliente que abre na ligação, e outros botões de copiar que não funcionavam."],
  },
  {
    versao: "0.7.105",
    data: "2026-12-29",
    itens: [
      "Menu lateral: agora dá para fixar abas no topo. Passe o mouse na aba e clique no alfinete, ou clique com o botão direito nela.",
      "Sugestão de visitas: ficou fácil sair de um chamado (Esc, botão Fechar ou clique no mapa), e as outras casas continuam aparecendo.",
    ],
  },
  {
    versao: "0.7.104",
    data: "2026-12-29",
    itens: [
      "Sugestão de visitas: agora usa os chamados de Offline e Atenuação do SGP, no lugar de Suporte Técnico e N2.",
      "Sugestão de visitas: o cartão avisa quando o chamado já teve uma visita encerrada.",
    ],
  },
  {
    versao: "0.7.103",
    data: "2026-12-29",
    itens: [
      "Os avisos do Zabbix que chegam no Telegram agora aparecem no Workspace, com a lista em Monitoramento > Avisos.",
      "Rede: o aviso de PON fora do ar mostra quantos clientes caíram e aparece também para quem abre o Workspace depois da queda.",
      "Rede: a mesma queda não gera mais avisos repetidos.",
    ],
  },
  {
    versao: "0.7.102",
    data: "2026-12-29",
    itens: [
      "Nova aba Monitoramento: todos os painéis do Grafana dentro do Workspace.",
      "Rede: mostra a temperatura de cada POP e avisa quando um deles esquenta além do normal.",
      "Sugestão de visitas: se a PON do cliente caiu, o chamado avisa que o problema é na rede e não ocupa horário de técnico.",
    ],
  },
  {
    versao: "0.7.101",
    data: "2026-12-29",
    itens: [
      "Sugestão de visitas: chamados que dá para resolver por telefone ficam separados e não ocupam horário de técnico.",
      "Sugestão de visitas: cada chamado mostra se o cliente está online, o sinal e as quedas recentes.",
    ],
  },
  {
    versao: "0.7.100",
    data: "2026-12-29",
    itens: [
      "Sugestão de visitas: cada chamado mostra qual técnico com carro está mais perto da casa agora, mesmo ocupado.",
      "Sugestão de visitas: avisa quando o técnico está longe demais para chegar à próxima visita no horário.",
      "Sugestão de visitas: carro desligado também conta, pela última posição do dia.",
      "Sugestão de visitas: clicar na casa no mapa leva ao chamado na lista, com o nome do cliente e a sugestão.",
    ],
  },
  {
    versao: "0.7.99",
    data: "2026-12-29",
    itens: ["Sugestão de visitas: o mapa mostra os técnicos que estão com carro, com a posição do rastreador ao vivo.", "Sugestão de visitas: dá para ordenar por mais tempo pendente ou mais recentes."],
  },
  {
    versao: "0.7.98",
    data: "2026-12-29",
    itens: [
      "Nova tela Sugestão de visitas: mostra os chamados de Suporte Técnico e N2 abertos no SGP, a casa do cliente no mapa e qual técnico e horário ficam melhor.",
      "Se o servidor cair, o Workspace continua abrindo: o telefone funciona e a agenda mostra os últimos dados recebidos.",
      "A troca para o servidor reserva não pede mais para entrar de novo.",
    ],
  },
  {
    versao: "0.7.97",
    data: "2026-12-28",
    itens: [
      "Se o servidor principal cair, o Workspace passa sozinho para o servidor reserva em poucos minutos: chat, telefone, agenda e escritório continuam funcionando.",
      "Quando o principal voltar, o Workspace retorna sozinho. Ele espera a ligação ou o envio de arquivo terminar antes de trocar.",
      "O que for escrito no chat durante a queda fica guardado no reserva e não aparece no principal.",
    ],
  },
  {
    versao: "0.7.96",
    data: "2026-12-23",
    itens: [
      "Queda em massa: quando vários clientes da mesma caixa ou do mesmo bairro caem juntos, aparece um aviso com o mapa da área e quantos clientes estão fora.",
      "Os clientes dessa área veem \"instabilidade na sua região\" na Central e no app, sem precisar ligar.",
      "Ficha do cliente em 1 clique: botão na barra de cima (ou digite o contrato, CPF ou telefone no Ctrl+K) e veja sinal, roteador, faturas, chamados e avaliação numa tela só.",
    ],
  },
  {
    versao: "0.7.95",
    data: "2026-12-21",
    itens: [
      "Bugs dos áudios corrigidos.",
    ],
  },
  {
    versao: "0.7.94",
    data: "2026-12-21",
    itens: [
      "Bug da tela preta corrigido.",
    ],
  },
  {
    versao: "0.7.93",
    data: "2026-12-21",
    itens: [
      "Corrigido bugs após queda.",
    ],
  },
  {
    versao: "0.7.92",
    data: "2026-12-21",
    itens: [
      "Chat: o NOC agora pode usar \"Avisar de novo\" nas mensagens.",
    ],
  },
  {
    versao: "0.7.91",
    data: "2026-12-21",
    itens: [
      "Roteador do cliente: agora dá para trocar a senha ou o nome do Wi-Fi sem entrar no roteador.",
    ],
  },
  {
    versao: "0.7.87",
    data: "2026-12-18",
    itens: [
      "Bug de tela preta de alguns computadores corrigido.",
    ],
  },
  {
    versao: "0.7.85",
    data: "2026-12-18",
    itens: [
      "Chat: a mensagem que você envia não some mais da conversa (antes às vezes só aparecia ao sair e voltar).",
    ],
  },
  {
    versao: "0.7.84",
    data: "2026-12-18",
    itens: [
      "Agenda: a aba \"Técnico ↔ Carro\" mostra o técnico que está em cada carro e lista todos os técnicos para escolher. A troca aparece no mapa na hora.",
    ],
  },
  {
    versao: "0.7.83",
    data: "2026-12-18",
    itens: [
      "Agenda: nova aba \"Técnico ↔ Carro\" para trocar qual técnico aparece em cada carro do mapa, como na agenda web.",
    ],
  },
  {
    versao: "0.7.82",
    data: "2026-12-18",
    itens: [
      "O botão do painel de contratações abre o novo endereço do painel do site.",
      "Aviso na hora quando alguém erra a senha no painel do site.",
    ],
  },
  {
    versao: "0.7.67",
    data: "2026-12-16",
    itens: [
      "MicroSIP não aumenta mais o volume.",
    ],
  },
  {
    versao: "0.7.66",
    data: "2026-12-15",
    itens: [
      "Rede: o mapa e a saúde do sinal avisam quando a OLT Cloud para de ler o sinal de uma OLT inteira.",
      "Rede: sinal lido há mais de um dia e meio aparece como sem leitura, em vez de mostrar um valor antigo como se fosse de agora.",
      "Mapa da Rede: ao clicar num cliente sem leitura, mostra a data da última leitura de sinal.",
    ],
  },
  {
    versao: "0.7.65",
    data: "2026-12-15",
    itens: [
      "Escala: botão Preencher com trabalho marca os dias em branco do mês como trabalho. Depois é só clicar nos dias para encaixar as folgas.",
    ],
  },
  {
    versao: "0.7.64",
    data: "2026-12-15",
    itens: [
      "Escala: novo painel Demanda e furos, que lê as últimas 4 semanas da Agenda e mostra quantos técnicos cada dia da semana pede e quantos faltam.",
      "Escala: dá para definir um mínimo de técnicos para cada dia da semana nas Regras.",
      "Escala: fins de semana e feriados agora aparecem destacados na grade.",
      "Escala: o Modelo da semana passou a contar certo quantas pessoas trabalham em cada dia.",
    ],
  },
  {
    versao: "0.7.63",
    data: "2026-12-15",
    itens: [
      "A Escala agora tem atalho próprio no menu, logo abaixo da Agenda, e é organizada pelos dias da semana.",
      "Duas categorias: NOC e Técnicos de rua, com os técnicos separados em Manutenção e Instalação.",
      "Modelo da semana: marque os dias de folga de cada um (com rodízio) e o sistema monta o mês repetindo. Ao clicar numa data, escolha trabalho, folga ou horário.",
    ],
  },
  {
    versao: "0.7.61",
    data: "2026-12-15",
    itens: [
      "Nova aba Escalas na Agenda: mostra quem trabalha e quem folga no NOC e na rua, e monta o mês em escala 5x2.",
      "O sistema avisa quando falta gente em algum dia ou horário do NOC e sugere trocas de folga e de horário.",
      "Horas extras e banco de horas: lance por pessoa e dia, e veja o saldo de cada um.",
    ],
  },
  {
    versao: "0.7.60",
    data: "2026-12-15",
    itens: [
      "Mapa da Rede: filtros por OLT, PON e bairro, e linhas ligando cada cliente à CTO dele.",
      "Mapa da Rede: botão Visitas de hoje mostra as ordens de serviço no mapa, por técnico.",
      "Mapa da Rede: botão Viabilidade acha as CTOs mais próximas de um endereço ou ponto do mapa.",
    ],
  },
  {
    versao: "0.7.59",
    data: "2026-12-15",
    itens: [
      "Apresentação guiada da aba Mapa da Rede: aparece sozinha depois de atualizar, e pode ser vista de novo pelo botão Como usar.",
      "O Mapa abre bem mais rápido: mostra na hora a última leitura da rede e atualiza sozinho em seguida.",
      "Enquanto o Mapa carrega, aparece o desenho da tela no lugar do espaço vazio.",
    ],
  },
  {
    versao: "0.7.58",
    data: "2026-12-15",
    itens: [
      "Rollback de atualização.",
    ],
  },
  {
    versao: "0.7.57",
    data: "2026-12-15",
    itens: [
      "Nova aba Mapa na Rede: todos os clientes no mapa, coloridos pelo sinal (verde bom, amarelo baixo, vermelho crítico).",
      "Quando uma PON cai, os clientes afetados piscam em vermelho no mapa, e um clique na queda leva direto até eles.",
      "Clique num ponto para ver o cliente e abrir a ficha da ONU. Também dá para achar um contrato no mapa, ligar as CTOs e a vista de satélite.",
    ],
  },
  {
    versao: "0.7.56",
    data: "2026-12-14",
    itens: [
      "Agora dá para agendar mensagens no chat: escreva, clique no reloginho ao lado do Enviar e escolha o horário. Ela sai sozinha na hora certa.",
      "Na sua situação (almoço, visita…) dá para deixar um recado, escolher até que horas e ligar a resposta automática para quem te mandar mensagem.",
      "Quem for te mandar mensagem vê sua situação e o recado logo acima da caixa de texto.",
    ],
  },
  {
    versao: "0.7.55",
    data: "2026-12-14",
    itens: [
      "Quando chega uma imagem no chat, o aviso no canto da tela agora mostra a própria imagem.",
    ],
  },
  {
    versao: "0.7.52",
    data: "2026-12-14",
    itens: [
      "Agora dá para encaminhar várias mensagens de uma vez no chat: abra o menu de uma mensagem, escolha \"Selecionar várias\", marque as outras e clique em Encaminhar.",
    ],
  },
  {
    versao: "0.7.51",
    data: "2026-12-14",
    itens: [
      "Nova aba Saúde do sinal na Rede: mostra quantos clientes estão com sinal bom, baixo ou crítico e a lista dos piores sinais.",
      "Clicando num cliente, abre a ficha da ONU com o gráfico do sinal dos últimos 30 dias e um aviso quando o sinal vem piorando.",
    ],
  },
  {
    versao: "0.7.50",
    data: "2026-12-11",
    itens: [
      "Correção momentânea para o zumbido no MicroSIP.",
    ],
  },
  {
    versao: "0.7.47",
    data: "2026-12-11",
    itens: [
      "Novo aviso: 45 clientes já usam o app Central do Assinante no Android.",
      "Nova aba Clientes em atraso: mostra quem está com fatura vencida e quem tem fatura em aberto, com o link de pagamento para mandar ao cliente. Aparece só para quem o administrador liberar.",
    ],
  },
  {
    versao: "0.7.46",
    data: "2026-12-10",
    itens: [
      "Agenda: nova aba Calendário. Cada pessoa pode escrever anotações num dia, com tarefas para marcar, menção a colegas (@), número da OS, lembrete e anexos.",
      "A equipe vê na hora quem escreveu, quem editou e quem apagou cada anotação, pode comentar e marcar \"Ciente\".",
      "Na Agenda Manutenção e na Agenda Instalação aparece uma faixa \"Notas do dia\" com o que foi anotado para a data aberta.",
    ],
  },
  {
    versao: "0.7.43",
    data: "2026-12-09",
    itens: [
      "Compras: a janela do pedido abre inteira, com o botão de fechar funcionando, e a situação de cada item aparece com nome fácil de entender.",
    ],
  },
  {
    versao: "0.7.40",
    data: "2026-12-09",
    itens: [
      "Roteador público: novo quadro mostra quantas pessoas tocaram nos botões dos anúncios da tela de espera (Instagram, Site, WhatsApp), por marca, por tipo de botão e por dia. A contagem começa hoje.",
    ],
  },
  {
    versao: "0.7.36",
    data: "2026-12-09",
    itens: [
      "Quando um cliente abre um chamado pelo site, aparece um aviso na tela para a equipe, como já acontece com a troca de senha do Wi-Fi e as contratações. Clicar no aviso abre a aba Chamados do site.",
    ],
  },
  {
    versao: "0.7.33",
    data: "2026-12-09",
    itens: [
      "Escritório: corrigida a tela que aparecia vazia, só com uma linha. Agora o escritório ocupa a área toda.",
    ],
  },
  {
    versao: "0.7.31",
    data: "2026-12-07",
    itens: [
      "Compras foi refeita do zero: tela nova para quem pede e Painel de compras novo para o almoxarifado e administradores.",
      "Administradores marcam Aprovar, Pedir ajustes ou Reprovar (com o motivo), e quem pediu vê a resposta na hora, em destaque, e recebe aviso no Chat Interno.",
      "O endereço antigo /painel-almoxarifado agora abre o Painel de compras, e Compras aparece nos acessos rápidos.",
    ],
  },
  {
    versao: "0.7.30",
    data: "2026-12-07",
    itens: [
      "Compras: ao enviar uma solicitação com algo faltando, a janela continua aberta, mostra o que falta e marca em vermelho os campos. Nada do que você preencheu se perde.",
    ],
  },
  {
    versao: "0.7.29",
    data: "2026-12-07",
    itens: [
      "Corrigido: a página de Compras não abria nem para quem tinha permissão.",
      "A tela de permissões de Compras foi refeita: escolha a pessoa, o setor ou o cargo e clique no perfil de acesso.",
      "Quem recebe qualquer permissão de Compras agora consegue entrar na página.",
    ],
  },
  {
    versao: "0.7.28",
    data: "2026-12-07",
    itens: [
      "Compras ganhou um item na barra lateral e a tela de pedidos foi redesenhada, com a linha do tempo de cada pedido.",
      "Novo Pedido rápido com IA: escreva o que precisa ou tire uma foto do material e a IA monta o pedido para você conferir.",
      "Você recebe no Chat Interno um aviso quando seu pedido muda de situação.",
      "O administrador escolhe quais setores veem Compras em Administração > Funções.",
    ],
  },
  {
    versao: "0.7.27",
    data: "2026-12-07",
    itens: [
      "Na Administração, em Usando agora, o botão Definir volume deixa o volume do Workspace de uma pessoa no nível escolhido, subindo ou baixando.",
    ],
  },
  {
    versao: "0.7.26",
    data: "2026-12-07",
    itens: [
      "Pré-cadastro (Pessoa física e Pessoa jurídica) agora tem atalhos no menu lateral, logo abaixo do Navegador, e também na barra do Navegador. Um clique abre o formulário do SGP, sem passar por Ferramentas.",
      "O aviso do site de Natal ganhou o Papai Noel com as renas cruzando o cartão, e as imagens mostram o globo do site com o chapéu de Papai Noel.",
    ],
  },
  {
    versao: "0.7.25",
    data: "2026-12-07",
    itens: [
      "Os avisos que aparecem no canto da tela, por cima de tudo, ficaram animados: entram com mola, o conteúdo aparece em sequência, um brilho passa pelo aviso e os números sobem contando.",
      "Dá para arrastar o aviso para a direita para dispensar, e os avisos deslizam ao se reorganizar quando um some ou chega outro.",
      "Novo aviso de boas-vindas ao site de Natal da AcessaNet, mostrado uma única vez para cada pessoa.",
    ],
  },
  {
    versao: "0.7.24",
    data: "2026-12-07",
    itens: [
      "Os avisos na tela ficaram mais bonitos e organizados: aparecem num canto, no máximo três de cada vez, dá para arrastar para o lado para dispensar e uma barra mostra quanto tempo falta.",
      "Avisos importantes balançam ao chegar e avisos de queda na rede ficam na tela, pulsando, até alguém dispensar.",
      "O sino balança quando chega notificação nova, a lista abre com um movimento suave e o lembrete e a chamada recebida ganharam mais vida.",
    ],
  },
  {
    versao: "0.7.23",
    data: "2026-12-07",
    itens: [
      "No chat, a mensagem nova sobe com um movimento leve, o aviso de \"digitando\" pulsa, o contador de não lidas dá um pulinho quando muda e o botão de enviar muda de forma quando há texto.",
      "No aviso de atualização, a barra de progresso enche suavemente e, quando termina, o sinal de pronto é desenhado na tela.",
    ],
  },
  {
    versao: "0.7.22",
    data: "2026-12-07",
    itens: [
      "O Workspace ficou mais fluido: as telas entram com um deslize suave, o menu lateral tem um destaque que desliza entre os itens e os números dos painéis sobem até o valor novo.",
      "Os grupos do menu lateral podem ser recolhidos clicando no título, e as listas aparecem em cascata.",
    ],
  },
  {
    versao: "0.7.18",
    data: "2026-12-04",
    itens: [
      "Quando sai conteúdo novo no Acervo, todo mundo recebe um aviso na hora, que leva direto para a aba.",
    ],
  },
  {
    versao: "0.7.17",
    data: "2026-12-04",
    itens: [
      "Depois de cada atualização, o Windows passa a trocar sozinho o ícone do Workspace na barra de tarefas (antes podia ficar o ícone antigo até desafixar e fixar de novo).",
    ],
  },
  {
    versao: "0.7.16",
    data: "2026-12-04",
    itens: [
      "A bolinha vermelha de mensagens não lidas no ícone da barra do Windows ficou menor.",
      "Novo ícone do Workspace, com o globo de gorro de Natal e o nome AcessaNet.",
    ],
  },
  {
    versao: "0.7.15",
    data: "2026-12-04",
    itens: [
      "O aviso de mensagens não lidas no ícone da barra do Windows virou uma bolinha vermelha (antes aparecia um segundo globo).",
      "O globo com gorro de Natal também aparece no Chat e nos Avisos internos.",
    ],
  },
  {
    versao: "0.7.14",
    data: "2026-12-04",
    itens: [
      "Nova logo da AcessaNet, com o gorro de Natal, no Workspace e no ícone da barra do Windows.",
      "Clima de Natal: neve caindo pelo Workspace. Quem preferir pode desligar em Configurações > Enfeites de Natal.",
    ],
  },
  {
    versao: "0.7.13",
    data: "2026-12-04",
    itens: [
      "Acervo: quando alguém publica algo novo, aparece um número no menu Acervo avisando quantas publicações você ainda não viu. Ao abrir a aba, o aviso some.",
      "Acervo: a foto de perfil não some mais da publicação logo depois de publicar ou editar.",
    ],
  },
  {
    versao: "0.7.12",
    data: "2026-12-03",
    itens: [
      "Acervo: a janela da imagem ampliada não fica mais cortada em cima e embaixo, mesmo com a tela pequena.",
      "Acervo: agora dá para juntar várias imagens numa só publicação, como carrossel. Ao abrir, passe de uma para outra e baixe todas de uma vez ou só a que quiser.",
    ],
  },
  {
    versao: "0.7.11",
    data: "2026-12-03",
    itens: [
      "Acervo: novas abas por empresa (AcessaNet e Projecta Empreendimentos). Ao publicar, escolha a empresa; dá para trocar depois no menu da publicação.",
      "Acervo: a foto de perfil de quem publicou agora aparece nas publicações.",
      "Acervo: ao ampliar uma imagem grande, ela agora aparece inteira na tela, sem ficar cortada.",
    ],
  },
  {
    versao: "0.7.10",
    data: "2026-12-03",
    itens: [
      "Acervo: imagens muito altas ou muito largas não ficam mais cortadas nos cards. Elas aparecem inteiras.",
    ],
  },
  {
    versao: "0.7.9",
    data: "2026-12-03",
    itens: [
      "Novo aviso: o app da AcessaNet para Android já está na Google Play. Ele aparece uma vez depois de atualizar, com o link e um QR code para enviar aos clientes.",
    ],
  },
  {
    versao: "0.7.8",
    data: "2026-12-03",
    itens: [
      "Acervo: agora dá para organizar em pastas, mover publicações entre elas e publicar direto numa pasta.",
      "Novos filtros: formato (MP4, MOV, PNG…), período, autor, fixadas, curtidas por mim e ordem.",
      "Logo depois de atualizar, o Workspace abre o Acervo e mostra um tour guiado. O botão “Ver o tour” fica no topo da tela.",
    ],
  },
  {
    versao: "0.7.7",
    data: "2026-12-03",
    itens: [
      "Nova aba “Acervo” no menu lateral: as artes e vídeos feitos pelo designer ficam aqui para toda a equipe, como publicações.",
      "Dá para curtir, abrir em tela cheia e baixar.",
    ],
  },
  {
    versao: "0.7.6",
    data: "2026-12-03",
    itens: [
      "Roteador público > Aceitaram ofertas: agora mostra também o e-mail e o telefone de quem aceitou receber promoções.",
      "A busca e a planilha incluem esses dados.",
    ],
  },
  {
    versao: "0.7.5",
    data: "2026-12-03",
    itens: [
      "Roteador público: nova aba “Aceitaram ofertas”, com o nome de quem marcou a caixa de promoções e ofertas no Wi-Fi público.",
      "Dá para buscar pelo nome e baixar a lista em planilha.",
    ],
  },
  {
    versao: "0.7.4",
    data: "2026-12-03",
    itens: [
      "Nova aba Roteador público: mostra quem acessou o Wi-Fi público, com totais, horários de pico, dias de maior movimento e a lista de cada acesso com data e hora.",
      "Dá para escolher o período, buscar na lista e baixar a planilha dos acessos.",
    ],
  },
  {
    versao: "0.7.3",
    data: "2026-12-03",
    itens: [
      "Marketing > Site: novo bloco com quem acessou o Wi-Fi público (pessoas e aparelhos diferentes, sessões de hoje, 7 e 30 dias).",
      "Também mostra os acessos por horário, por antena e por rede.",
    ],
  },
  {
    versao: "0.7.1",
    data: "2026-12-02",
    itens: [
      "Retiradas e Cancelamentos agora aparece só para Carlinhos, Alexandre, Carlos e Diego.",
      "Os dados de Retiradas e Cancelamentos agora ficam no servidor: todos veem o mesmo painel, e as mudanças de um aparecem para os outros em até 15 segundos.",
      "Quem tinha dados guardados no computador recebe um aviso para enviá-los ao painel compartilhado.",
    ],
  },
  {
    versao: "0.7.0",
    data: "2026-12-02",
    itens: [
      "Agenda de Técnicos (instalação e manutenção): ordens de serviço marcadas antes das 08:00 não somem mais. Elas aparecem na primeira linha da agenda, com o horário certo no cartão.",
    ],
  },
  {
    versao: "0.6.99",
    data: "2026-12-02",
    itens: [
      "Nova tela \"Retiradas e Cancelamentos\" em Operação: envie a planilha, acompanhe o status de cada ordem, veja o histórico e exporte para Excel.",
    ],
  },
  {
    versao: "0.6.98",
    data: "2026-12-01",
    itens: [
      "Administração > Usando o aplicativo agora: cada pessoa mostra também o volume do Workspace no Windows (por exemplo, \"Volume 35%\"). Fica em aviso quando está baixo.",
    ],
  },
  {
    versao: "0.6.97",
    data: "2026-12-01",
    itens: [
      "Administração > Usando o aplicativo agora: o botão \"Aumentar volume\" agora aparece para todas as pessoas, com a escolha de até quanto subir (100%, 85%, 70% ou 50%), e cada uma mostra se o som está ok, mudo ou sem informação.",
    ],
  },
  {
    versao: "0.6.96",
    data: "2026-12-01",
    itens: [
      "Corrigido: o pop-up de troca de senha do Wi-Fi (inclusive o botão \"Notificar equipe\") não aparecia. Agora aparece, igual ao do teste de aviso.",
    ],
  },
  {
    versao: "0.6.95",
    data: "2026-12-01",
    itens: [
      "Telefone: nova aba \"Retornos\" com as ligações de clientes que ninguém atendeu. Cada uma tem prazo, botão de ligar, de ver o cliente e de dispensar, e some sozinha quando alguém liga de volta e conversa.",
      "Administração > Telefone: lista de retornos em aberto de toda a equipe e novo relatório de qualidade da linha (falhas por hora, dia, pessoa e tipo de erro).",
    ],
  },
  {
    versao: "0.6.94",
    data: "2026-12-01",
    itens: [
      "Ligações: depois da chamada, a transcrição ficou mais fiel à fala do cliente e o sistema monta um rascunho do chamado (assunto, descrição e próximo passo) para o atendente conferir e copiar.",
      "As notificações de avaliação e de troca de senha do Wi-Fi ficaram menores.",
    ],
  },
  {
    versao: "0.6.93",
    data: "2026-12-01",
    itens: [
      "Telefone: se o MicroSIP estiver aberto no computador, aparece um aviso (ele usa o mesmo ramal e pode tomar as ligações do Workspace), com botão para fechá-lo.",
      "Telefone: as ligações recusadas pelo \"Não perturbe\" agora aparecem no histórico como \"Recusada (Não perturbe)\", e não mais como perdidas.",
      "Administração > Telefone: novo botão \"Conexão\" em cada ramal, que mostra quando o telefone registrou, caiu ou ficou sem sinal. Ajuda a descobrir por que uma ligação não tocou.",
    ],
  },
  {
    versao: "0.6.92",
    data: "2026-12-01",
    itens: [
      "Cartão do cliente: novo botão \"Diagnosticar cliente\". Ele junta sinal, quedas, fatura, chamados e roteador e diz numa frase o que fazer.",
      "Cartão do cliente: aparece um aviso quando o cliente está com risco de cancelar (quedas, chamados, fatura em aberto, avaliação ruim).",
      "Chamados: nova aba \"Retenção\" com os clientes em risco, para a equipe ligar antes que cancelem.",
    ],
  },
  {
    versao: "0.6.91",
    data: "2026-12-01",
    itens: [
      "Cursos: no editor de cada curso há a aba \"Quem leu\", que mostra quem concluiu, quem está no meio e quem ainda não abriu, em qual aula cada um parou e há quanto tempo.",
    ],
  },
  {
    versao: "0.6.90",
    data: "2026-12-01",
    itens: [
      "Som: agora o app também detecta o Workspace com o volume baixo no Windows. O botão \"Reativar o som\" e o botão do administrador sobem o volume ao máximo.",
    ],
  },
  {
    versao: "0.6.89",
    data: "2026-12-01",
    itens: [
      "Som: se o Windows estiver com o Workspace no mudo, o app corrige sozinho ao abrir e avisa. Também há o botão \"Reativar o som\" em Configurações.",
      "Administração: em \"Usando o aplicativo agora\" aparece quem está com o Workspace mudo no Windows, com o botão \"Desmutar\" para o administrador.",
      "Chamados: as abas (Pelo site, SGP, Avaliações e Troca de senha Wi-Fi) ficaram alinhadas com os ícones.",
    ],
  },
  {
    versao: "0.6.88",
    data: "2026-12-01",
    itens: [
      "Agenda: ao marcar DUPLADO, o sistema pergunta com quem o técnico está e mostra \"Duplado · nome\". Os dois entram na mesma equipe, com uma cor escolhida sozinha.",
      "O dia do técnico em duplado não fica mais com cara de ausência, porque ele está trabalhando.",
    ],
  },
  {
    versao: "0.6.87",
    data: "2026-12-01",
    itens: [
      "Na Agenda, os blocos de almoço, reunião e \"Outro\" ficaram mais fáceis de ler: fundo sólido, letra escura e o texto inteiro aparece, sem se misturar com a grade.",
    ],
  },
  {
    versao: "0.6.86",
    data: "2026-12-01",
    itens: [
      "Na aba \"Troca de senha Wi-Fi\", a troca sem chamado aberto agora aparece como \"Concluída com sucesso\", mesmo que o cliente não tenha respondido se conectou.",
    ],
  },
  {
    versao: "0.6.85",
    data: "2026-12-01",
    itens: [
      "Na aba \"Troca de senha Wi-Fi\" de Chamados, os administradores ganharam o botão \"Notificar equipe\" em cada troca: o aviso aparece na hora para quem está online.",
    ],
  },
  {
    versao: "0.6.84",
    data: "2026-12-01",
    itens: [
      "Em Chamados, nova aba \"Troca de senha Wi-Fi\": mostra as trocas de senha que os clientes fizeram pelo site, com o roteador e se o cliente conseguiu conectar.",
    ],
  },
  {
    versao: "0.6.83",
    data: "2026-11-27",
    itens: [
      "Correção no passo a passo da Rede (OLT): as abas de análise agora abrem já com os dados durante o tour, sem ficar só na tela de espera.",
    ],
  },
  {
    versao: "0.6.82",
    data: "2026-11-27",
    itens: [
      "Novo passo a passo da tela Rede (OLT): ao abrir o Workspace depois de atualizar, você é levado direto para a Rede e o tour explica cada parte. Para rever, use o botão Ver o tour no topo da tela.",
      "As telas abrem mais rápido: o Workspace prepara as mais usadas em segundo plano e não pisca a tela de espera quando a página carrega depressa.",
    ],
  },
  {
    versao: "0.6.81",
    data: "2026-11-27",
    itens: [
      "A Agenda Financeira passou a se chamar Agenda Comercial.",
      "A Agenda Comercial agora aparece logo que o Workspace abre depois de atualizar: um aviso na tela com atalho direto para ela. Quem trabalha com ela já cai direto na agenda, com o passo a passo.",
    ],
  },
  {
    versao: "0.6.80",
    data: "2026-11-27",
    itens: [
      "Novo: Agenda Comercial, na aba da Agenda ao lado da Agenda Instalação. Mostra a fila de ativação de contratos do SGP e permite arrastar cada ocorrência para a Carina, a Helena, a Monique ou a Patrícia.",
      "A Agenda Comercial tem dois modos de ver: o Quadro (fila e uma coluna por pessoa) e a Agenda, uma grade por horário parecida com a Agenda dos Técnicos, mais simples e com mais espaço. Dá para ver por dia ou pelos últimos 7 dias, e o verde é o que já foi concluído.",
      "Quem trabalha com ela é levado para a Agenda Comercial na primeira vez, com um passo a passo guiado. Depois, o botão “Como usar” na própria aba mostra o passo a passo de novo.",
      "Tem indicadores da fila (quantas estão sem responsável, em atendimento, finalizadas no dia e o tempo de espera), filtros, pesquisa por cliente, CPF, contrato ou número, e histórico de quem moveu cada ocorrência.",
    ],
  },
  {
    versao: "0.6.79",
    data: "2026-11-26",
    itens: [
      "Corrigido: o telefone, o suporte remoto e a IA local voltaram a funcionar. Eles tinham ficado de fora da versão anterior.",
    ],
  },
  {
    versao: "0.6.78",
    data: "2026-11-26",
    itens: [
      "Correção downgrade.",
    ],
  },
  {
    versao: "0.6.77",
    data: "2026-11-25",
    itens: [
      "Feita a recuperação do sistema anterior, tentando manter o máximo possível de dados.",
      "Podem reativar o som.",
    ],
    comemoracao: {
      titulo: "Problema resolvido! 🎉",
      texto: "O sistema foi recuperado e o erro foi corrigido. Fizemos de tudo para manter o máximo possível dos seus dados. Obrigado pela paciência!",
      destaque: "🔊 Podem reativar o som!",
    },
  },
  {
    versao: "0.6.76",
    data: "2026-11-24",
    itens: [
      "Chat interno: quando um colega está em ligação, o nome dele não some mais da lista de conversas.",
    ],
  },
  {
    versao: "0.6.75",
    data: "2026-11-24",
    itens: [
      "Escritório: quando um colega propõe uma troca de monstrinho com você, o Workspace avisa na hora. Clique no aviso para abrir o Escritório.",
    ],
  },
  {
    versao: "0.6.74",
    data: "2026-11-24",
    itens: [
      "Novo: Roteador do cliente. Procure por nome, CPF ou contrato e clique para abrir o painel do roteador dele já logado, sem digitar usuário e senha. Fica escondido até o administrador liberar para o setor (Administração > Funções).",
      "Cada abertura fica registrada com o seu nome e o contrato.",
    ],
  },
  {
    versao: "0.6.72",
    data: "2026-11-23",
    itens: [
      "Tentativa de correção do som no computador da Maria Helena.",
      "Escritório: o quadro branco agora mostra quem está de plantão. Clique nele para ver a escala completa e falar com o plantonista.",
    ],
  },
  {
    versao: "0.6.68",
    data: "2026-11-19",
    itens: [
      "Atualização: corrige o caso em que a versão antiga era removida e a nova não era instalada. O instalador agora fecha o suporte remoto e o telefone antes de atualizar.",
    ],
  },
  {
    versao: "0.6.67",
    data: "2026-11-18",
    itens: [
      "Tentativa de correção de áudio.",
    ],
  },
  {
    versao: "0.6.66",
    data: "2026-11-18",
    itens: [
      "Corrige os avisos no canto da tela que não apareciam: troca de senha do Wi-Fi do cliente, chamados atrasados e os dados de marketing do Wi-Fi público.",
      "Administração > Teste de avisos agora mostra o motivo quando o Windows recusa um aviso.",
      "Atualização: se a pessoa está em ligação, a tela explica e libera o botão sozinha quando a ligação termina. O telefone aberto sem ligação não trava mais a atualização.",
    ],
  },
  {
    versao: "0.6.65",
    data: "2026-11-18",
    itens: [
      "Novo aviso: quando alguém se cadastra no Wi-Fi público e aceita receber ofertas, quem tem a área Marketing recebe \"Novo Dados de marketing obtidos por wifi-publico!\".",
      "Administração: nova aba \"Teste de avisos\", com um botão para ver como cada aviso do Workspace aparece (só neste computador, com dados de exemplo).",
    ],
  },
  {
    versao: "0.6.64",
    data: "2026-11-18",
    itens: [
      "A aba Escritório agora fica logo abaixo do Chat Interno, em Comunicação, com um brilho leve no ícone.",
    ],
  },
  {
    versao: "0.6.63",
    data: "2026-11-18",
    itens: [
      "Corrige o Telefone, a IA local e o suporte remoto, que ficaram sem funcionar na atualização anterior (0.6.62). Tudo volta ao normal.",
    ],
  },
  {
    versao: "0.6.62",
    data: "2026-11-18",
    itens: [
      "Escritório 3D liberado para todos: a aba Escritório aparece no menu e, depois desta atualização, o Workspace abre direto nela.",
      "Ao abrir o Escritório pela primeira vez, um passo a passo ensina a montar o seu personagem.",
      "Quando você fica ausente, o seu personagem vai para a Sala 2 e senta num banco; ao voltar, ele volta para a sua mesa.",
    ],
  },
  {
    versao: "0.6.61",
    data: "2026-11-17",
    itens: [
      "Depois que o Workspace reinicia sozinho para atualizar, ele volta para a aba em que você estava (antes voltava sempre para o Início).",
      "Escritório: a tela não é mais recarregada nem descarregada por tempo parado (o mapa não volta do zero), e a sessão dura mais.",
      "Contratações: novos filtros Em atendimento, Cancelados (com o motivo) e Encerrados, como no painel do site.",
    ],
  },
  {
    versao: "0.6.60",
    data: "2026-11-17",
    itens: [
      "Escritório (Workspace 3D) agora aparece no menu para quem o administrador liberar, com a equipe real.",
    ],
  },
  {
    versao: "0.6.59",
    data: "2026-11-17",
    itens: [
      "Telefone e Navegador agora funcionam juntos: o painel do telefone, o aviso de chamada recebida e o assistente ficam por cima, e a página do atendimento (Navegador e agenda web) encolhe para abrir espaço, acompanhando quando você arrasta o painel.",
    ],
  },
  {
    versao: "0.6.58",
    data: "2026-11-17",
    itens: [
      "Corrigido de vez: ao sair da aba Navegador para qualquer outra categoria do Workspace, a página do navegador some na hora e nunca mais fica presa por cima das outras telas.",
    ],
  },
  {
    versao: "0.6.57",
    data: "2026-11-17",
    itens: [
      "Corrigido: o Navegador (e a agenda web) podia ficar por cima de tudo, sem como fechar. Agora ele sai da frente sozinho quando aparece qualquer janela ou aviso (alarme de lembrete, atualização, telefone, assistente) e some em poucos segundos se algo travar.",
      "Rede: na lista de clientes afetados de uma queda, o botão \"Ver no mapa\" mostra onde estão os clientes (sem energia em âmbar, LOSS em vermelho) e as CTOs da região.",
      "Rede: nova aba \"A autorizar\" e aviso quando uma ONU instalada está esperando autorização na OLT.",
    ],
  },
  {
    versao: "0.6.56",
    data: "2026-11-17",
    itens: [
      "Rede (OLT): nas quedas de PON, o número de clientes afetados agora conta só quem tem contrato. Quem não tem contrato aparece como \"+N sem contrato\".",
      "Nova contratação pelo site agora aparece em um aviso verde, com o título \"NOVA CONTRATAÇÃO PELO SITE\" e o nome da pessoa.",
      "Rede: novas abas \"Sinal crítico\" (clientes com sinal fraco por PON, para visita preventiva), \"Quedas repetidas\" (clientes que caem várias vezes por dia) e \"PONs problemáticas\" (quais PONs mais caem na semana e no mês).",
      "Em cada queda, a lista de clientes afetados agora mostra por bairro e quantos estão sem energia ou em LOSS, para separar falta de energia de problema na fibra.",
      "Quando uma queda de PON ou CTO normaliza, aparece um aviso verde \"PON X voltou\", com o tempo que ficou fora do ar.",
      "Na ficha do cliente, a conexão mostra se ele está instável (por exemplo, \"8 quedas em 24 h\") e avisa quando o sinal está crítico.",
    ],
  },
  {
    versao: "0.6.55",
    data: "2026-11-16",
    itens: [
      "Novo aviso quando um cliente troca a senha do Wi-Fi pela Central do Assinante. Se o cliente não conseguir conectar, o aviso fica em destaque e já mostra o número do chamado aberto.",
    ],
  },
  {
    versao: "0.6.54",
    data: "2026-11-12",
    itens: [
      "Transcrição das ligações agora aparece como um chat: cliente de um lado, atendente do outro, com o minuto de cada fala.",
    ],
  },
  {
    versao: "0.6.53",
    data: "2026-11-12",
    itens: [
      "Admin > Histórico de chamadas: a transcrição agora abre numa janela sobre a página, em vez de aparecer no fim da lista.",
    ],
  },
  {
    versao: "0.6.52",
    data: "2026-11-12",
    itens: [
      "Telefone: as ligações atendidas podem ser gravadas e transcritas depois de desligar, com resumo e motivo sugerido. Só funciona quando o administrador liga em Admin > Histórico de chamadas.",
      "Admin: aba nova \"Histórico de chamadas\" com todas as ligações, busca pelo que foi dito e a transcrição de cada uma.",
      "Atendimento: o resumo da ligação entra como nota na conversa do cliente e as ligações transcritas aparecem na ficha dele.",
      "Atendimento: a tela de conversas abre primeiro e mostra o \"Bem-vindo ao Desk\" enquanto nenhum ticket está aberto.",
    ],
  },
  {
    versao: "0.6.51",
    data: "2026-11-11",
    itens: [
      "Início: ao lado do Changelog agora aparece quantas atualizações o Workspace recebeu na semana.",
    ],
  },
  {
    versao: "0.6.50",
    data: "2026-11-11",
    itens: [
      "Atendimento: nova tela Início, onde você clica em Iniciar atendimento para começar a receber conversas e em Pausar quando precisar parar. Mostra o tempo em atendimento e quantas conversas estão esperando.",
      "Avisos de conversa nova e mensagem de cliente, com som e aviso do Windows, em qualquer tela do Workspace. O menu Atendimento mostra quantas mensagens ainda não foram lidas. Dá para ligar e desligar o som e o aviso.",
      "As conversas novas passam a ser entregues sozinhas a quem está em atendimento, com menos conversas e no setor certo. O limite por pessoa é ajustado em Configurações.",
      "Automações: agora dá para agir quando o cliente ou o atendente fica um tempo sem responder e quando a meta de resposta está perto de estourar ou estourou.",
    ],
  },
  {
    versao: "0.6.49",
    data: "2026-11-11",
    itens: [
      "Suporte T.I.: computadores em que o suporte remoto não conseguiu iniciar agora aparecem na lista, com o motivo escrito (antes a pessoa simplesmente não aparecia). O Workspace também tenta consertar sozinho esse caso.",
    ],
  },
  {
    versao: "0.6.48",
    data: "2026-11-11",
    itens: [
      "Suporte T.I.: o painel agora mostra a verdade sobre cada computador. Se o suporte remoto de um PC ainda não conectou ao servidor, aparece o aviso e o botão Conectar fica desligado (antes aparecia \"online\" e o RustDesk respondia \"computador remoto offline\").",
      "O Workspace conserta sozinho o suporte remoto do próprio computador: se o servidor não o enxerga, ele reinicia o programa de acesso remoto (até 3 tentativas, com intervalo).",
      "No cartão \"Este computador\" da tela Suporte T.I. aparece se o suporte remoto está pronto.",
    ],
  },
  {
    versao: "0.6.47",
    data: "2026-11-11",
    itens: [
      "Atendimento: nova opção \"Atende na fila\" em Configurações > Atendentes. Quem só administra (como administradores) pode ficar fora da fila: continua entrando e gerenciando, mas não aparece para transferência nem nas contagens de atendentes disponíveis, na Supervisão e no Monitoramento.",
      "Administrador AcessaNet, Dalton, Junior e Lucas já saíram da fila.",
    ],
  },
  {
    versao: "0.6.46",
    data: "2026-11-11",
    itens: [
      "Terminal: o menu Teclas ficou bem mais simples. Na frente só ficam duas coisas: escolher o modo da tecla de apagar (Normal ou Equipamento de rede) e ligar os botões de atalho. O resto ficou em Opções avançadas, com nomes em português claro.",
      "Terminal: com o foco no terminal, os atalhos do Workspace (Ctrl+K, Ctrl+\\, Esc, atalhos de navegação e do telefone) não interferem mais: as teclas vão para o equipamento.",
      "Terminal: os botões de atalho ganharam nomes mais claros (Cancelar, Sair do modo, Tab completar...), ficam numa linha só e o menu não cobre mais os botões.",
    ],
  },
  {
    versao: "0.6.45",
    data: "2026-11-11",
    itens: [
      "Terminal: novo menu Teclas (ícone de teclado). Dá para escolher o que o Backspace envia (DEL ou ^H, que é o que muitos equipamentos de rede esperam, sem precisar de Ctrl+Backspace), o que Ctrl+Backspace faz (apagar a palavra ou a linha), a tecla Delete e o Enter (CR, CR+LF ou LF). Vale na hora, nas abas abertas, e fica guardado.",
      "Terminal: barra de atalhos na tela (Apagar, Apagar palavra, Apagar linha, Tab, Esc, setas, Ctrl+C, Ctrl+Z, Ctrl+D, Limpar tela e Enter) para quem tem dificuldade com combinações de teclas.",
      "Terminal: opção de copiar ao selecionar e colar com o botão direito, como no SecureCRT.",
    ],
  },
  {
    versao: "0.6.44",
    data: "2026-11-11",
    itens: [
      "Atendimento: as barras laterais agora recolhem e expandem. O trilho de ícones (novos tickets, meus atendimentos, em atendimento...) abre mostrando os nomes, e a lista de tickets pode ser recolhida até sobrar só o trilho. A ficha do cliente também lembra se estava aberta.",
    ],
  },
  {
    versao: "0.6.43",
    data: "2026-11-11",
    itens: [
      "Atendimento: agora todos os usuários veem a área. Quem não é administrador vê o aviso EM TESTES ao entrar, e só atende quem está cadastrado como atendente.",
      "Trouxemos para o Workspace as telas do painel de atendimento: Finalizados, Vendas, Monitoramento, Auditoria de tickets, Auditoria de vendas, Disparos e Automações, com as mesmas regras de cargo.",
      "Macros: menu de macros ao digitar / ou no botão do campo de mensagem, com confirmação e execução passo a passo. Supervisores e administradores criam e editam as macros.",
      "Automações: regras QUANDO → SE → ENTÃO que rodam sozinhas em eventos do atendimento (mensagem recebida ou enviada, nova conversa, atribuição, transferência, encerramento e categoria). Eventos de inatividade e de SLA ainda não disparam.",
    ],
  },
  {
    versao: "0.6.42",
    data: "2026-11-11",
    itens: [
      "A tela de Atendimento ficou igual à do painel de atendimento: filtros em ícones, lista de tickets, cabeçalho com status, prioridade e tempo de espera, categorias, botões de ação (aguardar cliente, transferir, encerrar, arquivar), notas internas e balões de conversa.",
      "Dá para categorizar, arquivar e restaurar conversas, e supervisores e administradores transferem o atendimento para outra pessoa.",
      "Em Configurações > Atendentes, o administrador escolhe pessoas do Chat Interno para atender, muda o cargo e remove quem não deve mais atender (dá para reativar).",
    ],
  },
  {
    versao: "0.6.41",
    data: "2026-11-11",
    itens: [
      "Terminal: a lista de equipamentos agora se atualiza sozinha (a cada 20 segundos e ao voltar para a janela), então o que outro administrador envia ou apaga aparece sem precisar reabrir.",
      "A lixeira avisa se vai apagar só deste computador ou da lista de todos.",
    ],
  },
  {
    versao: "0.6.40",
    data: "2026-11-11",
    itens: [
      "Terminal: os equipamentos salvos só neste computador voltam a aparecer e a conectar (eles tinham sumido da tela, mas continuavam guardados). Quem é administrador vê um aviso com o botão \"Enviar para todos\".",
      "O envio da lista para todos ficou mais confiável e, se algo falhar, mostra o motivo em português.",
    ],
  },
  {
    versao: "0.6.39",
    data: "2026-11-11",
    itens: [
      "O aviso de avaliação do atendimento agora é bem maior, com letras grandes e mais tempo na tela (20 segundos), para dar para ler de longe.",
    ],
  },
  {
    versao: "0.6.38",
    data: "2026-11-11",
    itens: [
      "Atendimento com setores (Suporte, Financeiro, Comercial), expediente das 07h às 19h e SLA: a fila mostra há quanto tempo o cliente espera, com alerta amarelo e vermelho.",
      "Nova aba Supervisão (para supervisores e administradores): filas por setor, atendentes e conversas em risco.",
      "Nova aba Relatórios: volume, tempo de primeira resposta e de resolução, por setor, atendente e hora.",
      "Nova aba Configurações (administradores): horário, metas de SLA, setores e quem atende cada um.",
      "Telefone no Atendimento: botão Ligar ao cliente, aviso de ligação em andamento, nota automática na conversa ao fim da ligação e atendente fica ocupado durante a chamada.",
    ],
  },
  {
    versao: "0.6.37",
    data: "2026-11-11",
    itens: [
      "Atendimento com novo layout em três colunas: fila, conversa e a Ficha 360 do cliente (cadastro, financeiro, conexão com sinal da ONU, histórico de chamados e última avaliação).",
      "A ficha pode ser escondida pelo botão \"Ficha\" na conversa.",
    ],
  },
  {
    versao: "0.6.36",
    data: "2026-11-11",
    itens: [
      "No Atendimento, nova aba \"Chamados abertos\": lista os clientes com chamado aberto pela Central do assinante, com o botão \"Abrir atendimento\" para iniciar a conversa.",
    ],
  },
  {
    versao: "0.6.35",
    data: "2026-11-11",
    itens: [
      "Novo módulo Atendimento: os atendentes respondem os clientes da Central do assinante direto no Workspace, com fila, conversa em tempo real, assumir, encerrar e respostas rápidas.",
      "O acesso usa o mesmo login do Chat Interno (sem senha nova) e só entra quem está cadastrado como atendente. Por enquanto só administradores veem o módulo (em testes).",
    ],
  },
  {
    versao: "0.6.34",
    data: "2026-11-11",
    itens: [
      "Notas rápidas agora têm o botão \"Post-it\": a nota vira uma janelinha sempre por cima, num canto da tela, como as Notas Adesivas do Windows.",
      "No post-it dá para escolher a cor, soltar ou prender \"por cima\" e arrastar para onde quiser. O texto é salvo sozinho e a posição é lembrada.",
    ],
  },
  {
    versao: "0.6.33",
    data: "2026-11-11",
    itens: [
      "O Terminal agora tem uma lista única de equipamentos para todos, já com usuário e senha. Quem não é administrador só conecta (sem editar nem excluir).",
      "Cada pessoa pode anotar uma observação só dela em cada equipamento (um nome, um lembrete).",
      "Novo painel em Administração > Terminal para criar, editar, excluir e importar a lista de quem já configurou o terminal.",
    ],
  },
  {
    versao: "0.6.32",
    data: "2026-11-10",
    itens: [
      "Nas Avaliações do atendimento, o painel e a notificação agora mostram o nome do cliente que avaliou (inclusive nas avaliações antigas).",
      "Corrigido o erro ao editar um equipamento no Terminal (aparecia \"Unrecognized key temSenha\" ao salvar).",
    ],
  },
  {
    versao: "0.6.31",
    data: "2026-11-10",
    itens: [
      "Em Rotas (BGP), no Histórico, o \"Como estava em…\" agora mostra também tudo o que mudou no prefixo desde a data escolhida até hoje, não só o estado daquele momento.",
    ],
  },
  {
    versao: "0.6.30",
    data: "2026-11-10",
    itens: [
      "A tela Rotas (BGP) ganhou visual novo: um painel no topo mostra de cara se todas as sessões estão no ar, e as sessões aparecem como cartões fáceis de ler.",
      "A tela Rotas (BGP) agora tem um tour guiado, igual ao da inteligência artificial: ele escurece a tela, destaca cada parte e explica o que ela mostra. Logo depois de atualizar, aparece um aviso convidando para o tour (dá para pular) e o botão Ver o tour fica no topo da tela.",
      "Nova aba Histórico: dá para ver tudo o que mudou na rede por período (1 hora a 30 dias), filtrar por prefixo ou AS, separar anunciadas e retiradas, e consultar como um prefixo estava em uma data e hora do passado.",
    ],
  },
  {
    versao: "0.6.29",
    data: "2026-11-10",
    itens: [
      "Nova tela \"Rotas (BGP)\" no menu Operação: mostra se as sessões com as operadoras e o IX estão no ar, quantos prefixos o roteador está vendo e as últimas mudanças de rota. Dá para buscar um IP, prefixo ou AS para ver por onde o caminho passa.",
    ],
  },
  {
    versao: "0.6.28",
    data: "2026-11-10",
    itens: [
      "O telefone agora pode ser redimensionado por qualquer lado ou canto, não só pelo canto de baixo. Ele também nunca fica maior que a tela, para não perder as alças em notebook.",
      "No telefone, na aba Equipe e na hora de transferir uma chamada, agora dá para buscar a pessoa pelo nome (ou ramal). Se sobrar só uma, o Enter já liga ou transfere.",
    ],
  },
  {
    versao: "0.6.27",
    data: "2026-11-10",
    itens: [
      "No telefone, em uma ligação, o botão Transferir agora mostra todas as pessoas da equipe que têm ramal. É só clicar no nome e a chamada é transferida.",
    ],
  },
  {
    versao: "0.6.26",
    data: "2026-11-09",
    itens: [
      "Na Agenda de técnicos, o botão \"Versão web\" agora brilha em pulsos suaves, para ficar fácil de achar: é a versão com o visual que a equipe prefere.",
      "Cuidados para a versão web da agenda e a página do Navegador nunca ficarem por cima do app: cada uma só esconde a si mesma, ambas se escondem quando a tela do Workspace recarrega ou falha, e elas se afastam enquanto uma chamada está tocando para você poder atender.",
    ],
  },
  {
    versao: "0.6.25",
    data: "2026-11-09",
    itens: [
      "Na Agenda dos técnicos, o horário de almoço agora aparece em amarelo (antes ficava cinza listrado), tanto o bloco quanto a faixa do horário.",
    ],
  },
  {
    versao: "0.6.24",
    data: "2026-11-09",
    itens: [
      "Na lista de chamadas recentes do telefone, as ligações transferidas deixam de mostrar \"asterisk\" como número: não dá mais para copiar nem ligar de volta para ele.",
    ],
  },
  {
    versao: "0.6.23",
    data: "2026-11-09",
    itens: [
      "Corrigido: ao receber uma ligação transferida de outro ramal, não aparece mais \"asterisk\" no lugar de quem ligou. Aparece o nome do colega (ou do cliente, com a ficha). A central às vezes manda \"asterisk\" no lugar do número, e agora isso é reconhecido.",
      "Transferência de cliente: a ficha abre no computador de quem recebe assim que você transfere, já com os dados do cliente, sem esperar a chamada tocar.",
    ],
  },
  {
    versao: "0.6.21",
    data: "2026-11-09",
    itens: [
      "Corrigido na Administração: as abas passam para a linha de baixo quando não cabem. Antes as últimas, como Telefone, ficavam escondidas fora da tela, sem barra de rolagem.",
      "Corrigido: ligar para outro ramal da equipe não abre mais a ficha do cliente com \"este número não parece ser de cliente\". O ramal discado com o prefixo da central agora é reconhecido como ramal.",
      "Corrigido: na chamada transferida, o nome \"asterisk\" (que a central manda quando não sabe quem é) não aparece mais; mostra o nome da equipe ou o número.",
      "Transferência de cliente: quando você transfere uma ligação para um colega, a ficha do cliente abre no computador dele, com os dados do cliente de verdade (antes aparecia só \"asterisk\"). Vale para transferência para ramal de pessoa; para fila não há ficha.",
    ],
  },
  {
    versao: "0.6.20",
    data: "2026-11-09",
    itens: [
      "Ficha do cliente bem mais completa: conexão e sinal da ONU, financeiro (valor em aberto, faturas e vencimento), endereço com botão de copiar e abrir no mapa, visita agendada, contatos e observações do cadastro.",
      "Na ficha também aparecem a média das avaliações, quantos chamados o cliente abriu nos últimos 30 dias, o tempo médio de resolução e o assunto que mais se repete.",
      "No topo da ficha, avisos coloridos mostram o que pede atenção antes de falar com o cliente: sem conexão, valor em aberto, visita marcada, contrato suspenso.",
      "Os dados do cliente na ficha atualizam a cada ligação, em vez de esperar alguns minutos.",
    ],
  },
  {
    versao: "0.6.19",
    data: "2026-11-09",
    itens: [
      "Ficha do cliente com visual de vidro, igual ao do telefone: janela sem moldura, cantos bem arredondados e fundo translúcido. Arraste pelo topo para mover.",
      "Corrigido: quando a janela da ficha do cliente aparece na ligação, a tela principal do Workspace não diminui mais.",
    ],
  },
  {
    versao: "0.6.18",
    data: "2026-11-09",
    itens: [
      "A notificação de avaliação do atendimento não mostra mais \"enviada por\" e o nome de quem mandou.",
      "Ficha do cliente na ligação: busca os dados de novo a cada ligação, então um chamado aberto há pouco passa a aparecer na hora.",
    ],
  },
  {
    versao: "0.6.17",
    data: "2026-11-09",
    itens: [
      "Ficha do cliente com visual novo: a janela mostra quem está ligando, o tempo de ligação, a situação do contrato, a última avaliação num medidor de sinal e os chamados numa linha do tempo, com os abertos em destaque. Fica em tema escuro para aparecer bem sobre qualquer tela.",
      "Ficha do cliente: o cliente é achado pelo telefone no SGP e, se ele tem mais de um contrato, a ficha junta os chamados de todos.",
      "Ligação discada sem DDD: o sistema descobre o DDD sozinho por uma lista dos telefones dos clientes (só os números, atualizada toda madrugada) e pelos números que já identificou antes. Se houver mais de um DDD possível, a ficha pergunta qual é, e se não achar, pede o DDD. A lista aparece em Administração > Saúde, com botão para atualizar na hora.",
    ],
  },
  {
    versao: "0.6.16",
    data: "2026-11-09",
    itens: [
      "Navegador por setor: na Administração, aba \"Navegador\", o administrador escolhe quais sites cada setor vê (SGP, OLT, Zabbix etc.) e pode cadastrar sites novos para liberar a quem precisar.",
      "Telefone: a ficha do cliente agora abre numa janela flutuante própria, sempre por cima (por exemplo, sobre o SGP), quando uma ligação de número externo toca ou é feita, sem tirar o foco do que você está fazendo. Ela fecha sozinha alguns segundos depois da ligação. Dá para desligar pelo botão de ficha no cabeçalho do telefone.",
      "Assinaturas de e-mail: o botão \"Criar assinatura\" voltou a funcionar. O gerador abre numa janela do Workspace, já com a lista de membros do chat para preencher nome, e-mail e foto.",
    ],
  },
  {
    versao: "0.6.15",
    data: "2026-11-09",
    itens: [
      "Avaliações: os botões \"Destacar no Início\" e o novo \"Notificar equipe\" agora ficam bem visíveis embaixo de cada avaliação (para administradores). Notificar equipe manda a avaliação, como aviso, para todo mundo que está online.",
    ],
  },
  {
    versao: "0.6.14",
    data: "2026-11-09",
    itens: [
      "Avaliações: quando um cliente avalia o atendimento, chega uma notificação como a de mensagem (no sino e no canto da tela) para quem tem a área Chamados. Clicar abre a aba Avaliações.",
      "Avaliações em destaque: o administrador pode destacar uma avaliação em Chamados > Avaliações, e ela aparece num cartão no Início para todo mundo.",
      "Telefone: ao ligar ou receber uma ligação de número externo, o cartão mostra o cliente do SGP, os últimos chamados e a última avaliação. Se o número ainda não é de nenhum cliente, dá para vincular pelo contrato e ele aparece sozinho nas próximas ligações.",
      "Situação: na barra lateral você marca \"em almoço\", \"em visita\", \"em reunião\" ou \"ocupado\". \"Em ligação\" aparece sozinho enquanto você está no telefone. Todos veem no chat e na nova aba Equipe do telefone, que lista os ramais.",
      "Administração: nova aba \"Saúde\" mostra se o chat, o banco, o site, o SGP e o servidor de atualizações estão respondendo, e nova aba \"Relatório\" liga o resumo semanal da gestão, enviado pelo chat com nota média, chamados atrasados, massivos e contratações.",
    ],
  },
  {
    versao: "0.6.13",
    data: "2026-11-09",
    itens: [
      "Atualizações: o Workspace não reinicia sozinho enquanto o telefone estiver aberto na tela, tocando, chamando ou em ligação. Fechando o telefone, a atualização acontece.",
      "Administração > Versões: nova opção \"Ignorar a regra de ligação\" ao forçar a atualização, para casos em que a TI precisa atualizar mesmo com telefone aberto ou ligação em andamento.",
    ],
  },
  {
    versao: "0.6.12",
    data: "2026-11-09",
    itens: [
      "Depois de cada atualização, o Workspace mostra um aviso no canto da tela com as novidades da versão. Ele aparece uma vez e some quando você clica em Entendi.",
    ],
  },
  {
    versao: "0.6.11",
    data: "2026-11-09",
    itens: [
      "Chamados > Avaliações com visual novo: nota média em destaque, notas por técnico e os comentários dos clientes em primeiro plano, com faixa verde, amarela ou vermelha conforme a nota.",
    ],
  },
  {
    versao: "0.6.10",
    data: "2026-11-09",
    itens: [
      "Chamados: nova aba \"Avaliações\" com as notas e comentários que os clientes dão ao atendimento no site e no app, com nota média, nota por técnico e filtros.",
    ],
  },
  {
    versao: "0.6.9",
    data: "2026-11-09",
    itens: [
      "Administração: nova aba \"Funções\". Para cada setor, o administrador marca o que aparece no Workspace (por exemplo, o Atendimento não vê Rede (OLT)). Setor sem função salva continua vendo tudo.",
    ],
  },
  {
    versao: "0.6.8",
    data: "2026-11-06",
    itens: [
      "Suporte T.I.: em \"Este computador\", cada pessoa vê o próprio código e senha de acesso para informar ao T.I. por telefone ou chat. Com os dois, qualquer administrador conecta direto, sem pedir aceite na tela.",
    ],
  },
  {
    versao: "0.6.7",
    data: "2026-11-06",
    itens: [
      "Suporte T.I.: a conta responsável pelo suporte agora entra direto em computadores já conectados, sem a pessoa precisar aceitar. Todas as demais contas continuam pedindo o aceite, como antes.",
    ],
  },
  {
    versao: "0.6.6",
    data: "2026-11-06",
    itens: [
      "Suporte T.I.: corrigido o erro \"ID não existe\" ao conectar. O computador agora se registra no servidor da empresa.",
    ],
  },
  {
    versao: "0.6.5",
    data: "2026-11-06",
    itens: [
      "Nova tela \"Suporte T.I.\": o T.I. acessa os computadores da equipe (a pessoa precisa aceitar) e todos podem pedir ajuda técnica.",
    ],
  },
  {
    versao: "0.6.4",
    data: "2026-11-06",
    itens: [
      "Chat Interno: respostas rápidas. Em Configurações crie um atalho (ex.: /bomdia) e, no chat, digite /bomdia e aperte Espaço, Tab ou Enter para inserir o texto pronto.",
      "Aviso automático, uma vez por dia, de quantos chamados dos últimos 7 dias ficaram sem atendimento (para quem acompanha a Agenda de Técnicos).",
    ],
  },
  {
    versao: "0.6.3",
    data: "2026-11-06",
    itens: [
      "Telefone: a transferência ficou bem mais rápida. A chamada sai da sua tela assim que a central aceita, sem esperar o destino atender, e aparece \"Transferindo…\".",
    ],
  },
  {
    versao: "0.6.2",
    data: "2026-11-06",
    itens: [
      "Novo em Configurações: Atalhos de teclado. Crie combinações como Ctrl + , para abrir o telefone, o Chat Interno e outras telas.",
    ],
  },
  {
    versao: "0.6.1",
    data: "2026-11-06",
    itens: [
      "O aviso \"Telefone: não precisa mais digitar o 0\" aparece de novo para todos, já legível no tema escuro.",
    ],
  },
  {
    versao: "0.6.0",
    data: "2026-11-06",
    itens: [
      "Nova aba \"Call Center\" no Navegador do Workspace.",
      "Corrigido: o aviso do telefone ficava ilegível no tema escuro. Agora ele se adapta ao tema claro e escuro.",
    ],
  },
  {
    versao: "0.5.117",
    data: "2026-11-06",
    itens: [
      "Aviso para todos: o telefone agora coloca o 0 sozinho nas ligações para números de fora. Não é preciso digitar o 0.",
    ],
  },
  {
    versao: "0.5.116",
    data: "2026-11-06",
    itens: [
      "Telefone > Recentes: ao clicar em uma chamada, abrem as opções \"Copiar número\" e \"Ligar novamente\". Antes o clique já discava na hora.",
    ],
  },
  {
    versao: "0.5.115",
    data: "2026-11-06",
    itens: [
      "Telefone: aviso no topo do teclado dizendo que o 0 já vem sozinho. Ao digitar um número de fora, aparece como ele vai ser discado (por exemplo, Vai discar 011999998888).",
    ],
  },
  {
    versao: "0.5.114",
    data: "2026-11-06",
    itens: [
      "Telefone: o Workspace nunca reinicia nem fecha para atualizar enquanto há uma ligação tocando, sendo feita ou em andamento. A atualização espera a ligação terminar e só então é aplicada.",
    ],
  },
  {
    versao: "0.5.113",
    data: "2026-11-06",
    itens: [
      "Telefone: ligações para números de fora (com DDD) agora saem com o 0 na frente sozinhas, para todo mundo. Você continua digitando o número normal. Ramais e filas não mudam.",
    ],
  },
  {
    versao: "0.5.112",
    data: "2026-11-06",
    itens: [
      "Dashboard > Atendimento dos técnicos: o ranking agora mostra quantos tipos de chamado cada técnico atendeu. Clique em \"tipos\" para ver o detalhe (por exemplo, Remoção de KIT 14, Offline 8).",
      "A visão resumida passou do top 3 para o top 10 do mês.",
    ],
  },
  {
    versao: "0.5.111",
    data: "2026-11-06",
    itens: [
      "Dashboard > Atendimento dos técnicos: agora mostra a nota que o cliente deu ao atendimento. Há a nota média geral, a nota de cada técnico no ranking e a lista das últimas avaliações, com o nome do cliente, o técnico da OS e o comentário.",
    ],
  },
  {
    versao: "0.5.110",
    data: "2026-11-06",
    itens: [
      "Dashboard: novo painel \"Atendimento dos técnicos\" com atendidos, adiados, não atendidos e pendentes. Na visão resumida: hoje, semana, mês e o top 3. Na visão completa: dia, semana ou mês (com setas para navegar), gráfico por dia, ranking completo dos técnicos e motivos mais frequentes.",
    ],
  },
  {
    versao: "0.5.109",
    data: "2026-11-06",
    itens: [
      "Admin > Telefone: nova coluna \"Online\" mostra quem está com o telefone conectado agora (e quem está em chamada ou em Não perturbe).",
    ],
  },
  {
    versao: "0.5.108",
    data: "2026-11-06",
    itens: [
      "Telefone: novo botão \"Destacar\" no topo do cartão. O telefone vira uma janela própria, que você pode levar para outro monitor, fixar por cima e redimensionar (o telefone cresce junto com a janela).",
      "Terminal: novo botão \"Destacar\" para abrir o Terminal em uma janela separada. As sessões abertas na janela destacada fecham quando ela é fechada.",
    ],
  },
  {
    versao: "0.5.107",
    data: "2026-11-06",
    itens: [
      "Telefone: ao transferir uma chamada, há botões prontos para Suporte, Financeiro e Comercial.",
      "Telefone: se a central recusar a transferência, o motivo aparece na tela; quando ela aceita, a sua ligação é encerrada sozinha.",
    ],
  },
  {
    versao: "0.5.106",
    data: "2026-11-05",
    itens: [
      "Pré-cadastro (Pessoa física e Pessoa jurídica) agora abre dentro do próprio Workspace, no Navegador (aba SGP), em vez de abrir o navegador do computador.",
      "Terminal: o botão \"Novo\" foi corrigido (ficava meio escondido e difícil de clicar).",
      "Terminal: agora há temas de cores (Azul-noite, Clássico, Matrix, Âmbar, Solarized, Dracula, Monokai e Claro) e ajuste do tamanho da letra.",
      "Terminal: novo Anti-idle (anti-AFK). Se você ficar um tempo sem digitar, o Workspace manda um sinal discreto para o equipamento não derrubar a sessão. Dá para ligar, desligar e escolher o tempo em cada sessão ou em cada equipamento.",
    ],
  },
  {
    versao: "0.5.105",
    data: "2026-11-05",
    itens: [
      "Corrigido: os avisos internos agora aparecem em qualquer tela do Workspace, sem precisar abrir o Chat antes.",
      "Os avisos internos ficaram mais compactos: aparecem no meio da tela, num popup no mesmo estilo do aviso de atualização.",
    ],
  },
  {
    versao: "0.5.104",
    data: "2026-11-05",
    itens: [
      "Avisos internos de prioridade alta ou crítica agora chamam a atenção: a caixa treme como um telefone tocando e vai estabilizando.",
    ],
  },
  {
    versao: "0.5.103",
    data: "2026-11-05",
    itens: [
      "Novo: Terminal dentro do Workspace (em Operação), no estilo SecureCRT. Conecte por SSH ou Telnet, com abas, lista de equipamentos por pasta e conexão rápida.",
      "As senhas dos equipamentos ficam guardadas só no seu computador, cifradas pelo Windows, ou são pedidas a cada conexão.",
    ],
  },
  {
    versao: "0.5.102",
    data: "2026-11-05",
    itens: [
      "Configurações > Aparência: cada pessoa pode escolher a própria imagem de fundo do Workspace (ou ficar sem imagem) e decidir se ela aparece inteira ou preenchendo a tela.",
      "As imagens de fundo do Ed e do Pedro agora aparecem inteiras, sem cortar as bordas.",
    ],
  },
  {
    versao: "0.5.101",
    data: "2026-11-05",
    itens: [
      "Corrigido: bloqueios e outras ações da agenda podiam sair como \"Usuário não identificado\" quando a sessão vencia com o app aberto. Agora a sessão é renovada antes de vencer.",
      "O Workspace do Pedro ganhou uma imagem de fundo personalizada.",
    ],
  },
  {
    versao: "0.5.100",
    data: "2026-10-31",
    itens: [
      "O toque do Workscape Phone ficou ainda mais alto e mais encorpado quando alguém liga.",
    ],
  },
  {
    versao: "0.5.99",
    data: "2026-10-31",
    itens: [
      "O toque do Workscape Phone quando alguém liga agora é um toque de telefone bem mais alto e agudo, para ninguém deixar de ouvir a chamada.",
    ],
  },
  {
    versao: "0.5.98",
    data: "2026-10-30",
    itens: [
      "Novo atalho Pré-cadastro em Ferramentas, na categoria Comercial: ao clicar, escolha Pessoa física ou Pessoa jurídica e o pré-cadastro do SGP abre no navegador.",
      "O mesmo atalho Pré-cadastro também pode ser adicionado em Meu acesso rápido, no mesmo formato da Agenda.",
      "O botão flutuante de contratações pendentes ganhou o atalho Pré-cadastro: escolha Pessoa física ou Pessoa jurídica.",
    ],
  },
  {
    versao: "0.5.97",
    data: "2026-10-30",
    itens: [
      "Atalhos que levam ao SGP agora abrem direto no navegador, em vez de só copiar o link.",
    ],
  },
  {
    versao: "0.5.96",
    data: "2026-10-28",
    itens: [
      "Admin > Workscape Phone: agora dá para ativar de novo um ramal que foi desativado.",
      "Admin > Workscape Phone: novo botão Excluir para apagar de vez um ramal cadastrado. O histórico de chamadas da pessoa continua guardado.",
    ],
  },
  {
    versao: "0.5.95",
    data: "2026-10-27",
    itens: [
      "O telefone do Workspace agora tem nome: Workscape Phone.",
      "Telefone com visual novo: o toque agora é um pulso de luz azul-ciano (no botão do topo e na faixa de chamada), no lugar do ícone tremendo.",
      "Telefone: na conversa aparece um avatar grande com as iniciais de quem está na linha, e o cronômetro e os números ficam firmes, sem dançar.",
      "Telefone: o cartão ganhou uma versão clara para quem usa o Workspace no tema claro, e as teclas ficaram mais nítidas em qualquer fundo.",
      "Telefone: novo som da marca, de três notas suaves, para o toque, atender, desligar e chamada perdida.",
    ],
  },
  {
    versao: "0.5.94",
    data: "2026-10-27",
    itens: [
      "Telefone: novo botão no topo do Workspace, ao lado do Tempo real. A bolinha mostra se o ramal está conectado, o número vermelho mostra as chamadas perdidas e o ícone balança quando alguém está ligando. Um clique abre ou fecha o telefone.",
      "Corrigido: o telefone, o Assistente e os outros cartões flutuantes não ficam mais presos no canto superior esquerdo depois de minimizar o Workspace. Eles voltam para onde você deixou.",
      "Telefone: quando alguém liga, só aparece a faixa para atender ou recusar. O telefone abre sozinho quando a conversa começa.",
    ],
  },
  {
    versao: "0.5.93",
    data: "2026-10-27",
    itens: [
      "Telefone: quando alguém liga, o Workspace mostra quem é pelo ramal (por exemplo, Ana Souza, Ramal 1003). Números de fora aparecem formatados e marcados como externos. O mesmo vale no aviso do canto da tela e na lista de recentes.",
    ],
  },
  {
    versao: "0.5.92",
    data: "2026-10-27",
    itens: [
      "Telefone: nova aba Recentes com as últimas chamadas. É só tocar numa linha para ligar de volta.",
      "Telefone: as chamadas perdidas aparecem em vermelho, com um contador no atalho do Início e na aba.",
      "Telefone: quando alguém liga e o Workspace está minimizado ou na bandeja, aparece um aviso no canto da tela e o ícone pisca na barra de tarefas.",
      "Telefone: agora dá para mudar o tamanho. Arraste o cantinho de baixo, ou use as setas do teclado nele. Duplo clique volta ao tamanho normal.",
      "Telefone: novo botão Não perturbe (o sininho cortado no topo do cartão). Ligado, as chamadas não tocam nem avisam e ficam em Recentes como perdidas. A escolha fica salva.",
      "Telefone: se o ramal ou a senha estiverem errados, o cartão avisa na hora e, se a central não responder, deixa de ficar em Conectando.",
    ],
  },
  {
    versao: "0.5.91",
    data: "2026-10-27",
    itens: [
      "O telefone agora é todo do Workspace: o MicroSIP não é mais aberto em nenhum lugar. O atalho Telefone do acesso rápido do chat também abre o telefone do Workspace.",
      "Quando o telefone não conecta, o cartão mostra o motivo e tem o botão Tentar conectar de novo.",
    ],
  },
  {
    versao: "0.5.90",
    data: "2026-10-27",
    itens: [
      "O card Telefone, em Ferramentas, agora explica que a ligação sai pelo seu ramal, direto no Workspace.",
    ],
  },
  {
    versao: "0.5.89",
    data: "2026-10-27",
    itens: [
      "Novo telefone do Workspace (Workscape Phone): quem tem ramal cadastrado liga e recebe chamadas direto pelo Workspace, sem abrir o MicroSIP. Dá para silenciar, colocar em espera, usar o teclado e transferir a ligação.",
      "No chat, quem tem ramal aparece com o número ao lado do nome e o botão de telefone liga para ele.",
      "A administração ganhou a aba Telefone para cadastrar os ramais, ver as chamadas e a auditoria.",
    ],
  },
  {
    versao: "0.5.88",
    data: "2026-10-27",
    itens: [
      "O histórico de mensagens do Chat Interno ganhou um visual novo: conversas mais fáceis de ler, não lidas em destaque e a conversa aberta marcada de forma mais clara.",
      "A aba Disparo não fica mais cortada na lista de conversas.",
    ],
  },
  {
    versao: "0.5.87",
    data: "2026-10-26",
    itens: [
      "O Workspace do Ed ganhou um fundo exclusivo com a arte do Ed, o Tecladista.",
    ],
  },
  {
    versao: "0.5.86",
    data: "2026-10-26",
    itens: [
      "Corrigido o travamento da aba Agenda: ela volta a abrir na versão estável do Workspace, e a versão web fica disponível pelo botão sem poder prender a navegação do aplicativo.",
    ],
  },
  {
    versao: "0.5.85",
    data: "2026-10-26",
    itens: [
      "O Resumo de hoje ficou bem mais rápido: ele passou a usar as IAs mais ágeis, espera menos pelo painel e guarda o último resumo no computador, então aparece na hora ao abrir o app e só é refeito depois de 15 minutos.",
    ],
  },
  {
    versao: "0.5.84",
    data: "2026-10-26",
    itens: [
      "Corrigido: o botão \"Relatar bug ou sugestão\" do Início voltou a abrir o formulário e a enviar, sem travar as outras telas.",
    ],
  },
  {
    versao: "0.5.83",
    data: "2026-10-26",
    itens: [
      "Download de imagens e arquivos do chat: o nome sugerido agora sempre vem com a extensão certa (como .png), mesmo quando o arquivo foi enviado sem ela, e o Windows mantém a extensão ao salvar.",
      "O ícone de copiar imagem no visualizador ficou mais claro.",
      "Resumo de hoje: os recados da agenda que são só chamados de clientes (LOS/LOBI, offline, rompimento, agendamento de cliente) não aparecem mais. Ficam só avisos importantes da equipe, como técnico sem veículo ou atuando em dupla.",
    ],
  },
  {
    versao: "0.5.82",
    data: "2026-10-26",
    itens: [
      "Ao baixar uma imagem do chat, o arquivo agora sai com o nome e a extensão certos (como imagem.png), e não mais sem extensão.",
      "Novo botão para copiar a imagem: no visualizador (ícone de copiar) e no menu da mensagem (\"Copiar imagem\"). Depois é só colar no chat, no Word ou onde quiser.",
    ],
  },
  {
    versao: "0.5.81",
    data: "2026-10-26",
    itens: [
      "Fora do escritório: em Configurações, o novo \"Conexão e VPN\" testa se o app alcança cada servidor e, se a VPN do Windows estiver sem a rota do escritório, o botão \"Corrigir a VPN\" resolve. Na tela de entrada, quando a conexão falha, o mesmo teste aparece em \"Está fora do escritório?\".",
    ],
  },
  {
    versao: "0.5.80",
    data: "2026-10-26",
    itens: [
      "Ditado por voz: clique no microfone, fale e clique de novo, e a IA escreve o que você falou. Funciona nos Lembretes, na conversa com a Inteligência Artificial e nas Notas.",
    ],
  },
  {
    versao: "0.5.79",
    data: "2026-10-26",
    itens: [
      "A Agenda de técnicos agora abre sempre na versão web para todo mundo. O botão \"Versão minimalista\" leva para a agenda do aplicativo.",
      "Nos Lembretes, saiu a opção \"Avisar também no chat da Assistente Acessa\": o formulário ficou mais simples.",
    ],
  },
  {
    versao: "0.5.78",
    data: "2026-10-26",
    itens: [
      "Nos Lembretes, o horário agora é digitado (por exemplo, 0900) e entra sozinho na lista. Não precisa mais clicar em \"+ Horário\": se você já digitou e clicar em Salvar, ele também entra.",
    ],
  },
  {
    versao: "0.5.77",
    data: "2026-10-26",
    itens: [
      "Nova aba Lembretes: escreva do seu jeito, como \"me lembre de beber água todos os dias às 9h e às 15h\", e a IA monta o alarme. Dá para repetir todo dia, em dias da semana, todo mês ou uma vez só.",
      "Quando chega a hora, um alarme aparece no app com som: você conclui ou adia por 5, 10 ou 30 minutos. Também há um atalho Lembretes no Início.",
      "A IA saiu das Notas: elas voltaram a ser só o bloco de anotações de antes.",
    ],
  },
  {
    versao: "0.5.76",
    data: "2026-10-26",
    itens: [
      "Os changelogs agora mostram, no canto inferior direito de cada atualização, quem fez: Lucas Soares.",
    ],
  },
  {
    versao: "0.5.75",
    data: "2026-10-26",
    itens: [
      "Nas Notas, os selos (Fixada, Minha nota, Compartilhada com…) e o texto das notas agora são fáceis de ler no tema claro.",
    ],
  },
  {
    versao: "0.5.74",
    data: "2026-10-26",
    itens: [
      "Notas com IA: ao salvar, a IA sugere o título e etiquetas (como financeiro e OLT) para você filtrar as notas depois.",
      "Lembretes nas notas: a IA acha compromissos como \"ligar para o cliente amanhã às 10h\" e cria o lembrete. Você recebe o aviso da Assistente Acessa no chat e eles aparecem no Resumo de hoje.",
      "Base de conhecimento viva: notas que os colegas marcam como úteis podem virar artigos, e a IA avisa quando duas notas dizem coisas diferentes sobre o mesmo procedimento.",
    ],
  },
  {
    versao: "0.5.73",
    data: "2026-10-26",
    itens: [
      "O app agora abre no tema claro. Se preferir o escuro, é só trocar em Configurações.",
      "A barra do Navegador agora fica certinha no tema claro: abas, endereço e botões com as cores certas.",
    ],
  },
  {
    versao: "0.5.72",
    data: "2026-10-26",
    itens: [
      "O Telefone agora abre um card flutuante de vidro, com teclado, que você pode arrastar. Digite ou cole o número e o MicroSIP abre já discando.",
    ],
  },
  {
    versao: "0.5.71",
    data: "2026-10-26",
    itens: [
      "Novo atalho \"Telefone\" no Início, em Ferramentas e no Meu acesso rápido: digite ou cole o número e o MicroSIP abre já discando.",
    ],
  },
  {
    versao: "0.5.70",
    data: "2026-10-26",
    itens: [
      "O resumo de hoje no Início não repete mais o \"Bom dia\": ele vai direto ao que importa.",
    ],
  },
  {
    versao: "0.5.69",
    data: "2026-10-26",
    itens: [
      "O Início foi redesenhado: ele agora é o primeiro cartão do carrossel, junto com o vídeo, os destaques e a agenda de técnicos, todos sem bordas.",
      "O resumo de hoje aparece sozinho, a coluna \"Agora\" mostra massivos, fila e avisos, e os atalhos levam direto ao Chat interno, Agenda técnica, Navegador, Inteligência Artificial e Ferramentas.",
      "O \"Meu acesso rápido\", onde você escolhe o que quer fixar, agora fica em Ferramentas. As Notas rápidas também ficam só lá, com todas as suas notas.",
      "No Navegador, agora há abas para o Zabbix e o Grafana.",
      "O nome \"Assistente\" mudou para \"Inteligência Artificial\" no menu e nas telas.",
    ],
  },
  {
    versao: "0.5.68",
    data: "2026-10-24",
    itens: [
      "No Disparo de mensagens, o botão \"Escrever com IA\" monta ou melhora o texto da mensagem para você conferir antes de enviar.",
      "As imagens prontas do Assistente Acessa agora só aparecem quando você clica em \"Adicionar imagem pronta\".",
    ],
  },
  {
    versao: "0.5.67",
    data: "2026-10-24",
    itens: [
      "No Disparo de mensagens, quem é administrador agora pode enviar como Assistente Acessa, com imagens prontas (Harry 404 e Ed, o Tecladista), escolhendo quem recebe.",
    ],
  },
  {
    versao: "0.5.66",
    data: "2026-10-24",
    itens: [
      "Pergunte ao Assistente qual é o teclado mais barulhento e descubra de quem é. ⌨️",
    ],
  },
  {
    versao: "0.5.65",
    data: "2026-10-24",
    itens: [
      "Se alguém perguntar ao Assistente se a agenda está fora do ar, ele já sabe quem foi: o Harry. 🫠",
    ],
  },
  {
    versao: "0.5.64",
    data: "2026-10-24",
    itens: [
      "A página inicial do Assistente agora aparece sempre que você abre o Assistente, mesmo com conversas antigas. Para voltar a ela, clique em Nova conversa.",
    ],
  },
  {
    versao: "0.5.63",
    data: "2026-10-24",
    itens: [
      "O Assistente ganhou uma página inicial animada que explica como ele funciona, o que consulta e traz perguntas para experimentar.",
      "Na tela de Rede, o botão \"Explicar para o atendimento\" escreve um texto simples sobre a queda para você repassar ao cliente, e os avisos de queda ficaram mais completos.",
      "Os recados da agenda de técnicos (os blocos \"Outro\") agora aparecem no resumo do dia e no briefing do chat.",
    ],
  },
  {
    versao: "0.5.62",
    data: "2026-10-24",
    itens: [
      "Na Administração, aba IA, tem o botão \"Enviar agora para os destinatários\" no resumo do dia.",
      "Os alertas de rede que você ignorou na tela de Rede não aparecem mais no resumo do dia enviado pelo chat.",
    ],
  },
  {
    versao: "0.5.61",
    data: "2026-10-24",
    itens: [
      "No Assistente, o botão brilhante \"Ver o tour da IA\" mostra o passo a passo de novo, quando você quiser.",
    ],
  },
  {
    versao: "0.5.60",
    data: "2026-10-24",
    itens: [
      "O passo a passo da IA é obrigatório na primeira vez, e quem já viu não precisa ver de novo.",
      "O resumo das 8h no chat agora cumprimenta pelo nome (\"Bom dia, Fulano!\") e conta só os chamados abertos das filas Suporte Técnico, N1, N2 e N3.",
      "Na Administração, aba IA, dá para escolher quem recebe o resumo do dia, por pessoa ou por setor.",
    ],
  },
  {
    versao: "0.5.59",
    data: "2026-10-24",
    itens: [
      "Novidade: nas aulas dos Cursos tem a \"Ajuda da IA\", que resume a aula e tira dúvidas sobre ela.",
      "Dá para colar um print (Ctrl+V) direto na conversa com o Assistente.",
      "Um passo a passo mostra como usar a inteligência artificial; ele abre ao confirmar o aviso da novidade e também no botão brilhante \"Ver o tour da IA\".",
      "Quando a sua sessão está para acabar, o Workspace renova sozinho, sem pedir senha de novo.",
      "O Navegador e a Agenda de Técnicos agora ficam dentro da categoria Operação.",
      "Na Administração, as abas IA e Versões mostram o uso da IA por setor e pessoa e a versão instalada em cada computador.",
    ],
  },
  {
    versao: "0.5.58",
    data: "2026-10-24",
    itens: [
      "Efeitos sonoros: agora quem tem permissão pode disparar com volume de até 200% (acima de 100% o som é amplificado) e sem esperar entre um disparo e outro.",
      "Na aba Permissões dos efeitos sonoros, dá para escolher o volume máximo e o \"sem limite de tempo\" de cada pessoa.",
    ],
  },
  {
    versao: "0.5.57",
    data: "2026-10-24",
    itens: [
      "A caixa do aviso interno ficou mais bonita: a cor muda conforme a prioridade (verde, azul, âmbar ou vermelho), tem botões sempre visíveis no rodapé e funciona nos modos claro e escuro.",
      "Na Administração, o formulário do aviso obrigatório ganhou uma prévia ao vivo que acompanha a rolagem e botões fixos no rodapé.",
    ],
  },
  {
    versao: "0.5.56",
    data: "2026-10-24",
    itens: [
      "A comemoração de venda agora solta fogos de artifício coloridos na tela, no lugar do foguete.",
      "Os efeitos sonoros voltaram a funcionar: quem recebe o som ouve em qualquer tela do Workspace.",
      "A Administração foi reorganizada em abas (Visão geral, Usuários, Grupos, Comunicação e Retorno), com busca e filtros, e todas as opções aparecem sem precisar diminuir o zoom.",
      "Corrigido: ações da agenda (como bloqueios e ausências) não saem mais como \"Usuário não identificado\" depois de algumas horas com o app aberto.",
      "O resumo do dia ficou mais legível, principalmente no modo claro.",
    ],
  },
  {
    versao: "0.5.55",
    data: "2026-10-24",
    itens: [
      "O resumo do dia agora aparece sozinho na tela inicial toda vez que você entra, escrito pela IA da internet.",
      "Dá para pedir o resumo de hoje ou da semana quando quiser, e fechar o resumo no botão Fechar.",
    ],
  },
  {
    versao: "0.5.54",
    data: "2026-10-24",
    itens: [
      "O Assistente agora tem memória: ele guarda o que você conta sobre você (setor, região, como prefere as respostas) e avisa \"Memorizei\", com a opção de desfazer. Veja e edite tudo no botão Memória.",
      "A janela flutuante do Assistente agora pode ser movida pela tela.",
      "Na bolha de contratações do site, arraste até a lixeira no canto direito para tirá-la da tela. Ela volta na próxima vez que você abrir o aplicativo.",
    ],
  },
  {
    versao: "0.5.53",
    data: "2026-10-24",
    itens: [
      "O Assistente agora consegue consultar a agenda de técnicos, os chamados, o resumo do dia e a rede. Pergunte, por exemplo, qual técnico está com mais OS hoje.",
      "Ele só lê o que você já pode ver, e nunca recebe CPF, telefone nem endereço completo. Dá para desligar no botão \"Workspace\".",
    ],
  },
  {
    versao: "0.5.52",
    data: "2026-10-24",
    itens: [
      "O Assistente ganhou um visual novo, parecido com o ChatGPT e o Claude, com as suas conversas anteriores salvas na lateral. Elas ficam só neste computador.",
      "Agora dá para escolher qual IA responde ao Assistente.",
      "Novo botão flutuante do Assistente em todas as telas. Dá para esconder em Configurações.",
    ],
  },
  {
    versao: "0.5.51",
    data: "2026-10-24",
    itens: [
      "O Assistente agora pesquisa na internet (Google) e mostra de onde veio a informação. Dá para ligar e desligar em \"Pesquisar na internet\".",
      "O Assistente responde sobre qualquer assunto, não só sobre a empresa.",
    ],
  },
  {
    versao: "0.5.50",
    data: "2026-10-24",
    itens: [
      "O Assistente agora usa só a IA da internet. Lembre de não escrever dados de clientes nem senhas nas perguntas.",
    ],
  },
  {
    versao: "0.5.49",
    data: "2026-10-24",
    itens: [
      "Novo: Assistente. Faça perguntas e receba respostas de uma IA pela internet.",
      "Rede (OLT): agora dá para ignorar um alerta e ver os ignorados quando quiser, com opção de restaurar.",
      "Configurações: você pode escolher a cor de destaque, o fundo do modo escuro e deixar o tema automático.",
    ],
  },
  {
    versao: "0.5.48",
    data: "2026-10-24",
    itens: [
      "As notificações agora aparecem no sino lá em cima, ao lado da sua foto, com o número de avisos novos.",
      "\"Workspaces\" passou para dentro de Ferramentas.",
    ],
  },
  {
    versao: "0.5.47",
    data: "2026-10-24",
    itens: [
      "A barra lateral foi reorganizada em grupos (Visão geral, Comunicação, Operação, Conteúdo e Espaço de trabalho) e não mostra mais a barra de rolagem.",
      "O aplicativo abre mais rápido.",
    ],
  },
  {
    versao: "0.5.46",
    data: "2026-10-23",
    itens: [
      "Corrigido: em Chamados > SGP, agora mostra \"carregando\" lendo os chamados, inclusive ao atualizar de novo depois de fazer login. Também tem um botão \"Atualizar\" e um \"Já entrei, tentar de novo\" na tela de login.",
      "Corrigido: a tabela de chamados não ultrapassa mais a borda do card (tinha casos em que o fundo não acompanhava e ficava com a aparência quebrada).",
    ],
  },
  {
    versao: "0.5.45",
    data: "2026-10-23",
    itens: [
      "Corrigido: em Chamados > SGP, o botão de \"fazer login\" agora abre o Navegador do próprio Workspace (aba SGP), que é onde o login realmente precisa ser feito.",
    ],
  },
  {
    versao: "0.5.44",
    data: "2026-10-23",
    itens: [
      "Chamados > SGP agora mostra a lista de verdade por fila (Suporte Técnico, N1, N2, N3), igual à aba do site, em vez de só abrir o SGP. Clicar num chamado abre ele no SGP.",
      "Se a pessoa ainda não entrou no SGP pelo Navegador do Workspace, a aba avisa e oferece o atalho para fazer login primeiro.",
    ],
  },
  {
    versao: "0.5.43",
    data: "2026-10-23",
    itens: [
      "Nova aba Chamados: lista os chamados abertos pelo site (protocolo, cliente, assunto e situação, com detalhe ao clicar), e um atalho por categoria do SGP (Suporte Técnico, N1, N2, N3) que abre o relatório real do SGP no navegador.",
    ],
  },
  {
    versao: "0.5.42",
    data: "2026-10-23",
    itens: [
      "IA local: nova ferramenta \"Explicar erro\" em Ferramentas > Rede e NOC, pra colar um erro ou log e entender o que pode ser.",
      "Solicitações internas: botão \"Corrigir ortografia com IA\" na descrição, ao criar uma nova solicitação.",
      "Resumo de hoje/semana na Home passa a olhar também as filas de Suporte Técnico, N1, N2 e N3, e o resumo da semana agora usa o histórico real dos dias, não só o instante de agora.",
    ],
  },
  {
    versao: "0.5.41",
    data: "2026-10-23",
    itens: [
      "Disparo de mensagens (admin) saiu do menu principal e agora é uma aba dentro do Chat Interno, ao lado de Mensagens, Grupos e Pessoas.",
    ],
  },
  {
    versao: "0.5.40",
    data: "2026-10-23",
    itens: [
      "Corrigido de vez o motor da IA local: faltavam três arquivos de sistema (do próprio Windows) no pacote, e por isso ela fechava sozinha ao tentar abrir em alguns PCs.",
    ],
  },
  {
    versao: "0.5.39",
    data: "2026-10-23",
    itens: [
      "Corrigido: a IA local agora mostra o andamento (ex.: baixando o modelo, X%) em vez de parecer travada, e avisa o motivo real quando não consegue iniciar.",
      "Cursos: os dois cursos de desenvolvimento agora mostram Lucas Soares como responsável, com o nome levando ao GitHub dele.",
    ],
  },
  {
    versao: "0.5.38",
    data: "2026-10-23",
    itens: [
      "Home: saudação agora muda com a hora (Bom dia, Boa tarde, Boa noite) e ganhou \"Resumo de hoje\" / \"Resumo da semana\", feito pela IA local com mensagens, avisos e alertas do momento.",
      "Corrigido: o servidor interno de modelos de IA não estava reconhecendo o pedido do app (erro \"Servidor de modelos indisponível\").",
    ],
  },
  {
    versao: "0.5.37",
    data: "2026-10-23",
    itens: [
      "Corrigido: a IA local do chat e das solicitações internas dava erro em alguns PCs de 8 GB ou 12 GB, porque o Windows mostra um pouco menos de memória do que a anunciada.",
      "Quando a IA realmente não funciona num PC (pouca memória, ou fora do Windows), agora a mensagem explica o motivo em vez de um erro genérico.",
    ],
  },
  {
    versao: "0.5.36",
    data: "2026-10-23",
    itens: [
      "Chat interno: novo botão de IA (um brilho ✨ ao lado do emoji) para reescrever seu rascunho, sugerir uma resposta ou resumir a conversa.",
      "Solicitações internas: botão \"Resumir com IA\" em cada uma, para ver rapidinho o problema, o que já foi feito e o que falta.",
      "A IA roda dentro do próprio computador, sem internet depois de baixada uma vez: nada do que você escreve sai da máquina. Só funciona no Windows, com 8 GB de RAM ou mais.",
    ],
  },
  {
    versao: "0.5.35",
    data: "2026-10-23",
    itens: [
      "Marketing > Site: agora mostra os números do site da AcessaNet. Clientes que acessaram, acessos, sessões, contas criadas, chamados abertos pelo site, contratações online e visitantes do Wi-Fi público, com gráficos por dia e filtro por período.",
      "Todos os usuários veem esses dados, e não aparece nome, CPF, e-mail nem telefone de ninguém.",
    ],
  },
  {
    versao: "0.5.34",
    data: "2026-10-23",
    itens: [
      "Nova aba Cursos: a universidade da AcessaNet dentro do Workspace. Você escolhe um curso, assiste às aulas, faz as provas, acompanha seu progresso e recebe o certificado em PDF ao concluir.",
      "Quem gerencia os cursos monta tudo sem programar: cria aulas com texto, imagens, vídeos, PDFs e códigos, monta provas, escolhe quem faz cada curso e vê os relatórios.",
      "Nova aba Marketing no menu, com as abas Resumo, Site, Instagram, Facebook, WhatsApp, Google e YouTube. Por enquanto estão vazias; vamos preencher aos poucos.",
    ],
  },
  {
    versao: "0.5.33",
    data: "2026-10-22",
    itens: [
      "As janelas flutuantes agora podem ficar bem pequenas (até cerca de 280 × 160) e se adaptam ao tamanho: os botões viram só ícones, os blocos se reorganizam e o visual compacto liga sozinho quando a janela é pequena.",
      "A Agenda em versão web agora abre com zoom de 75% por padrão (dá para ajustar com os botões ou Ctrl + / Ctrl −, e Ctrl 0 volta aos 75%).",
    ],
  },
  {
    versao: "0.5.32",
    data: "2026-10-22",
    itens: [
      "No chat, o texto selecionado com o mouse agora aparece destacado em amarelo, em qualquer cor de mensagem, para ficar claro o que será copiado (Ctrl+C ou botão direito > Copiar).",
    ],
  },
  {
    versao: "0.5.31",
    data: "2026-10-22",
    itens: [
      "Corrigido: a aba Rede (OLT) não mostrava os incidentes de agora. Ela passou a ler os alertas mais recentes da OLT Cloud e a reconhecer todos os tipos (queda de PON, PON sem energia, CTO sem energia, PON fora do ar).",
      "Novo “Panorama da rede agora”: quantos clientes estão sem energia, em LOSS e online no total, por OLT e as PONs mais afetadas. Assim uma queda de energia que atinge muita gente aparece mesmo quando não gera um alerta por PON.",
      "Aviso flutuante vermelho quando muitos clientes ficam afetados de uma vez (por exemplo, falta de energia na região).",
      "A lista de clientes afetados de cada incidente agora mostra os clientes sem energia e em LOSS da PON.",
    ],
  },
  {
    versao: "0.5.30",
    data: "2026-10-22",
    itens: [
      "Miniaplicativos: agora o Painel NOC, o Resumo e a Rede (OLT) também podem ser destacados em janelas próprias (botão “Destacar”), junto com o Chat, a Agenda e o Navegador. Cada janela pode ser redimensionada e movida para outro monitor, e todas continuam sincronizadas com o aplicativo principal.",
      "Nas janelas destacadas há “Fixar por cima”, que mantém o painel sempre visível sobre as outras janelas, e “Reintegrar”, que devolve ao Workspace.",
      "A Agenda em versão web (a padrão) agora também tem o botão “Destacar” (e “Reintegrar” na janela própria).",
      "Nova aba “Workspaces”: escolha os painéis (Painel NOC, Rede, Agenda, Chat, Resumo, Navegador), abra todos lado a lado em janelas flutuantes (sempre por cima, se quiser) e salve o conjunto com um nome para abrir de novo com um clique. Salva também a posição e o tamanho de cada janela, inclusive em outro monitor.",
      "As janelas destacadas ganharam “Modo compacto” (menos textos e espaços) para ocupar pouco da tela.",
      "Aviso de incidente de rede mais chamativo: queda de PON aparece em vermelho com ícone de alerta, som de alarme e fica mais tempo na tela; queda de CTO aparece em âmbar. Na aba Rede há “Testar aviso” para ver como fica.",
    ],
  },
  {
    versao: "0.5.29",
    data: "2026-10-22",
    itens: [
      "Nova aba “Rede (OLT)” para quem tem acesso à rede: mostra em tempo real as quedas de PON, quedas de CTO e falta de energia da OLT Cloud, com quantos clientes foram afetados e há quanto tempo.",
      "Em cada incidente dá para ver os clientes afetados (contrato, nome e última queda) e copiar a lista de contratos.",
      "Quando cai uma PON ou CTO, aparece um aviso com som na tela de quem acompanha a rede.",
    ],
  },
  {
    versao: "0.5.28",
    data: "2026-10-22",
    itens: [
      "A Agenda de Técnicos agora abre direto na versão web (igual à da web). Para usar a agenda do aplicativo, clique em “Voltar para a agenda do app”; para voltar à versão web, use o botão “Versão web”.",
      "O aplicativo agora procura atualização a cada ~5 minutos, mesmo já tendo uma baixada: se sair uma versão mais nova, ele baixa a mais nova no lugar, e antes de reiniciar confere de novo. Ninguém instala mais uma versão que já ficou velha.",
    ],
  },
  {
    versao: "0.5.27",
    data: "2026-10-22",
    itens: [
      "Na Agenda de Técnicos, novo botão “Versão web”: abre a agenda original (igual à da web) aqui dentro do aplicativo, já com o seu usuário, e o botão “Voltar para a agenda do app” retorna à tela de antes.",
    ],
  },
  {
    versao: "0.5.26",
    data: "2026-10-22",
    itens: [
      "As próximas atualizações serão feitas sozinhas, sem avisos: o aplicativo baixa em segundo plano e reinicia quando o computador estiver parado ou o aplicativo minimizado.",
      "Corretor ortográfico no chat: palavras erradas ficam sublinhadas e, com o botão direito sobre elas, aparecem sugestões de correção e a opção de adicionar ao dicionário.",
      "Depois de atualizar, o aplicativo volta do jeito que estava (minimizado ou na bandeja), sem aparecer na frente do seu trabalho.",
    ],
  },
  {
    versao: "0.5.25",
    data: "2026-10-22",
    itens: [
      "A barra lateral abre e fecha de forma mais fluida, e agora todas as páginas acompanham a largura dela.",
      "Corrigido: a logo no topo da barra não sobe mais ao recolher ou abrir.",
      "Corrigido: a aba Navegador voltou a se ajustar certinho quando a barra abre e fecha.",
    ],
  },
  {
    versao: "0.5.24",
    data: "2026-10-22",
    itens: [
      "A barra lateral agora fica recolhida (só ícones) e abre quando você encosta o mouse na borda esquerda da tela. Ela recolhe sozinha ao sair de cima ou ao escolher um item.",
      "O botão da barra passa a fixá-la aberta (ou soltar de novo). Quem preferir o modo antigo desliga em Configurações > Barra lateral.",
      "O Chat Interno e o Navegador também podem ser destacados em janelas próprias (botão “Destacar”), como a Agenda. O botão “Reintegrar” devolve ao Workspace; o Navegador mantém as páginas abertas ao mudar de janela.",
    ],
  },
  {
    versao: "0.5.23",
    data: "2026-10-22",
    itens: [
      "No Navegador, novo atalho para a OLT, junto com SGP e Mundiale.",
      "O zoom da grade da Agenda de Técnicos foi retirado; a agenda volta a ficar como antes.",
      "Agenda de Técnicos agora pode ser destacada: o botão “Destacar” abre a agenda em uma janela própria, que pode ir para outro monitor, enquanto você usa o resto do Workspace. Lá há o “Modo compacto” e o botão “Reintegrar”, que devolve a agenda ao Workspace.",
    ],
  },
  {
    versao: "0.5.22",
    data: "2026-10-22",
    itens: [
      "No chat, agora dá para encaminhar qualquer mensagem (sua ou de outra pessoa) para vários contatos e grupos de uma vez: abra as opções da mensagem e escolha “Encaminhar”.",
      "No Navegador, agora dá para diminuir ou aumentar o zoom da página (botões na barra, Ctrl + / Ctrl − / Ctrl 0 ou Ctrl + roda do mouse). Cada site guarda o seu zoom.",
    ],
  },
  {
    versao: "0.5.21",
    data: "2026-10-22",
    itens: [
      "Nova aba “Navegador”: abre o SGP, a Mundiale, a OLT ou qualquer site dentro do Workspace.",
      "Ao trocar de aba do Workspace, a página do Navegador continua como estava. Ao sair da conta, os logins do Navegador são apagados.",
    ],
  },
  {
    versao: "0.5.20",
    data: "2026-10-22",
    itens: [
      "Depois de entrar, o Workspace agora mantém todas as pessoas conectadas mesmo após uma atualização.",
      "A sessão continua protegida pelo Windows; sair do aplicativo ou uma sessão expirada ainda pedem novo acesso.",
      "Os emojis do chat agora aparecem corretamente em todos os computadores.",
      "O aviso de figurinha ou imagem recebida agora mostra “Figurinha” ou “Imagem”, em vez de um endereço estranho.",
      "O aviso de nova mensagem agora mostra a foto de quem enviou.",
      "Figurinhas recebidas agora aparecem como imagem no chat, e não como um endereço de texto.",
    ],
  },
  {
    versao: "0.5.19",
    data: "2026-10-22",
    itens: [
      "O aviso de nova mensagem ficou mais bonito e agora toca um som quando chega.",
      "Quando alguém menciona você em um grupo, o aviso aparece em destaque dourado e com um som diferente.",
      "A Agenda de Instalação começa a carregar antes do clique e abre mais rápido; a Agenda também para de consultar quando está fora da tela.",
    ],
  },
  {
    versao: "0.5.18",
    data: "2026-10-22",
    itens: [
      "Links enviados nas conversas agora abrem corretamente no navegador.",
      "Agora é possível selecionar e copiar o texto das mensagens; a opção “Copiar texto” também funciona em mensagens antigas.",
    ],
  },
  {
    versao: "0.5.17",
    data: "2026-10-21",
    itens: [
      "No painel de administração: lista de quem está com o aplicativo aberto agora, com setor, versão e desde quando.",
    ],
  },
  {
    versao: "0.5.16",
    data: "2026-10-21",
    itens: [
      "A cada venda nova, aparece um aviso no topo da tela, toca um som e foguetes sobem e explodem em fogos.",
      "No painel de administração: “Testar foguetes na minha tela” mostra a comemoração só para você; “Testar para todos” mostra para todos, depois de confirmar.",
      "Nova tela de entrada, com cumprimento pelo nome e aviso quando a sessão expira.",
    ],
  },
  {
    versao: "0.5.15",
    data: "2026-10-21",
    itens: [
      "Novo menu Disparo (só para administradores): escreva uma mensagem, anexe um arquivo e escolha quem recebe, por pessoa, setor ou grupo.",
    ],
  },
  {
    versao: "0.5.14",
    data: "2026-10-21",
    itens: [
      "Painel NOC: ao clicar em um cartão de chamados (Suporte, Offline, Instalação, etc.), o relatório dele abre no SGP no navegador.",
    ],
  },
  {
    versao: "0.5.14",
    data: "2026-10-21",
    itens: [
      "Dashboard configurado por padrão em http://192.168.1.133:5000. Configurações antigas que apontavam para a Agenda na porta 8500 são corrigidas automaticamente ao abrir o app.",
    ],
  },
  {
    versao: "0.5.13",
    data: "2026-10-21",
    itens: [
      "Dashboard: os dados passam pela conexão autenticada do Chat Interno. O aplicativo não abre mais uma conexão direta com o servidor na porta 5000.",
      "Corrige o caminho de conexão afetado por websocket error, socket hang up e ECONNRESET. O servidor mantém a última base de clientes para os novos acessos.",
    ],
  },
  {
    versao: "0.5.12",
    data: "2026-10-21",
    itens: [
      "Dashboard: o endereço da página antiga agora é convertido automaticamente para o servidor de dados na porta 5000.",
      "Diagnóstico de conexão no painel com servidor utilizado, última resposta recebida e último erro.",
      "Ambiente de desenvolvimento na rede interna, com mudanças de interface em tempo real ao salvar o código.",
    ],
  },
  {
    versao: "0.5.11",
    data: "2026-10-21",
    itens: [
      "Painel NOC: total de ocorrências abertas e horários reais de atualização dos chamados e da base de clientes.",
      "Avisos quando a consulta de instalações ou chamados ao SGP falha, mantendo os últimos números recebidos.",
      "Conexão alternativa no desktop e proteção para não misturar dados guardados de outros servidores ou usuários.",
    ],
  },
  {
    versao: "0.5.10",
    data: "2026-10-21",
    itens: [
      "Painel NOC: agora o próprio aplicativo busca os dados direto no servidor, sem depender da página. Corrige o caso de ficar sem dados com a mensagem de erro de conexão.",
    ],
  },
  {
    versao: "0.5.9",
    data: "2026-10-21",
    itens: [
      "Painel NOC: se a conexão com o servidor falhar, o app tenta outro caminho (como o painel antigo) e mostra o motivo, com o botão Tentar novamente.",
      "Painel NOC: sem conexão, continua mostrando os últimos números recebidos, marcados como desatualizados.",
    ],
  },
  {
    versao: "0.5.8",
    data: "2026-10-21",
    itens: [
      "Corrigido: com zoom alto ou janela baixa, o menu lateral agora rola e dá para chegar em todos os itens.",
      "A janela passa a abrir sempre dentro da área da tela, mesmo em telas pequenas.",
      "Painel NOC: abre na visão resumida, igual ao painel do servidor (192.168.1.133). A visão completa fica no botão do topo.",
      "Painel NOC: a base de clientes aparece logo ao abrir, usando o último valor recebido, em vez de ficar vazia até a próxima atualização.",
    ],
  },
  {
    versao: "0.5.7",
    data: "2026-10-21",
    itens: ["Perfil: agora você pode trocar o seu e-mail de acesso (pedimos a senha atual para confirmar)."],
  },
  {
    versao: "0.5.6",
    data: "2026-10-21",
    itens: [
      "Agenda: agora é só clicar, como antes. Clique em Ausência ou Equipe no topo do técnico, ou num horário vazio para marcar almoço, reunião e outros bloqueios.",
      "Clique em um bloqueio já marcado para editar, terminar o chamado ou remover.",
      "Agenda: botão Histórico ao lado de Gerenciar abre direto o histórico de ações.",
      "Perfil: agora você pode trocar a sua foto e a sua senha.",
    ],
  },
  {
    versao: "0.5.5",
    data: "2026-10-21",
    itens: [
      "Agenda: novo botão Gerenciar para registrar ausências, cores de equipe e bloqueios de horário (almoço, reunião, chamado externo).",
      "Coordenador de rota: filtros de status e motivo, pesquisa de técnico e lista de alertas.",
      "Contratações: botão flutuante com o número de pedidos pendentes e atalho para abrir o painel do site no navegador.",
      "Painel NOC: botão Visão resumida no topo, que lembra a sua escolha.",
      "Administração do chat disponível no menu lateral para administradores.",
      "A TI agora pode forçar a atualização: aparece um aviso na tela de todos para atualizar.",
      "Nova aba Changelog.",
    ],
  },
  {
    versao: "0.5.4",
    data: "2026-10-21",
    itens: ["O botão Verificar atualizações agora mostra que está verificando e a hora da última verificação."],
  },
  {
    versao: "0.5.3",
    data: "2026-10-21",
    itens: [
      "Corrigida a atualização automática, que não conseguia falar com o servidor.",
      "Logo e ícone novos do aplicativo.",
    ],
  },
  {
    versao: "0.5.2",
    data: "2026-10-21",
    itens: [
      "O zoom padrão agora é 70%.",
      "O ícone do aplicativo aparece certo na barra de tarefas.",
    ],
  },
  {
    versao: "0.5.1",
    data: "2026-10-21",
    itens: ["O aplicativo passa a se atualizar sozinho pelo servidor da empresa."],
  },
];
