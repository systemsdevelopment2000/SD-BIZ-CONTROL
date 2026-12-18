import type { TabType } from '../components/layout/Sidebar';

export type WorkspaceMode = 'lite' | 'pro';

const liteTabs: ReadonlySet<TabType> = new Set([
  'dashboard',
  'sales',
  'pos',
  'inventory',
  'clients',
  'catalog',
  'transfers',
  'settings',
  'help',
]);

export function allowsWorkspaceTab(mode: WorkspaceMode, tab: TabType): boolean {
  return mode === 'pro' || liteTabs.has(tab);
}
