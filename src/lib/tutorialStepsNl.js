/** Dutch introductory map, kept as compact as the English tutorial. */
export function getDutchTutorialSteps(manages) {
  return [
    {
      title: manages ? 'Je club en je rollen' : 'Jouw spelersavontuur', icon: '🛡️', where: 'Profiel · Mijn club',
      description: manages ? 'Met één account kun je een club beheren én zelf meespelen. Eigenaarschap, betaald management en je spelerscontract staan los van elkaar.' : 'Maak je spelersprofiel compleet, vind een club en bekijk aanbiedingen in je inbox.',
      points: manages ? ['Een club aanmaken geeft je eigenaarschap en toegang als manager.', 'De Club Board stuurt aparte betaalde manager- en spelersaanbiedingen.', 'Een betaalde aanbieding afwijzen verandert niets aan je eigenaarschap.'] : ['Houd je positie, platform en identiteit up-to-date.', 'Clubs werven spelers via contractaanbiedingen, niet via een open deelnameknop.', 'Je kunt later ook een club oprichten en manager worden.'],
    },
    {
      title: 'Bekijk je contracten', icon: '📝', where: 'Inbox · Clubkantoor → Contracten',
      description: 'Lees salaris, looptijd en bonus voordat je accepteert. Een openstaand voorstel verandert je geaccepteerde voorwaarden niet.',
      points: manages ? ['De Club Board bepaalt de vergoeding die jij zelf ontvangt.', 'Voor andere spelers onderhandel je binnen de Card Level-grenzen en het clubbudget.', 'Managerovereenkomsten duren 12 weken. Officiële resultaten en betaalbaarheid bepalen toekomstige aanbiedingen.'] : ['Accepteer, weiger of doe een tegenvoorstel op een aanbieding aan jou.', 'Je rol binnen de selectie staat los van salaris en looptijd.', 'Alleen definitieve transfers zijn mogelijk. De officiële transferperiodes blijven gelden.'],
    },
    {
      title: 'Speel en groei', icon: '⚽', where: 'Planning · GameDay · Spelersprofiel',
      description: 'Je STAGE Card begint op niveau 1 met 0 XP. Card Level, wedstrijdbeoordeling en managerprestaties zijn verschillende dingen.',
      points: ['De manager bevestigt speelgerechtigde basisspelers en reserves vóór de aftrap. Spelers hoeven zich niet apart beschikbaar te stellen.', 'Bevestigde deelname aan Regional League-, Regional Cup- en GOST-wedstrijden levert 100 XP per gespeelde wedstrijd op. Ongebruikte reserves en AI krijgen geen XP.', 'Registreer deelnemers, menselijke of AI-doelpunten en assists correct. De tegenstander controleert de uitslag.'],
    },
    {
      title: 'Doe mee aan officiële competities', icon: '🏆', where: 'Regionale competities · Clubdeelname',
      description: 'Lees de deelnamevoorwaarden en gepubliceerde kalender voordat je jouw club inschrijft.',
      points: ['Na de regionale inschrijfperiode volgt een gezamenlijke bevestigingsweek. Sportieve plaatsing bepaalt de groep.', 'Officiële regionale wedstrijden vereisen drie speelgerechtigde menselijke basisspelers. Een keeper is optioneel en ANY mag. Deelnemende spelers hebben zelf de vereiste Plus-toegang nodig.', 'Clubtoernooien bepalen hun eigen minimum, keeper- en ANY-regels. GOST blijft gesloten totdat aan de openingsvoorwaarden is voldaan.'],
    },
    {
      title: 'Geld en prijzen', icon: '💰', where: 'Lifestyle → Portemonnee · Clubkantoor → Financiën · Trofeeën',
      description: 'Je persoonlijke portemonnee en het clubgeld staan los van elkaar. Betaalde contracten worden uit clubgeld betaald.',
      points: ['Weekloon wordt opgebouwd na elke volledige periode van zeven dagen. Bij onvoldoende saldo blijft het bedrag als achterstallig loon geregistreerd.', 'Card Level bepaalt de salarisgrenzen. Een hoger niveau verandert een geaccepteerd salaris niet automatisch.', 'Gewonnen trofeeën verschijnen in je collectie. Via Bewerken plaats je een vrijgespeeld exemplaar in je prijzenkast.'],
    },
    {
      title: 'Ontdek op je eigen tempo', icon: '🧭', where: 'Home · Markt · Ontdekken · Instellingen',
      description: 'In je inbox neem je beslissingen, in Planning vind je aftraptijden en in GameDay regel je de wedstrijd.',
      points: ['STAGE Directory en de Transfer Room brengen clubs en spelers bij elkaar.', 'In Lifestyle kun je optioneel kopen en huren. Bekijk eerst de prijs en onderhoudskosten.', 'Open de paginagids voor hulp of herhaal Zo werkt STAGE via Instellingen.'],
    },
  ];
}
