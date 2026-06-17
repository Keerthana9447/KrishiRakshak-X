import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout    from './components/layout/Layout'
import WarRoom   from './pages/WarRoom'
import Detect    from './pages/Detect'
import Threats   from './pages/Threats'
import Climate   from './pages/Climate'
import Yield     from './pages/Yield'
import Assistant from './pages/Assistant'
import Satellite from './pages/Satellite'
import History   from './pages/History'

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{
        style:{ background:'#051a0d', color:'#e2f5eb', border:'1px solid rgba(0,255,136,0.2)', fontFamily:'Inter' },
        duration:4000,
      }}/>
      <Routes>
        <Route path="/" element={<Layout/>}>
          <Route index             element={<WarRoom/>}/>
          <Route path="detect"     element={<Detect/>}/>
          <Route path="threats"    element={<Threats/>}/>
          <Route path="climate"    element={<Climate/>}/>
          <Route path="yield"      element={<Yield/>}/>
          <Route path="assistant"  element={<Assistant/>}/>
          <Route path="satellite"  element={<Satellite/>}/>
          <Route path="history"    element={<History/>}/>
          <Route path="*"          element={<Navigate to="/" replace/>}/>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
