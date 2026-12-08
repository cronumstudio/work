/**
 * The instruction for an assistant, for Cronum Work in one text: what
 * cronumstudio.com/work/ shows under Connect, Settings › Your AI and the first
 * start (public/js/home.js), asked from `GET /api/ai-instruction?lang=xx`, and
 * `&modules=tasks,notes` for only some modules (the site's boxes, the ones
 * someone uses). The site keeps no copy of its own, so a change in a module
 * reaches Settings and the site at once.
 *
 * Its lines are the modules' own: each module's standing instruction, the one
 * Settings › Your AI shows (the key its public/js/standing.js names, in its
 * catalog, whose English is STANDING_INSTRUCTION in its server/mcp-prompts.js).
 * Through Work's one connector its tools carry the module's prefix
 * (`add_task` in Tasks is `tasks_add_task`), so they are written that way here.
 * The lines name the modules, not their tools (the connector describes the
 * tools), but a tool a line names gets its prefix all the same, as the host writes it in the
 * modules' own texts (suite-core host.js prefixNames).
 * A line every module says (what to do with an ambiguous name) is said once, last.
 * Before the lines, Work's own introduction (INTRO): what it is, naming only the
 * modules asked for, and to save it.
 */
import fs from 'node:fs';
import { prefixNames } from './suite/host.js';

const LANGUAGES = Object.freeze(['en', 'es', 'fr', 'de', 'it']);

/**
 * Work's introduction, a paragraph each, in every language the site has: `{what}` is the modules
 * the prompt is for, each as a phrase of MODULES ("my tasks (Tasks)"), and `{names}` their names,
 * "or" between them; one module, it names only that one.
 */
const INTRO = {
  en: [
    "I've connected you to Cronum Work: {what}. I want you to use it on your own from now on, also in future sessions.",
    "If you can keep memory or standing instructions, save the instruction below there, in my language. Show it to me first and save it when I confirm. If you already have instructions about {names}, replace them with this one. If you can't keep anything between sessions, tell me where I can paste it myself.",
  ],
  es: [
    'Te he conectado a Cronum Work: {what}. Quiero que lo uses por tu cuenta a partir de ahora, también en futuras sesiones.',
    'Si puedes guardar memoria o instrucciones permanentes, guarda ahí la instrucción de abajo, en mi idioma. Enséñamela primero y guárdala cuando te lo confirme. Si ya tienes instrucciones sobre {names}, sustitúyelas por esta. Si no puedes guardar nada entre sesiones, dime dónde puedo pegarla yo.',
  ],
  fr: [
    'Je t’ai connecté à Cronum Work : {what}. Je veux que tu t’en serves de toi-même à partir de maintenant, y compris dans les prochaines sessions.',
    'Si tu peux garder une mémoire ou des instructions permanentes, enregistre-y l’instruction ci-dessous, dans ma langue. Montre-la-moi d’abord et enregistre-la quand je confirme. Si tu as déjà des instructions sur {names}, remplace-les par celle-ci. Si tu ne peux rien garder d’une session à l’autre, dis-moi où la coller moi-même.',
  ],
  de: [
    'Ich habe dich mit Cronum Work verbunden: {what}. Ich möchte, dass du es ab jetzt von selbst nutzt, auch in künftigen Sitzungen.',
    'Wenn du ein Gedächtnis oder dauerhafte Anweisungen speichern kannst, speichere die Anweisung unten dort, in meiner Sprache. Zeig sie mir zuerst und speichere sie, wenn ich bestätige. Wenn du schon Anweisungen zu {names} hast, ersetze sie durch diese. Wenn du zwischen Sitzungen nichts behalten kannst, sag mir, wo ich sie selbst einfügen kann.',
  ],
  it: [
    'Ti ho collegato a Cronum Work: {what}. Voglio che da ora in poi lo usi di tua iniziativa, anche nelle sessioni future.',
    'Se puoi conservare memoria o istruzioni permanenti, salva lì l’istruzione qui sotto, nella mia lingua. Mostramela prima e salvala quando confermo. Se hai già istruzioni su {names}, sostituiscile con questa. Se non puoi conservare nulla tra una sessione e l’altra, dimmi dove posso incollarla io.',
  ],
};

/** What each module is to the person, in the introduction's words; a module not here is its name. */
const MODULES = {
  en: { tasks: 'my tasks (Tasks)', projects: 'my plans (Projects)', next: 'my log of project progress (Next)', notes: 'my notebook (Notes)' },
  es: { tasks: 'mis tareas (Tasks)', projects: 'mis planes (Projects)', next: 'mi registro del avance de mis proyectos (Next)', notes: 'mi libreta (Notes)' },
  fr: { tasks: 'mes tâches (Tasks)', projects: 'mes plans (Projects)', next: 'mon journal d’avancement des projets (Next)', notes: 'mon carnet (Notes)' },
  de: { tasks: 'meine Aufgaben (Tasks)', projects: 'meine Pläne (Projects)', next: 'mein Protokoll zum Projektfortschritt (Next)', notes: 'mein Notizbuch (Notes)' },
  it: { tasks: 'le mie attività (Tasks)', projects: 'i miei piani (Projects)', next: 'il registro dei progressi dei miei progetti (Next)', notes: 'il mio taccuino (Notes)' },
};

