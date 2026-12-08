// Built-in rule templates only. Organizer-written text and uploaded rulebooks stay original.
export const tournamentRuleTemplatesNl = {
  standard_cup: {
    title: 'Standaardbeker', summary: 'Aftrapvenster, uitslagtermijn en fair play.',
    body: `Regels van {{tournament_name}}

Deze regels gelden voor {{tournament_name}}, georganiseerd door {{organizer}}.

Competitieverloop
- Format: {{format}}
- Platform: {{platform}}
- Regio: {{region}}
- Land: {{country}}
- Deelnemers: {{participant_type}}
- Plaatsen: {{max_teams}}
- Start: {{start_date}}
- Einde: {{end_date}}

De aftrap vindt plaats binnen het aangekondigde speelvenster. De uitslag wordt ingediend voordat dit venster sluit. Vrijwillig opgeven telt als verlies. Beledigingen en valsspelen leiden tot uitsluiting van het toernooi.

Deelname
- Kosten: {{entry_fee_stc}} STC en {{entry_credits}} credits
- Prijzenpot: {{prize_pool}} STC
- Winnaar: {{prize_winner}} STC
- Finalist: {{prize_runner_up}} STC
- Derde plaats: {{prize_third}} STC`,
  },
  competitive: {
    title: 'Competitief', summary: 'Verbindingsverlies, scorebewijs en geschillen.',
    body: `Competitieve regels van {{tournament_name}}

{{tournament_name}} is een competitief toernooi, georganiseerd door {{organizer}}. Format {{format}}, platform {{platform}}, regio {{region}}, land {{country}}. Deelnemers: {{participant_type}}. Plaatsen: {{max_teams}}. Start {{start_date}}. Einde {{end_date}}.

Verbindingsverlies tijdens een wedstrijd telt als verlies, tenzij beide partijen een gedeeld probleem kunnen aantonen. Een uitslag is alleen officieel met een schermafbeelding of bewijs dat de organisator accepteert. Geschillen worden bij {{organizer}} gemeld voordat het uitslagenvenster sluit. Er is geen tweede verplaatsing.

Deelname: {{entry_fee_stc}} STC en {{entry_credits}} credits. Prijzenpot {{prize_pool}} STC. Winnaar {{prize_winner}} STC, finalist {{prize_runner_up}} STC, derde plaats {{prize_third}} STC.`,
  },
  pro_clubs: {
    title: 'Pro Clubs', summary: 'Overeenkomende EA FC-naam, clubselectie en manager.',
    body: `Pro Clubs-regels van {{tournament_name}}

{{tournament_name}} is voor clubs. Organisator: {{organizer}}. Format {{format}} op {{platform}}, regio {{region}}, land {{country}}. Plaatsen: {{max_teams}}. Start {{start_date}}. Einde {{end_date}}. Deelnametype: {{participant_type}}.

Alleen de clubmanager kan de club inschrijven. De EA FC Pro Clubs-naam bij inschrijving moet exact overeenkomen met de naam in het spel. De spelende selectie is de clubselectie. Een club kan na de loting niet worden vervangen.

Kosten: {{entry_fee_stc}} STC en {{entry_credits}} credits. Prijzenpot {{prize_pool}} STC. Winnaar {{prize_winner}} STC, finalist {{prize_runner_up}} STC, derde plaats {{prize_third}} STC.`,
  },
  prize: {
    title: 'Prijzenpot', summary: 'Verdeling 70 / 20 / 10, geen terugbetaling na de loting.',
    body: `Prijzenpotregels van {{tournament_name}}

{{tournament_name}}, georganiseerd door {{organizer}}, wordt gespeeld als {{format}} op {{platform}}. Regio {{region}}, land {{country}}. Deelnemers: {{participant_type}}. Plaatsen: {{max_teams}}. Start {{start_date}}. Einde {{end_date}}.

Elke inschrijving kost {{entry_fee_stc}} STC en {{entry_credits}} credits. De prijzenpot bedraagt {{prize_pool}} STC. De verdeling is: winnaar {{prize_winner}} STC (70%), finalist {{prize_runner_up}} STC (20%), derde plaats {{prize_third}} STC (10%). Na de loting worden kosten niet terugbetaald, ook niet bij een forfait.

Fair play blijft gelden in {{tournament_name}}: geen valsspelen en niet opgeven om een inzet te beschermen.`,
  },
};
