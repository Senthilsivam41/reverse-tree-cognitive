import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { Shell } from './components/Shell'
import { rootOf } from './domain/graph'
import { LIQUID_PATH } from './features/liquid-clustering/curriculum'
import { LiquidJourneyProvider } from './features/liquid-clustering/journeyStore'
import { LiquidWalkthrough } from './features/liquid-clustering/Walkthrough'
import { Diagnostic } from './screens/Diagnostic'
import { Explore } from './screens/Explore'
import { Framing } from './screens/Framing'
import { Home } from './screens/Home'
import { Lesson } from './screens/Lesson'
import { Profile } from './screens/Profile'
import { Revise } from './screens/Revise'
import { TreeCanvas } from './screens/TreeCanvas'
import { MasteryProvider } from './state/masteryStore'
import { ProfileProvider } from './state/profileStore'
import { TopicsProvider, useTopics } from './state/topicsStore'

export function App() {
  return (
    <ProfileProvider>
      <TopicsProvider>
        <LiquidJourneyProvider>
          <MasteryProvider>
            <BrowserRouter>
              <Shell />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/explore" element={<Explore />} />
                <Route path={LIQUID_PATH} element={<LiquidWalkthrough />} />
                <Route path="/revise" element={<Revise />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/portfolio" element={<Navigate to="/profile" replace />} />
                <Route path="/t/:topicId" element={<Framing />} />
                <Route path="/t/:topicId/diagnostic" element={<Diagnostic />} />
                <Route path="/t/:topicId/tree" element={<TreeCanvas />} />
                <Route path="/t/:topicId/learn/:nodeId" element={<Lesson />} />
                <Route path="/t/:topicId/challenge" element={<ChallengeRedirect />} />
                <Route path="/diagnostic" element={<Navigate to="/t/apache-cassandra/diagnostic" replace />} />
                <Route path="/tree" element={<Navigate to="/t/apache-cassandra/tree" replace />} />
                <Route path="/learn/:nodeId" element={<LegacyLearnRedirect />} />
                <Route path="/challenge" element={<Navigate to="/t/apache-cassandra/learn/cassandra?stage=reuse" replace />} />
              </Routes>
            </BrowserRouter>
          </MasteryProvider>
        </LiquidJourneyProvider>
      </TopicsProvider>
    </ProfileProvider>
  )
}

function ChallengeRedirect() {
  const { topicId = '' } = useParams()
  const { treeById } = useTopics()
  const tree = treeById(topicId)
  if (!tree) return <Navigate to="/" replace />
  return <Navigate to={`/t/${topicId}/learn/${rootOf(tree).id}?stage=reuse`} replace />
}

function LegacyLearnRedirect() {
  const { nodeId = '' } = useParams()
  return <Navigate to={`/t/apache-cassandra/learn/${nodeId}`} replace />
}
