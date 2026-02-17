import { Item, Role, GamePhase } from '../types';

// --- DOCUMENT RECORD ---
export interface DocumentRecord {
  documentId: string;
  name: string;
  hallucinationName: string;
  classificationLevel: 'CONFIDENTIAL' | 'SECRET' | 'TOP SECRET';
  documentDate: string;
  documentFrom: string;
  documentTo: string;
  documentSubject: string;
  documentBody: string;
  documentRedactedBody: string;
  initialRedactionCivilian: number;   // 0-100
  initialRedactionOperative: number;
  civilianFraming: string;
  operativeFraming: string;
  visualPrompt: string;
  description: string;
}

// --- DISCOVERY RULE ---
export interface DiscoveryRule {
  documentId: string;
  nodeIds: string[];           // Which locations
  phases: GamePhase[];         // Which phases
  roles: Role[];               // Which roles can find it
  priority: number;            // Lower = found first at a location
  requiresSearchCount?: number; // Nth search at this location (for Black Notebook)
}

// ===========================
// DOCUMENT REGISTRY
// ===========================

export const DOCUMENTS: Record<string, DocumentRecord> = {

  gottlieb_memo: {
    documentId: 'gottlieb_memo',
    name: 'Gottlieb Authorization Memo',
    hallucinationName: 'A Letter From the Devil',
    classificationLevel: 'TOP SECRET',
    documentDate: 'April 13, 1953',
    documentFrom: 'Sidney Gottlieb, Chief, Chemical Division, TSS',
    documentTo: 'Allen W. Dulles, Director of Central Intelligence',
    documentSubject: 'Authorization for MKULTRA Subproject 3 — Field Testing of Lysergic Acid Compounds',
    documentBody: `MEMORANDUM FOR THE RECORD

1. It is requested that authorization be granted for the continuation and expansion of field testing operations involving lysergic acid diethylamide (LSD-25) on unwitting human subjects in controlled social environments.

2. Subproject 3 has demonstrated promising results in the San Francisco Bay Area under the operational supervision of George H. White (cover: Morgan Hall). The establishment of a safehouse at 225 Chestnut Street, Telegraph Hill, provides an ideal controlled environment for observation of subjects under the influence of psychochemical compounds.

3. Subjects are to be recruited through standard social engineering protocols at local drinking establishments. Administration of LSD-25 will be covert, typically via adulterated cocktails. Subjects will then be transported to the safehouse for extended observation through one-way mirrors.

4. It is the opinion of this office that the intelligence value of these tests far outweighs the minimal risk to subjects, most of whom occupy marginal social positions and are unlikely to report unusual experiences to authorities.

5. Budget allocation of $12,500 per quarter is requested through the usual channels. Accounting will be handled through the Society for the Investigation of Human Ecology.

APPROVED: [signature]
Sidney Gottlieb`,
    documentRedactedBody: `MEMORANDUM FOR THE RECORD

1. It is requested that authorization be granted for the continuation and expansion of field testing operations involving [REDACTED] on unwitting human subjects in [REDACTED].

2. Subproject [REDACTED] has demonstrated promising results in the [REDACTED] under the operational supervision of [REDACTED] (cover: [REDACTED]). The establishment of a safehouse at [REDACTED], Telegraph Hill, provides an ideal controlled environment for observation of subjects under the influence of [REDACTED].

3. Subjects are to be recruited through standard social engineering protocols at local drinking establishments. Administration of [REDACTED] will be covert, typically via [REDACTED]. Subjects will then be transported to the safehouse for extended observation through [REDACTED].

4. It is the opinion of this office that the intelligence value of these tests far outweighs the minimal risk to subjects, most of whom occupy [REDACTED] and are unlikely to report unusual experiences to authorities.

5. Budget allocation of [REDACTED] per quarter is requested through the usual channels. Accounting will be handled through [REDACTED].

APPROVED: [signature]
[REDACTED]`,
    initialRedactionCivilian: 85,
    initialRedactionOperative: 30,
    civilianFraming: 'Behind the medicine cabinet mirror, wedged against the wall, you find a typed memorandum on government letterhead. The words swim before your eyes.',
    operativeFraming: 'You retrieve the Gottlieb authorization memo from the operational file. Standard chain-of-command paperwork.',
    visualPrompt: 'A yellowed CIA memorandum from the 1950s with TOP SECRET stamp, typewriter text, coffee stains, noir photography style',
    description: 'An official CIA memorandum authorizing field testing of LSD on unwitting subjects. Signed by Sidney Gottlieb.',
  },

  white_diary: {
    documentId: 'white_diary',
    name: 'White Diary Excerpt',
    hallucinationName: 'Pages Written in Blood',
    classificationLevel: 'SECRET',
    documentDate: 'June 8, 1954',
    documentFrom: 'George H. White (personal journal)',
    documentTo: 'N/A — Personal Record',
    documentSubject: 'Operational Notes — Midnight Climax',
    documentBody: `Where else could a red-blooded American boy lie, kill, cheat, steal, rape and pillage with the sanction and blessing of the All-Highest?

June 8 — Another productive evening at the pad. The setup works like a charm. Girl brings the mark up, I slip the stuff in his drink when she distracts him, then retire behind the mirror with my martini pitcher. Last night's subject — a sailor from the Presidio — went through the full cycle. Euphoria, then the paranoia set in around hour two. He kept asking Gretchen why the walls were breathing. She played it beautifully, kept him talking. By hour four he was confessing things his own mother doesn't know.

The recording equipment needs maintenance. Reel-to-reel keeps sticking on humid nights. Told Gottlieb we need better gear. He says the budget is tight. The budget is always tight, except when it isn't.

I sometimes wonder what these men think happened to them the next morning. Most of them probably assume they just had too much to drink. That's the beauty of it.`,
    documentRedactedBody: `[REDACTED]

June 8 — Another productive evening at [REDACTED]. The setup works like a charm. [REDACTED] brings the mark up, I slip the [REDACTED] in his drink when she distracts him, then retire behind the [REDACTED] with my martini pitcher. Last night's subject — a [REDACTED] — went through the full cycle. [REDACTED], then the paranoia set in around hour two. He kept asking [REDACTED] why the walls were breathing. She played it beautifully, kept him talking. By hour four he was confessing things [REDACTED].

The recording equipment needs maintenance. [REDACTED] keeps sticking on humid nights. Told [REDACTED] we need better gear. He says the budget is tight. The budget is always tight, except when it isn't.

I sometimes wonder what these men think happened to them the next morning. Most of them probably assume they just had [REDACTED]. That's the beauty of it.`,
    initialRedactionCivilian: 70,
    initialRedactionOperative: 15,
    civilianFraming: 'A leather-bound journal lies open on the nightstand. The handwriting is hasty, confident — the penmanship of a man who has stopped caring who reads his secrets.',
    operativeFraming: 'White\'s personal journal. He really should learn to keep this locked up. The man documents everything.',
    visualPrompt: 'A handwritten diary page from the 1950s, leather journal, hasty cursive writing, noir style, dim lamp light',
    description: 'A handwritten diary entry from George White, CIA operative running the Midnight Climax safehouse.',
  },

  lsd_protocol: {
    documentId: 'lsd_protocol',
    name: 'LSD Dosage Protocol',
    hallucinationName: 'The Alchemist\'s Recipe',
    classificationLevel: 'SECRET',
    documentDate: 'March 3, 1954',
    documentFrom: 'Chemical Division, TSS',
    documentTo: 'Field Operatives — Subproject 3',
    documentSubject: 'Standard Dosage Protocol for LSD-25 Field Administration',
    documentBody: `TECHNICAL BULLETIN — RESTRICTED DISTRIBUTION

COMPOUND: Lysergic acid diethylamide (LSD-25)
SOURCE: Sandoz Chemical Works, Basel, Switzerland (Lot #A-4721)
FORM: Colorless, odorless liquid solution. 100 micrograms per milliliter.

STANDARD DOSAGE SCHEDULE:
- Threshold dose: 25 mcg (perceptual distortion, mild anxiety)
- Standard field dose: 75-100 mcg (full psychotomimetic effect, 8-12 hours)
- High dose: 200+ mcg (severe disorientation, risk of psychotic break)

ADMINISTRATION METHODS:
1. Oral — preferred method. Add to any beverage. No detectable taste or odor.
2. Sublingual — sugar cube method. 2-3 drops per cube.
3. Dermal — CAUTION: Requires direct skin contact with concentrated solution.

ONSET: 30-45 minutes after oral administration.
PEAK EFFECT: 2-4 hours post-administration.
DURATION: 8-12 hours depending on dosage and subject metabolism.

CONTRAINDICATIONS: History of cardiac disease. Known psychotic episodes.

NOTE: Under no circumstances should field operatives self-administer. Report any accidental exposure immediately to Chemical Division.

SAFETY PROTOCOL: Thorazine (chlorpromazine) 50mg IM available at all field locations as emergency antagonist.`,
    documentRedactedBody: `TECHNICAL BULLETIN — RESTRICTED DISTRIBUTION

COMPOUND: [REDACTED] ([REDACTED])
SOURCE: [REDACTED], Basel, Switzerland (Lot #[REDACTED])
FORM: Colorless, odorless liquid solution. [REDACTED] per milliliter.

STANDARD DOSAGE SCHEDULE:
- Threshold dose: [REDACTED] (perceptual distortion, mild anxiety)
- Standard field dose: [REDACTED] (full psychotomimetic effect, [REDACTED])
- High dose: [REDACTED] (severe disorientation, risk of [REDACTED])

ADMINISTRATION METHODS:
1. Oral — preferred method. Add to any beverage. No detectable [REDACTED].
2. [REDACTED] — sugar cube method. [REDACTED] drops per cube.
3. Dermal — CAUTION: Requires direct skin contact with [REDACTED].

ONSET: [REDACTED] minutes after oral administration.
PEAK EFFECT: [REDACTED] hours post-administration.
DURATION: [REDACTED] hours depending on dosage and subject metabolism.

CONTRAINDICATIONS: [REDACTED]

NOTE: Under no circumstances should field operatives [REDACTED]. Report any accidental exposure immediately to [REDACTED].

SAFETY PROTOCOL: [REDACTED] available at all field locations as emergency antagonist.`,
    initialRedactionCivilian: 80,
    initialRedactionOperative: 20,
    civilianFraming: 'A clinical document, printed on thin paper. The chemical terminology seems to describe... a recipe? For what was put in your drink?',
    operativeFraming: 'Standard dosage protocol. You keep a copy in every safehouse for reference. Can\'t have the field guys getting sloppy with measurements.',
    visualPrompt: 'A clinical CIA technical bulletin from the 1950s about chemical compounds, typewriter text, SECRET stamp',
    description: 'Technical bulletin detailing LSD-25 dosage protocols for covert field administration.',
  },

  subproject_index: {
    documentId: 'subproject_index',
    name: 'MKULTRA Subproject Index',
    hallucinationName: 'The Index of Sins',
    classificationLevel: 'TOP SECRET',
    documentDate: 'January 15, 1954',
    documentFrom: 'Technical Services Staff, CIA',
    documentTo: 'Deputy Director of Plans',
    documentSubject: 'MKULTRA Program — Active Subproject Summary',
    documentBody: `SUBPROJECT INDEX — CURRENT ACTIVE PROGRAMS

SP-1: Research on hypnosis techniques. Cornell University Medical Center.
SP-2: Analysis of foreign intelligence interrogation methods. $38,000/yr.
SP-3: Operation MIDNIGHT CLIMAX — LSD field testing, San Francisco. G.H. White.
SP-4: Electroshock studies in combination with sensory deprivation. Montreal.
SP-5: Procurement of exotic botanicals from Central America.
SP-6: Development of aerosol delivery systems for psychochemicals.
SP-7: Cultural studies — susceptibility of foreign populations. $15,000/yr.
SP-8: [INACTIVE — merged with SP-4]
SP-9: Research on mescaline derivatives. Edgewood Arsenal.
SP-10: Development of amnesia-producing agents.
SP-11: Financial cutout organizations and cover mechanisms.
SP-12: Georgetown University — behavioral studies under stress.
SP-13: Isolation tank research. Dr. John Lilly, NIH.
SP-14: Use of narcotics in interrogation. Addiction Research Center, Lexington KY.

TOTAL ACTIVE SUBPROJECTS: 13
TOTAL ANNUAL BUDGET: $487,000 (not including SP-3 field operations)

STATUS: All subprojects show satisfactory progress. Annual review scheduled Q3.`,
    documentRedactedBody: `SUBPROJECT INDEX — CURRENT ACTIVE PROGRAMS

SP-1: Research on [REDACTED]. [REDACTED] University Medical Center.
SP-2: Analysis of [REDACTED] interrogation methods. [REDACTED]/yr.
SP-3: Operation [REDACTED] — [REDACTED] field testing, [REDACTED]. [REDACTED].
SP-4: [REDACTED] studies in combination with [REDACTED]. [REDACTED].
SP-5: Procurement of [REDACTED] from Central America.
SP-6: Development of [REDACTED] delivery systems for [REDACTED].
SP-7: Cultural studies — susceptibility of [REDACTED]. [REDACTED]/yr.
SP-8: [INACTIVE — merged with SP-4]
SP-9: Research on [REDACTED] derivatives. [REDACTED].
SP-10: Development of [REDACTED]-producing agents.
SP-11: Financial cutout organizations and [REDACTED].
SP-12: [REDACTED] — behavioral studies under [REDACTED].
SP-13: [REDACTED] research. Dr. [REDACTED], NIH.
SP-14: Use of [REDACTED] in interrogation. [REDACTED], Lexington KY.

TOTAL ACTIVE SUBPROJECTS: [REDACTED]
TOTAL ANNUAL BUDGET: [REDACTED]

STATUS: All subprojects show [REDACTED] progress. Annual review scheduled [REDACTED].`,
    initialRedactionCivilian: 90,
    initialRedactionOperative: 40,
    civilianFraming: 'A folded sheet of paper falls from inside a hollowed-out book. It\'s a list — numbered entries, each more disturbing than the last.',
    operativeFraming: 'The master subproject index. This is supposed to be in the DC vault, not lying around a field office.',
    visualPrompt: 'A TOP SECRET CIA index document from the 1950s, typewritten numbered list, red classification stamp',
    description: 'Master index of all active MKULTRA subprojects, including budgets and institutional covers.',
  },

  olson_report: {
    documentId: 'olson_report',
    name: 'Olson Incident Report',
    hallucinationName: 'The Falling Man\'s Last Words',
    classificationLevel: 'TOP SECRET',
    documentDate: 'December 1, 1953',
    documentFrom: 'Robert V. Lashbrook, Chemical Division',
    documentTo: 'Sidney Gottlieb, Chief TSS',
    documentSubject: 'Incident Report — Death of Frank R. Olson, November 28, 1953',
    documentBody: `INCIDENT REPORT — EYES ONLY

1. On November 28, 1953, at approximately 0230 hours, Dr. Frank R. Olson fell from the window of Room 1018A, Statler Hotel, New York City. Death was instantaneous upon impact with the sidewalk below (13th floor).

2. Dr. Olson had been under observation since November 19 following covert administration of LSD-25 at the Deep Creek Lodge retreat. Subject exhibited increasing paranoia, depression, and expressed desire to resign from Special Operations Division.

3. I was sharing the hotel room with Dr. Olson per standard watch protocol. I was awakened by the sound of breaking glass. Dr. Olson had crashed through the closed window shade and the closed window.

4. New York City Police have ruled the death a suicide. The hotel night manager, Armond Pastore, observed the body from the sidewalk. No further civilian witnesses have been identified.

5. RECOMMENDATION: All documentation referencing Dr. Olson's involuntary dosing at Deep Creek Lodge should be sealed. Family should be informed that death resulted from work-related depression. No connection to Agency programs should be acknowledged.

6. Dr. Gottlieb has expressed deep personal regret regarding this outcome.`,
    documentRedactedBody: `INCIDENT REPORT — EYES ONLY

1. On November 28, 1953, at approximately 0230 hours, Dr. [REDACTED] fell from the window of Room [REDACTED], [REDACTED] Hotel, New York City. Death was [REDACTED] upon impact.

2. Dr. [REDACTED] had been under observation since [REDACTED] following covert administration of [REDACTED] at the [REDACTED] retreat. Subject exhibited increasing [REDACTED] and expressed desire to [REDACTED].

3. I was sharing the hotel room with Dr. [REDACTED] per standard [REDACTED] protocol. I was awakened by the sound of breaking glass. Dr. [REDACTED] had crashed through the closed window shade and the closed window.

4. [REDACTED] Police have ruled the death a [REDACTED]. The hotel night manager, [REDACTED], observed the body from the sidewalk. No further civilian witnesses have been identified.

5. RECOMMENDATION: All documentation referencing [REDACTED] involuntary dosing at [REDACTED] should be sealed. Family should be informed that death resulted from [REDACTED]. No connection to [REDACTED] should be acknowledged.

6. [REDACTED] has expressed deep personal regret regarding this outcome.`,
    initialRedactionCivilian: 75,
    initialRedactionOperative: 25,
    civilianFraming: 'Tucked beneath a loose floorboard, a report with coffee-ring stains. The words "EYES ONLY" are stamped across the top in faded red ink.',
    operativeFraming: 'The Olson file. The one that almost blew the whole program. You know every word by heart.',
    visualPrompt: 'A TOP SECRET incident report from 1953, typewritten, coffee stains, EYES ONLY stamp, noir photography',
    description: 'Report on the death of Dr. Frank Olson after covert LSD administration — the incident that nearly exposed MKULTRA.',
  },

  safehouse_blueprint: {
    documentId: 'safehouse_blueprint',
    name: 'Safehouse Blueprint',
    hallucinationName: 'Map of a Labyrinth',
    classificationLevel: 'CONFIDENTIAL',
    documentDate: 'September 1953',
    documentFrom: 'Office of Technical Services, CIA',
    documentTo: 'G.H. White, Field Operations',
    documentSubject: 'Operational Layout — 225 Chestnut Street Safehouse',
    documentBody: `SAFEHOUSE TECHNICAL SPECIFICATIONS

LOCATION: 225 Chestnut Street, San Francisco. Second-floor apartment.
COVER: Private residence of "Morgan Hall" (G.H. White alias)

LAYOUT:
- Main Room: 18x22 ft. Furnished as bohemian living space. Toulouse-Lautrec prints, oriental rugs, portable bar.
- Observation Post: Adjacent room separated by one-way mirror (36x24 inches). Contains recording equipment, camera, and observation chair.
- Bedroom: Standard. Secondary observation angle via closet-mounted peephole.
- Kitchen: Modified. False-bottom drawer contains pharmaceutical supplies.
- Bathroom: No observation capability. VULNERABILITY.

TECHNICAL INSTALLATIONS:
- Telefunken M5 reel-to-reel recorder (concealed in wall cavity)
- One-way mirror: Pittsburgh Plate Glass Co., custom order
- Three microphones: ceiling mount (main room), table lamp (bedroom), bookshelf (kitchen)
- Blacklight fixtures for mood enhancement

SECURITY:
- Dead bolt (front door) + chain
- Telephone: Sterling 3-7405 (cover line)
- Emergency egress: Fire escape, rear of building

NOTE: Under no circumstances should subjects be permitted to enter the observation room.`,
    documentRedactedBody: `SAFEHOUSE TECHNICAL SPECIFICATIONS

LOCATION: [REDACTED], San Francisco. Second-floor apartment.
COVER: Private residence of "[REDACTED]" ([REDACTED] alias)

LAYOUT:
- Main Room: 18x22 ft. Furnished as [REDACTED]. [REDACTED] prints, oriental rugs, portable bar.
- Observation Post: Adjacent room separated by [REDACTED] ([REDACTED]). Contains [REDACTED], camera, and observation chair.
- Bedroom: Standard. Secondary observation angle via [REDACTED].
- Kitchen: Modified. [REDACTED] contains pharmaceutical supplies.
- Bathroom: No observation capability. [REDACTED].

TECHNICAL INSTALLATIONS:
- [REDACTED] (concealed in [REDACTED])
- [REDACTED]: Pittsburgh Plate Glass Co., custom order
- Three [REDACTED]: ceiling mount (main room), [REDACTED] (bedroom), [REDACTED] (kitchen)
- Blacklight fixtures for [REDACTED]

SECURITY:
- Dead bolt (front door) + chain
- Telephone: [REDACTED] (cover line)
- Emergency egress: [REDACTED]

NOTE: Under no circumstances should subjects be permitted to enter the [REDACTED].`,
    initialRedactionCivilian: 65,
    initialRedactionOperative: 10,
    civilianFraming: 'Behind a Toulouse-Lautrec poster, a technical diagram of... this apartment? With annotations about mirrors and hidden microphones.',
    operativeFraming: 'The safehouse layout schematic. You helped design this setup yourself.',
    visualPrompt: 'A CIA safehouse floor plan blueprint from the 1950s, technical drawing, annotations, CONFIDENTIAL stamp',
    description: 'Technical specifications and floor plan for the Midnight Climax safehouse at 225 Chestnut Street.',
  },

  budget_voucher: {
    documentId: 'budget_voucher',
    name: 'CIA Budget Voucher',
    hallucinationName: 'Receipt From Purgatory',
    classificationLevel: 'CONFIDENTIAL',
    documentDate: 'May 22, 1954',
    documentFrom: 'Comptroller, Technical Services Staff',
    documentTo: 'Finance Division, CIA',
    documentSubject: 'Quarterly Expenditure Report — Subproject 3',
    documentBody: `BUDGET VOUCHER — Q2 1954

PROJECT: MKULTRA/Subproject 3 (Operation MIDNIGHT CLIMAX)
FIELD OFFICE: San Francisco, CA
PERIOD: April 1 — June 30, 1954

EXPENDITURES:
Rent (225 Chestnut St.).................$375.00
Rent (apt. 2, observation post).........$250.00
Pharmaceutical supplies (LSD-25)........$840.00
Recording equipment maintenance..........$125.00
Furniture & decor (cover maintenance)....$215.00
Liquor & entertainment...................$487.50
Payments to female associates............$1,200.00
Taxi fares (subject transport)...........$68.00
Telephone service........................$42.00
Miscellaneous operational expenses.......$397.50

TOTAL Q2 EXPENDITURES: $4,000.00

COVER ACCOUNT: Society for the Investigation of Human Ecology
APPROVED BY: [signature] S. Gottlieb

NOTE: "Female associates" refers to professional women recruited by White for luring subjects. Payments made in cash, no receipts required per standing operational directive.`,
    documentRedactedBody: `BUDGET VOUCHER — Q2 1954

PROJECT: [REDACTED]/Subproject [REDACTED] (Operation [REDACTED])
FIELD OFFICE: [REDACTED], CA
PERIOD: [REDACTED]

EXPENDITURES:
Rent ([REDACTED]).......................[REDACTED]
Rent (apt. 2, [REDACTED])...............[REDACTED]
Pharmaceutical supplies ([REDACTED])....[REDACTED]
Recording equipment maintenance..........[REDACTED]
Furniture & decor ([REDACTED])...........[REDACTED]
Liquor & entertainment...................[REDACTED]
Payments to [REDACTED]...................[REDACTED]
Taxi fares ([REDACTED])..................[REDACTED]
Telephone service........................[REDACTED]
Miscellaneous operational expenses.......[REDACTED]

TOTAL Q2 EXPENDITURES: [REDACTED]

COVER ACCOUNT: [REDACTED]
APPROVED BY: [signature] [REDACTED]

NOTE: "[REDACTED]" refers to [REDACTED] recruited by [REDACTED] for [REDACTED]. Payments made in cash, no receipts required per [REDACTED].`,
    initialRedactionCivilian: 75,
    initialRedactionOperative: 20,
    civilianFraming: 'A crumpled financial document in the wastebasket. Line items for liquor, drugs, and something called "female associates."',
    operativeFraming: 'The quarterly budget report. Gottlieb always complains about the liquor expenses but signs off anyway.',
    visualPrompt: 'A CIA budget voucher from the 1950s, financial ledger style, typewritten, CONFIDENTIAL stamp',
    description: 'Quarterly expenditure report for Operation Midnight Climax, detailing payments for drugs, rent, and recruited women.',
  },

  kubark_extract: {
    documentId: 'kubark_extract',
    name: 'KUBARK Interrogation Extract',
    hallucinationName: 'Manual of Torments',
    classificationLevel: 'SECRET',
    documentDate: 'July 1963',
    documentFrom: 'Central Intelligence Agency',
    documentTo: 'Authorized Personnel Only',
    documentSubject: 'KUBARK Counterintelligence Interrogation — Chapter IX Extract',
    documentBody: `KUBARK COUNTERINTELLIGENCE INTERROGATION — EXTRACT

CHAPTER IX: THE COERCIVE COUNTERINTELLIGENCE INTERROGATION OF RESISTANT SOURCES

The purpose of all coercive techniques is to induce psychological regression in the subject by bringing a superior outside force to bear upon his will to resist.

The following techniques have been developed through field experience and controlled laboratory testing:

1. ARREST: The manner and timing of arrest can contribute to the interrogatee's sense of shock and disorientation.

2. DEPRIVATION OF SENSORY STIMULI: Solitary confinement, reduced light, soundproofing. Extended sessions produce hallucinations in 48-72 hours.

3. THREATS AND FEAR: The threat of coercion usually weakens resistance more effectively than coercion itself.

4. NARCOSIS: The use of pharmacological agents to induce compliance. LSD-25 has shown variable results — some subjects become more resistant, others highly suggestible. Research continues under MKULTRA.

5. HYPNOSIS: Most effective when combined with narcosis. Subject retention of post-hypnotic suggestions varies between 40-70%.

NOTE: These techniques must only be employed with prior approval from Headquarters. Field personnel are reminded that their use without authorization constitutes a violation of operational security.`,
    documentRedactedBody: `KUBARK COUNTERINTELLIGENCE INTERROGATION — EXTRACT

CHAPTER IX: THE [REDACTED] INTERROGATION OF RESISTANT SOURCES

The purpose of all [REDACTED] techniques is to induce [REDACTED] in the subject by bringing a superior outside force to bear upon his will to resist.

The following techniques have been developed through [REDACTED] and [REDACTED]:

1. ARREST: The manner and timing of arrest can contribute to the [REDACTED] sense of [REDACTED].

2. DEPRIVATION OF SENSORY STIMULI: [REDACTED]. Extended sessions produce [REDACTED] in [REDACTED] hours.

3. THREATS AND FEAR: The threat of [REDACTED] usually weakens resistance more effectively than [REDACTED] itself.

4. NARCOSIS: The use of [REDACTED] to induce compliance. [REDACTED] has shown variable results — some subjects become more resistant, others [REDACTED]. Research continues under [REDACTED].

5. HYPNOSIS: Most effective when combined with [REDACTED]. Subject retention of [REDACTED] varies between [REDACTED].

NOTE: These techniques must only be employed with prior approval from [REDACTED]. Field personnel are reminded that their use without authorization constitutes a [REDACTED].`,
    initialRedactionCivilian: 80,
    initialRedactionOperative: 35,
    civilianFraming: 'A manual of some kind, its spine cracked from use. The clinical language describes things that make your stomach turn.',
    operativeFraming: 'An extract from the KUBARK manual. Required reading for anyone in the interrogation business.',
    visualPrompt: 'A SECRET CIA interrogation manual extract from the 1960s, clinical typewriter text, government formatting',
    description: 'Extract from the KUBARK interrogation manual describing coercive techniques including drug-assisted questioning.',
  },

  surveillance_log: {
    documentId: 'surveillance_log',
    name: 'Surveillance Log — Subject 14',
    hallucinationName: 'Someone Else\'s Nightmare',
    classificationLevel: 'SECRET',
    documentDate: 'May 30, 1954',
    documentFrom: 'G.H. White, Field Operative',
    documentTo: 'Chemical Division, TSS',
    documentSubject: 'Observation Log — Subject 14, Session of May 29, 1954',
    documentBody: `OBSERVATION LOG — OPERATION MIDNIGHT CLIMAX

SUBJECT: Male, approx. 35, Caucasian. Merchant seaman. Met at Vesuvio Cafe.
RECRUITED BY: "Gretchen" (female associate)
COMPOUND ADMINISTERED: LSD-25, 80 mcg, in gin and tonic. Time: 2215 hrs.

OBSERVATION TIMELINE:
2215 — Subject unaware. Normal conversation.
2240 — First signs: Subject loosens collar, comments room feels warm.
2255 — Onset confirmed. Subject stares at hands, says "the lines are moving."
2310 — Subject becomes animated. Talks rapidly about childhood in Minnesota.
2330 — Paranoia phase. Subject asks Gretchen "who are you really?"
2345 — Subject attempts to leave. Gretchen redirects. Subject sits back down.
0015 — Peak effect. Subject weeping. Says he can see "the shape of time."
0045 — Subject calm. Reveals information about shipping routes from Vladivostok.
0130 — Subject falls asleep on couch.
0200 — Session terminated. Subject transported to alley near Embarcadero. Will wake with apparent hangover. No memory of safehouse expected.

INTELLIGENCE VALUE: Low-moderate. Shipping route information forwarded to Soviet Division for assessment.

SUBJECT STATUS: Released. No follow-up required.`,
    documentRedactedBody: `OBSERVATION LOG — OPERATION [REDACTED]

SUBJECT: Male, approx. [REDACTED], Caucasian. [REDACTED]. Met at [REDACTED].
RECRUITED BY: "[REDACTED]" (female associate)
COMPOUND ADMINISTERED: [REDACTED], [REDACTED] mcg, in [REDACTED]. Time: 2215 hrs.

OBSERVATION TIMELINE:
2215 — Subject unaware. Normal conversation.
2240 — First signs: Subject loosens collar, comments room feels warm.
2255 — Onset confirmed. Subject stares at hands, says "[REDACTED]."
2310 — Subject becomes animated. Talks rapidly about [REDACTED].
2330 — [REDACTED] phase. Subject asks [REDACTED] "who are you really?"
2345 — Subject attempts to leave. [REDACTED] redirects. Subject sits back down.
0015 — Peak effect. Subject weeping. Says he can see "[REDACTED]."
0045 — Subject calm. Reveals information about [REDACTED].
0130 — Subject falls asleep on couch.
0200 — Session terminated. Subject transported to [REDACTED]. Will wake with apparent [REDACTED]. No memory of safehouse expected.

INTELLIGENCE VALUE: [REDACTED]. [REDACTED] forwarded to [REDACTED] for assessment.

SUBJECT STATUS: Released. No follow-up required.`,
    initialRedactionCivilian: 70,
    initialRedactionOperative: 15,
    civilianFraming: 'A log of some kind, like a doctor\'s case notes. But as you read, you realize — this describes someone being watched. Someone drugged. Someone like you.',
    operativeFraming: 'Last week\'s surveillance log. Subject 14 was a bust, intel-wise, but the session protocols worked perfectly.',
    visualPrompt: 'A CIA surveillance observation log from the 1950s, handwritten times and notes, SECRET stamp, clinical notation',
    description: 'Detailed observation log of an unwitting LSD test subject at the Midnight Climax safehouse.',
  },

  dulles_authorization: {
    documentId: 'dulles_authorization',
    name: 'Dulles Authorization Letter',
    hallucinationName: 'Decree From On High',
    classificationLevel: 'TOP SECRET',
    documentDate: 'April 3, 1953',
    documentFrom: 'Allen W. Dulles, Director of Central Intelligence',
    documentTo: 'Deputy Director of Plans',
    documentSubject: 'Authorization of MKULTRA Program',
    documentBody: `FROM THE DESK OF THE DIRECTOR OF CENTRAL INTELLIGENCE

I have reviewed the proposal submitted by Dr. Sidney Gottlieb and the Technical Services Staff regarding a comprehensive program of research into chemical, biological, and radiological methods of influencing and controlling human behavior.

Given the current threat assessment regarding Soviet and Chinese advances in brainwashing and interrogation techniques — as demonstrated by the disturbing confessions of American POWs in Korea — I am authorizing the establishment of a unified program under the cryptonym MKULTRA.

This authorization encompasses:
1. All research into psychochemical compounds for intelligence applications
2. Field testing programs as deemed necessary by TSS
3. Establishment of financial cutout mechanisms to shield Agency involvement
4. Recruitment of academic and medical institutions as unwitting participants

This program is to receive the highest possible security classification. Normal channels of financial oversight and project review are hereby waived. Dr. Gottlieb will report directly to my office.

The urgency of the Soviet threat requires that we explore every possible avenue. We cannot afford an interrogation gap.

Allen W. Dulles
Director of Central Intelligence`,
    documentRedactedBody: `FROM THE DESK OF THE [REDACTED]

I have reviewed the proposal submitted by [REDACTED] and the [REDACTED] regarding a comprehensive program of research into [REDACTED] methods of influencing and controlling [REDACTED].

Given the current threat assessment regarding [REDACTED] advances in [REDACTED] — as demonstrated by the disturbing [REDACTED] of American POWs in [REDACTED] — I am authorizing the establishment of a unified program under the cryptonym [REDACTED].

This authorization encompasses:
1. All research into [REDACTED] for intelligence applications
2. Field testing programs as deemed necessary by [REDACTED]
3. Establishment of [REDACTED] to shield Agency involvement
4. Recruitment of [REDACTED] as unwitting participants

This program is to receive the highest possible security classification. Normal channels of [REDACTED] are hereby waived. [REDACTED] will report directly to my office.

The urgency of the [REDACTED] threat requires that we explore every possible avenue. We cannot afford [REDACTED].

[REDACTED]
[REDACTED]`,
    initialRedactionCivilian: 90,
    initialRedactionOperative: 45,
    civilianFraming: 'A letter on heavy cream stationery, the kind used by powerful men. The signature at the bottom carries the weight of terrible authority.',
    operativeFraming: 'The Dulles authorization letter. The document that started it all. You\'ve seen copies but never the original.',
    visualPrompt: 'A TOP SECRET letter from CIA Director Allen Dulles, 1953, heavy cream stationery, formal letterhead, signature',
    description: 'The original authorization letter from CIA Director Allen Dulles establishing the MKULTRA program.',
  },

  lafitte_instructions: {
    documentId: 'lafitte_instructions',
    name: 'Lafitte Procurement Instructions',
    hallucinationName: 'Shopping List for the Damned',
    classificationLevel: 'CONFIDENTIAL',
    documentDate: 'February 10, 1954',
    documentFrom: 'G.H. White',
    documentTo: '"Lafitte" (female associate)',
    documentSubject: 'Operational Instructions — Subject Recruitment',
    documentBody: `TO: Lafitte

Here are your instructions for tonight and subsequent evenings.

LOCATION: Vesuvio Cafe, Columbus Ave. Arrive no later than 2100 hrs.

TARGET PROFILE: Single males, preferably transient — sailors, traveling salesmen, drifters. Men who won't be missed for a night and won't file complaints. Avoid locals, regulars, anyone who looks like they have a badge.

PROCEDURE:
1. Engage target in conversation. Establish rapport. Buy drinks if necessary — tab goes to the usual account.
2. When the mark is comfortable, signal me (adjust your hat) and I will approach to "join the conversation."
3. During the social confusion, I will dose the subject's drink. Continue conversation for 20-30 minutes.
4. Suggest relocating to "my friend's place on Telegraph Hill." Take taxi. I will follow separately.
5. At the apartment, keep the subject engaged while effects manifest. Encourage conversation. The microphones do the rest.

PAYMENT: $100 per successful subject delivery. Cash. No receipts.

IMPORTANT: You are never to mention my real name, the Agency, or the nature of the program. As far as you know, this is a private research project. If questioned by police, you know nothing.

— M.H.`,
    documentRedactedBody: `TO: [REDACTED]

Here are your instructions for tonight and subsequent evenings.

LOCATION: [REDACTED], Columbus Ave. Arrive no later than [REDACTED] hrs.

TARGET PROFILE: Single males, preferably [REDACTED] — [REDACTED]. Men who won't be missed for a night and won't [REDACTED]. Avoid [REDACTED].

PROCEDURE:
1. Engage target in conversation. Establish rapport. Buy drinks if necessary — [REDACTED].
2. When the mark is comfortable, signal me ([REDACTED]) and I will approach to "[REDACTED]."
3. During the social confusion, I will dose the subject's [REDACTED]. Continue conversation for [REDACTED] minutes.
4. Suggest relocating to "[REDACTED]." Take taxi. I will follow separately.
5. At the apartment, keep the subject engaged while [REDACTED]. Encourage conversation. The [REDACTED] do the rest.

PAYMENT: [REDACTED] per successful [REDACTED]. Cash. No receipts.

IMPORTANT: You are never to mention [REDACTED], the [REDACTED], or the nature of the [REDACTED]. As far as you know, this is [REDACTED]. If questioned by police, you know nothing.

— [REDACTED]`,
    initialRedactionCivilian: 60,
    initialRedactionOperative: 10,
    civilianFraming: 'Instructions written in a hurried hand, addressed to a woman. You read with growing horror as you realize — this describes tonight. This describes what happened to you.',
    operativeFraming: 'Standing instructions for the girls. You wrote these yourself. Clean, efficient, professional.',
    visualPrompt: 'Handwritten instructions on notepad paper from the 1950s, hasty but legible cursive, operational tone',
    description: 'Operational instructions from George White to a female associate for luring unwitting subjects to the safehouse.',
  },

  sandoz_invoice: {
    documentId: 'sandoz_invoice',
    name: 'Sandoz LSD Invoice',
    hallucinationName: 'Bill of Sale for Madness',
    classificationLevel: 'CONFIDENTIAL',
    documentDate: 'January 28, 1954',
    documentFrom: 'Sandoz Chemical Works, Basel',
    documentTo: 'Josiah Macy Jr. Foundation (c/o TSS)',
    documentSubject: 'Invoice #4721 — Lysergic Acid Diethylamide',
    documentBody: `SANDOZ CHEMICAL WORKS
Lichtstrasse 35, Basel, Switzerland

INVOICE #4721
Date: 28 January 1954

BILL TO: Josiah Macy Jr. Foundation
         565 Park Avenue
         New York, N.Y.

SHIP TO: [Same]

ITEM: Delysid (LSD-25), pharmaceutical grade
LOT: A-4721
QUANTITY: 100 grams
UNIT PRICE: $18.50 per gram
SUBTOTAL: $1,850.00

SHIPPING (Air freight, insured): $124.00
TOTAL DUE: $1,974.00

TERMS: Net 30 days

NOTE: This quantity represents approximately 1,000,000 (one million) individual doses at standard research dosage of 100 micrograms.

Thank you for your continued patronage. Dr. Hofmann sends his regards and requests feedback on research applications.

Sandoz Chemical Works
Pharmaceutical Division`,
    documentRedactedBody: `SANDOZ CHEMICAL WORKS
[REDACTED], Basel, Switzerland

INVOICE #[REDACTED]
Date: [REDACTED]

BILL TO: [REDACTED]
         [REDACTED]
         New York, N.Y.

SHIP TO: [Same]

ITEM: [REDACTED] ([REDACTED]), pharmaceutical grade
LOT: [REDACTED]
QUANTITY: [REDACTED] grams
UNIT PRICE: [REDACTED] per gram
SUBTOTAL: [REDACTED]

SHIPPING ([REDACTED]): [REDACTED]
TOTAL DUE: [REDACTED]

TERMS: Net 30 days

NOTE: This quantity represents approximately [REDACTED] individual doses at standard research dosage of [REDACTED].

Thank you for your continued patronage. [REDACTED] sends his regards and requests feedback on [REDACTED].

[REDACTED]
Pharmaceutical Division`,
    initialRedactionCivilian: 55,
    initialRedactionOperative: 10,
    civilianFraming: 'A commercial invoice, surprisingly mundane. From a Swiss chemical company. The quantities listed are staggering.',
    operativeFraming: 'The Sandoz invoice routed through the Macy Foundation. Standard procurement channel. A million doses for under two grand — the Agency gets a hell of a deal.',
    visualPrompt: 'A commercial invoice from Sandoz Chemical Works Switzerland, 1954, typed on business letterhead, professional format',
    description: 'Invoice from Sandoz Chemical Works for 100 grams of LSD-25, approximately one million doses.',
  },

  helms_destruction: {
    documentId: 'helms_destruction',
    name: 'Helms Destruction Order',
    hallucinationName: 'Ashes of the Truth',
    classificationLevel: 'TOP SECRET',
    documentDate: 'January 30, 1973',
    documentFrom: 'Richard Helms, Director of Central Intelligence',
    documentTo: 'Deputy Director of Science and Technology',
    documentSubject: 'Disposition of MKULTRA Files',
    documentBody: `MEMORANDUM — DESTROY AFTER READING

In light of ongoing Congressional inquiries and the current political climate, I am ordering the immediate destruction of all files, records, and documentation related to the MKULTRA program and all associated subprojects.

This includes:
- All project proposals and authorization memoranda
- All financial records and budget documentation
- All research reports and field operation logs
- All correspondence between TSS and participating institutions
- All subject observation records and medical data

The destruction is to be carried out under the supervision of Dr. Gottlieb prior to his retirement on March 31.

NOTE: A small number of financial records may survive in other filing systems. These are considered an acceptable risk as they contain no operational detail.

It is essential that this action be completed before any Congressional subcommittee gains subpoena authority over Agency records. The alternative — full disclosure — is not acceptable.

This memorandum itself is to be destroyed upon completion of the above actions.

R. Helms`,
    documentRedactedBody: `MEMORANDUM — [REDACTED]

In light of ongoing [REDACTED] and the current political climate, I am ordering the immediate [REDACTED] of all files, records, and documentation related to the [REDACTED] program and all associated subprojects.

This includes:
- All project proposals and [REDACTED]
- All financial records and [REDACTED]
- All research reports and [REDACTED]
- All correspondence between [REDACTED] and participating institutions
- All subject observation records and [REDACTED]

The [REDACTED] is to be carried out under the supervision of [REDACTED] prior to [REDACTED] retirement on [REDACTED].

NOTE: A small number of [REDACTED] may survive in other filing systems. These are considered [REDACTED] as they contain no [REDACTED].

It is essential that this action be completed before any [REDACTED] gains [REDACTED] over Agency records. The alternative — [REDACTED] — is not acceptable.

This memorandum itself is to be [REDACTED] upon completion of the above actions.

[REDACTED]`,
    initialRedactionCivilian: 85,
    initialRedactionOperative: 50,
    civilianFraming: 'A document from a different era — 1973. How did it get here? The paper feels wrong, too new. An order to destroy everything. Everything about... this.',
    operativeFraming: 'A document from the future — 1973. This shouldn\'t exist yet. An order from the Director himself to burn everything. Your work, your records, all of it — destined for the incinerator.',
    visualPrompt: 'A TOP SECRET CIA memorandum from 1973, ordering destruction of records, heavy security markings, ominous tone',
    description: 'Richard Helms\' 1973 order to destroy all MKULTRA records before Congressional investigation. A document from the future.',
  },

  church_testimony: {
    documentId: 'church_testimony',
    name: 'Church Committee Testimony',
    hallucinationName: 'Voices of the Unborn Future',
    classificationLevel: 'CONFIDENTIAL',
    documentDate: 'September 16, 1977',
    documentFrom: 'Senate Select Committee on Intelligence',
    documentTo: 'Public Record',
    documentSubject: 'Testimony of Admiral Stansfield Turner, DCI',
    documentBody: `UNITED STATES SENATE
SELECT COMMITTEE TO STUDY GOVERNMENTAL OPERATIONS
WITH RESPECT TO INTELLIGENCE ACTIVITIES

HEARING — SEPTEMBER 16, 1977

TESTIMONY OF ADMIRAL STANSFIELD TURNER, DIRECTOR OF CENTRAL INTELLIGENCE:

"MKULTRA was a program concerned with research and development of chemical, biological, and radiological materials capable of employment in clandestine operations to control human behavior.

The program consisted of some 149 subprojects which the Agency contracted out to various universities, research foundations, and similar institutions. At least 80 institutions and 185 private researchers participated.

The most tragic aspect of this program involved the testing of LSD and other drugs on unwitting subjects. In Operation Midnight Climax, CIA operatives lured unsuspecting individuals to safehouses in San Francisco and New York, where they were administered LSD without their knowledge while CIA operatives observed from behind one-way mirrors.

We have identified approximately 7,000 persons who may have been unwitting subjects of these tests. We are unable to determine the full scope because the Director ordered the destruction of the records in 1973.

I assure the Committee that the CIA of today would never engage in such activities."

[END OF EXCERPT]`,
    documentRedactedBody: `UNITED STATES SENATE
SELECT COMMITTEE TO STUDY GOVERNMENTAL OPERATIONS
WITH RESPECT TO INTELLIGENCE ACTIVITIES

HEARING — [REDACTED]

TESTIMONY OF [REDACTED], [REDACTED]:

"[REDACTED] was a program concerned with research and development of [REDACTED] materials capable of employment in [REDACTED] to control [REDACTED].

The program consisted of some [REDACTED] subprojects which the Agency contracted out to various [REDACTED]. At least [REDACTED] institutions and [REDACTED] private researchers participated.

The most tragic aspect of this program involved the testing of [REDACTED] on unwitting subjects. In Operation [REDACTED], CIA operatives lured [REDACTED] to safehouses in [REDACTED], where they were administered [REDACTED] while CIA operatives observed from behind [REDACTED].

We have identified approximately [REDACTED] persons who may have been unwitting subjects of these tests. We are unable to determine the full scope because [REDACTED] ordered the destruction of the records in [REDACTED].

I assure the Committee that [REDACTED] would never engage in such activities."

[END OF EXCERPT]`,
    initialRedactionCivilian: 70,
    initialRedactionOperative: 50,
    civilianFraming: 'Testimony from a Congressional hearing — dated 1977. Twenty-three years in the future. Someone is reading your story into the public record. You are a footnote in a government atrocity.',
    operativeFraming: 'Senate testimony from 1977. Your operation, laid bare before Congress. Everything you did, every subject you dosed — it all comes out. Eventually.',
    visualPrompt: 'US Senate committee hearing transcript from 1977, government printing office format, official header',
    description: 'Congressional testimony revealing MKULTRA to the public, from 23 years in the future.',
  },

  black_notebook: {
    documentId: 'black_notebook',
    name: 'The Black Notebook',
    hallucinationName: 'The Book of the Dead',
    classificationLevel: 'TOP SECRET',
    documentDate: 'Undated',
    documentFrom: 'Unknown',
    documentTo: 'N/A',
    documentSubject: 'Subject Registry — Operation Midnight Climax',
    documentBody: `THE BLACK NOTEBOOK

A leather-bound ledger. Each page a person. Each person a night they cannot remember.

SUBJECT 1 — Male, sailor, USN. Nov 12, 1953. 75mcg. Duration 9hrs. No intel value.
SUBJECT 2 — Male, traveling salesman. Nov 19, 1953. 80mcg. Duration 11hrs. Subject wept for 3 hours. Low value.
SUBJECT 3 — Male, dockworker. Nov 25, 1953. 100mcg. Duration 8hrs. Violent reaction. Restrained. No follow-up.
SUBJECT 4 — Female, waitress. Dec 3, 1953. 60mcg. Duration 7hrs. First female subject. Gottlieb wants more data on gender differences.
SUBJECT 5 — Male, merchant marine. Dec 10, 1953. 90mcg. Duration 10hrs. Provided shipping intelligence (Soviet routes). Moderate value.
...
SUBJECT 12 — Male, musician. Apr 8, 1954. 100mcg. Duration 12hrs. Subject produced remarkable artwork while under influence. No intel value but "fascinating" per Gottlieb.
SUBJECT 13 — Male, unknown profession. May 15, 1954. 120mcg. Duration 14hrs. Subject had severe psychotic episode. Hospitalized under cover story.
SUBJECT 14 — Male, merchant seaman. May 29, 1954. 80mcg. Duration 8hrs. Routine session.

[Pages continue. The handwriting grows more careless as the entries progress. By Subject 30, the notations are almost illegible — hasty, mechanical, as if the recorder has stopped seeing subjects as people.]

CURRENT TOTAL: 47 subjects processed.
HOSPITALIZATIONS: 3
DEATHS: 0 (confirmed)
INTELLIGENCE VALUE (cumulative): Minimal.`,
    documentRedactedBody: `THE BLACK NOTEBOOK

A leather-bound ledger. Each page a person. Each person a night they cannot remember.

SUBJECT 1 — [REDACTED], [REDACTED]. [REDACTED]. [REDACTED]mcg. Duration [REDACTED]hrs. No intel value.
SUBJECT 2 — [REDACTED]. [REDACTED]. [REDACTED]mcg. Duration [REDACTED]hrs. Subject [REDACTED]. Low value.
SUBJECT 3 — [REDACTED]. [REDACTED]. [REDACTED]mcg. Duration [REDACTED]hrs. [REDACTED] reaction. [REDACTED]. No follow-up.
SUBJECT 4 — [REDACTED]. [REDACTED]. [REDACTED]mcg. Duration [REDACTED]hrs. First [REDACTED] subject. [REDACTED] wants more data on [REDACTED].
SUBJECT 5 — [REDACTED]. [REDACTED]. [REDACTED]mcg. Duration [REDACTED]hrs. [REDACTED]. Moderate value.
...
SUBJECT 12 — [REDACTED]. [REDACTED]. [REDACTED]mcg. Duration [REDACTED]hrs. Subject produced [REDACTED] while under influence. [REDACTED].
SUBJECT 13 — [REDACTED]. [REDACTED]. [REDACTED]mcg. Duration [REDACTED]hrs. Subject had [REDACTED]. Hospitalized under [REDACTED].
SUBJECT 14 — [REDACTED]. [REDACTED]. [REDACTED]mcg. Duration [REDACTED]hrs. Routine session.

[Pages continue. The handwriting grows more careless as the entries progress.]

CURRENT TOTAL: [REDACTED] subjects processed.
HOSPITALIZATIONS: [REDACTED]
DEATHS: [REDACTED]
INTELLIGENCE VALUE (cumulative): [REDACTED].`,
    initialRedactionCivilian: 95,
    initialRedactionOperative: 60,
    civilianFraming: 'Hidden beneath the floorboards — a black leather notebook. A registry of human beings treated as laboratory specimens. You realize with dawning horror: there is an empty line waiting for your name.',
    operativeFraming: 'The master subject log. White is supposed to keep this locked up. Forty-seven and counting. The numbers are impressive, even if the intelligence yield is... disappointing.',
    visualPrompt: 'A black leather-bound notebook from the 1950s, handwritten entries, subject numbers, clinical notation, ominous',
    description: 'The master registry of every unwitting subject dosed at the Midnight Climax safehouse. The darkest document in the collection.',
  },
};

