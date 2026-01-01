import { Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import Experience from './pages/Experience'
import Admin from './pages/Admin'
import { useMemoryStore } from './stores/memoryStore'

/**
 * 应用主组件
 * 路由配置：
 * - / : 主3D体验页面
 * - /admin : 后台编辑器
 */
function App() {
  const fetchData = useMemoryStore(state => state.fetchData)

  // 应用启动时获取数据
  useEffect(() => {
    fetchData()
  }, [fetchData])

  return (
    <Routes>
      <Route path="/" element={<Experience />} />
      <Route path="/admin" element={<Admin />} />
    </Routes>
  )
}

export default App
