import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

export interface RouteDef {
  path: string
  title: string
  icon: string
  desc: string
  component: LazyExoticComponent<ComponentType>
}

export const ROUTES: RouteDef[] = [
  { path: '/pace', title: '페이스', icon: '⏱️', desc: '거리·시간·페이스와 스플릿', component: lazy(() => import('./pages/PacePage')) },
  { path: '/interval', title: '인터벌', icon: '🔁', desc: '트랙 통과 시간과 총 훈련량', component: lazy(() => import('./pages/IntervalPage')) },
  { path: '/buildup', title: '빌드업', icon: '📈', desc: '구간별로 점점 빨라지는 계획', component: lazy(() => import('./pages/BuildupPage')) },
  { path: '/predict', title: '기록 예측', icon: '🔮', desc: 'Riegel 공식으로 다른 거리 기록 예측', component: lazy(() => import('./pages/PredictPage')) },
  { path: '/vdot', title: '훈련 존', icon: '🎯', desc: 'VDOT와 E·M·T·I·R 훈련 페이스', component: lazy(() => import('./pages/VdotPage')) },
  { path: '/speed', title: '속도 변환', icon: '🔄', desc: 'km/h·mph ↔ 페이스, 트레드밀 표', component: lazy(() => import('./pages/SpeedPage')) },
  { path: '/hr', title: '심박 존', icon: '❤️', desc: '카르보넨 공식 심박 존 Z1~Z5', component: lazy(() => import('./pages/HeartRatePage')) },
  { path: '/cadence', title: '케이던스', icon: '👟', desc: '페이스·케이던스·보폭 중 하나 계산', component: lazy(() => import('./pages/CadencePage')) },
  { path: '/lane', title: '레인 보정', icon: '🏟️', desc: '트랙 레인별 거리와 랩 타임', component: lazy(() => import('./pages/LanePage')) },
  { path: '/conditions', title: '기온·고도 보정', icon: '🌡️', desc: '더위·습도·고도에 따른 권장 페이스', component: lazy(() => import('./pages/ConditionsPage')) },
  { path: '/band', title: '페이스 밴드', icon: '🎗️', desc: '대회용 손목 스플릿 밴드 인쇄·PNG', component: lazy(() => import('./pages/BandPage')) },
  { path: '/favorites', title: '즐겨찾기', icon: '⭐', desc: '저장한 계산 불러오기·삭제', component: lazy(() => import('./pages/FavoritesPage')) },
  { path: '/settings', title: '설정', icon: '⚙️', desc: 'km/mile, 다크모드, Riegel 지수, 심박 존, 프로필', component: lazy(() => import('./pages/SettingsPage')) },
]

export const MORE_PATHS: string[] = ROUTES.slice(3).map((r) => r.path)
