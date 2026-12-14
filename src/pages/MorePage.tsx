import { Link } from '../components/Link'
import { ROUTES, MORE_PATHS } from '../routes'
import { PageTitle } from '../components/ui'

export default function MorePage() {
  const items = ROUTES.filter((r) => MORE_PATHS.includes(r.path))
  return (
    <div>
      <PageTitle title="더보기" desc="다른 계산기와 설정" />
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((r) => (
          <li key={r.path}>
            <Link
              to={r.path}
              className="flex min-h-16 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 hover:border-orange-400 dark:border-slate-700 dark:bg-slate-800"
            >
              <span aria-hidden className="text-2xl">
                {r.icon}
              </span>
              <span>
                <span className="block font-bold">{r.title}</span>
                <span className="block text-sm text-slate-500 dark:text-slate-400">{r.desc}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
