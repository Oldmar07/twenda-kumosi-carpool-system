import { Injectable, NgZone, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Injectable({ providedIn: 'root' })
export class LegacyTranslationService {
  private translate = inject(TranslateService);
  private zone = inject(NgZone);
  private observer?: MutationObserver;
  private readonly originals = new WeakMap<Node, string>();
  private readonly attrOriginals = new WeakMap<Element, Map<string, string>>();

  private readonly ptToEn: Record<string, string> = {
    'Inicio': 'Home',
    'Início': 'Home',
    'Principal': 'Main',
    'Passageiro': 'Passenger',
    'Motorista': 'Driver',
    'Administração': 'Administration',
    'Pesquisar': 'Search',
    'Reservas': 'Bookings',
    'Chat': 'Chat',
    'Conversas': 'Conversations',
    'Selecione uma conversa': 'Select a conversation',
    'Fale com o motorista ou passageiro sobre ponto de encontro, atraso ou detalhes da viagem.': 'Talk to the driver or passenger about the meeting point, delays, or trip details.',
    'As conversas aparecem depois de uma reserva aceite.': 'Conversations appear after a booking is accepted.',
    'Conversa pronta para iniciar': 'Conversation ready to start',
    'A carregar mensagens...': 'Loading messages...',
    'Ver localizacao partilhada': 'View shared location',
    'Ver localização partilhada': 'View shared location',
    'Partilhar localizacao': 'Share location',
    'Partilhar localização': 'Share location',
    'Escreva a sua mensagem': 'Write your message',
    'Enviar': 'Send',
    'Histórico': 'History',
    'Historico': 'History',
    'Avaliações': 'Ratings',
    'Avaliacoes': 'Ratings',
    'Sair': 'Sign out',
    'Nova Viagem': 'New Trip',
    'Ganhos': 'Earnings',
    'Utilizadores': 'Users',
    'Viagens': 'Trips',
    'Logs do Sistema': 'System Logs',
    'Perfil': 'Profile',
    'Editar perfil': 'Edit profile',
    'Ver perfil': 'View profile',
    'Encontrar viagem': 'Find trip',
    'Avaliação': 'Rating',
    'Avaliacao': 'Rating',
    'Estado': 'Status',
    'Na plataforma': 'On platform',
    'Detalhes': 'Details',
    'Email': 'Email',
    'Telefone': 'Phone',
    'Tipo': 'Type',
    'Dados da dashboard': 'Dashboard data',
    'A carregar': 'Loading',
    'Total de reservas': 'Total bookings',
    'Viagens realizadas': 'Completed trips',
    'Viagens pendentes': 'Pending trips',
    'Viagens canceladas': 'Cancelled trips',
    'Gastos do mes': 'Monthly spend',
    'Gastos totais': 'Total spend',
    'Avaliacoes feitas': 'Ratings given',
    'Motoristas favoritos': 'Favorite drivers',
    'Minhas reservas': 'My bookings',
    'Acompanhe confirmacoes, cancelamentos e viagens futuras.': 'Track confirmations, cancellations, and upcoming trips.',
    'Todas': 'All',
    'Pendentes': 'Pending',
    'Confirmadas': 'Confirmed',
    'Concluidas': 'Completed',
    'Concluída': 'Completed',
    'ConcluÃ­da': 'Completed',
    'Confirmada': 'Confirmed',
    'Pendente': 'Pending',
    'Concluida': 'Completed',
    'Cancelada': 'Cancelled',
    'Partida:': 'Departure:',
    'lugar(es)': 'seat(s)',
    'Motorista:': 'Driver:',
    'A confirmar': 'To confirm',
    'Cancelar': 'Cancel',
    'Sem reservas neste filtro': 'No bookings in this filter',
    'Pesquise novas viagens ou altere o estado selecionado.': 'Search for new trips or change the selected status.',
    'Detalhes da viagem': 'Trip details',
    'Reservar viagem': 'Book trip',
    'A reservar...': 'Booking...',
    'Ver motorista': 'View driver',
    'Viagem concluida': 'Trip completed',
    'Viagem cancelada': 'Trip cancelled',
    'Reserva indisponivel': 'Booking unavailable',
    'Data expirada': 'Expired date',
    'Sem lugares': 'No seats',
    'Kz por lugar': 'Kz per seat',
    'Lugares': 'Seats',
    'Km estimados': 'Estimated km',
    'Motorista verificado': 'Verified driver',
    'Viagem não encontrada': 'Trip not found',
    'Viagem nÃ£o encontrada': 'Trip not found',
    'Pesquisar viagens': 'Search trips',
    'Minhas viagens': 'My trips',
    'Historico do motorista': 'Driver history',
    'Historico, viagens ativas e proximas partidas.': 'History, active trips, and upcoming departures.',
    'Nova viagem': 'New trip',
    'Agendadas': 'Scheduled',
    'Agendada': 'Scheduled',
    'Ativa': 'Active',
    'Em curso': 'In progress',
    'Canceladas': 'Cancelled',
    'Partida': 'Departure',
    'Preço': 'Price',
    'PreÃ§o': 'Price',
    'Concluir': 'Complete',
    'Reagendar': 'Reschedule',
    'Reutilizar': 'Reuse',
    'Passageiros': 'Passengers',
    'Criar viagem': 'Create trip',
    'Criar nova viagem': 'Create new trip',
    'Defina rota, horário, lugares e preço com dados reais do mapa.': 'Set route, time, seats, and price using real map data.',
    'Defina rota, horÃ¡rio, lugares e preÃ§o com dados reais do mapa.': 'Set route, time, seats, and price using real map data.',
    'Origem': 'Origin',
    'Cidade, bairro ou ponto de partida': 'City, neighborhood, or departure point',
    'Origem obrigatÃ³ria': 'Origin is required',
    'Origem obrigatória': 'Origin is required',
    'A localizar...': 'Locating...',
    'Usar minha localizaÃ§Ã£o': 'Use my location',
    'Usar minha localização': 'Use my location',
    'Minha localizaÃ§Ã£o atual': 'My current location',
    'Minha localização atual': 'My current location',
    'Detectar pelo navegador': 'Detect from browser',
    'Destino': 'Destination',
    'Cidade, bairro ou ponto de chegada': 'City, neighborhood, or arrival point',
    'Destino obrigatÃ³rio': 'Destination is required',
    'Destino obrigatório': 'Destination is required',
    'Data e hora': 'Date and time',
    'Escolha uma data futura': 'Choose a future date',
    'Lugares disponíveis': 'Available seats',
    'Lugares disponÃ­veis': 'Available seats',
    'Preço por lugar': 'Price per seat',
    'PreÃ§o por lugar': 'Price per seat',
    'Preço inválido': 'Invalid price',
    'PreÃ§o invÃ¡lido': 'Invalid price',
    'Total potencial': 'Potential total',
    'Comodidades': 'Amenities',
    'Ar condicionado': 'Air conditioning',
    'Música': 'Music',
    'MÃºsica': 'Music',
    'Bagagem': 'Luggage',
    'Animais': 'Pets',
    'Fumar proibido': 'No smoking',
    'Reserva': 'Booking',
    'Manual': 'Manual',
    'Automática': 'Automatic',
    'AutomÃ¡tica': 'Automatic',
    'Conversa': 'Conversation',
    'Flexível': 'Flexible',
    'FlexÃ­vel': 'Flexible',
    'Gosto de conversar': 'I like to chat',
    'Viagem tranquila': 'Quiet trip',
    'Pontos de parada': 'Stops',
    'Ex.: Benfica, Cacuaco': 'E.g.: Benfica, Cacuaco',
    'Observações': 'Notes',
    'ObservaÃ§Ãµes': 'Notes',
    'Pré-visualização da rota': 'Route preview',
    'InformaÃ§Ãµes adicionais para os passageiros...': 'Additional information for passengers...',
    'Informações adicionais para os passageiros...': 'Additional information for passengers...',
    'PrÃ©-visualizaÃ§Ã£o da rota': 'Route preview',
    'Distância estimada': 'Estimated distance',
    'DistÃ¢ncia estimada': 'Estimated distance',
    'Tempo estimado': 'Estimated time',
    'Aguardando origem e destino': 'Waiting for origin and destination',
    'Defina a rota': 'Set the route',
    'A calcular rota...': 'Calculating route...',
    'Rota pronta': 'Route ready',
    'Publicar viagem': 'Publish trip',
    'A publicar...': 'Publishing...',
    'Pesquisar rota': 'Search route',
    'Pesquisar rota ou motorista': 'Search route or driver',
    'Meu perfil': 'My profile',
    'Notificacoes': 'Notifications',
    'Modo claro': 'Light mode',
    'Modo escuro': 'Dark mode',
    'Nova pesquisa': 'New search',
    'Ganhos hoje': 'Today earnings',
    'Ganhos este mês': 'This month earnings',
    'Ganhos este mÃªs': 'This month earnings',
    'Viagens recentes': 'Recent trips',
    'Viagens ativas': 'Active trips',
    'Passageiros este mês': 'Passengers this month',
    'Passageiros este mÃªs': 'Passengers this month',
    'Avaliação média': 'Average rating',
    'AvaliaÃ§Ã£o mÃ©dia': 'Average rating',
    'avaliação média': 'average rating',
    'Boa tarde': 'Good afternoon',
    'Bom dia': 'Good morning',
    'Boa noite': 'Good evening',
    'Motorista ativo': 'Active driver',
    'Passageiro ativo': 'Active passenger',
    'dados reais': 'real data',
    'Criar nova rota': 'Create new route',
    'Gerir reservas': 'Manage bookings',
    'Ver relatório': 'View report',
    'Ver relatÃ³rio': 'View report',
    'Ver feedback': 'View feedback',
    'Ver todas': 'View all',
    'Sem viagens ainda': 'No trips yet',
    'Crie a sua primeira viagem!': 'Create your first trip!',
    'viagens concluídas': 'completed trips',
    'viagens concluÃ­das': 'completed trips',
    'Últimas avaliações': 'Latest ratings',
    'Ãšltimas avaliaÃ§Ãµes': 'Latest ratings',
    'Sem avaliações ainda': 'No ratings yet',
    'Sem avaliaÃ§Ãµes ainda': 'No ratings yet',
    'Sem comentário.': 'No comment.',
    'Sem comentÃ¡rio.': 'No comment.',
    'Hoje': 'Today',
    'concluidas': 'completed',
    'concluídas': 'completed',
    'cancelamentos': 'cancellations',
    'por acontecer': 'upcoming',
    'Dashboard Passageiro': 'Passenger Dashboard',
    'Acompanhe reservas, gastos, proximas rotas e historico com dados reais da sua conta.': 'Track bookings, spending, upcoming routes, and history with real data from your account.',
    'Viagens e reservas': 'Trips and bookings',
    'Viagem': 'Trip',
    'Metodo': 'Method',
    'Método': 'Method',
    'Valor': 'Amount',
    'Dashboard administrativo': 'Admin dashboard',
    'Admin Analytics': 'Admin Analytics',
    'Metricas, operacao em tempo real e gestao da plataforma.': 'Metrics, real-time operations, and platform management.',
    'Métricas, operação em tempo real e gestão da plataforma.': 'Metrics, real-time operations, and platform management.',
    'MÃ©tricas, operaÃ§Ã£o em tempo real e gestÃ£o da plataforma.': 'Metrics, real-time operations, and platform management.',
    'Viagens e faturamento': 'Trips and revenue',
    'tempo real': 'real time',
    'Utilizadores por perfil': 'Users by profile',
    'Gerir': 'Manage',
    'Rotas mais utilizadas': 'Most used routes',
    'Ver viagens': 'View trips',
    'Rota': 'Route',
    'Centro de operacao': 'Operations center',
    'Centro de operação': 'Operations center',
    'Gestao de utilizadores': 'User management',
    'Gestão de utilizadores': 'User management',
    'GestÃ£o de utilizadores': 'User management',
    'Usuarios online': 'Online users',
    'Utilizadores online': 'Online users',
    'Gestao de viagens': 'Trip management',
    'Gestão de viagens': 'Trip management',
    'Auditoria e seguranca': 'Audit and security',
    'Auditoria e segurança': 'Audit and security',
    'Receita estimada': 'Estimated revenue',
    'Total do sistema': 'System total',
    'Total utilizadores': 'Total users',
    'Total viagens': 'Total trips',
    'Receita': 'Revenue',
    'Viagens do dia': 'Today trips',
    'Viagens do mes': 'Month trips',
    'Viagens do mês': 'Month trips',
    'mes atual': 'current month',
    'mês atual': 'current month',
    'Faturamento diario': 'Daily revenue',
    'Faturamento diário': 'Daily revenue',
    'Faturamento mensal': 'Monthly revenue',
    'pagamentos reais': 'real payments',
    'base real': 'real data',
    'registados': 'registered',
    'agora': 'now',
    'Atualizar': 'Refresh',
    'Motoristas ativos': 'Active drivers',
    'ativos': 'active',
    'Gestão de Utilizadores': 'User Management',
    'GestÃ£o de Utilizadores': 'User Management',
    'utilizadores registados': 'registered users',
    'Exportar CSV': 'Export CSV',
    'Pesquisar por nome ou email...': 'Search by name or email...',
    'Todos': 'All',
    'Todos os estados': 'All statuses',
    'Mais recentes': 'Newest',
    'Nome A-Z': 'Name A-Z',
    'Mais viagens': 'Most trips',
    'Nenhum utilizador encontrado': 'No user found',
    'Tente alterar os filtros de pesquisa.': 'Try changing the search filters.',
    'Utilizador': 'User',
    'Registo': 'Registration',
    'Ações': 'Actions',
    'AÃ§Ãµes': 'Actions',
    'Ver detalhes': 'View details',
    'Desbloquear': 'Unblock',
    'Bloquear': 'Block',
    'Eliminar': 'Delete',
    'Mostrando': 'Showing',
    'de': 'of',
    'Utilizador desbloqueado': 'User unblocked',
    'Utilizador bloqueado': 'User blocked',
    'Utilizador eliminado': 'User deleted',
    'Exportado!': 'Exported!',
    'Não foi possível alterar o estado.': 'Could not change the status.',
    'NÃ£o foi possÃ­vel alterar o estado.': 'Could not change the status.',
    'Não foi possível eliminar.': 'Could not delete.',
    'NÃ£o foi possÃ­vel eliminar.': 'Could not delete.',
    'Não foi possível exportar.': 'Could not export.',
    'NÃ£o foi possÃ­vel exportar.': 'Could not export.',
    'Monitorize rotas, reservas, estados e faturamento.': 'Monitor routes, bookings, statuses, and revenue.',
    'Pesquisar origem, destino ou motorista': 'Search origin, destination, or driver',
    'Preco': 'Price',
    'Ativas': 'Active',
    'Sinalizar': 'Flag',
    'Exportacao iniciada': 'Export started',
    'Exportação iniciada': 'Export started',
    'Erro ao exportar': 'Export error',
    'Não foi possível carregar viagens reais.': 'Could not load real trips.',
    'NÃ£o foi possÃ­vel carregar viagens reais.': 'Could not load real trips.',
    'Não foi possível carregar os totais reais.': 'Could not load real totals.',
    'NÃƒÂ£o foi possÃƒÂ­vel carregar os totais reais.': 'Could not load real totals.',
    'Logs do sistema': 'System logs',
    'Auditoria': 'Audit',
    'Rastreie autenticacao, reservas, verificacoes de email, operacoes administrativas e eventos de seguranca.': 'Track authentication, bookings, email verification, administrative operations, and security events.',
    'Rastreie autenticação, reservas, verificações de email, operações administrativas e eventos de segurança.': 'Track authentication, bookings, email verification, administrative operations, and security events.',
    'Monitorizacao ativa': 'Active monitoring',
    'Monitorização ativa': 'Active monitoring',
    'Pesquisar nos logs': 'Search logs',
    'Todas as acoes': 'All actions',
    'Todas as ações': 'All actions',
    'A carregar logs': 'Loading logs',
    'Acao': 'Action',
    'Ação': 'Action',
    'Descricao': 'Description',
    'Descrição': 'Description',
    'Sistema': 'System',
    'Viagem publicada': 'Trip published',
    'A sua viagem está agora disponível.': 'Your trip is now available.',
    'Viagem reutilizada': 'Trip reused',
    'Ajuste a nova data e publique novamente.': 'Adjust the new date and publish again.',
    'Notificações': 'Notifications',
    'Fechar menu': 'Close menu',
    'Expandir': 'Expand',
    'Recolher': 'Collapse',
    'Erro do servidor': 'Server error',
    'Tente novamente mais tarde.': 'Try again later.',
    'Avaliação enviada': 'Rating sent',
    'A avaliação do motorista foi atualizada.': 'The driver rating was updated.',
    'Viagem concluída': 'Trip completed',
    'Viagem sinalizada': 'Trip flagged',
    'Bloqueado': 'Blocked',
    'Ativo': 'Active',
    'Inativo': 'Inactive',
    'Seg': 'Mon',
    'Ter': 'Tue',
    'Qua': 'Wed',
    'Qui': 'Thu',
    'Sex': 'Fri',
    'Sab': 'Sat',
    'Dom': 'Sun',
    'segunda-feira': 'Monday',
    'terça-feira': 'Tuesday',
    'terÃ§a-feira': 'Tuesday',
    'quarta-feira': 'Wednesday',
    'quinta-feira': 'Thursday',
    'sexta-feira': 'Friday',
    'sábado': 'Saturday',
    'sÃ¡bado': 'Saturday',
    'domingo': 'Sunday',
    'janeiro': 'January',
    'fevereiro': 'February',
    'março': 'March',
    'marÃ§o': 'March',
    'abril': 'April',
    'maio': 'May',
    'junho': 'June',
    'julho': 'July',
    'agosto': 'August',
    'setembro': 'September',
    'outubro': 'October',
    'novembro': 'November',
    'dezembro': 'December'
  };

  private readonly translatableAttrs = ['placeholder', 'title', 'aria-label'];

  start(): void {
    this.zone.runOutsideAngular(() => {
      this.apply();
      this.observer?.disconnect();
      this.observer = new MutationObserver(() => this.applySoon());
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: this.translatableAttrs
      });
      this.translate.onLangChange.subscribe(() => this.applySoon());
    });
  }

  private applySoon(): void {
    window.setTimeout(() => this.apply(), 0);
  }

  private apply(): void {
    const lang = this.translate.currentLang || 'en';
    this.walk(document.body, lang);
  }

  private walk(root: Node, lang: string): void {
    if (this.shouldSkip(root)) return;

    if (root.nodeType === Node.TEXT_NODE) {
      this.translateTextNode(root, lang);
      return;
    }

    if (root instanceof Element) {
      this.translateAttributes(root, lang);
    }

    root.childNodes.forEach(child => this.walk(child, lang));
  }

  private translateTextNode(node: Node, lang: string): void {
    const raw = this.originals.get(node) ?? node.textContent ?? '';
    if (!this.originals.has(node)) this.originals.set(node, raw);

    const trimmed = raw.trim();
    if (!trimmed) return;

    if (lang === 'en') {
      node.textContent = this.translateValue(raw);
      return;
    }

    if (this.hasLegacyTranslation(raw)) {
      node.textContent = raw;
    }
  }

  private translateAttributes(el: Element, lang: string): void {
    for (const attr of this.translatableAttrs) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      let map = this.attrOriginals.get(el);
      if (!map) {
        map = new Map<string, string>();
        this.attrOriginals.set(el, map);
      }
      if (!map.has(attr)) map.set(attr, value);
      const original = map.get(attr) || value;
      if (lang === 'en') {
        el.setAttribute(attr, this.translateValue(original));
      } else if (this.hasLegacyTranslation(original)) {
        el.setAttribute(attr, original);
      }
    }
  }

  private translateValue(value: string): string {
    const trimmed = value.trim();
    const exact = this.ptToEn[trimmed];
    if (exact) return value.replace(trimmed, exact);

    return Object.entries(this.ptToEn)
      .filter(([pt]) => pt.length > 2)
      .sort(([a], [b]) => b.length - a.length)
      .reduce((text, [pt, en]) => text.replaceAll(pt, en), value)
      .replace(/\bde (January|February|March|April|May|June|July|August|September|October|November|December)\b/g, '$1');
  }

  private hasLegacyTranslation(value: string): boolean {
    const trimmed = value.trim();
    if (this.ptToEn[trimmed]) return true;
    return Object.keys(this.ptToEn).some(pt => value.includes(pt));
  }

  private shouldSkip(node: Node): boolean {
    const el = node instanceof Element ? node : node.parentElement;
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    return ['script', 'style', 'svg', 'path', 'canvas'].includes(tag)
      || !!el.closest('[data-no-translate], .leaflet-container');
  }
}
