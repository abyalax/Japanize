import type { OverviewView } from '@japanize/dashboard';
import { fill, WEB_TEXT } from '@japanize/i18n';
import { useMessages, useWebUi } from '@/lib/i18n';

const SHADE = [0.1, 0.35, 0.65, 1];
const CARD = 'surface-card min-w-0 rounded-2xl p-5';

function Rows({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className={CARD}>
      <h3 className="mb-3 text-sm font-bold text-primary">{title}</h3>
      <dl className="space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="min-w-0 break-words text-muted-foreground">{label}</dt>
            <dd className="shrink-0 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function StatsOverview({ view }: { view: OverviewView }) {
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const { headline, activity, insights, topDecks, empty } = view;
  return (
    <div className="min-w-0 space-y-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {headline.map((stat) => (
          <div key={stat.label} className="surface-soft flex flex-col-reverse rounded-xl p-3 text-center">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="text-lg font-bold text-primary">{stat.value}</dd>
          </div>
        ))}
      </dl>
      {empty && <p className="text-sm text-muted-foreground">{text.noActivity}</p>}
      {!empty && activity.granularity === 'daily' && (
        <section className={CARD}>
          <h3 className="mb-3 text-sm font-bold text-primary">{text.last12Months}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-muted-foreground">
              <thead>
                <tr>
                  <td />
                  {activity.cols.map((col, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: kolom kalender tetap dan labelnya bisa berulang
                    <th key={`${col}-${i}`} className="font-normal">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activity.rows.map((day, row) => (
                  <tr key={day}>
                    <th className="pr-2 text-left font-normal">{day}</th>
                    {activity.levels[row]?.map((level, col) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: kolom kalender tetap dan labelnya bisa berulang
                      <td key={`${day}-${col}`} className="p-0.5">
                        <div className="h-3 rounded-sm bg-primary" style={{ opacity: SHADE[level] }} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {!empty && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Rows title={ui.quizInsights} rows={insights.map((s) => [s.label, s.value])} />
          <Rows title={ui.topDecks} rows={topDecks.map((d) => [`${d.rank}. ${d.label}`, fill(ui.cardsCount, { n: d.cards })])} />
        </div>
      )}
    </div>
  );
}
