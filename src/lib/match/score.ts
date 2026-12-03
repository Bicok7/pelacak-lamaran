import { SKILLS, type Skill } from './skills';

type Matcher = { skill: Skill; alias: string; pattern: RegExp };

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Alias panjang dicek duluan, lalu teksnya ditutup, supaya "react native" tidak
// juga terhitung sebagai "react", dan "spring boot" tidak juga terhitung "spring".
const MATCHERS: Matcher[] = SKILLS.flatMap((skill) =>
  [...new Set(skill.aliases)].map((alias) => ({
    skill,
    alias,
    // Batas kata manual: \b tidak bekerja untuk alias yang diawali/diakhiri simbol seperti "c++" atau ".net".
    pattern: new RegExp(`(?<![a-z0-9+#])${escapeRegExp(alias)}(?![a-z0-9+#])`, 'g'),
  })),
).sort((a, b) => b.alias.length - a.alias.length);

function normalize(text: string): string {
  return text.toLowerCase().replace(/[‐-―]/g, '-').replace(/\s+/g, ' ');
}

export function extractSkills(text: string): Set<string> {
  let remaining = normalize(text);
  const found = new Set<string>();
  for (const m of MATCHERS) {
    m.pattern.lastIndex = 0;
    if (!m.pattern.test(remaining)) continue;
    found.add(m.skill.id);
    m.pattern.lastIndex = 0;
    remaining = remaining.replace(m.pattern, (hit) => ' '.repeat(hit.length));
  }
  return found;
}

const WEIGHTS = { wajib: 3, umum: 2, tambahan: 1 } as const;
export type Priority = keyof typeof WEIGHTS;

const REQUIRED_HEADER =
  /^(kualifikasi|persyaratan|syarat|requirements?|qualifications?|must have|what you need|yang kami cari|kriteria)\b/;
const PREFERRED_HEADER = /^(nilai tambah|nice to have|preferred|bonus|plus points?|lebih disukai)\b/;
const OTHER_HEADER =
  /^(tanggung jawab|responsibilit|deskripsi pekerjaan|job description|what you('|’)ll do|tugas|benefit|tentang)/;
const PREFERRED_INLINE = /(nilai tambah|nilai plus|diutamakan|is a plus|nice to have|preferred|lebih disukai)/;
const ALTERNATIVE = /(^|\s)(atau|or)(\s|$)/;

export type Requirement = { ids: string[]; priority: Priority };

/**
 * Daftar syarat lowongan beserta prioritasnya, dilihat dari bagian tempat skill disebut.
 *
 * - Skill yang disebut di satu baris dengan "atau"/"or" ("Golang atau Java") jadi satu syarat:
 *   cukup punya salah satunya.
 * - Skill yang muncul di beberapa bagian memakai prioritas tertingginya.
 */
export function jobRequirements(jobDescription: string): Requirement[] {
  const reqs: Requirement[] = [];
  const byId = new Map<string, Requirement>();
  let section: Priority = 'umum';

  for (const rawLine of jobDescription.split(/\r?\n/)) {
    const line = normalize(rawLine)
      .replace(/^[\s\-*•\d.)]+/, '')
      .trim();
    if (!line) continue;

    const header = line.replace(/:$/, '');
    if (header.length < 40 && REQUIRED_HEADER.test(header)) section = 'wajib';
    else if (header.length < 40 && PREFERRED_HEADER.test(header)) section = 'tambahan';
    else if (header.length < 40 && OTHER_HEADER.test(header)) section = 'umum';

    const priority: Priority = PREFERRED_INLINE.test(line) ? 'tambahan' : section;
    const ids = [...extractSkills(line)];
    const groups = ids.length >= 2 && ALTERNATIVE.test(line) ? [ids] : ids.map((id) => [id]);

    for (const group of groups) {
      const existing = group.map((id) => byId.get(id)).find(Boolean);
      if (existing) {
        if (WEIGHTS[priority] > WEIGHTS[existing.priority]) existing.priority = priority;
        continue;
      }
      const req = { ids: group, priority };
      reqs.push(req);
      for (const id of group) byId.set(id, req);
    }
  }
  return reqs;
}

/** Prioritas per skill. Untuk syarat "A atau B", keduanya mendapat prioritas yang sama. */
export function prioritizeJobSkills(jobDescription: string): Map<string, Priority> {
  const result = new Map<string, Priority>();
  for (const req of jobRequirements(jobDescription)) for (const id of req.ids) result.set(id, req.priority);
  return result;
}

export type MatchedSkill = { id: string; label: string; priority: Priority };

export type MatchResult =
  | {
      status: 'ok';
      score: number;
      level: 'tinggi' | 'sedang' | 'rendah';
      matched: MatchedSkill[];
      missing: MatchedSkill[];
      /** Skill di CV yang tidak diminta lowongan. Berguna untuk memilih apa yang ditonjolkan. */
      extra: string[];
    }
  | { status: 'kurang-data'; reason: string; jobSkillCount: number };

const MIN_JOB_SKILLS = 3;
export const LEVEL_THRESHOLDS = { tinggi: 70, sedang: 45 } as const;

const LABEL = new Map(SKILLS.map((s) => [s.id, s.label]));
const PRIORITY_ORDER: Priority[] = ['wajib', 'umum', 'tambahan'];

export function scoreMatch(cvText: string, jobDescription: string): MatchResult {
  const reqs = jobRequirements(jobDescription);
  if (reqs.length < MIN_JOB_SKILLS) {
    return {
      status: 'kurang-data',
      jobSkillCount: reqs.length,
      reason:
        reqs.length === 0
          ? 'Tidak ada skill yang dikenali di deskripsi lowongan.'
          : `Hanya ${reqs.length} skill yang dikenali di deskripsi lowongan. Tempel deskripsi lengkap, terutama bagian kualifikasi.`,
    };
  }

  const cv = extractSkills(cvText);
  const matched: MatchedSkill[] = [];
  const missing: MatchedSkill[] = [];
  let total = 0;
  let got = 0;

  for (const req of reqs) {
    total += WEIGHTS[req.priority];
    const hit = req.ids.find((id) => cv.has(id));
    if (hit) {
      got += WEIGHTS[req.priority];
      matched.push({ id: hit, label: LABEL.get(hit)!, priority: req.priority });
    } else {
      missing.push({
        id: req.ids.join('|'),
        label: req.ids.map((id) => LABEL.get(id)!).join(' atau '),
        priority: req.priority,
      });
    }
  }

  const byPriority = (a: MatchedSkill, b: MatchedSkill) =>
    PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) || a.label.localeCompare(b.label);

  const jobIds = new Set(reqs.flatMap((r) => r.ids));
  const score = Math.round((got / total) * 100);
  return {
    status: 'ok',
    score,
    level: score >= LEVEL_THRESHOLDS.tinggi ? 'tinggi' : score >= LEVEL_THRESHOLDS.sedang ? 'sedang' : 'rendah',
    matched: matched.sort(byPriority),
    missing: missing.sort(byPriority),
    extra: [...cv]
      .filter((id) => !jobIds.has(id))
      .map((id) => LABEL.get(id)!)
      .sort(),
  };
}
