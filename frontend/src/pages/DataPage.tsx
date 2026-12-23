import { ComingSoon } from '@/components/ui/ComingSoon'
import { PageHeader } from '@/components/ui/PageHeader'
import { NAV_ITEMS } from '@/lib/nav'

const nav = NAV_ITEMS[2]

export function DataPage() {
  return (
    <>
      <PageHeader title={nav.label} description={nav.description} />
      <ComingSoon
        icon={nav.icon}
        features={[
          'Editable financials table (add / edit / delete rows)',
          'CSV import and export',
          'Charts: revenue, net profit and margin trends',
        ]}
      />
    </>
  )
}
