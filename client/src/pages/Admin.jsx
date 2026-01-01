/**
 * 后台编辑器页面
 *
 * 功能：
 * 1. 设置编辑（标题、音乐、最终寄语）
 * 2. 回忆列表管理（添加、删除、拖拽排序）
 * 3. 图片上传（自动压缩为 Base64）
 * 4. 实时保存到数据库
 */

import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { useMemoryStore } from '../stores/memoryStore'
import MemoryItem from '../components/MemoryItem'
import './Admin.css'

function Admin() {
  const {
    settings,
    memories,
    isLoading,
    updateSettings,
    setMemories,
    addMemory,
    deleteMemory,
    saveData
  } = useMemoryStore()

  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  )

  // 处理拖拽结束
  const handleDragEnd = useCallback((event) => {
    const { active, over } = event

    if (active.id !== over?.id) {
      const oldIndex = memories.findIndex((_, i) => `memory-${i}` === active.id)
      const newIndex = memories.findIndex((_, i) => `memory-${i}` === over.id)

      if (oldIndex !== -1 && newIndex !== -1) {
        setMemories(arrayMove(memories, oldIndex, newIndex))
      }
    }
  }, [memories, setMemories])

  // 添加新回忆
  const handleAddMemory = () => {
    addMemory({
      image_data: '',
      description: '',
      layout_type: 'center'
    })
  }

  // 保存数据
  const handleSave = async () => {
    setIsSaving(true)
    setSaveMessage('')

    const success = await saveData()

    setIsSaving(false)
    setSaveMessage(success ? '保存成功！' : '保存失败，请重试')

    // 3秒后清除消息
    setTimeout(() => setSaveMessage(''), 3000)
  }

  // 处理音乐上传
  const handleMusicUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      updateSettings({ bg_music: event.target.result })
    }
    reader.readAsDataURL(file)
  }

  if (isLoading) {
    return (
      <div className="admin-loading">
        <div className="spinner"></div>
        <p>加载中...</p>
      </div>
    )
  }

  return (
    <div className="admin-container">
      {/* 顶部导航 */}
      <header className="admin-header">
        <h1>🌹 玫瑰星云 - 编辑器</h1>
        <div className="header-actions">
          <Link to="/" className="preview-btn">预览效果</Link>
          <button
            className="save-btn"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? '保存中...' : '保存'}
          </button>
        </div>
      </header>

      {/* 保存消息 */}
      {saveMessage && (
        <div className={`save-message ${saveMessage.includes('成功') ? 'success' : 'error'}`}>
          {saveMessage}
        </div>
      )}

      <div className="admin-content">
        {/* 左侧：设置面板 */}
        <aside className="settings-panel">
          <h2>基础设置</h2>

          <div className="form-group">
            <label>标题</label>
            <input
              type="text"
              value={settings.title}
              onChange={(e) => updateSettings({ title: e.target.value })}
              placeholder="输入标题..."
            />
          </div>

          <div className="form-group">
            <label>背景音乐</label>
            <input
              type="file"
              accept="audio/*"
              onChange={handleMusicUpload}
            />
            {settings.bg_music && (
              <div className="music-preview">
                <audio controls src={settings.bg_music} />
                <button
                  className="remove-btn"
                  onClick={() => updateSettings({ bg_music: '' })}
                >
                  移除
                </button>
              </div>
            )}
          </div>

          <div className="form-group">
            <label>最终寄语</label>
            <textarea
              value={settings.final_message}
              onChange={(e) => updateSettings({ final_message: e.target.value })}
              placeholder="输入最终寄语..."
              rows={4}
            />
          </div>

          <div className="form-group">
            <label>回忆数量</label>
            <span className="memory-count">{memories.length} 条</span>
          </div>

          <h2 style={{ marginTop: '2rem' }}>星云角度设置</h2>

          <div className="form-group">
            <label>X轴旋转 (度)</label>
            <input
              type="number"
              value={settings.nebula_rotation_x ?? 0}
              onChange={(e) => updateSettings({ nebula_rotation_x: parseFloat(e.target.value) || 0 })}
              step="5"
            />
          </div>

          <div className="form-group">
            <label>Y轴旋转 (度)</label>
            <input
              type="number"
              value={settings.nebula_rotation_y ?? 0}
              onChange={(e) => updateSettings({ nebula_rotation_y: parseFloat(e.target.value) || 0 })}
              step="5"
            />
          </div>

          <div className="form-group">
            <label>Z轴旋转 (度)</label>
            <input
              type="number"
              value={settings.nebula_rotation_z ?? 0}
              onChange={(e) => updateSettings({ nebula_rotation_z: parseFloat(e.target.value) || 0 })}
              step="5"
            />
          </div>

          <h2 style={{ marginTop: '2rem' }}>视觉微调</h2>

          <div className="form-group">
            <label>爆炸距离: {settings.explosion_distance ?? 50}</label>
            <input
              type="range"
              min="20"
              max="100"
              step="5"
              value={settings.explosion_distance ?? 50}
              onChange={(e) => updateSettings({ explosion_distance: parseFloat(e.target.value) })}
              style={{ width: '100%' }}
            />
            <small style={{ color: '#888' }}>控制超新星爆炸时相机拉远的距离</small>
          </div>
        </aside>

        {/* 右侧：回忆列表 */}
        <main className="memories-panel">
          <div className="panel-header">
            <h2>回忆列表</h2>
            <button className="add-btn" onClick={handleAddMemory}>
              + 添加回忆
            </button>
          </div>

          {memories.length === 0 ? (
            <div className="empty-state">
              <p>还没有回忆，点击上方按钮添加</p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={memories.map((_, i) => `memory-${i}`)}
                strategy={verticalListSortingStrategy}
              >
                <div className="memories-list">
                  {memories.map((memory, index) => (
                    <MemoryItem
                      key={`memory-${index}`}
                      id={`memory-${index}`}
                      index={index}
                      memory={memory}
                      onDelete={() => deleteMemory(index)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </main>
      </div>
    </div>
  )
}

export default Admin
