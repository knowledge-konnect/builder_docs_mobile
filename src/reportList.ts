import { type BadgeTone } from '@/components/IconBadge';
import { text } from '@/en';
import { BookOpenIcon, CalendarDotsIcon, ChartPieSliceIcon, HandCoinsIcon, type Icon, KeyIcon, PercentIcon, TrendUpIcon, TruckIcon } from '@/icons';

export type ReportId = 'month' | 'projects' | 'daybook' | 'collect' | 'pay' | 'expenses' | 'gst' | 'flats' | 'supplier' | 'customer';
type About = { id: ReportId; icon: Icon; tone?: BadgeTone; period: 'month' | 'lastMonth' | 'all' | 'none'; byProject: boolean; flats?: boolean };

// The same reports as the website (server/src/shared/report.ts there)
export const reports: (About & { title: string; note: string })[] = (
  [
    { id: 'month', icon: CalendarDotsIcon, period: 'month', byProject: false },
    { id: 'projects', icon: TrendUpIcon, tone: 'green', period: 'all', byProject: true },
    { id: 'daybook', icon: BookOpenIcon, tone: 'navy', period: 'month', byProject: true },
    { id: 'collect', icon: HandCoinsIcon, tone: 'green', period: 'none', byProject: true },
    { id: 'pay', icon: TruckIcon, tone: 'red', period: 'none', byProject: true },
    { id: 'expenses', icon: ChartPieSliceIcon, period: 'month', byProject: true },
    { id: 'gst', icon: PercentIcon, tone: 'navy', period: 'lastMonth', byProject: false },
    { id: 'flats', icon: KeyIcon, tone: 'green', period: 'none', byProject: true, flats: true }, // only for a company that sells flats
  ] as About[]
).map((one) => ({ ...one, ...text.report.list[one.id as keyof typeof text.report.list] }));
