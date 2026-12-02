export type DisciplineId = 'systems' | 'graphics' | 'ai' | 'web';

export interface DisciplineMeta {
  id: DisciplineId;
  label: string;
  shortLabel: string;
  inkVar: string;
  description: string;
}

export interface GitHubRepoSnapshot {
  id: number;
  name: string;
  description: string;
  htmlUrl: string;
  homepage: string;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  openIssuesCount: number;
  topics: string[];
  updatedAt: string;
  pushedAt: string;
  archived: boolean;
}

export interface PipelineStage {
  label: string;
  detail: string;
}

export interface ProjectEntry {
  id: string;
  name: string;
  discipline: DisciplineId;
  featured: boolean;
  runtime: string;
  language: string;
  summary: string;
  architectureNote: string;
  highlights: string[];
  stack: string[];
  pipeline: PipelineStage[];
  repoUrl: string;
  homepageUrl?: string;
  stars: number;
  forks: number;
  updatedMonth: string;
  topics: string[];
}

export interface GraphNode {
  id: string;
  name: string;
  discipline: DisciplineId;
  language: string;
  runtime: string;
  stars: number;
  forks: number;
  featured: boolean;
  summary: string;
  radius: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  kind: 'runtime' | 'discipline';
  label: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}
