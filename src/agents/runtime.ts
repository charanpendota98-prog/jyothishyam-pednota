/** Small dependency-aware executor. Independent skills run in the same wave;
 * failures are isolated and dependants are skipped unless they explicitly accept partial evidence. */
export type StepStatus = 'completed' | 'failed' | 'skipped';
export interface SkillStep<T = unknown> {
  id: string;
  agent: string;
  dependencies: string[];
  status: StepStatus;
  durationMs: number;
  output?: T;
  error?: string;
}
export interface ExecutableSkill<C> {
  id: string;
  agent: string;
  dependencies: string[];
  acceptsPartial?: boolean;
  execute: (context: C, steps: ReadonlyMap<string, SkillStep>) => unknown | Promise<unknown>;
}

export function validateSkillGraph<C>(skills: ExecutableSkill<C>[]): void {
  const byId = new Map(skills.map((s) => [s.id, s]));
  if (byId.size !== skills.length) throw new Error('Duplicate skill ID');
  const visited = new Set<string>();
  const visiting = new Set<string>();
  function visit(id: string) {
    if (visiting.has(id)) throw new Error(`Cyclic skill dependency: ${id}`);
    if (visited.has(id)) return;
    const skill = byId.get(id);
    if (!skill) throw new Error(`Unknown skill dependency: ${id}`);
    visiting.add(id);
    skill.dependencies.forEach(visit);
    visiting.delete(id);
    visited.add(id);
  }
  skills.forEach((s) => visit(s.id));
}

export async function executeSkills<C>(skills: ExecutableSkill<C>[], context: C, signal?: AbortSignal): Promise<SkillStep[]> {
  validateSkillGraph(skills);
  const steps = new Map<string, SkillStep>();
  while (steps.size < skills.length) {
    signal?.throwIfAborted();
    const ready = skills.filter((s) => !steps.has(s.id) && s.dependencies.every((d) => steps.has(d)));
    // Commit a whole wave together: every execution sees the same immutable dependency snapshot.
    const snapshot = new Map(steps);
    const wave = await Promise.all(ready.map(async (skill): Promise<SkillStep> => {
      const base = { id: skill.id, agent: skill.agent, dependencies: skill.dependencies };
      if (!skill.acceptsPartial && skill.dependencies.some((d) => snapshot.get(d)?.status !== 'completed')) {
        return { ...base, status: 'skipped', durationMs: 0, error: 'A required dependency did not complete.' };
      }
      const start = performance.now();
      try {
        const output = await skill.execute(context, snapshot);
        return { ...base, status: 'completed', durationMs: Math.round(performance.now() - start), output };
      } catch {
        // Never expose provider exceptions, input payloads or internal file paths to clients.
        return { ...base, status: 'failed', durationMs: Math.round(performance.now() - start), error: 'Skill execution failed.' };
      }
    }));
    signal?.throwIfAborted();
    wave.forEach((step) => steps.set(step.id, step));
  }
  return skills.map((s) => steps.get(s.id)!);
}