/** A module's name as the introduction writes it: Tasks, Projects… */
const NAMES = { tasks: 'Tasks', projects: 'Projects', next: 'Next', notes: 'Notes' };

/** Lists as each language writes them ("a, b and c"; British English, without the last comma). */
const listOf = (lang, items, type) => new Intl.ListFormat(lang === 'en' ? 'en-GB' : lang, { type }).format(items);

/** The introduction in `lang` for these modules (their mounts, in order). */
function introFor(lang, mounts) {
  const what = listOf(lang, mounts.map((m) => MODULES[lang]?.[m] || NAMES[m] || m), 'conjunction');
  const names = listOf(lang, mounts.map((m) => NAMES[m] || m), 'disjunction');
  return INTRO[lang].map((paragraph) => paragraph.replace('{what}', what).replace('{names}', names));
}

const readJson = (url) => {
  try {
    return JSON.parse(fs.readFileSync(url, 'utf8'));
  } catch {
    return {};
  }
};

/** The language asked for (`es`, `es-ES`), or English. */
export function languageOf(asked) {
  const lang = String(asked || '').slice(0, 2).toLowerCase();
  return LANGUAGES.includes(lang) ? lang : 'en';
}

/**
 * @param {object}   options
 * @param {URL}      options.root      Work's folder
 * @param {Array}    options.modules   [{ mount }]: the modules this install mounts, in order
 * @param {Function} options.tools     () => the tools of Work's connector ({ name, module }), once it is up
 */
export async function createAiInstruction({ root, modules, tools }) {
  // Only the modules with something to tell an assistant: Croc has no tools.
  const instructed = modules.filter(({ mount }) => fs.existsSync(new URL(`modules/${mount}/public/js/standing.js`, root)));
  const sources = await Promise.all(instructed.map(async ({ mount }) => {
    const dir = new URL(`modules/${mount}/public/`, root);
    const { STANDING } = await import(new URL('js/standing.js', dir).href);
    const catalog = (lang) => readJson(new URL(`i18n/${lang}.json`, dir));
    return { mount, key: STANDING, catalog };
  }));

  /** A module's instruction in `lang`, as Settings shows it: its catalog's, or English. */
  function said({ key, catalog }, lang) {
    const english = catalog('en')[key] || '';
    const own = catalog(lang)[key];
    if (typeof own === 'string' && own) return own;
    return english;
  }

  const linesOf = (text) => text.split('\n').map((line) => line.replace(/^\s*-\s*/, '').trim()).filter(Boolean);

  /** The mounts asked for (`tasks,notes`, any order), in the install's order; none or none known: every one. */
  function chosen(asked) {
    const wanted = new Set(String(asked || '').split(',').map((m) => m.trim().toLowerCase()).filter(Boolean));
    const known = sources.filter((s) => wanted.has(s.mount)).map((s) => s.mount);
    return known.length ? known : sources.map((s) => s.mount);
  }

  const made = new Map();
  /** The whole instruction in `lang` for the modules `asked` (`tasks,notes`): { lang, modules, intro, lines, text }. */
  function build(lang, asked = '') {
    const mounts = chosen(asked);
    const key = `${lang}:${mounts.join(',')}`;
    if (made.has(key)) return made.get(key);
    const all = tools() || [];
    // Each line with the English it says, which tells what every module says alike: two modules may
    // translate the same line in other words.
    const each = sources.filter((source) => mounts.includes(source.mount)).flatMap((source) => {
      // A module's tool names as Work's connector names them: `add_task` → `tasks_add_task`.
      const say = prefixNames(all.filter((t) => t.module === source.mount).map((t) => t.name.slice(source.mount.length + 1)), source.mount);
      const english = linesOf(said(source, 'en'));
      const own = linesOf(said(source, lang));
      return own.map((line, i) => ({
        line: say(line),
        en: own.length === english.length ? english[i] : line,
      }));
    });
    const count = new Map();
    for (const { en } of each) count.set(en, (count.get(en) || 0) + 1);
    const shared = new Map();
    for (const { en, line } of each) if (count.get(en) > 1 && !shared.has(en)) shared.set(en, line);
    const lines = [...each.filter(({ en }) => count.get(en) === 1).map(({ line }) => line), ...shared.values()];
    const intro = introFor(lang, mounts);
    const answer = { lang, modules: mounts, intro, lines, text: [...intro, lines.map((line) => `- ${line}`).join('\n')].join('\n\n') };
    made.set(key, answer);
    return answer;
  }

  return { build };
}