// ===========================
// DISCOVERY RULES
// ===========================

export const DISCOVERY_RULES: DiscoveryRule[] = [
  // --- THE PAD (safehouse) ---
  { documentId: 'safehouse_blueprint',   nodeIds: ['pad'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 1 },
  { documentId: 'surveillance_log',      nodeIds: ['pad'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 2 },
  { documentId: 'white_diary',           nodeIds: ['pad'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 3 },
  { documentId: 'lsd_protocol',          nodeIds: ['pad'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 4 },
  { documentId: 'budget_voucher',        nodeIds: ['pad'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 5 },
  { documentId: 'lafitte_instructions',  nodeIds: ['pad'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 6 },
  { documentId: 'black_notebook',        nodeIds: ['pad'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 99, requiresSearchCount: 3 },

  // --- VESUVIO CAFE ---
  { documentId: 'lafitte_instructions',  nodeIds: ['vesuvio'], phases: ['THE_LURE'], roles: ['CIVILIAN'], priority: 1 },
  { documentId: 'sandoz_invoice',        nodeIds: ['vesuvio'], phases: ['THE_LURE', 'THE_CLIMAX'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 2 },

  // --- CITY LIGHTS BOOKS ---
  { documentId: 'kubark_extract',        nodeIds: ['city_lights'], phases: ['THE_LURE', 'THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 1 },
  { documentId: 'church_testimony',      nodeIds: ['city_lights'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 2 },

  // --- TELEGRAPH HILL ---
  { documentId: 'olson_report',          nodeIds: ['telegraph'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 1 },
  { documentId: 'dulles_authorization',  nodeIds: ['telegraph'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 2 },

  // --- WAREHOUSE ---
  { documentId: 'subproject_index',      nodeIds: ['warehouse'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 1 },
  { documentId: 'gottlieb_memo',         nodeIds: ['warehouse'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 2 },
  { documentId: 'helms_destruction',     nodeIds: ['warehouse'], phases: ['ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 3 },

  // --- CHINATOWN ---
  { documentId: 'sandoz_invoice',        nodeIds: ['chinatown'], phases: ['THE_LURE', 'THE_CLIMAX'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 1 },

  // --- BLACK CAT ---
  { documentId: 'helms_destruction',     nodeIds: ['black_cat'], phases: ['THE_CLIMAX', 'ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 1 },
  { documentId: 'church_testimony',      nodeIds: ['black_cat'], phases: ['ESCAPE'], roles: ['CIVILIAN', 'OPERATIVE'], priority: 2 },
];

// ===========================
// HELPER: Build an Item from a DocumentRecord
// ===========================

export function buildDocumentItem(record: DocumentRecord, role: 'CIVILIAN' | 'OPERATIVE'): Item {
  const initialRedaction = role === 'CIVILIAN' ? record.initialRedactionCivilian : record.initialRedactionOperative;

  return {
    id: `doc-${record.documentId}-${Date.now()}`,
    name: record.name,
    description: record.description,
    visualPrompt: record.visualPrompt,
    isClue: true,
    isHidden: true,
    hallucinationName: record.hallucinationName,
    // Document fields
    isDocument: true,
    documentId: record.documentId,
    classificationLevel: record.classificationLevel,
    redactionLevel: initialRedaction,
    documentDate: record.documentDate,
    documentFrom: record.documentFrom,
    documentTo: record.documentTo,
    documentSubject: record.documentSubject,
    documentBody: record.documentBody,
    documentRedactedBody: record.documentRedactedBody,
    operativeFraming: record.operativeFraming,
    civilianFraming: record.civilianFraming,
  };
}
