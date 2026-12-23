import { ComingSoon } from '@/components/ui/ComingSoon'
import { PageHeader } from '@/components/ui/PageHeader'
import { NAV_ITEMS } from '@/lib/nav'

const nav = NAV_ITEMS[4]

export function InsightsPage() {
  return (
    <>
      <PageHeader title={nav.label} description={nav.description} />
      <ComingSoon
        icon={nav.icon}
        features={[
          'Query log with model, tools, latency, tokens, cost',
          'Charts: p50 / p95 latency, cost per day, tool usage',
          'Drill into any trace',
        ]}
      />
    </>
  )
}
