import { Button, Card, Notice, PageTitle } from '../components/ui'
import { ROUTES } from '../routes'
import { useFavorites } from '../state/favorites'
import { navigate } from '../state/router'

export default function FavoritesPage() {
  const { list, remove } = useFavorites()
  return (
    <div className="space-y-4">
      <PageTitle title="즐겨찾기" desc="저장한 계산을 불러오거나 지울 수 있어요 (이 기기에만 저장)" />
      {list.length === 0 && <Notice kind="info">아직 저장한 계산이 없어요. 결과 카드의 "⭐ 즐겨찾기 저장"을 눌러 보세요.</Notice>}
      <ul className="space-y-2">
        {list.map((f) => {
          const route = ROUTES.find((r) => r.path === f.path)
          return (
            <li key={f.id}>
              <Card className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-lg font-bold">{f.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {route ? `${route.icon} ${route.title}` : f.path} · {new Date(f.createdAt).toLocaleDateString('ko-KR')}
                    </div>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap break-words font-sans text-sm text-slate-700 dark:text-slate-300">{f.summary}</pre>
                <div className="flex gap-2">
                  <Button variant="primary" onClick={() => navigate(f.path, f.params)}>
                    불러오기
                  </Button>
                  <Button variant="danger" onClick={() => remove(f.id)} aria-label={`${f.name} 삭제`}>
                    삭제
                  </Button>
                </div>
              </Card>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
