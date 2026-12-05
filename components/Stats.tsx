import { palette } from '../constants/theme';
import type { Stats } from '../types';
import { Bar, Card } from './ui';

export function StatsCard({ stats }: { stats: Stats }) {
  return (
    <Card>
      <Bar icon="🍎" label="Hunger" value={stats.hunger} color={palette.peach} />
      <Bar icon="⚡" label="Energy" value={stats.energy} color={palette.blue} />
      <Bar icon="💗" label="Happiness" value={stats.happiness} color={palette.pink} />
      <Bar icon="🫧" label="Cleanliness" value={stats.cleanliness} color={palette.lavender} />
    </Card>
  );
}
