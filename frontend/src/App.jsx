import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import MailView from './pages/MailView'
import CorpixChat from './components/CorpixChat'

function App() {
  return (
    <>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/mail" element={<MailView />} />
        </Routes>
      </Layout>
      <CorpixChat />
    </>
  )
}

export default App
