import type {
  DisciplineId,
  GraphData,
  GraphEdge,
  GraphNode,
  ProjectEntry,
} from '@/types/portfolio';
import { DISCIPLINES } from '@/data/projects';

export function buildUniverseGraph(
  projects: ProjectEntry[],
  disciplineFilter: DisciplineId | 'all' = 'all',
): GraphData {
  const filtered =
    disciplineFilter === 'all'
      ? projects
      : projects.filter((project) => project.discipline === disciplineFilter);

  const nodes: GraphNode[] = filtered.map((project) => {
    const popularity = project.stars + project.forks;
    const radius = project.featured ? Math.min(20, 14 + popularity) : Math.min(16, 10 + popularity);
    return {
      id: project.id,
      name: project.name,
      discipline: project.discipline,
      language: project.language,
      runtime: project.runtime,
      stars: project.stars,
      forks: project.forks,
      featured: project.featured,
      summary: project.summary,
      radius,
    };
  });

  const edges: GraphEdge[] = [];
  const seenPairs = new Set<string>();

  const addEdge = (a: GraphNode, b: GraphNode, kind: GraphEdge['kind'], label: string) => {
    const pairKey = [a.id, b.id].sort().join('::');
    if (seenPairs.has(pairKey)) return;
    seenPairs.add(pairKey);
    edges.push({ source: a.id, target: b.id, kind, label });
  };

  // Connect nodes that share the same primary programming language.
  for (let i = 0; i < nodes.length; i++) {
    const nodeA = nodes[i];
    if (!nodeA) continue;
    for (let j = i + 1; j < nodes.length; j++) {
      const nodeB = nodes[j];
      if (!nodeB) continue;
      if (
        nodeA.language &&
        nodeA.language.toLowerCase() === nodeB.language.toLowerCase()
      ) {
        addEdge(nodeA, nodeB, 'runtime', `Shared language: ${nodeA.language}`);
      }
    }
  }

  // Connect nodes within the same discipline in a ring/chain to avoid dense hairballs.
  const byDiscipline = new Map<DisciplineId, GraphNode[]>();
  for (const node of nodes) {
    const group = byDiscipline.get(node.discipline) ?? [];
    group.push(node);
    byDiscipline.set(node.discipline, group);
  }

  for (const [discipline, group] of byDiscipline.entries()) {
    const label = `Shared discipline: ${DISCIPLINES[discipline].label}`;
    for (let i = 0; i < group.length - 1; i++) {
      const current = group[i];
      const next = group[i + 1];
      if (current && next) {
        addEdge(current, next, 'discipline', label);
      }
    }
  }

  return { nodes, edges };
}
